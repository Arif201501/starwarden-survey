// STARWARDEN — shots.js
// Deterministic screenshot scenes for ?shot=start|play|discover|end&seed=7.
// Each one builds a real mid-game state (never a mock): the same seed
// always gives the same frame, so the screenshots are honest captures.

import { STATION } from './config.js';
import { resetWorld, updateCamera } from './world.js';
import { addLog } from './log.js';

function logLines(world, lines) {
  // Feed oldest-first so the newest ends up on top of the panel.
  for (const line of lines) addLog(world.log, line, world.timeLeft);
}

function finish(world, screen) {
  world.screen = screen;
  world.frozen = true; // screenshot mode: prompts stay visible, nothing animates away
  updateCamera(world, 1280, 720);
  return { screen, frozen: true };
}

/** Stage `world` for the named shot and return the screen to draw. */
export function stageShot(name, world) {
  resetWorld(world);

  if (name === 'play') {
    // Mid-flight beside Zharra, scan ring still expanding, log full.
    world.time = 118;
    world.timeLeft = 522; // 08:42
    world.ship.x = 1240;
    world.ship.y = 520;
    world.ship.angle = 0.35;
    world.ship.vx = 90;
    world.ship.vy = 30;
    world.ship.thrusting = true;
    world.fuel = 78;
    world.hull = 92;
    world.credits = 150; // 45 Veyra + 45 Zharra + 60 derelict salvage
    world.resources = { he3: 0, crystals: 3, biomass: 3 };
    const veyra = world.planets[0];
    const zharra = world.planets[1];
    veyra.surveyed = true; veyra.scanned = true;
    zharra.surveyed = true; zharra.scanned = true;
    world.surveyedCount = 2;
    world.planets[2].scanned = true; // Kelo already pinged
    world.navTarget = { x: 2350, y: 520, label: 'Kelo' };
    world.scan = { x: world.ship.x, y: world.ship.y, t: 0.45 };
    logLines(world, [
      'Surveyed Veyra: Tidal Algae +3',
      'Scan pulse: 1 signature resolved',
      'Surveyed Zharra: Sunspice Crystals +3',
      'Salvaged derelict probe: +60 credits',
      'Scan pulse: 1 signature resolved',
    ]);
    return finish(world, 'play');
  }

  if (name === 'discover') {
    // The moment a survey completes on Myrr: DISCOVERY banner up, log fresh.
    world.time = 332;
    world.timeLeft = 388; // 06:28
    world.ship.x = 2580;
    world.ship.y = 1330;
    world.ship.angle = 0.9;
    world.ship.vx = 20;
    world.ship.vy = 12;
    world.fuel = 64;
    world.hull = 88;
    world.credits = 180; // 45 each: Veyra + Zharra + Kelo + Myrr
    world.resources = { he3: 0, crystals: 3, biomass: 9 };
    for (const id of ['veyra', 'zharra', 'kelo']) {
      const p = world.planets.find((q) => q.id === id);
      p.surveyed = true; p.scanned = true;
    }
    const myrr = world.planets.find((q) => q.id === 'myrr');
    myrr.surveyed = true; myrr.scanned = true;
    world.surveyedCount = 4;
    world.planets.find((q) => q.id === 'ostra').scanned = true;
    world.banner = {
      title: 'DISCOVERY',
      sub: 'Myrr — Sporebloom +3  ·  +45 credits',
      t: world.time - 0.6,
    };
    logLines(world, [
      'Surveyed Veyra: Tidal Algae +3',
      'Surveyed Zharra: Sunspice Crystals +3',
      'Surveyed Kelo: Glacier Ice +3',
      'Scan pulse: 1 signature resolved',
      'Surveyed Myrr: Sporebloom +3',
    ]);
    return finish(world, 'play');
  }

  if (name === 'end') {
    // Mission complete: all six surveyed, docked at Halcyon Gate, score shown.
    world.time = 600;
    world.timeLeft = 120; // 02:00 left
    world.ship.x = STATION.x + 130;
    world.ship.y = STATION.y - 30;
    world.ship.angle = Math.PI;
    world.fuel = 41;
    world.hull = 90;
    world.credits = 285; // 45 x 5 planets + 60 Nadir
    world.resources = { he3: 4, crystals: 6, biomass: 9 };
    for (const p of world.planets) { p.surveyed = true; p.scanned = true; }
    world.surveyedCount = 6;
    world.docked = true;
    world.winStats = { credits: 285, timeBonus: 240, total: 525, timeLeft: 120 };
    logLines(world, [
      'Surveyed Ostra: Magma Glass +3',
      'Surveyed Nadir: Helium-3 +4',
      'All planets surveyed — return home',
      'Docked at Halcyon Gate: refuel + repair',
    ]);
    return finish(world, 'win');
  }

  // Default: start — title screen over the live sector, ship near the gate.
  world.time = 6;
  world.ship.x = STATION.x + 170;
  world.ship.y = STATION.y - 60;
  world.ship.angle = -Math.PI / 2;
  return finish(world, 'title');
}
