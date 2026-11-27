// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the islands, clouds and rings. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
// window.__langit exposes the live state for automated checks (read-only).
import { BEST_KEY, LEGS, LIVES, RING_COUNT, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BONUS, EVENT_HIT, EVENT_LEG, EVENT_LOW_FUEL, EVENT_OVER, EVENT_RING, EVENT_SUPPLY, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Read-only hook for automated playtests (headless verification).
  window.__langit = {
    get state() {
      return world.state;
    },
    get screen() {
      return screen;
    },
    get best() {
      return best;
    },
  };

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    audio.click();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Terbang! ${LIVES} nyawa. Lewati ${RING_COUNT} ring emas lalu mendarat.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (world.state.won) audio.win();
    announce(world.state.won
      ? `Misi selesai! Skor ${world.state.score}. Terbaik ${best}.`
      : `Penerbangan berakhir. Skor ${world.state.score}. Terbaik ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.setMuted(!audio.isMuted());
      announce(audio.isMuted() ? 'Suara mati.' : 'Suara hidup.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Terbang.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { steer: 0, pitch: 0, boost: false }, true);
      audio.update(0.65, 175, false);
      return;
    }
    const wasInStorm = world.state.plane.inStorm;
    const events = world.step(STEP, input.controls(), false);
    const plane = world.state.plane;
    audio.update(plane.throttle, plane.speed, true, plane.inStorm);
    if (plane.inStorm && !wasInStorm) audio.thunder();
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_WIN) endGame();
    else {
      // Leg and supply events can share a step with a ring event, so they
      // are handled on their own instead of in the chain below.
      if (events & EVENT_LEG) {
        audio.leg();
        if (!(events & EVENT_RING)) announce(`Leg ${world.state.leg + 1} — ${LEGS[world.state.leg].name}. ${LEGS[world.state.leg].sub}.`);
      }
      if (events & EVENT_SUPPLY) {
        audio.supply();
        announce(`Supply berhasil dijatuhkan! +300. Skor ${world.state.score}.`);
      }
      if (events & EVENT_RING) {
        audio.ring(plane.combo);
        announce(`Ring! ${world.state.ringsPassed} dari ${RING_COUNT}. Skor ${world.state.score}.`);
      } else if (events & EVENT_BONUS) {
        audio.bonus();
        announce(`Ring bonus! +250. Skor ${world.state.score}.`);
      } else if (events & EVENT_HIT) {
        audio.crash();
        announce(world.state.lives === 1 ? 'Jatuh! 1 nyawa tersisa.' : `Jatuh! ${world.state.lives} nyawa tersisa.`);
      } else if (events & EVENT_LOW_FUEL) {
        announce('Bahan bakar menipis! Lewati ring untuk isi ulang.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      audio.update(0.65, 0, false);
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('Langit Nusantara. Tekan Space atau klik untuk terbang.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
