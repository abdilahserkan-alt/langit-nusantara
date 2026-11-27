// Langit Nusantara — tuning numbers and colours in one place.
// A fixed 1280x720 logical field; the renderer scales it to the window.
// Original arcade flight game: fly a small prop plane over Indonesian
// islands, through 16 golden target rings (plus 2 hidden bonus rings),
// past storm clouds and gusts, then land on the runway — in four mission
// legs: Ring Run, Slalom Pulau, Badai & Rescue (a low supply drop over a
// stranded fishing boat), and Finale, a calm golden descent home under a
// rainbow once the storm has passed.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLANE = {
  startAlt: 600, // metres
  minAlt: 80,
  maxAlt: 2400,
  lateralSpeed: 100, // m/s sideways at full steer
  climbSpeed: 75, // m/s vertical at full pitch
  baseSpeed: 62, // m/s forward at throttle 0.65
  speedPerThrottle: 55,
  invulnerable: 2,
};

export const LIVES = 3;
export const RING_COUNT = 16;
export const RING_RADIUS = 75; // metres
/** Four mission legs of 4 rings each; spacing differs per leg (slalom is tighter, finale is a calm descent). */
export const LEG_RING_COUNT = 4;
export const LEG_SPACING = [300, 260, 300, 280]; // metres along the course, per leg
export const LEGS = [
  { name: 'RING RUN', sub: 'Lewati ring emas pembuka' },
  { name: 'SLALOM PULAU', sub: 'Slalom antar pulau — angin lebih kencang' },
  { name: 'BADAI & RESCUE', sub: 'Selamatkan nelayan, lalu mendarat' },
  { name: 'FINALE', sub: 'Badai berlalu — terbang pulang ke pangkalan' },
];
export const RING_FIRST_Z = 420;
export const BONUS_RING_COUNT = 2; // hidden red-gold rings off the main line
export const BONUS_RING_RADIUS = 55;
// Last ring z = 420 + 3*300 + 4*260 + 4*300 + 4*280 = 4680; runway starts 420 m later.
export const RUNWAY_Z = (() => {
  let z = RING_FIRST_Z;
  for (let l = 0; l < LEGS.length; l += 1) z += LEG_SPACING[l] * (l === 0 ? LEG_RING_COUNT - 1 : LEG_RING_COUNT);
  return z + 420;
})();
export const RUNWAY_LENGTH = 420;
export const RUNWAY_HALF_WIDTH = 55;
export const TIME_LIMIT = 120; // seconds to finish the course
export const TIME_BONUS_PER_RING = 4; // seconds added per ring passed

export const FUEL = {
  max: 100,
  drain: 1.0, // per second at cruise
  boostDrain: 2.4, // extra per second while boosting
  perRing: 8, // refuel on each ring passed
  lowWarn: 25, // warning threshold
  emptyThrottle: 0.45, // max throttle once the tank is dry (glide)
};

export const WIND = {
  max: 16, // m/s lateral gust at its strongest (leg 1); legs 2 and 3 are stronger, the finale is calm again
  drift: 0.55, // how much of the wind pushes the plane sideways
  legMult: [1, 1.25, 1.5, 1], // wind multiplier per mission leg
};

/** Stranded fishing boat in leg 3: fly low over it to drop supplies. */
export const BOAT = {
  dropRadius: 200, // metres horizontally from the boat
  maxAlt: 380, // metres; must be below this to drop
};

export const STORM_COUNT = 10; // dark storm clouds drifting near the course (4 more in leg 3)
export const STORM_RADIUS = 130; // metres; inside one: turbulence + slowdown
export const STORM_DRIFT = 0.35; // how much of the wind drags a storm cell sideways

export const SCORE_RING = 100;
export const SCORE_BONUS_RING = 250;
export const SCORE_LAND = 250;
export const SCORE_LEG = 150; // finishing a mission leg
export const SCORE_LEG_PERFECT = 200; // ...with no missed ring in that leg
export const SCORE_SUPPLY = 300; // supply drop over the stranded boat
export const SCORE_PERFECT_LAND = 150; // landing with all 3 lives intact
export const SCORE_BONUS_HUNTER = 250; // passing both hidden bonus rings
export const SCORE_FUEL_PER_UNIT = 2; // landing bonus per fuel unit left
export const SCORE_TIME_PER_SECOND = 5; // landing bonus per second left
export const COMBO_MAX = 3; // consecutive rings multiply ring score up to x3

/** Speedboats cruising the sea below the course: ambient life, no collision. */
export const SPEEDBOAT_COUNT = 3;

export const PALETTE = {
  backdrop: '#0b1020',
  skyTop: '#123a6e',
  skyMid: '#3f8fd0',
  skyLow: '#cfe9f7',
  sunset: '#ffb454',
  sea: '#1b6b8c',
  seaDeep: '#12506e',
  seaGlitter: '#ffe9a8',
  island: '#2e7d4f',
  islandSand: '#e8d49a',
  islandHill: '#256b43',
  islandHillLight: '#3a9a5e',
  palm: '#1f6b38',
  house: '#f4ead8',
  houseRoof: '#c0392b',
  volcano: '#5a4a52',
  cloud: '#ffffff',
  storm: '#4a4a62',
  stormDark: '#33334a',
  ring: '#f2c94c',
  ringNext: '#ffd94d',
  bonusRing: '#ff7a59',
  runway: '#3a3f4a',
  runwayLine: '#f5f5f5',
  planeBody: '#e8eef4',
  planeRed: '#d64541',
  planeDark: '#2b3442',
  glass: '#7fd4ff',
  panel: '#1c2433',
  panelEdge: '#39445a',
  text: '#eef1f5',
  muted: '#aab4c4',
  good: '#7ddc8a',
  warn: '#ffb454',
  danger: '#ff5a5a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'langit-nusantara.best';
