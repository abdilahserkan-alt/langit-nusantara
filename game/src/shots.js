// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (aim at the next ring's x and altitude), so the frame is
// what a short game really looks like and the same seed always gives the
// same frame.
import { RUNWAY_Z, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 8;
const END_LIMIT_SECONDS = 120;

/** Autopilot: steer and pitch toward the next ring, or toward the runway. */
function autopilot(state) {
  const plane = state.plane;
  const next = state.rings[state.nextRing];
  let targetX = 0;
  let targetAlt = 600;
  if (next) {
    targetX = next.x;
    targetAlt = next.alt;
  } else {
    targetX = 0;
    targetAlt = 110;
  }
  const steer = Math.max(-1, Math.min(1, (targetX - plane.x) / 60));
  const pitch = Math.max(-1, Math.min(1, (targetAlt - plane.alt) / 120));
  return { steer, pitch, boost: false };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'land') {
    // Final approach: fly the autopilot until the runway is close ahead and
    // the plane is low, so the frame shows the runway, the plane and the HUD.
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, autopilot(world.state), false) & EVENT_OVER) break;
      const s = world.state;
      if (s.plane.z >= RUNWAY_Z - 550 && s.plane.alt < 420) break;
    }
    return { screen: world.state.lives === 0 || world.state.won ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { steer: 0, pitch: 0, boost: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  let over = false;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state), false) & EVENT_OVER) { over = true; break; }
  }
  return { screen: over || world.state.lives === 0 || world.state.won ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
