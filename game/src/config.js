// Langit Nusantara — tuning numbers and colours in one place.
// A fixed 1280x720 logical field; the renderer scales it to the window.
// Original arcade flight game: fly a small prop plane over Indonesian
// islands, through 8 golden target rings, then land on the runway.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLANE = {
  startAlt: 600, // metres
  minAlt: 80,
  maxAlt: 2400,
  lateralSpeed: 85, // m/s sideways at full steer
  climbSpeed: 55, // m/s vertical at full pitch
  baseSpeed: 62, // m/s forward at throttle 0.65
  speedPerThrottle: 55,
  invulnerable: 2,
};

export const LIVES = 3;
export const RING_COUNT = 8;
export const RING_RADIUS = 75; // metres
export const RING_SPACING = 300; // metres along the course
export const RING_FIRST_Z = 420;
export const RUNWAY_Z = RING_FIRST_Z + RING_COUNT * RING_SPACING + 420;
export const RUNWAY_LENGTH = 420;
export const RUNWAY_HALF_WIDTH = 55;
export const TIME_LIMIT = 150; // seconds to finish the course

export const SCORE_RING = 100;
export const SCORE_LAND = 250;

export const PALETTE = {
  backdrop: '#0b1020',
  skyTop: '#1d4e89',
  skyMid: '#5ea3d8',
  skyLow: '#bfe3f2',
  sea: '#1e6f8e',
  seaDeep: '#155a75',
  island: '#2e7d4f',
  islandSand: '#e8d49a',
  islandHill: '#256b43',
  cloud: '#ffffff',
  ring: '#f2c94c',
  ringNext: '#ffd94d',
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
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'langit-nusantara.best';
