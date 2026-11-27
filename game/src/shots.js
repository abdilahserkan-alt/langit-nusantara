// The screenshot scenes behind ?shot=start|play|end|land|rescue. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (aim at the next ring's x and altitude, leaning into the
// wind), so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { RUNWAY_Z, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 8;
const END_LIMIT_SECONDS = 150;

/**
 * Autopilot: steer and pitch toward the next ring, or toward the runway.
 * It leans into the wind (aims slightly upwind). Bonus rings are left to
 * human players: chasing one costs the next main ring, so the autopilot
 * only ever passes through one that happens to sit on its line. When the
 * stranded boat is the next objective, it dives low over it for the supply
 * drop instead. `offsetX` shifts the final-approach line sideways (used
 * by the land shot so the runway shows beside the plane instead of
 * behind it).
 */
function autopilot(state, offsetX = 0) {
  const plane = state.plane;
  const next = state.rings[state.nextRing];
  const boat = state.boat;
  let targetX = 0;
  let targetAlt = 600;
  let targetZ = plane.z + 500;
  if (boat && !boat.judged && (!next || boat.z < next.z)) {
    // Supply run: dive low over the stranded boat.
    targetX = boat.x;
    targetAlt = 200;
    targetZ = boat.z;
  } else if (next) {
    targetX = next.x;
    targetAlt = next.alt;
    targetZ = next.z;
  } else {
    targetX = offsetX;
    targetAlt = 110;
  }
  // Wind lead: aim upwind by the drift the wind will add while closing in.
  const lead = Math.max(0, (targetZ - plane.z) / Math.max(40, plane.speed * 0.5));
  targetX -= state.wind * 0.55 * Math.min(lead, 3);
  const steer = Math.max(-1, Math.min(1, (targetX - plane.x) / 50));
  const pitch = Math.max(-1, Math.min(1, (targetAlt - plane.alt) / 90));
  return { steer, pitch, boost: false };
}

/**
 * Set `world` to the named scene (start, play, end, land or rescue; any other
 * name is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'rescue') {
    // Leg 3 approach: fly the autopilot until the boat is 700 m ahead, so
    // the frame shows the SOS smoke and label above the instrument panel,
    // the drop callout, the storm cells and the sunset light — without a
    // ring right on top of the camera.
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, autopilot(world.state), false) & EVENT_OVER) break;
      const s = world.state;
      if (s.plane.z >= s.boat.z - 700) break;
    }
    return { screen: world.state.lives === 0 || world.state.won ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'land') {
    // Final approach: fly the autopilot until the runway is close ahead and
    // the plane is low, so the frame shows the runway, the plane and the HUD.
    // The approach runs 200 m left of the centreline and closes to 250 m
    // before the threshold at under 180 m, so the runway strip shows beside
    // the plane instead of hiding behind it or under the panel.
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, autopilot(world.state, 200), false) & EVENT_OVER) break;
      const s = world.state;
      if ((s.plane.z >= RUNWAY_Z - 250 && s.plane.alt < 180) || s.plane.z >= RUNWAY_Z - 100) break;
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
