// Drawing only: the world's state and the current screen in, pixels out.
// Chase view: the plane is drawn big at the bottom centre, banking with its
// roll, over a projected sea, islands, clouds, rings and runway. A cockpit
// instrument panel sits along the bottom, with ALT / SPD / HDG on the HUD.
import { FIELD, FONT, LIVES, PALETTE, RING_COUNT, RUNWAY_HALF_WIDTH, RUNWAY_LENGTH, RUNWAY_Z } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 32, bottom: 66 };
const FOCAL = 620; // perspective focal length, pixels

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const altLabel = cachedLabel('ALT ');
  const spdLabel = cachedLabel('SPD ');
  const hdgLabel = cachedLabel('HDG ');
  const scoreLabel = cachedLabel('SCORE ');
  const ringLabel = cachedLabel('RING ');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  /** Project a world point (dx, dy, dz ahead) to screen space; null if behind. */
  function project(state, dx, dy, dz) {
    if (dz < 12) return null;
    const scale = FOCAL / dz;
    const horizonY = 330 - state.plane.pitch * 260;
    return {
      x: FIELD.width / 2 + dx * scale,
      y: horizonY - dy * scale,
      s: scale,
    };
  }

  function drawSkySea(state) {
    const horizonY = 330 - state.plane.pitch * 260;
    const sky = context.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.6, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, Math.max(0, horizonY));
    // Sun
    context.fillStyle = '#fff3c4';
    context.beginPath();
    context.arc(1050, 110, 42, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255, 243, 196, 0.25)';
    context.beginPath();
    context.arc(1050, 110, 70, 0, Math.PI * 2);
    context.fill();
    // Sea
    const sea = context.createLinearGradient(0, horizonY, 0, FIELD.height);
    sea.addColorStop(0, PALETTE.sea);
    sea.addColorStop(1, PALETTE.seaDeep);
    context.fillStyle = sea;
    context.fillRect(0, horizonY, FIELD.width, FIELD.height - horizonY);
    context.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 14; i += 1) {
      const y = horizonY + 30 + i * 26;
      context.fillRect(60 + ((i * 173) % 1100), y, 90 - i * 3, 2);
    }
  }

  function drawIslands(state) {
    const plane = state.plane;
    const list = state.islands.slice().sort((a, b) => b.z - a.z);
    for (const island of list) {
      const dz = island.z - plane.z;
      if (dz < 20 || dz > 4200) continue;
      const p = project(state, island.x - plane.x, -plane.alt, dz);
      if (!p) continue;
      const w = island.size * p.s * 2.2;
      const h = w * 0.22 * island.hill + 6;
      context.fillStyle = PALETTE.islandSand;
      context.beginPath();
      context.ellipse(p.x, p.y, w / 2, Math.max(3, h * 0.45), 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.island;
      context.beginPath();
      context.ellipse(p.x, p.y - h * 0.25, w / 2.6, Math.max(3, h * 0.55), 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.islandHill;
      context.beginPath();
      context.ellipse(p.x - w * 0.12, p.y - h * 0.45, w / 5, Math.max(2, h * 0.5), 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawClouds(state) {
    const plane = state.plane;
    for (const cloud of state.clouds) {
      const dz = cloud.z - plane.z;
      if (dz < 20 || dz > 4200) continue;
      const p = project(state, cloud.x - plane.x, cloud.y - plane.alt, dz);
      if (!p) continue;
      const r = cloud.size * p.s;
      if (r < 2) continue;
      context.fillStyle = 'rgba(255,255,255,0.85)';
      context.beginPath();
      context.arc(p.x - r * 0.5, p.y, r * 0.55, 0, Math.PI * 2);
      context.arc(p.x + r * 0.4, p.y - r * 0.2, r * 0.65, 0, Math.PI * 2);
      context.arc(p.x + r * 0.9, p.y, r * 0.5, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawRunway(state) {
    const plane = state.plane;
    const corners = [
      project(state, -RUNWAY_HALF_WIDTH - plane.x, -plane.alt, RUNWAY_Z - plane.z),
      project(state, RUNWAY_HALF_WIDTH - plane.x, -plane.alt, RUNWAY_Z - plane.z),
      project(state, RUNWAY_HALF_WIDTH - plane.x, -plane.alt, RUNWAY_Z + RUNWAY_LENGTH - plane.z),
      project(state, -RUNWAY_HALF_WIDTH - plane.x, -plane.alt, RUNWAY_Z + RUNWAY_LENGTH - plane.z),
    ];
    if (corners.some((c) => c === null)) return;
    context.fillStyle = PALETTE.runway;
    context.beginPath();
    context.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < 4; i += 1) context.lineTo(corners[i].x, corners[i].y);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.runwayLine;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo((corners[0].x + corners[1].x) / 2, (corners[0].y + corners[1].y) / 2);
    context.lineTo((corners[2].x + corners[3].x) / 2, (corners[2].y + corners[3].y) / 2);
    context.stroke();
    // Threshold chevrons at the near end.
    context.fillStyle = PALETTE.runwayLine;
    context.fillRect(corners[0].x, corners[0].y - 4, corners[1].x - corners[0].x, 4);
  }

  function drawRings(state) {
    const plane = state.plane;
    const list = state.rings.slice().sort((a, b) => b.z - a.z);
    for (const ring of list) {
      const dz = ring.z - plane.z;
      if (dz < 15 || dz > 3600) continue;
      const p = project(state, ring.x - plane.x, ring.alt - plane.alt, dz);
      if (!p) continue;
      const r = ring.r * p.s;
      if (r < 3) continue;
      const isNext = state.rings[state.nextRing] === ring;
      context.lineWidth = Math.max(2, r * 0.12);
      context.strokeStyle = ring.passed ? PALETTE.good : isNext ? PALETTE.ringNext : 'rgba(242,201,76,0.55)';
      context.beginPath();
      context.arc(p.x, p.y, r, 0, Math.PI * 2);
      context.stroke();
      if (isNext) {
        context.fillStyle = PALETTE.ringNext;
        context.beginPath();
        context.arc(p.x, p.y - r - 14, 5, 0, Math.PI * 2);
        context.fill();
        text('NEXT', p.x, p.y - r - 24, 15, PALETTE.ringNext, 'center');
      }
    }
  }

  function drawPlane(state) {
    const plane = state.plane;
    const cx = FIELD.width / 2;
    const cy = 520;
    context.save();
    context.translate(cx, cy);
    context.rotate(plane.roll);
    if (plane.invulnerable === 0 || Math.floor(plane.invulnerable * 10) % 2 === 1) {
      // Wings (seen from behind / chase view)
      context.fillStyle = PALETTE.planeRed;
      context.beginPath();
      context.moveTo(-150, 18);
      context.lineTo(-38, -6);
      context.lineTo(-30, 14);
      context.lineTo(-150, 34);
      context.closePath();
      context.fill();
      context.beginPath();
      context.moveTo(150, 18);
      context.lineTo(38, -6);
      context.lineTo(30, 14);
      context.lineTo(150, 34);
      context.closePath();
      context.fill();
      // Tail
      context.fillStyle = PALETTE.planeDark;
      context.beginPath();
      context.moveTo(-34, -52);
      context.lineTo(34, -52);
      context.lineTo(22, -18);
      context.lineTo(-22, -18);
      context.closePath();
      context.fill();
      // Fuselage
      const body = context.createLinearGradient(0, -58, 0, 30);
      body.addColorStop(0, '#ffffff');
      body.addColorStop(1, '#b9c6d4');
      context.fillStyle = body;
      context.beginPath();
      context.moveTo(0, -62);
      context.quadraticCurveTo(30, -50, 30, -8);
      context.quadraticCurveTo(30, 22, 0, 30);
      context.quadraticCurveTo(-30, 22, -30, -8);
      context.quadraticCurveTo(-30, -50, 0, -62);
      context.fill();
      // Lit cockpit windows
      context.fillStyle = PALETTE.glass;
      context.beginPath();
      context.ellipse(-11, -34, 9, 12, -0.2, 0, Math.PI * 2);
      context.ellipse(11, -34, 9, 12, 0.2, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(255,255,255,0.7)';
      context.fillRect(-16, -42, 5, 6);
      context.fillRect(8, -42, 5, 6);
      // Red stripe + propeller blur
      context.fillStyle = PALETTE.planeRed;
      context.fillRect(-30, -6, 60, 7);
      context.fillStyle = 'rgba(43,52,66,0.35)';
      context.beginPath();
      context.ellipse(0, -62, 26, 5, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function drawInstruments(state) {
    const plane = state.plane;
    const y0 = 606;
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, y0, FIELD.width, FIELD.height - y0);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, y0, FIELD.width, 3);
    // Artificial horizon
    const hx = 150;
    const hy = y0 + 56;
    context.save();
    context.beginPath();
    context.arc(hx, hy, 42, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = '#5ea3d8';
    context.fillRect(hx - 42, hy - 42, 84, 42 - plane.pitch * 60);
    context.fillStyle = '#8a6b46';
    context.fillRect(hx - 42, hy - plane.pitch * 60, 84, 84);
    context.restore();
    context.strokeStyle = PALETTE.text;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(hx, hy, 42, 0, Math.PI * 2);
    context.stroke();
    context.save();
    context.translate(hx, hy);
    context.rotate(plane.roll);
    context.strokeStyle = '#ffd94d';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-28, 0);
    context.lineTo(28, 0);
    context.stroke();
    context.restore();
    text('HORIZON', hx, y0 + 108, 12, PALETTE.muted, 'center');
    // Digital readouts
    text(altLabel(Math.round(plane.alt)) + ' m', 330, y0 + 52, 26, PALETTE.text, 'left');
    text(spdLabel(plane.speed) + ' kt', 330, y0 + 88, 26, PALETTE.text, 'left');
    const hdg = Math.round(plane.heading) % 360;
    text(hdgLabel(String(hdg).padStart(3, '0')) + '°', 560, y0 + 52, 26, PALETTE.text, 'left');
    text(ringLabel(`${state.ringsPassed}/${RING_COUNT}`), 560, y0 + 88, 26, PALETTE.text, 'left');
    // Throttle bar
    text('THR', 800, y0 + 52, 20, PALETTE.muted, 'left');
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(860, y0 + 34, 150, 16);
    context.fillStyle = plane.throttle > 0.85 ? PALETTE.warn : PALETTE.good;
    context.fillRect(860, y0 + 34, 150 * plane.throttle, 16);
    text(`TIME ${Math.ceil(state.timeLeft)}s`, 800, y0 + 88, 20, state.timeLeft < 30 ? PALETTE.warn : PALETTE.text, 'left');
    // Lives
    text('LIVES', 1060, y0 + 52, 20, PALETTE.muted, 'left');
    for (let life = 0; life < LIVES; life += 1) {
      context.fillStyle = life < state.lives ? PALETTE.planeRed : PALETTE.panelEdge;
      context.beginPath();
      context.arc(1075 + life * 30, y0 + 78, 9, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHud(state) {
    const plane = state.plane;
    context.textBaseline = 'top';
    // Top-left: score + rings. Top-centre: compass heading. Top-right: ALT/SPD.
    context.fillStyle = 'rgba(11,16,32,0.55)';
    context.fillRect(16, 14, 250, 64);
    context.fillRect(FIELD.width - 266, 14, 250, 64);
    text(scoreLabel(state.score), 30, 42, 26, PALETTE.text, 'left');
    text(`RING ${state.ringsPassed}/${RING_COUNT}`, 30, 68, 18, PALETTE.ringNext, 'left');
    text(altLabel(Math.round(plane.alt)) + ' m', FIELD.width - 30, 42, 26, PALETTE.text, 'right');
    text(`${spdLabel(plane.speed)} kt  ·  HDG ${String(Math.round(plane.heading) % 360).padStart(3, '0')}°`, FIELD.width - 30, 68, 18, PALETTE.text, 'right');
    // Next-ring distance
    const next = state.rings[state.nextRing];
    if (next) {
      const dist = Math.max(0, Math.round(next.z - plane.z));
      text(`NEXT RING ${dist} m`, FIELD.width / 2, 42, 22, PALETTE.ringNext, 'center');
    } else if (!state.won) {
      text('RUNWAY AHEAD — DESCEND TO LAND', FIELD.width / 2, 42, 22, PALETTE.good, 'center');
    }
    drawInstruments(state);
  }

  function drawPanel(title, lines, prompt, yOffset = 0) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2 + yOffset;
    context.fillStyle = 'rgba(11,16,32,0.82)';
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.ring;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 44, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 23, PALETTE.ringNext, 'center');
  }

  const TITLE_LINES = [
    'Terbang di atas kepulauan Indonesia, lewati 8 ring emas,',
    'lalu mendarat di runway. Jangan sampai menyentuh laut!',
    '← → / A D belok · ↑ ↓ / W S naik-turun · Shift gas · P jeda',
    '',
  ];
  const PAUSED_LINES = ['Pesawatmu menunggu di langit.'];
  const OVER_LINES = ['', '', ''];

  /** Paint one frame: sky, sea, islands, runway, rings, plane, HUD or a panel. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSkySea(state);
    drawIslands(state);
    drawRunway(state);
    drawClouds(state);
    drawRings(state);
    drawPlane(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[3] = bestLabel(best);
      // Lift the panel so the plane below it stays in frame on the cover.
      drawPanel('LANGIT NUSANTARA', TITLE_LINES, 'Tekan Space atau klik untuk terbang', -70);
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Jeda', PAUSED_LINES, 'Tekan P untuk lanjut');
    else if (screen === SCREEN_OVER) {
      const title = state.won ? 'Misi Selesai!' : 'Penerbangan Berakhir';
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      OVER_LINES[2] = state.won
        ? (state.ringsPassed === RING_COUNT
          ? 'Semua ring dilewati — pendaratan mulus!'
          : `Pendaratan mulus! Ring dilewati: ${state.ringsPassed}/${RING_COUNT}`)
        : `Ring dilewati: ${state.ringsPassed}/${RING_COUNT} — coba lagi!`;
      drawPanel(title, OVER_LINES, 'Tekan Space atau klik untuk terbang lagi');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
