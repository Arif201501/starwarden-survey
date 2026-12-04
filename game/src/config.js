// STARWARDEN — config.js
// Every tunable constant and every piece of sector data for the game.
// All names, planets and resources are original inventions for this entry.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3200, height: 2400 };

export const MISSION_SECONDS = 720; // 12:00 on the mission clock
export const SURVEY_SECONDS = 3.0; // hold E this long to finish a survey
export const SCAN_RANGE = 560; // scan pulse reveals planets this far away
export const SCAN_COOLDOWN = 2.0;
export const SURVEY_RANGE = 70; // extra reach beyond a planet's radius
export const DOCK_RANGE = 220; // refuel / repair radius around Halcyon Gate
export const DERELICT_RANGE = 120; // salvage radius around a derelict

export const SHIP = {
  radius: 13,
  turnSpeed: 3.4, // radians per second
  thrust: 150, // px / s^2
  boostMult: 2.1,
  brake: 120, // px / s^2 of counter-thrust
  damping: 0.06, // gentle drag so drift stays visible but the ship stays flyable
  maxSpeed: 270,
  maxBoostSpeed: 390,
  fuelBurnThrust: 2.2, // fuel % per second
  fuelBurnBoost: 5.2,
  fuelBurnBrake: 0.5,
  scanCost: 1,
};

export const STATION = {
  name: 'Halcyon Gate',
  x: 420,
  y: 1980,
  radius: 46,
  refuelRate: 26, // fuel % per second while docked
  repairRate: 12, // hull % per second while docked
};

// The six survey targets. `kind` is the HUD resource bucket the yield feeds:
// he3 (Helium-3), crystals, biomass.
export const PLANETS = [
  {
    id: 'veyra', name: 'Veyra', kind: 'ocean',
    x: 650, y: 480, radius: 95,
    resource: 'Biomass', resourceName: 'Tidal Algae', yield: 3,
    credits: 45,
    colors: { base: '#1b6f8f', deep: '#0b3d5c', light: '#4fc3e8', atmo: '#59c8ef' },
    blurb: 'A world ocean under a thin teal sky.',
  },
  {
    id: 'zharra', name: 'Zharra', kind: 'desert',
    x: 1450, y: 380, radius: 85,
    resource: 'Crystals', resourceName: 'Sunspice Crystals', yield: 3,
    credits: 45,
    colors: { base: '#c98a3d', deep: '#8a5420', light: '#f2c069', atmo: '#f0a44e' },
    blurb: 'Dune seas glittering with sun-baked crystal.',
  },
  {
    id: 'kelo', name: 'Kelo', kind: 'ice',
    x: 2350, y: 520, radius: 80,
    resource: 'Biomass', resourceName: 'Glacier Ice', yield: 3,
    credits: 45,
    colors: { base: '#bcd9e8', deep: '#6f9db8', light: '#ffffff', atmo: '#a8d4ea' },
    blurb: 'A frozen shell over a dark subsurface sea.',
  },
  {
    id: 'myrr', name: 'Myrr', kind: 'jungle',
    x: 2750, y: 1450, radius: 100,
    resource: 'Biomass', resourceName: 'Sporebloom', yield: 3,
    credits: 45,
    colors: { base: '#2e7d4f', deep: '#14532f', light: '#7ddb8f', atmo: '#5ecf7a' },
    blurb: 'One unbroken jungle, breathing spores into orbit.',
  },
  {
    id: 'ostra', name: 'Ostra', kind: 'volcanic',
    x: 1650, y: 1850, radius: 88,
    resource: 'Crystals', resourceName: 'Magma Glass', yield: 3,
    credits: 45,
    colors: { base: '#8f2f1d', deep: '#4d130a', light: '#ff7a3c', atmo: '#ff5a2a' },
    blurb: 'Rivers of cooling glass cut the black basalt.',
  },
  {
    id: 'nadir', name: 'Nadir', kind: 'gas',
    x: 2620, y: 2080, radius: 130,
    resource: 'Helium-3', resourceName: 'Helium-3', yield: 4,
    credits: 60,
    colors: { base: '#7a6fb8', deep: '#453a7d', light: '#c9bdf2', atmo: '#9d8fe0' },
    blurb: 'A banded gas giant, rich in light isotopes.',
  },
];

// Solar flare zones: drifting inside one slowly eats hull.
export const FLARE_ZONES = [
  { x: 1080, y: 980, radius: 260 },
  { x: 2180, y: 1180, radius: 240 },
];

export const ASTEROID_BELT = {
  // A diagonal belt across the middle of the sector.
  cx: 1650, cy: 1250, length: 1900, width: 420, angle: 0.22, count: 85,
};

export const DERELICT_SPOTS = [
  { x: 900, y: 1620 },
  { x: 2050, y: 820 },
  { x: 2950, y: 900 },
];

export const TIME_BONUS_PER_SECOND = 2; // credits per second left on the clock at win
export const DERELICT_CREDITS = 60;
export const ASTEROID_DAMAGE = 8;
export const FLARE_DAMAGE_PER_SECOND = 1.6;
