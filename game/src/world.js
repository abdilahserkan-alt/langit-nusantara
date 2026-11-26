// The game's rules and state, with no drawing and no browser in it.
// The plane flies forward (+z) over a sea with seeded islands and clouds,
// through 8 golden rings, then lands on the runway. step() advances one
// fixed step and returns what happened as bit flags.
import {
  LIVES, PLANE, RING_COUNT, RING_FIRST_Z, RING_RADIUS, RING_SPACING,
  RUNWAY_HALF_WIDTH, RUNWAY_LENGTH, RUNWAY_Z, SCORE_LAND, SCORE_RING, TIME_LIMIT,
} from './config.js';

export const EVENT_RING = 1;
export const EVENT_HIT = 2;
export const EVENT_WIN = 4;
export const EVENT_OVER = 8;

export function createWorld(random) {
  const plane = {
    x: 0, alt: PLANE.startAlt, z: 0, heading: 0, roll: 0, pitch: 0,
    speed: 175, throttle: 0.65, vx: 0, vy: 0, invulnerable: 0,
  };
  const rings = [];
  // Ring altitudes walk smoothly from one ring to the next (at most ~150 m
  // between neighbours) and trend downward toward the runway, so the next
  // ring stays in view and reachable, and the final rings set up a landing
  // approach instead of leaving the plane too high to descend in time.
  let ringAlt = 350 + random() * 800;
  for (let i = 0; i < RING_COUNT; i += 1) {
    rings.push({
      x: (random() - 0.5) * 320,
      alt: ringAlt,
      z: RING_FIRST_Z + i * RING_SPACING,
      r: RING_RADIUS,
      passed: false,
      missed: false,
    });
    ringAlt = Math.max(300, Math.min(1150, ringAlt + (random() - 0.5) * 300 - 80));
  }
  const islands = [];
  for (let i = 0; i < 26; i += 1) {
    islands.push({
      x: (random() - 0.5) * 1600,
      z: 250 + random() * (RUNWAY_Z + 900),
      size: 90 + random() * 260,
      hill: 0.4 + random() * 0.8,
    });
  }
  const clouds = [];
  for (let i = 0; i < 30; i += 1) {
    clouds.push({
      x: (random() - 0.5) * 1400,
      y: 900 + random() * 900, // height above sea, metres
      z: 200 + random() * (RUNWAY_Z + 800),
      size: 60 + random() * 160,
    });
  }
  const state = {
    plane, rings, islands, clouds,
    score: 0, lives: LIVES, level: 1, elapsed: 0,
    ringsPassed: 0, won: false, timeLeft: TIME_LIMIT,
    nextRing: 0,
  };

  function reset() {
    plane.x = 0;
    plane.alt = PLANE.startAlt;
    plane.z = 0;
    plane.heading = 0;
    plane.roll = 0;
    plane.pitch = 0;
    plane.speed = 175;
    plane.throttle = 0.65;
    plane.vx = 0;
    plane.vy = 0;
    plane.invulnerable = 0;
    for (const ring of rings) {
      ring.passed = false;
      ring.missed = false;
    }
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.elapsed = 0;
    state.ringsPassed = 0;
    state.won = false;
    state.timeLeft = TIME_LIMIT;
    state.nextRing = 0;
  }

  function crash(events) {
    if (plane.invulnerable > 0) return events;
    state.lives -= 1;
    plane.invulnerable = PLANE.invulnerable;
    plane.alt = PLANE.startAlt;
    plane.x = 0;
    plane.vx = 0;
    plane.vy = 0;
    events |= EVENT_HIT;
    if (state.lives === 0) events |= EVENT_OVER;
    return events;
  }

  /**
   * One fixed step. controls: {steer -1..1, pitch -1..1 (up positive),
   * boost boolean}. With `harmless` set (the title screen's backdrop) the
   * plane flies on its own and nothing scores or crashes.
   */
  function step(dt, controls, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.timeLeft = Math.max(0, TIME_LIMIT - state.elapsed);
    state.level = 1 + state.ringsPassed;

    const steer = harmless ? Math.sin(state.elapsed * 0.25) * 0.4 : controls.steer;
    const pitchIn = harmless ? Math.sin(state.elapsed * 0.18) * 0.25 : controls.pitch;
    if (!harmless && controls.boost) plane.throttle = Math.min(1, plane.throttle + dt * 0.5);
    else plane.throttle = Math.max(0.6, plane.throttle - dt * 0.08);

    // Arcade flight: steer sets lateral velocity, pitch sets vertical velocity.
    const targetVx = steer * PLANE.lateralSpeed;
    const targetVy = pitchIn * PLANE.climbSpeed;
    plane.vx += (targetVx - plane.vx) * Math.min(1, dt * 4);
    plane.vy += (targetVy - plane.vy) * Math.min(1, dt * 4);
    plane.x = Math.max(-520, Math.min(520, plane.x + plane.vx * dt));
    plane.alt += plane.vy * dt;
    plane.roll = plane.vx / PLANE.lateralSpeed * 0.55;
    plane.pitch = plane.vy / PLANE.climbSpeed * 0.3;
    plane.heading = ((plane.vx * 0.35) % 360 + 360) % 360;
    const speedMps = PLANE.baseSpeed + plane.throttle * PLANE.speedPerThrottle;
    plane.speed = Math.round(speedMps * 1.944); // knots, for the HUD
    plane.z += speedMps * dt;
    if (plane.invulnerable > 0) plane.invulnerable = Math.max(0, plane.invulnerable - dt);

    // Rings: judged as the plane crosses each ring's z.
    for (let i = state.nextRing; i < rings.length; i += 1) {
      const ring = rings[i];
      if (plane.z < ring.z) break;
      state.nextRing = i + 1;
      if (harmless) continue;
      const dx = plane.x - ring.x;
      const dy = plane.alt - ring.alt;
      if (Math.hypot(dx, dy) < ring.r) {
        ring.passed = true;
        state.ringsPassed += 1;
        state.score += SCORE_RING;
        events |= EVENT_RING;
      } else {
        ring.missed = true;
      }
    }

    if (!harmless) {
      const overRunway = plane.z >= RUNWAY_Z && plane.z <= RUNWAY_Z + RUNWAY_LENGTH;
      if (overRunway && plane.alt < 150 && Math.abs(plane.x) < RUNWAY_HALF_WIDTH) {
        state.won = true;
        state.score += SCORE_LAND;
        events |= EVENT_WIN | EVENT_OVER;
        return events;
      }
      if (plane.alt <= PLANE.minAlt) {
        events = crash(events);
        if (events & EVENT_OVER) return events;
      }
      if (plane.z > RUNWAY_Z + RUNWAY_LENGTH + 300 || state.timeLeft <= 0) {
        events |= EVENT_OVER;
        return events;
      }
    } else if (plane.alt <= PLANE.minAlt + 40) {
      plane.alt = PLANE.minAlt + 40;
    }
    if (plane.alt > PLANE.maxAlt) plane.alt = PLANE.maxAlt;
    return events;
  }

  reset();
  return { state, reset, step };
}
