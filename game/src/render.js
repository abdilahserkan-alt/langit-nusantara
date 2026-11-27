// Drawing only: the world's state and the current screen in, pixels out.
// Chase view: the plane is drawn big at the bottom centre, banking with its
// roll, over a projected sea, islands, clouds, storm cells, rings and
// runway. A cockpit instrument panel sits along the bottom, with ALT / SPD /
// HDG on the HUD, plus fuel, wind, combo and a course progress bar.
import {
  FIELD, FONT, FUEL, LEG_RING_COUNT, LEGS, LIVES, PALETTE, PLANE, RING_COUNT,
  RUNWAY_HALF_WIDTH, RUNWAY_LENGTH, RUNWAY_Z, SCORE_LAND,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 680, top: 150, line: 32, bottom: 66 };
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

  /** Blend two #rrggbb colours; t=0 gives a, t=1 gives b. */
  function mix(a, b, t) {
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
    const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
    const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
    return `rgb(${r},${g},${bl})`;
  }

  function drawSkySea(state) {
    const t = state.elapsed;
    const horizonY = 330 - state.plane.pitch * 260;
    // Time of day: the sky warms from morning blue to sunset orange as the
    // plane covers the course, so later legs look and feel different.
    const phase = Math.max(0, Math.min(1, state.plane.z / (RUNWAY_Z + RUNWAY_LENGTH)));
    const sky = context.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, mix(PALETTE.skyTop, '#241a4d', phase));
    sky.addColorStop(0.55, mix(PALETTE.skyMid, '#c65a3c', phase));
    sky.addColorStop(0.85, mix(PALETTE.skyLow, '#ffb454', phase));
    sky.addColorStop(1, mix('#ffe0ae', '#ff9a3c', phase));
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, Math.max(0, horizonY));
    // Rainbow: once the plane is past the storm zone (leg 4), the storm has
    // passed — a wide arc in the sky, fading in as the finale begins.
    const rainbowStart = state.rings[LEG_RING_COUNT * 3].z;
    const rainbowT = Math.max(0, Math.min(1, (state.plane.z - rainbowStart) / 600));
    if (rainbowT > 0) {
      const rcx = 420;
      const rcy = horizonY + 30;
      const bands = ['#ff5a5a', '#ff9a3c', '#ffd94d', '#7ddc8a', '#5ea3d8', '#9a7ddc'];
      context.save();
      context.globalAlpha = 0.5 * rainbowT;
      for (let i = 0; i < bands.length; i += 1) {
        context.strokeStyle = bands[i];
        context.lineWidth = 9;
        context.beginPath();
        context.arc(rcx, rcy, 300 - i * 9, Math.PI, 0);
        context.stroke();
      }
      context.restore();
    }
    // Sun: glow, disc, slow-turning rays. It travels across the sky and
    // turns orange as the mission runs late.
    const sunX = 1050 - phase * 820;
    const sunY = 110 + phase * 80;
    const sunColor = mix('#fff3c4', '#ff9a3c', phase);
    context.save();
    context.translate(sunX, sunY);
    context.fillStyle = 'rgba(255, 243, 196, 0.16)';
    context.beginPath();
    context.arc(0, 0, 110, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = sunColor;
    context.globalAlpha = 0.5;
    context.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + t * 0.05;
      context.beginPath();
      context.moveTo(Math.cos(a) * 52, Math.sin(a) * 52);
      context.lineTo(Math.cos(a) * 66, Math.sin(a) * 66);
      context.stroke();
    }
    context.globalAlpha = 1;
    context.fillStyle = sunColor;
    context.beginPath();
    context.arc(0, 0, 42 + phase * 14, 0, Math.PI * 2);
    context.fill();
    context.restore();
    // Sea
    const sea = context.createLinearGradient(0, horizonY, 0, FIELD.height);
    sea.addColorStop(0, mix(PALETTE.sea, '#8a5570', phase * 0.6));
    sea.addColorStop(1, mix(PALETTE.seaDeep, '#4a2a52', phase * 0.6));
    context.fillStyle = sea;
    context.fillRect(0, horizonY, FIELD.width, FIELD.height - horizonY);
    // Sun glitter: a shimmering path on the water below the sun.
    for (let i = 0; i < 26; i += 1) {
      const y = horizonY + 24 + i * 15;
      const spread = 30 + i * 6;
      const wobble = Math.sin(t * 1.4 + i * 1.3) * 14;
      const w = 60 - i;
      context.fillStyle = `rgba(255, 233, 168, ${Math.max(0.05, 0.34 - i * 0.012)})`;
      context.fillRect(sunX - spread / 2 + wobble, y, Math.max(8, w), 2.5);
    }
    // Animated wave glints drifting with the wind.
    context.fillStyle = 'rgba(255,255,255,0.16)';
    for (let i = 0; i < 16; i += 1) {
      const y = horizonY + 26 + i * 24;
      const x = ((i * 173 + t * (18 + i * 2)) % 1200) - 40;
      context.fillRect(x, y, 90 - i * 3, 2);
    }
    // Hazy distant horizon band.
    context.fillStyle = 'rgba(207, 233, 247, 0.35)';
    context.fillRect(0, horizonY - 4, FIELD.width, 6);
  }

  function drawPalm(x, y, s) {
    context.strokeStyle = '#7a5230';
    context.lineWidth = Math.max(1.5, s * 0.12);
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + s * 0.08, y - s * 0.5, x + s * 0.18, y - s * 0.8);
    context.stroke();
    context.strokeStyle = PALETTE.palm;
    context.lineWidth = Math.max(1.5, s * 0.14);
    const tx = x + s * 0.18;
    const ty = y - s * 0.8;
    for (let i = -2; i <= 2; i += 1) {
      context.beginPath();
      context.moveTo(tx, ty);
      context.quadraticCurveTo(tx + i * s * 0.28, ty - s * 0.28, tx + i * s * 0.42, ty + s * 0.08);
      context.stroke();
    }
  }

  function drawIslands(state) {
    const plane = state.plane;
    const t = state.elapsed;
    const list = state.islands.slice().sort((a, b) => b.z - a.z);
    for (const island of list) {
      const dz = island.z - plane.z;
      if (dz < 20 || dz > 4200) continue;
      const p = project(state, island.x - plane.x, -plane.alt, dz);
      if (!p) continue;
      const w = island.size * p.s * 2.2;
      const h = w * 0.22 * island.hill + 6;
      if (w < 6) continue;
      // Foam ring where the island meets the sea.
      context.fillStyle = 'rgba(255,255,255,0.35)';
      context.beginPath();
      context.ellipse(p.x, p.y, w / 2 + 4, Math.max(3, h * 0.5), 0, 0, Math.PI * 2);
      context.fill();
      // Sand beach, green body, shaded hill.
      context.fillStyle = PALETTE.islandSand;
      context.beginPath();
      context.ellipse(p.x, p.y, w / 2, Math.max(3, h * 0.45), 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.island;
      context.beginPath();
      context.ellipse(p.x, p.y - h * 0.25, w / 2.6, Math.max(3, h * 0.55), 0, 0, Math.PI * 2);
      context.fill();
      if (island.volcano) {
        // Volcano cone with a slow smoke column.
        context.fillStyle = PALETTE.volcano;
        context.beginPath();
        context.moveTo(p.x - w * 0.2, p.y - h * 0.3);
        context.lineTo(p.x, p.y - h * 1.25);
        context.lineTo(p.x + w * 0.2, p.y - h * 0.3);
        context.closePath();
        context.fill();
        context.fillStyle = 'rgba(240,240,240,0.55)';
        for (let i = 0; i < 3; i += 1) {
          const rise = ((t * 14 + i * 16) % 48);
          context.beginPath();
          context.arc(p.x + Math.sin(t + i * 2) * 6, p.y - h * 1.25 - rise, 5 + i * 2.5, 0, Math.PI * 2);
          context.fill();
        }
      } else {
        context.fillStyle = PALETTE.islandHill;
        context.beginPath();
        context.ellipse(p.x - w * 0.12, p.y - h * 0.45, w / 5, Math.max(2, h * 0.5), 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = PALETTE.islandHillLight;
        context.beginPath();
        context.ellipse(p.x + w * 0.1, p.y - h * 0.5, w / 8, Math.max(2, h * 0.32), 0, 0, Math.PI * 2);
        context.fill();
      }
      // Palm trees along the beach.
      if (w > 70) {
        const count = Math.min(island.palms, 4);
        for (let i = 0; i < count; i += 1) {
          const px = p.x - w * 0.28 + (i * w * 0.56) / Math.max(1, count - 1);
          drawPalm(px, p.y - h * 0.1, Math.max(8, h * 0.5));
        }
      }
      // Lighthouse island: a red-white striped tower whose beam sweeps the
      // dusk as the mission runs late.
      if (island.lighthouse && w > 60) {
        const tx = p.x + w * 0.3;
        const ty = p.y - h * 0.4;
        const th = Math.max(18, h * 1.5);
        context.fillStyle = '#f4ead8';
        context.fillRect(tx - 4, ty - th, 8, th);
        context.fillStyle = '#d64541';
        context.fillRect(tx - 4, ty - th * 0.66, 8, th * 0.16);
        context.fillRect(tx - 4, ty - th * 0.33, 8, th * 0.16);
        context.fillStyle = '#ffd94d';
        context.beginPath();
        context.arc(tx, ty - th - 3, 4, 0, Math.PI * 2);
        context.fill();
        const phase = Math.max(0, Math.min(1, state.plane.z / (RUNWAY_Z + RUNWAY_LENGTH)));
        if (phase > 0.35) {
          const beam = t * 0.9;
          context.save();
          context.globalAlpha = 0.16 + phase * 0.14;
          context.fillStyle = '#fff3c4';
          context.beginPath();
          context.moveTo(tx, ty - th);
          context.lineTo(tx + Math.cos(beam) * 150, ty - th + Math.sin(beam) * 40);
          context.lineTo(tx + Math.cos(beam) * 150, ty - th + Math.sin(beam) * 40 + 16);
          context.closePath();
          context.fill();
          context.restore();
        }
      }
      // A tiny fishing village on the bigger islands.
      if (island.village && w > 150) {
        for (let i = 0; i < 3; i += 1) {
          const hx = p.x + w * 0.08 + i * w * 0.09;
          const hy = p.y - h * 0.42;
          context.fillStyle = PALETTE.house;
          context.fillRect(hx, hy, w * 0.05, h * 0.22);
          context.fillStyle = PALETTE.houseRoof;
          context.beginPath();
          context.moveTo(hx - 2, hy);
          context.lineTo(hx + w * 0.025, hy - h * 0.16);
          context.lineTo(hx + w * 0.05 + 2, hy);
          context.closePath();
          context.fill();
        }
      }
    }
  }

  function drawClouds(state) {
    const plane = state.plane;
    const t = state.elapsed;
    for (const cloud of state.clouds) {
      const dz = cloud.z - plane.z;
      if (dz < 20 || dz > 4200) continue;
      const bob = Math.sin(t * 0.5 + cloud.phase) * 18;
      const p = project(state, cloud.x - plane.x, cloud.y + bob - plane.alt, dz);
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

  function drawStorms(state) {
    const plane = state.plane;
    const t = state.elapsed;
    // Label only the nearest cell: the one the player must actually dodge.
    let nearest = null;
    let nearestDz = Infinity;
    for (const storm of state.storms) {
      const dz = storm.z - plane.z;
      if (dz >= 20 && dz < nearestDz) {
        nearestDz = dz;
        nearest = storm;
      }
    }
    for (const storm of state.storms) {
      const dz = storm.z - plane.z;
      if (dz < 20 || dz > 4200) continue;
      const p = project(state, storm.x - plane.x, storm.y - plane.alt, dz);
      if (!p) continue;
      // Cap the drawn size: a storm right beside the camera must not
      // swallow the whole screen as one dark blob.
      const r = Math.min(storm.r * p.s, 110);
      if (r < 4) continue;
      context.fillStyle = 'rgba(74,74,98,0.68)';
      context.beginPath();
      context.arc(p.x - r * 0.5, p.y, r * 0.6, 0, Math.PI * 2);
      context.arc(p.x + r * 0.4, p.y - r * 0.25, r * 0.7, 0, Math.PI * 2);
      context.arc(p.x + r * 0.95, p.y, r * 0.55, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(90,90,118,0.68)';
      context.beginPath();
      context.arc(p.x + r * 0.4, p.y - r * 0.25, r * 0.55, 0, Math.PI * 2);
      context.arc(p.x - r * 0.1, p.y - r * 0.4, r * 0.4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(51,51,74,0.72)';
      context.beginPath();
      context.arc(p.x, p.y + r * 0.3, r * 0.7, 0, Math.PI * 2);
      context.fill();
      // Lightning flicker deep inside the cell.
      if (Math.sin(t * 0.9 + storm.flash) > 0.965) {
        context.strokeStyle = 'rgba(255,244,160,0.95)';
        context.lineWidth = Math.max(2, r * 0.08);
        context.beginPath();
        context.moveTo(p.x, p.y + r * 0.2);
        context.lineTo(p.x - r * 0.2, p.y + r * 0.8);
        context.lineTo(p.x + r * 0.1, p.y + r * 1.2);
        context.lineTo(p.x - r * 0.15, p.y + r * 1.8);
        context.stroke();
      }
      if (storm === nearest && nearestDz < 1500) {
        text('BADAI', p.x, p.y - r - 12, 14, '#ffb454', 'center');
      }
    }
  }

  function drawBirds(state) {
    const plane = state.plane;
    const t = state.elapsed;
    context.strokeStyle = 'rgba(43,52,66,0.8)';
    context.lineWidth = 2;
    for (const bird of state.birds) {
      const dz = bird.z - plane.z;
      if (dz < 20 || dz > 3000) continue;
      const p = project(state, bird.x - plane.x, bird.y - plane.alt, dz);
      if (!p) continue;
      const r = bird.size * p.s;
      if (r < 1.5) continue;
      const flap = Math.sin(t * 6 + bird.phase) * r * 0.5;
      context.beginPath();
      context.moveTo(p.x - r, p.y - flap);
      context.quadraticCurveTo(p.x, p.y + r * 0.4, p.x + r, p.y - flap);
      context.stroke();
    }
  }

  /** 3D distance from the plane to the nearest storm cell, in metres. */
  function stormProximity(state) {
    const plane = state.plane;
    let best = Infinity;
    for (const storm of state.storms) {
      const dx = plane.x - storm.x;
      const dy = plane.alt - storm.y;
      const dz = plane.z - storm.z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < best) best = d;
    }
    return best;
  }

  /** Rain streaks: light near a storm cell, heavy inside one. */
  function drawRain(state) {
    const plane = state.plane;
    const t = state.elapsed;
    const nearest = stormProximity(state);
    const intensity = plane.inStorm ? 1 : Math.max(0, Math.min(1, 1 - (nearest - 150) / 900));
    if (intensity <= 0.02) return;
    const count = Math.round(46 * intensity);
    context.strokeStyle = `rgba(200, 220, 240, ${(0.34 * intensity).toFixed(2)})`;
    context.lineWidth = 1.5;
    for (let i = 0; i < count; i += 1) {
      const x = ((i * 137 + t * 620) % 1400) - 60;
      const y = ((i * 89 + t * 980) % 760) - 20;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x - 12, y + 30);
      context.stroke();
    }
  }

  /** Speedboats cruising the sea, with a white wake trailing behind. */
  function drawSpeedboats(state) {
    const plane = state.plane;
    const t = state.elapsed;
    for (const boat of state.speedboats) {
      const dz = boat.z - plane.z;
      if (dz < 20 || dz > 4200) continue;
      const p = project(state, boat.x - plane.x, -plane.alt, dz);
      if (!p) continue;
      const w = Math.max(4, 26 * p.s * 2.2);
      if (w < 4) continue;
      const wake = Math.sin(t * 2 + boat.phase) * 2;
      context.strokeStyle = 'rgba(255,255,255,0.5)';
      context.lineWidth = Math.max(1, w * 0.08);
      context.beginPath();
      context.moveTo(p.x - boat.dir * w * 0.5, p.y);
      context.lineTo(p.x - boat.dir * w * 2.2, p.y + wake);
      context.stroke();
      context.fillStyle = '#f4f6f8';
      context.beginPath();
      context.moveTo(p.x - w * 0.5, p.y);
      context.lineTo(p.x + w * 0.5, p.y);
      context.lineTo(p.x + w * 0.3, p.y + w * 0.3);
      context.lineTo(p.x - w * 0.3, p.y + w * 0.3);
      context.closePath();
      context.fill();
      context.fillStyle = '#d64541';
      context.fillRect(p.x - w * 0.12, p.y - w * 0.28, w * 0.24, w * 0.28);
    }
  }

  /** The stranded fishing boat: SOS smoke until the supply drop, then a green flag. */
  function drawBoat(state) {
    const plane = state.plane;
    const boat = state.boat;
    const dz = boat.z - plane.z;
    if (dz < 20 || dz > 4200) return;
    const p = project(state, boat.x - plane.x, -plane.alt, dz);
    if (!p) return;
    const w = Math.max(10, 44 * p.s * 2.2);
    const h = w * 0.28;
    // Drop-zone ring on the water.
    context.strokeStyle = boat.dropped ? 'rgba(125,220,138,0.7)' : 'rgba(255,217,77,0.55)';
    context.lineWidth = 2;
    context.beginPath();
    context.ellipse(p.x, p.y, w * 2.6, Math.max(3, h * 0.5), 0, 0, Math.PI * 2);
    context.stroke();
    // Hull, cabin, mast.
    context.fillStyle = '#7a4a26';
    context.beginPath();
    context.moveTo(p.x - w / 2, p.y - h * 0.4);
    context.lineTo(p.x + w / 2, p.y - h * 0.4);
    context.lineTo(p.x + w * 0.32, p.y + h * 0.4);
    context.lineTo(p.x - w * 0.32, p.y + h * 0.4);
    context.closePath();
    context.fill();
    context.fillStyle = '#f4ead8';
    context.fillRect(p.x - w * 0.16, p.y - h * 1.1, w * 0.32, h * 0.7);
    context.strokeStyle = '#5a3a20';
    context.lineWidth = Math.max(1.5, w * 0.03);
    context.beginPath();
    context.moveTo(p.x, p.y - h * 1.1);
    context.lineTo(p.x, p.y - h * 2.4);
    context.stroke();
    // Flag: red until rescued, green after.
    context.fillStyle = boat.dropped ? '#7ddc8a' : '#ff5a5a';
    context.beginPath();
    context.moveTo(p.x, p.y - h * 2.4);
    context.lineTo(p.x + w * 0.3, p.y - h * 2.1);
    context.lineTo(p.x, p.y - h * 1.8);
    context.closePath();
    context.fill();
    const t = state.elapsed;
    if (!boat.dropped) {
      // SOS smoke column, tall enough to read from far away: the signal is
      // the point, so it rises well above the hull.
      context.fillStyle = 'rgba(220,220,220,0.6)';
      for (let i = 0; i < 4; i += 1) {
        const rise = ((t * 16 + i * 26) % 110);
        context.beginPath();
        context.arc(p.x + Math.sin(t + i * 2) * 6, p.y - h * 2.4 - rise, 5 + i * 2.5, 0, Math.PI * 2);
        context.fill();
      }
      if (dz < 1600) text('SOS — DROP SUPPLY', p.x, p.y - h * 2.4 - 118, 14, '#ffb454', 'center');
    } else if (dz < 1600) {
      text('TERSELAMATKAN ✓', p.x, p.y - h * 2.4 - 118, 14, '#7ddc8a', 'center');
    }
  }

  /** Parachute crates falling after a supply drop. */
  function drawSupplies(state) {
    const plane = state.plane;
    for (const crate of state.supplies) {
      const dz = crate.z - plane.z;
      if (dz < 12 || dz > 3000) continue;
      const q = project(state, crate.x - plane.x, crate.y - plane.alt, dz);
      if (!q) continue;
      const r = Math.max(3, 26 * q.s);
      // Parachute canopy.
      context.fillStyle = 'rgba(255,255,255,0.9)';
      context.beginPath();
      context.arc(q.x, q.y - r * 1.6, r, Math.PI, 0);
      context.closePath();
      context.fill();
      context.strokeStyle = 'rgba(255,255,255,0.7)';
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(q.x - r, q.y - r * 1.6);
      context.lineTo(q.x, q.y - r * 0.4);
      context.lineTo(q.x + r, q.y - r * 1.6);
      context.stroke();
      // Crate.
      context.fillStyle = '#a8763e';
      context.fillRect(q.x - r * 0.5, q.y - r * 0.4, r, r * 0.8);
      context.fillStyle = '#7ddc8a';
      context.fillRect(q.x - r * 0.5, q.y - r * 0.1, r, r * 0.2);
    }
  }

  function drawRunway(state) {
    const plane = state.plane;
    const near = project(state, -RUNWAY_HALF_WIDTH - plane.x, -plane.alt, RUNWAY_Z - plane.z);
    const far = project(state, -RUNWAY_HALF_WIDTH - plane.x, -plane.alt, RUNWAY_Z + RUNWAY_LENGTH - plane.z);
    if (!near || !far) return;
    const corners = [
      near,
      project(state, RUNWAY_HALF_WIDTH - plane.x, -plane.alt, RUNWAY_Z - plane.z),
      project(state, RUNWAY_HALF_WIDTH - plane.x, -plane.alt, RUNWAY_Z + RUNWAY_LENGTH - plane.z),
      far,
    ];
    if (corners.some((c) => c === null)) return;
    // Approach lights leading to the threshold.
    context.fillStyle = '#ffffff';
    for (let d = 300; d >= 60; d -= 60) {
      const light = project(state, -plane.x, -plane.alt, RUNWAY_Z - d - plane.z);
      if (light) {
        context.beginPath();
        context.arc(light.x, light.y, 3, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.fillStyle = PALETTE.runway;
    context.beginPath();
    context.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < 4; i += 1) context.lineTo(corners[i].x, corners[i].y);
    context.closePath();
    context.fill();
    // Centreline dashes and touchdown zone bars.
    context.strokeStyle = PALETTE.runwayLine;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo((corners[0].x + corners[1].x) / 2, (corners[0].y + corners[1].y) / 2);
    context.lineTo((corners[2].x + corners[3].x) / 2, (corners[2].y + corners[3].y) / 2);
    context.stroke();
    context.fillStyle = PALETTE.runwayLine;
    const midY = (corners[0].y + corners[2].y) / 2;
    const midW = (corners[1].x - corners[0].x + corners[3].x - corners[2].x) / 4;
    context.fillRect(corners[0].x + midW * 0.3, midY - 8, midW * 0.7, 5);
    context.fillRect(corners[1].x - midW, midY - 8, midW * 0.7, 5);
    context.fillRect(corners[0].x, corners[0].y - 4, corners[1].x - corners[0].x, 4);
    // Runway number 27 at the near end, when big enough on screen.
    if (corners[1].x - corners[0].x > 90) {
      text('27', (corners[0].x + corners[1].x) / 2, corners[0].y + 34, 22, PALETTE.runwayLine, 'center');
    }
    // PAPI lights: white when high on approach, red when low.
    const papi = project(state, -RUNWAY_HALF_WIDTH - 30 - plane.x, -plane.alt, RUNWAY_Z + 60 - plane.z);
    if (papi) {
      for (let i = 0; i < 4; i += 1) {
        context.fillStyle = plane.alt > 150 || i < 2 ? '#ffffff' : '#ff5a5a';
        context.beginPath();
        context.arc(papi.x + i * 12, papi.y, 4, 0, Math.PI * 2);
        context.fill();
      }
    }
    // Windsock beside the threshold, leaning with the wind.
    const sock = project(state, RUNWAY_HALF_WIDTH + 40 - plane.x, -plane.alt, RUNWAY_Z + 20 - plane.z);
    if (sock) {
      context.strokeStyle = '#dddddd';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(sock.x, sock.y);
      context.lineTo(sock.x, sock.y - 26);
      context.stroke();
      context.strokeStyle = '#ff7a29';
      context.lineWidth = 5;
      const lean = Math.max(-1, Math.min(1, state.wind / 16));
      context.beginPath();
      context.moveTo(sock.x, sock.y - 26);
      context.lineTo(sock.x + lean * 18, sock.y - 20);
      context.stroke();
    }
    // Control tower and hangars past the far end.
    const tower = project(state, RUNWAY_HALF_WIDTH + 90 - plane.x, -plane.alt, RUNWAY_Z + RUNWAY_LENGTH + 60 - plane.z);
    if (tower) {
      context.fillStyle = '#8a94a6';
      context.fillRect(tower.x - 8, tower.y - 34, 16, 34);
      context.fillStyle = '#5ea3d8';
      context.fillRect(tower.x - 12, tower.y - 44, 24, 10);
      context.fillStyle = '#6b7686';
      context.fillRect(tower.x + 22, tower.y - 16, 34, 16);
      context.fillRect(tower.x - 56, tower.y - 16, 34, 16);
    }
  }

  function drawRings(state, screen) {
    const plane = state.plane;
    const t = state.elapsed;
    const all = state.rings.concat(state.bonusRings).slice().sort((a, b) => b.z - a.z);
    for (const ring of all) {
      const dz = ring.z - plane.z;
      if (dz < 15 || dz > 3600) continue;
      const p = project(state, ring.x - plane.x, ring.alt - plane.alt, dz);
      if (!p) continue;
      const pulse = 1 + 0.05 * Math.sin(t * 3 + ring.z * 0.01);
      const r = ring.r * p.s * pulse;
      if (r < 3) continue;
      const isNext = state.rings[state.nextRing] === ring;
      const base = ring.bonus ? PALETTE.bonusRing : PALETTE.ring;
      const color = ring.passed ? PALETTE.good : isNext ? PALETTE.ringNext : base;
      // Glow halo, then the ring itself.
      context.strokeStyle = ring.passed ? 'rgba(125,220,138,0.25)' : `${color}44`;
      context.lineWidth = Math.max(4, r * 0.3);
      context.beginPath();
      context.arc(p.x, p.y, r, 0, Math.PI * 2);
      context.stroke();
      context.lineWidth = Math.max(2, r * 0.12);
      context.strokeStyle = ring.passed ? PALETTE.good : isNext ? PALETTE.ringNext : 'rgba(242,201,76,0.6)';
      context.beginPath();
      context.arc(p.x, p.y, r, 0, Math.PI * 2);
      context.stroke();
      // Orbiting sparkles on the next ring. Labels stay off the title
      // backdrop so the cover stays clean.
      if (screen !== SCREEN_TITLE && isNext && r <= 180) {
        context.fillStyle = '#ffffff';
        for (let i = 0; i < 3; i += 1) {
          const a = t * 2 + (i * Math.PI * 2) / 3;
          context.beginPath();
          context.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 3, 0, Math.PI * 2);
          context.fill();
        }
        text(ring.bonus ? 'BONUS' : 'NEXT', p.x, p.y - r - 24, 15, PALETTE.ringNext, 'center');
      } else if (screen !== SCREEN_TITLE && ring.bonus && !ring.passed && r <= 180) {
        text('BONUS', p.x, p.y - r - 12, 13, PALETTE.bonusRing, 'center');
      }
    }
  }

  /** Fading dots for bursts (ring passes, crashes, landing). */
  function drawParticles(state) {
    const plane = state.plane;
    for (const p of state.particles) {
      const dz = p.z - plane.z;
      if (dz < 12 || dz > 3000) continue;
      const q = project(state, p.x - plane.x, p.y - plane.alt, dz);
      if (!q) continue;
      const alpha = Math.max(0, 1 - p.age / p.life);
      context.fillStyle = p.color;
      context.globalAlpha = alpha;
      context.beginPath();
      context.arc(q.x, q.y, Math.max(1.5, p.size * q.s * 0.6), 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  /** The plane's soft shadow on the sea just below it, shrinking as it climbs. */
  function drawPlaneShadow(state) {
    const plane = state.plane;
    const lift = Math.max(0, 1 - plane.alt / PLANE.maxAlt);
    const rx = 26 + lift * 70;
    context.fillStyle = `rgba(11,16,32,${(0.05 + lift * 0.2).toFixed(2)})`;
    context.beginPath();
    context.ellipse(FIELD.width / 2 + plane.roll * 40, 598, rx, 8 + lift * 6, 0, 0, Math.PI * 2);
    context.fill();
  }

  /** Contrail ribbon streaming from the tail toward the viewer. */
  function drawContrail(state) {
    const plane = state.plane;
    const trail = state.trail;
    for (let i = 0; i < trail.length; i += 1) {
      const point = trail[i];
      // Newest point (end of the array) sits at the tail; older points stream down.
      const ageFrac = 1 - i / trail.length;
      const y = 556 + ageFrac * 150;
      const x = FIELD.width / 2 + (point.x - plane.x) * (1.5 + ageFrac * 7);
      const alpha = (1 - ageFrac) * 0.32;
      const radius = 2 + ageFrac * 9;
      context.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawPlane(state) {
    const plane = state.plane;
    const t = state.elapsed;
    const cx = FIELD.width / 2;
    const cy = 520;
    context.save();
    context.translate(cx, cy);
    context.rotate(plane.roll);
    if (plane.invulnerable === 0 || Math.floor(plane.invulnerable * 10) % 2 === 1) {
      // Boost flame flickering behind the tail.
      if (plane.boosting) {
        const flick = 0.7 + Math.sin(t * 40) * 0.3;
        context.fillStyle = `rgba(255, ${Math.round(140 + 60 * flick)}, 40, 0.85)`;
        context.beginPath();
        context.ellipse(0, 34, 12 * flick, 22 * flick, 0, 0, Math.PI * 2);
        context.fill();
      }
      // Wings (seen from behind / chase view), with tip lights.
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
      context.fillStyle = '#ff5a5a';
      context.beginPath();
      context.arc(-150, 26, 4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#7ddc8a';
      context.beginPath();
      context.arc(150, 26, 4, 0, Math.PI * 2);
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
      // Red stripe
      context.fillStyle = PALETTE.planeRed;
      context.fillRect(-30, -6, 60, 7);
      // Spinning propeller blur at the nose.
      context.save();
      context.translate(0, -62);
      context.rotate(plane.propAngle);
      context.fillStyle = 'rgba(43,52,66,0.3)';
      context.beginPath();
      context.ellipse(0, 0, 30, 4, 0, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.ellipse(0, 0, 4, 30, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
      context.fillStyle = PALETTE.planeDark;
      context.beginPath();
      context.arc(0, -62, 5, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
    // Speed lines at high throttle, streaming past the edges.
    if (plane.throttle > 0.85) {
      const strength = (plane.throttle - 0.85) / 0.15;
      context.strokeStyle = `rgba(255,255,255,${(0.25 * strength).toFixed(2)})`;
      context.lineWidth = 2;
      for (let i = 0; i < 10; i += 1) {
        const y = ((i * 97 + t * 900) % 640) + 20;
        const len = 40 + (i % 3) * 30;
        context.beginPath();
        context.moveTo(20 + (i % 2) * 8, y);
        context.lineTo(20 + (i % 2) * 8 + len, y);
        context.stroke();
        context.beginPath();
        context.moveTo(FIELD.width - 20 - (i % 2) * 8, y + 30);
        context.lineTo(FIELD.width - 20 - (i % 2) * 8 - len, y + 30);
        context.stroke();
      }
    }
  }

  function drawProgressBar(state) {
    const total = RUNWAY_Z + RUNWAY_LENGTH;
    const x0 = 430;
    const x1 = 850;
    const y = 84;
    context.fillStyle = 'rgba(11,16,32,0.55)';
    context.fillRect(x0 - 6, y - 5, x1 - x0 + 12, 14);
    context.fillStyle = 'rgba(255,255,255,0.25)';
    context.fillRect(x0, y, x1 - x0, 4);
    context.fillStyle = PALETTE.good;
    context.fillRect(x0, y, (x1 - x0) * Math.min(1, state.plane.z / total), 4);
    // Ring ticks.
    context.fillStyle = PALETTE.ringNext;
    for (const ring of state.rings) {
      const rx = x0 + (x1 - x0) * (ring.z / total);
      context.fillRect(rx - 1, y - 3, 2, 10);
    }
    // Leg boundaries.
    context.fillStyle = '#ffffff';
    for (let l = 1; l < LEGS.length; l += 1) {
      const bx = x0 + (x1 - x0) * (state.rings[l * LEG_RING_COUNT].z / total);
      context.fillRect(bx - 1, y - 6, 2, 16);
    }
    context.fillStyle = '#ffffff';
    const px = x0 + (x1 - x0) * Math.min(1, state.plane.z / total);
    context.beginPath();
    context.arc(px, y + 2, 5, 0, Math.PI * 2);
    context.fill();
    // Chequered finish flag at the end of the bar.
    context.fillStyle = '#222222';
    context.fillRect(x1 + 8, y - 6, 2, 18);
    context.fillStyle = '#ffffff';
    context.fillRect(x1 + 10, y - 6, 14, 6);
    context.fillRect(x1 + 17, y, 7, 6);
    context.fillStyle = '#222222';
    context.fillRect(x1 + 17, y - 6, 7, 6);
    context.fillRect(x1 + 10, y, 7, 6);
  }

  /** Arrow at the screen edge toward the next ring when it is off-screen. */
  function drawNextRingArrow(state) {
    const next = state.rings[state.nextRing];
    if (!next) return;
    const p = project(state, next.x - state.plane.x, next.alt - state.plane.alt, next.z - state.plane.z);
    if (!p || (p.x > 60 && p.x < FIELD.width - 60 && p.y > 60 && p.y < 560)) return;
    const cx = FIELD.width / 2;
    const cy = 330;
    const dx = p.x - cx;
    const dy = p.y - cy;
    const angle = Math.atan2(dy, dx);
    const ex = cx + Math.cos(angle) * 300;
    const ey = cy + Math.sin(angle) * 190;
    context.save();
    context.translate(ex, ey);
    context.rotate(angle);
    context.fillStyle = PALETTE.ringNext;
    context.beginPath();
    context.moveTo(18, 0);
    context.lineTo(-10, -12);
    context.lineTo(-10, 12);
    context.closePath();
    context.fill();
    context.restore();
    const dist = Math.max(0, Math.round(next.z - state.plane.z));
    const dAlt = Math.round(next.alt - state.plane.alt);
    const arrow = dAlt > 20 ? '▲' : dAlt < -20 ? '▼' : '●';
    text(`RING ${dist} m  ${arrow} ${Math.abs(dAlt)} m`, ex, ey + 30, 16, PALETTE.ringNext, 'center');
  }

  /** Arrow toward the stranded boat while it is the next objective (leg 3). */
  function drawBoatArrow(state) {
    const boat = state.boat;
    if (boat.judged || state.leg < 2) return;
    const dz = boat.z - state.plane.z;
    if (dz < 0 || dz > 2200) return;
    const p = project(state, boat.x - state.plane.x, -state.plane.alt, dz);
    if (!p) return;
    if (p.x > 60 && p.x < FIELD.width - 60 && p.y > 60 && p.y < 560) {
      text('▼ DROP SUPPLY', p.x, p.y - 40, 15, '#7ddc8a', 'center');
      return;
    }
    const cx = FIELD.width / 2;
    const cy = 330;
    const angle = Math.atan2(p.y - cy, p.x - cx);
    const ex = cx + Math.cos(angle) * 300;
    const ey = cy + Math.sin(angle) * 190;
    context.save();
    context.translate(ex, ey);
    context.rotate(angle);
    context.fillStyle = '#7ddc8a';
    context.beginPath();
    context.moveTo(18, 0);
    context.lineTo(-10, -12);
    context.lineTo(-10, 12);
    context.closePath();
    context.fill();
    context.restore();
    text('SUPPLY', ex, ey + 30, 15, '#7ddc8a', 'center');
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
    // Fuel bar under the throttle bar.
    text('FUEL', 800, y0 + 88, 20, plane.fuel <= FUEL.lowWarn ? PALETTE.danger : PALETTE.muted, 'left');
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(860, y0 + 70, 150, 16);
    context.fillStyle = plane.fuel <= FUEL.lowWarn ? PALETTE.danger : plane.fuel < 50 ? PALETTE.warn : PALETTE.good;
    context.fillRect(860, y0 + 70, 150 * (plane.fuel / FUEL.max), 16);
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
    // Top-left: score + rings + fuel. Top-centre: next ring + progress.
    // Top-right: ALT/SPD/HDG + wind.
    context.fillStyle = 'rgba(11,16,32,0.55)';
    context.fillRect(16, 14, 250, 92);
    context.fillRect(FIELD.width - 266, 14, 250, 92);
    text(scoreLabel(state.score), 30, 42, 26, PALETTE.text, 'left');
    text(`RING ${state.ringsPassed}/${RING_COUNT}`, 30, 68, 18, PALETTE.ringNext, 'left');
    const fuelColor = plane.fuel <= FUEL.lowWarn ? PALETTE.danger : PALETTE.text;
    text(`FUEL ${Math.round(plane.fuel)}%`, 30, 90, 18, fuelColor, 'left');
    if (plane.combo > 1) {
      text(`COMBO x${plane.combo}`, 190, 68, 18, PALETTE.warn, 'left');
    }
    text(altLabel(Math.round(plane.alt)) + ' m', FIELD.width - 30, 42, 26, PALETTE.text, 'right');
    text(`${spdLabel(plane.speed)} kt  ·  HDG ${String(Math.round(plane.heading) % 360).padStart(3, '0')}°`, FIELD.width - 30, 68, 18, PALETTE.text, 'right');
    const windDir = state.wind >= 0 ? '→' : '←';
    text(`ANGIN ${windDir} ${Math.abs(Math.round(state.wind * 1.944))} kt`, FIELD.width - 30, 90, 18, PALETTE.muted, 'right');
    // Next-ring distance / runway callout.
    const next = state.rings[state.nextRing];
    if (next) {
      const dist = Math.max(0, Math.round(next.z - plane.z));
      text(`NEXT RING ${dist} m`, FIELD.width / 2, 42, 22, PALETTE.ringNext, 'center');
    } else if (!state.won) {
      const dist = Math.max(0, Math.round(RUNWAY_Z - plane.z));
      text(dist > 0 ? `RUNWAY ${dist} m — TURUN UNTUK MENDARAT` : 'RUNWAY AHEAD — DESCEND TO LAND', FIELD.width / 2, 42, 22, PALETTE.good, 'center');
    }
    // Mission leg.
    text(`LEG ${state.leg + 1}/${LEGS.length} · ${LEGS[state.leg].name}`, FIELD.width / 2, 108, 17, PALETTE.muted, 'center');
    drawProgressBar(state);
    drawNextRingArrow(state);
    drawBoatArrow(state);
    // Supply-drop callout when the boat is close ahead.
    const boatDz = state.boat.z - plane.z;
    const boatCallout = !state.boat.judged && state.leg >= 2 && boatDz > 0 && boatDz < 900;
    if (boatCallout) {
      text('▼ DROP SUPPLY — TERBANG RENDAH DI ATAS PERAHU!', FIELD.width / 2, 134, 20, '#7ddc8a', 'center');
    }
    // Low-fuel and storm warnings.
    const warnY = boatCallout ? 160 : 134;
    if (plane.fuel <= FUEL.lowWarn && state.lives > 0) {
      const blink = Math.floor(state.elapsed * 3) % 2 === 0;
      if (blink) text('BAHAN BAKAR MENIPIS — LEWATI RING UNTUK ISI ULANG', FIELD.width / 2, warnY, 20, PALETTE.danger, 'center');
    }
    if (plane.inStorm) {
      text('TURBULENSI — KELUAR DARI AWAN BADAI!', FIELD.width / 2, warnY + 26, 20, PALETTE.warn, 'center');
    }
    // Nearest storm closing in: an early warning before the turbulence hits.
    const nearestStorm = stormProximity(state);
    if (!plane.inStorm && nearestStorm < 600 && state.lives > 0) {
      text(`BADAI DEKAT ${Math.round(nearestStorm)} m — SIAP-SIAP!`, FIELD.width / 2, warnY + 52, 20, PALETTE.warn, 'center');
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
    'Empat leg misi: Ring Run, Slalom Pulau, Badai & Rescue, Finale.',
    'Selamatkan nelayan — drop suplai terbang rendah di atas perahu.',
    'Lewati 16 ring emas, buru 2 ring bonus, hindari badai bergerak,',
    'hemat bahan bakar — hujan di badai, pelangi setelahnya, lalu mendarat.',
    '← → / A D belok · ↑ ↓ / W S naik-turun · Shift gas · P jeda · M suara',
    '',
  ];
  const PAUSED_LINES = [
    'Pesawatmu menunggu di langit.',
    '← → / A D belok · ↑ ↓ / W S naik-turun · Shift gas',
    'P / Esc lanjut · M suara · Space mulai ulang',
  ];
  const OVER_LINES = ['', '', '', '', '', ''];

  /** Paint one frame: sky, sea, islands, runway, rings, plane, HUD or a panel. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    // Crash shake.
    const shake = state.plane.shake;
    const sx = shake > 0 ? (Math.random() - 0.5) * shake * 16 : 0;
    const sy = shake > 0 ? (Math.random() - 0.5) * shake * 12 : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + sx * view.scale, view.y + sy * view.scale);
    drawSkySea(state);
    drawIslands(state);
    drawSpeedboats(state);
    drawRunway(state);
    drawContrail(state);
    drawClouds(state);
    // Storms are gameplay obstacles: the title backdrop flies without them
    // so the cover stays clean.
    if (screen !== SCREEN_TITLE) drawStorms(state);
    if (screen !== SCREEN_TITLE) drawRain(state);
    drawBirds(state);
    drawBoat(state);
    drawSupplies(state);
    drawRings(state, screen);
    drawParticles(state);
    drawPlaneShadow(state);
    drawPlane(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = bestLabel(best);
      // Lift the panel so the whole plane stays visible below it on the cover.
      drawPanel('LANGIT NUSANTARA', TITLE_LINES, 'Tekan Space atau klik untuk terbang', -120);
      return;
    }
    drawHud(state);
    // Leg / supply banner, fading out on its own timer.
    if (state.banner) {
      const b = state.banner;
      context.globalAlpha = Math.min(1, b.t);
      text(b.title, FIELD.width / 2, 250, 42, b.color, 'center');
      text(b.sub, FIELD.width / 2, 284, 20, PALETTE.text, 'center');
      context.globalAlpha = 1;
    }
    if (screen === SCREEN_PAUSED) drawPanel('Jeda', PAUSED_LINES, 'Tekan P untuk lanjut');
    else if (screen === SCREEN_OVER) {
      const title = state.won ? 'Misi Selesai!' : 'Penerbangan Berakhir';
      const supplyText = state.supplyState === 'done' ? 'berhasil +300'
        : state.supplyState === 'missed' ? 'terlewat' : 'belum sempat';
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      OVER_LINES[2] = state.won
        ? `Ring ${state.ringsPassed}/${RING_COUNT} · Bonus ${state.bonusPassed}/2 · Leg ${state.legPerfect}/${LEGS.length - 1} sempurna`
        : `Ring dilewati: ${state.ringsPassed}/${RING_COUNT} · Bonus ${state.bonusPassed}/2 — coba lagi!`;
      OVER_LINES[3] = state.won
        ? `Leg +${state.legBonus} · Supply +${state.supplyBonus} · Mendarat +${SCORE_LAND}`
        : `Leg ${state.leg + 1}/${LEGS.length} · Supply ${supplyText} · Sisa waktu ${Math.ceil(state.timeLeft)} dtk`;
      OVER_LINES[4] = state.won
        ? `Bahan bakar +${state.fuelBonus} · Waktu +${state.timeScoreBonus} · Kombo maks x${state.maxCombo}`
        : `Bahan bakar ${Math.round(state.plane.fuel)}% · Kombo maks x${state.maxCombo} — jangan menyerah!`;
      // Extra bonuses, only when one was earned.
      const extras = [];
      if (state.won && state.perfectLandBonus > 0) extras.push(`Pendaratan Sempurna +${state.perfectLandBonus}`);
      if (state.won && state.bonusHunterBonus > 0) extras.push(`Pemburu Bonus +${state.bonusHunterBonus}`);
      OVER_LINES[5] = extras.length ? extras.join(' · ') : '';
      drawPanel(title, OVER_LINES, 'Tekan Space atau klik untuk terbang lagi');
    }
    // Red flash vignette right after a crash.
    if (state.plane.flash > 0) {
      context.fillStyle = `rgba(255, 60, 60, ${(state.plane.flash * 0.3).toFixed(2)})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
