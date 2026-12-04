// STARWARDEN — world.js
// The sector itself: starfield, nebulae, asteroids, derelicts and the
// per-run state (ship, planets, resources, clock). Deterministic per seed.

import {
  WORLD, PLANETS, STATION, FLARE_ZONES, ASTEROID_BELT, DERELICT_SPOTS,
  MISSION_SECONDS,
} from './config.js';

/** mulberry32 — small deterministic PRNG so a seed always builds the same sector. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 520; i += 1) {
    stars.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: 0.6 + rng() * 1.7,
      tw: rng() * Math.PI * 2,
      depth: 0.35 + rng() * 0.65, // parallax factor
    });
  }
  return stars;
}

function makeNebulae(rng) {
  const palette = ['#1d3a6e', '#4a2a6e', '#0f4a4a', '#6e2a3a', '#2a4a1d'];
  const out = [];
  for (let i = 0; i < 9; i += 1) {
    out.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: 260 + rng() * 420,
      color: palette[i % palette.length],
      alpha: 0.10 + rng() * 0.08,
    });
  }
  return out;
}

function makeAsteroids(rng) {
  const rocks = [];
  const { cx, cy, length, width, angle, count } = ASTEROID_BELT;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let i = 0; i < count; i += 1) {
    const along = (rng() - 0.5) * length;
    const across = (rng() - 0.5) * width;
    const x = cx + along * cos - across * sin;
    const y = cy + along * sin + across * cos;
    const verts = [];
    const n = 7 + Math.floor(rng() * 4);
    for (let v = 0; v < n; v += 1) {
      const a = (v / n) * Math.PI * 2;
      const rr = 0.7 + rng() * 0.6;
      verts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    rocks.push({
      x, y,
      r: 9 + rng() * 20,
      rot: rng() * Math.PI * 2,
      spin: (rng() - 0.5) * 0.25,
      verts,
      shade: 90 + Math.floor(rng() * 70),
    });
  }
  return rocks;
}

/** A fresh run state. `seed` drives stars, nebulae and asteroids only. */
export function createWorld(seed) {
  const rng = mulberry32(seed);
  return {
    seed,
    time: 0, // seconds since launch (drives twinkle, flame flicker)
    timeLeft: MISSION_SECONDS,
    screen: 'title', // title | play | win | lose
    loseReason: '',
    ship: {
      x: STATION.x + 150, y: STATION.y - 40,
      angle: -Math.PI / 2, vx: 0, vy: 0,
      thrusting: false, boosting: false,
    },
    camera: { x: 0, y: 0 },
    fuel: 100,
    hull: 100,
    credits: 0,
    resources: { he3: 0, crystals: 0, biomass: 0 },
    planets: PLANETS.map((p) => ({
      ...p, scanned: false, surveyed: false,
    })),
    surveyedCount: 0,
    asteroids: makeAsteroids(rng),
    stars: makeStars(rng),
    nebulae: makeNebulae(rng),
    flareZones: FLARE_ZONES.map((z) => ({ ...z })),
    derelicts: DERELICT_SPOTS.map((d, i) => ({
      x: d.x, y: d.y, salvaged: false, id: i,
    })),
    scan: null, // { x, y, t } expanding pulse, or null
    scanCooldown: 0,
    survey: { planet: null, progress: 0 }, // active survey, if any
    navTarget: null, // { x, y, label } clicked destination
    banner: null, // { title, sub, t } big centre announcement
    docked: false,
    dockLogged: false,
    asteroidCooldown: 0,
    alarmCooldown: 0,
    shake: 0,
    winStats: null, // { credits, timeBonus, total } on win
    log: { entries: [] },
  };
}

/** Reset a world in place to a fresh run with the same seed. */
export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Centre the camera on the ship, clamped inside the sector. */
export function updateCamera(world, viewW, viewH) {
  const s = world.ship;
  world.camera.x = Math.max(0, Math.min(WORLD.width - viewW, s.x - viewW / 2));
  world.camera.y = Math.max(0, Math.min(WORLD.height - viewH, s.y - viewH / 2));
}
