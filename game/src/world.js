// The game's rules and state, with no drawing and no browser in it.
// The plane flies forward (+z) over a sea with seeded islands, clouds and
// storm cells, through 12 golden rings (plus 2 hidden bonus rings) in three
// mission legs — Ring Run, Slalom Pulau, Badai & Rescue (a low supply drop
// over a stranded fishing boat) — then lands on the runway. step() advances
// one fixed step and returns what happened as bit flags.
import {
  BOAT, BONUS_RING_COUNT, BONUS_RING_RADIUS, COMBO_MAX, FUEL, LEGS,
  LEG_RING_COUNT, LEG_SPACING, LIVES, PLANE, RING_COUNT, RING_FIRST_Z,
  RING_RADIUS, RUNWAY_HALF_WIDTH, RUNWAY_LENGTH, RUNWAY_Z, SCORE_BONUS_HUNTER,
  SCORE_BONUS_RING, SCORE_FUEL_PER_UNIT, SCORE_LAND, SCORE_LEG,
  SCORE_LEG_PERFECT, SCORE_PERFECT_LAND, SCORE_RING, SCORE_SUPPLY,
  SCORE_TIME_PER_SECOND, SPEEDBOAT_COUNT, STORM_COUNT, STORM_DRIFT,
  STORM_RADIUS, TIME_BONUS_PER_RING, TIME_LIMIT, WIND,
} from './config.js';

export const EVENT_RING = 1;
export const EVENT_HIT = 2;
export const EVENT_WIN = 4;
export const EVENT_OVER = 8;
export const EVENT_BONUS = 16;
export const EVENT_LOW_FUEL = 32;
export const EVENT_LEG = 64;
export const EVENT_SUPPLY = 128;

/** Gap in metres from ring i to ring i + 1: the spacing of the leg ring i + 1 belongs to. */
function gapAfter(i) {
  const next = i + 1;
  const leg = Math.min(LEGS.length - 1, Math.floor(next / LEG_RING_COUNT));
  return LEG_SPACING[leg];
}

export function createWorld(random) {
  const plane = {
    x: 0, alt: PLANE.startAlt, z: 0, heading: 0, roll: 0, pitch: 0,
    speed: 175, throttle: 0.65, vx: 0, vy: 0, invulnerable: 0,
    fuel: FUEL.max, combo: 1, shake: 0, flash: 0, inStorm: false,
    boosting: false, propAngle: 0,
  };
  const rings = [];
  // Ring altitudes and lateral positions walk smoothly from one ring to the
  // next (at most ~110 m altitude and ~150 m sideways between neighbours)
  // and trend downward toward the runway, so the next ring stays in view
  // and reachable, and the final rings set up a landing approach instead
  // of leaving the plane too high to descend in time. Leg 2 (Slalom Pulau)
  // swings wide side to side (±380 m) with tighter spacing, so it reads
  // as a different challenge from leg 1's gentle line.
  let ringAlt = 450 + random() * 400; // first ring stays reachable from the 600 m start
  let ringX = (random() - 0.5) * 200;
  let ringZ = RING_FIRST_Z;
  for (let i = 0; i < RING_COUNT; i += 1) {
    rings.push({
      x: ringX,
      alt: ringAlt,
      z: ringZ,
      r: RING_RADIUS,
      passed: false,
      missed: false,
      bonus: false,
    });
    // Leg 4 (Finale) descends steadily toward the runway: a calm golden
    // glide home after the storm, instead of another flat stretch.
    if (i + 1 >= LEG_RING_COUNT * 3) {
      ringAlt = Math.max(230, Math.min(1150, ringAlt - 90 - random() * 60));
    } else {
      ringAlt = Math.max(300, Math.min(1150, ringAlt + (random() - 0.5) * 220 - 60));
    }
    if (i + 1 >= LEG_RING_COUNT && i + 1 < LEG_RING_COUNT * 2) {
      ringX = Math.max(-380, Math.min(380, ringX + (random() - 0.5) * 600));
    } else {
      ringX = Math.max(-260, Math.min(260, ringX + (random() - 0.5) * 300));
    }
    ringZ += gapAfter(i);
  }
  // Hidden bonus rings: smaller, red-gold, off the main line, worth more.
  // They sit between two main rings, far to one side and at a different height.
  const bonusRings = [];
  for (let i = 0; i < BONUS_RING_COUNT; i += 1) {
    const anchor = rings[3 + i * 4];
    bonusRings.push({
      x: anchor.x + (i === 0 ? -260 : 260),
      alt: Math.max(250, Math.min(1100, anchor.alt + (i === 0 ? 220 : -200))),
      z: anchor.z + gapAfter(3 + i * 4) / 2,
      r: BONUS_RING_RADIUS,
      passed: false,
      missed: false,
      bonus: true,
    });
  }
  const islands = [];
  for (let i = 0; i < 32; i += 1) {
    islands.push({
      x: (random() - 0.5) * 1600,
      z: 250 + random() * (RUNWAY_Z + 900),
      size: 90 + random() * 260,
      hill: 0.4 + random() * 0.8,
      palms: Math.floor(random() * 5),
      village: random() < 0.35,
      volcano: random() < 0.14,
      lighthouse: i === 3, // one lighthouse island, mid-course
    });
  }
  const clouds = [];
  for (let i = 0; i < 30; i += 1) {
    clouds.push({
      x: (random() - 0.5) * 1400,
      y: 900 + random() * 900, // height above sea, metres
      z: 200 + random() * (RUNWAY_Z + 800),
      size: 60 + random() * 160,
      drift: 4 + random() * 10, // m/s sideways drift
      phase: random() * Math.PI * 2,
    });
  }
  // Storm cells: dark clouds hovering near the course line. Flying through
  // one shakes the plane and slows it, but never crashes it. Leg 3 gets
  // four extra cells hugging the course, and every cell drifts with the
  // wind, so the danger moves while you fly.
  const stormAnchors = [1, 2, 4, 5, 7, 8, 9, 10, 11, 10];
  const storms = [];
  for (let i = 0; i < STORM_COUNT; i += 1) {
    const anchor = rings[stormAnchors[i]];
    const inLeg3 = stormAnchors[i] >= LEG_RING_COUNT * 2;
    storms.push({
      x: anchor.x + (random() - 0.5) * (inLeg3 ? 300 : 460),
      y: anchor.alt + (random() - 0.5) * 260,
      z: anchor.z + 150 + random() * 200,
      r: STORM_RADIUS * (0.8 + random() * 0.5),
      flash: random() * Math.PI * 2,
    });
  }
  // Stranded fishing boat in leg 3, on the line between rings 9 and 10:
  // fly low over it (under 380 m, within 200 m sideways) to drop supplies.
  const boat = {
    x: Math.max(-300, Math.min(300, (rings[8].x + rings[9].x) / 2)),
    z: (rings[8].z + rings[9].z) / 2,
    judged: false,
    dropped: false,
  };
  // Bird flocks: ambient life, drifting across the sky.
  const birds = [];
  for (let i = 0; i < 12; i += 1) {
    birds.push({
      x: (random() - 0.5) * 900,
      y: 500 + random() * 700,
      z: 300 + random() * (RUNWAY_Z + 400),
      speed: 6 + random() * 8,
      phase: random() * Math.PI * 2,
      size: 5 + random() * 4,
    });
  }
  // Speedboats cruising the sea below the course: ambient life only,
  // they never collide with the plane.
  const speedboats = [];
  for (let i = 0; i < SPEEDBOAT_COUNT; i += 1) {
    speedboats.push({
      x: (random() - 0.5) * 900,
      z: 400 + random() * (RUNWAY_Z + 400),
      dir: random() < 0.5 ? 1 : -1,
      speed: 18 + random() * 14,
      phase: random() * Math.PI * 2,
    });
  }
  const particles = [];
  const trail = []; // contrail points behind the plane, {x, y, z, age}
  const supplies = []; // parachute crates falling after a supply drop, {x, y, z, vy}
  const state = {
    plane, rings, bonusRings, islands, clouds, storms, birds, speedboats, particles, trail,
    boat, supplies,
    score: 0, lives: LIVES, level: 1, elapsed: 0,
    ringsPassed: 0, bonusPassed: 0, ringsMissed: 0, won: false,
    timeLeft: TIME_LIMIT, timeBonus: 0, nextRing: 0,
    wind: 0, maxCombo: 1, fuelBonus: 0, timeScoreBonus: 0,
    lowFuelWarned: false,
    leg: 0, legBonus: 0, legPerfect: 0, legStartMissed: 0,
    supplyBonus: 0, supplyState: 'pending', // pending | done | missed
    perfectLandBonus: 0, bonusHunterBonus: 0, bonusHunter: false,
    banner: null, // {title, sub, color, t} — leg / supply announcements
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
    plane.fuel = FUEL.max;
    plane.combo = 1;
    plane.shake = 0;
    plane.flash = 0;
    plane.inStorm = false;
    plane.boosting = false;
    plane.propAngle = 0;
    for (const ring of rings) {
      ring.passed = false;
      ring.missed = false;
    }
    for (const ring of bonusRings) {
      ring.passed = false;
      ring.missed = false;
    }
    boat.judged = false;
    boat.dropped = false;
    particles.length = 0;
    trail.length = 0;
    supplies.length = 0;
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.elapsed = 0;
    state.ringsPassed = 0;
    state.bonusPassed = 0;
    state.ringsMissed = 0;
    state.won = false;
    state.timeLeft = TIME_LIMIT;
    state.timeBonus = 0;
    state.nextRing = 0;
    state.wind = 0;
    state.maxCombo = 1;
    state.fuelBonus = 0;
    state.timeScoreBonus = 0;
    state.lowFuelWarned = false;
    state.leg = 0;
    state.legBonus = 0;
    state.legPerfect = 0;
    state.legStartMissed = 0;
    state.supplyBonus = 0;
    state.supplyState = 'pending';
    state.perfectLandBonus = 0;
    state.bonusHunterBonus = 0;
    state.bonusHunter = false;
    state.banner = null;
  }

  /** Lateral wind at a course position: smooth gusts that reverse along the route, stronger in later legs, calm again in the finale. */
  const legBoundaries = [];
  for (let l = 1; l < LEGS.length; l += 1) legBoundaries.push(rings[l * LEG_RING_COUNT].z);
  function windAt(z) {
    let leg = LEGS.length - 1;
    for (let l = 0; l < legBoundaries.length; l += 1) {
      if (z < legBoundaries[l]) {
        leg = l;
        break;
      }
    }
    const mult = WIND.legMult[leg];
    return (Math.sin(z * 0.0016) * 0.7 * WIND.max
      + Math.sin(z * 0.00053 + 1.7) * 0.3 * WIND.max) * mult;
  }

  function burst(x, y, z, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const up = (Math.random() - 0.35) * speed;
      particles.push({
        x, y, z, color,
        vx: Math.cos(angle) * speed * (0.4 + Math.random() * 0.6),
        vy: up, vz: Math.sin(angle) * speed * 0.4,
        life: 0.5 + Math.random() * 0.7, age: 0,
        size: 3 + Math.random() * 6,
      });
    }
  }

  function crash(events) {
    if (plane.invulnerable > 0) return events;
    state.lives -= 1;
    plane.invulnerable = PLANE.invulnerable;
    plane.combo = 1;
    plane.shake = 1;
    plane.flash = 0.6;
    burst(plane.x, plane.alt, plane.z, '#ff8a5a', 26, 90);
    burst(plane.x, plane.alt, plane.z, '#ffffff', 14, 60);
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
    state.timeLeft = Math.max(0, TIME_LIMIT - state.elapsed + state.timeBonus);
    state.level = 1 + state.ringsPassed;
    state.wind = windAt(plane.z);

    const steer = harmless ? Math.sin(state.elapsed * 0.25) * 0.4 : controls.steer;
    const pitchIn = harmless ? Math.sin(state.elapsed * 0.18) * 0.25 : controls.pitch;
    plane.boosting = !harmless && controls.boost && plane.fuel > 0;
    if (plane.boosting) plane.throttle = Math.min(1, plane.throttle + dt * 0.5);
    else plane.throttle = Math.max(0.6, plane.throttle - dt * 0.08);
    const throttleCap = plane.fuel <= 0 ? FUEL.emptyThrottle : 1;
    const throttle = Math.min(plane.throttle, throttleCap);

    // Fuel: cruise drain, extra while boosting; a ring refuels.
    if (!harmless) {
      plane.fuel = Math.max(0, plane.fuel - dt * (FUEL.drain + (plane.boosting ? FUEL.boostDrain : 0)));
      if (plane.fuel <= FUEL.lowWarn && !state.lowFuelWarned) {
        state.lowFuelWarned = true;
        events |= EVENT_LOW_FUEL;
      }
    }

    // Arcade flight: steer sets lateral velocity, pitch sets vertical velocity.
    const targetVx = steer * PLANE.lateralSpeed;
    const targetVy = pitchIn * PLANE.climbSpeed;
    plane.vx += (targetVx - plane.vx) * Math.min(1, dt * 4);
    plane.vy += (targetVy - plane.vy) * Math.min(1, dt * 4);
    plane.x = Math.max(-520, Math.min(520, plane.x + (plane.vx + state.wind * WIND.drift) * dt));
    plane.alt += plane.vy * dt;
    plane.roll = plane.vx / PLANE.lateralSpeed * 0.55;
    plane.pitch = plane.vy / PLANE.climbSpeed * 0.3;
    plane.heading = ((plane.vx * 0.35) % 360 + 360) % 360;
    let speedMps = PLANE.baseSpeed + throttle * PLANE.speedPerThrottle;
    // Storms: turbulence shakes the plane and drags its speed down.
    plane.inStorm = false;
    if (!harmless) {
      for (const storm of storms) {
        const dx = plane.x - storm.x;
        const dy = plane.alt - storm.y;
        const dz = plane.z - storm.z;
        if (dx * dx + dy * dy + dz * dz < storm.r * storm.r) {
          plane.inStorm = true;
          speedMps *= 0.72;
          plane.shake = Math.max(plane.shake, 0.5);
          plane.alt += (Math.random() - 0.5) * 26 * dt;
          break;
        }
      }
    }
    plane.speed = Math.round(speedMps * 1.944); // knots, for the HUD
    plane.z += speedMps * dt;
    plane.propAngle += dt * (20 + throttle * 40);
    if (plane.invulnerable > 0) plane.invulnerable = Math.max(0, plane.invulnerable - dt);
    if (plane.shake > 0) plane.shake = Math.max(0, plane.shake - dt * 1.4);
    if (plane.flash > 0) plane.flash = Math.max(0, plane.flash - dt * 1.2);
    if (state.banner) {
      state.banner.t -= dt;
      if (state.banner.t <= 0) state.banner = null;
    }

    // Contrail: a fading ribbon of points behind the plane.
    trail.push({ x: plane.x, y: plane.alt, z: plane.z, age: 0 });
    if (trail.length > 90) trail.shift();
    for (const point of trail) point.age += dt;

    // Particles age and drift.
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 40 * dt;
      if (p.age >= p.life) particles.splice(i, 1);
    }

    // Clouds and birds drift sideways with the wind.
    for (const cloud of clouds) {
      cloud.x += cloud.drift * dt;
      if (cloud.x > 900) cloud.x = -900;
    }
    for (const bird of birds) {
      bird.x += bird.speed * dt;
      bird.z -= 4 * dt;
      if (bird.x > 700) bird.x = -700;
    }
    // Speedboats cruise sideways across the sea, turning at the edges.
    for (const boat2 of speedboats) {
      boat2.x += boat2.dir * boat2.speed * dt;
      if (boat2.x > 900) boat2.dir = -1;
      else if (boat2.x < -900) boat2.dir = 1;
    }
    // Storm cells drift with the wind too, so the danger moves while you fly.
    for (const storm of storms) {
      storm.x += state.wind * STORM_DRIFT * dt;
      if (storm.x > 560) storm.x = -560;
      else if (storm.x < -560) storm.x = 560;
    }
    // Dropped supply crates fall on their parachutes until they splash down.
    for (let i = supplies.length - 1; i >= 0; i -= 1) {
      const crate = supplies[i];
      crate.vy = Math.min(120, crate.vy + 90 * dt);
      crate.y -= crate.vy * dt;
      if (crate.y <= 4) {
        burst(crate.x, 6, crate.z, '#ffffff', 12, 40);
        supplies.splice(i, 1);
      }
    }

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
        state.score += SCORE_RING * plane.combo;
        state.maxCombo = Math.max(state.maxCombo, plane.combo);
        plane.combo = Math.min(COMBO_MAX, plane.combo + 1);
        state.timeBonus += TIME_BONUS_PER_RING;
        state.timeLeft = Math.max(0, TIME_LIMIT - state.elapsed + state.timeBonus);
        plane.fuel = Math.min(FUEL.max, plane.fuel + FUEL.perRing);
        burst(ring.x, ring.alt, ring.z, '#ffd94d', 22, 70);
        events |= EVENT_RING;
      } else {
        ring.missed = true;
        state.ringsMissed += 1;
        plane.combo = 1;
      }
    }
    // Bonus rings: judged the same way, but they never advance the main line.
    for (const ring of bonusRings) {
      if (ring.passed || ring.missed) continue;
      if (plane.z < ring.z) continue;
      const dx = plane.x - ring.x;
      const dy = plane.alt - ring.alt;
      if (Math.hypot(dx, dy) < ring.r) {
        ring.passed = true;
        state.bonusPassed += 1;
        state.score += SCORE_BONUS_RING;
        // Both hidden rings: the hunter bonus, once per flight.
        if (state.bonusPassed === BONUS_RING_COUNT && !state.bonusHunter) {
          state.bonusHunter = true;
          state.bonusHunterBonus = SCORE_BONUS_HUNTER;
          state.score += SCORE_BONUS_HUNTER;
        }
        burst(ring.x, ring.alt, ring.z, '#ff7a59', 26, 80);
        events |= EVENT_BONUS;
      } else {
        ring.missed = true;
      }
    }

    // Mission legs: crossing into the next leg pays a leg bonus, plus a
    // perfect-leg bonus when no ring was missed in the leg just finished.
    const legNow = Math.min(LEGS.length - 1, Math.floor(state.nextRing / LEG_RING_COUNT));
    if (!harmless && legNow > state.leg) {
      const missedInLeg = state.ringsMissed - state.legStartMissed;
      state.legBonus += SCORE_LEG;
      state.score += SCORE_LEG;
      let sub = `${LEGS[legNow].sub}  ·  Bonus leg +${SCORE_LEG}`;
      if (missedInLeg === 0) {
        state.legPerfect += 1;
        state.legBonus += SCORE_LEG_PERFECT;
        state.score += SCORE_LEG_PERFECT;
        sub += `  ·  Leg sempurna +${SCORE_LEG_PERFECT}`;
      }
      state.legStartMissed = state.ringsMissed;
      state.leg = legNow;
      state.banner = { title: `LEG ${legNow + 1} — ${LEGS[legNow].name}`, sub, color: '#ffd94d', t: 2.8 };
      events |= EVENT_LEG;
    }

    // Supply drop: judged as the plane crosses the boat's z — low and close
    // drops the crate on its parachute; flying past high or wide misses it.
    if (!harmless && !boat.judged && plane.z >= boat.z) {
      boat.judged = true;
      if (Math.abs(plane.x - boat.x) < BOAT.dropRadius && plane.alt < BOAT.maxAlt) {
        boat.dropped = true;
        state.supplyState = 'done';
        state.supplyBonus = SCORE_SUPPLY;
        state.score += SCORE_SUPPLY;
        supplies.push({ x: plane.x, y: plane.alt - 20, z: plane.z, vy: 0 });
        burst(boat.x, 10, boat.z, '#7ddc8a', 20, 60);
        state.banner = { title: `SUPPLY DROPPED! +${SCORE_SUPPLY}`, sub: 'Nelayan terselamatkan — lanjut ke ring berikutnya', color: '#7ddc8a', t: 2.6 };
        events |= EVENT_SUPPLY;
      } else {
        state.supplyState = 'missed';
        state.banner = { title: 'SUPPLY TERLEWAT', sub: 'Terbang lebih rendah di atas perahu lain kali', color: '#aab4c4', t: 2.2 };
      }
    }

    if (!harmless) {
      const overRunway = plane.z >= RUNWAY_Z && plane.z <= RUNWAY_Z + RUNWAY_LENGTH;
      if (overRunway && plane.alt < 150 && Math.abs(plane.x) < RUNWAY_HALF_WIDTH) {
        state.won = true;
        state.fuelBonus = Math.round(plane.fuel) * SCORE_FUEL_PER_UNIT;
        state.timeScoreBonus = Math.round(state.timeLeft) * SCORE_TIME_PER_SECOND;
        // Landing with all lives intact: the perfect-landing bonus.
        if (state.lives === LIVES) {
          state.perfectLandBonus = SCORE_PERFECT_LAND;
          state.score += SCORE_PERFECT_LAND;
        }
        state.score += SCORE_LAND + state.fuelBonus + state.timeScoreBonus;
        burst(plane.x, 10, plane.z, '#ffffff', 30, 70);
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
  return { state, reset, step, windAt };
}
