// STARWARDEN — scan.js
// Scan pulse, planet survey, derelict salvage and the win condition.
// Every discovery writes to the log and pays out resources + credits.

import {
  SCAN_RANGE, SCAN_COOLDOWN, SURVEY_RANGE, SURVEY_SECONDS,
  DOCK_RANGE, DERELICT_RANGE, DERELICT_CREDITS, TIME_BONUS_PER_SECOND,
} from './config.js';
import { STATION } from './config.js';
import { dist } from './world.js';

function resourceKey(planet) {
  if (planet.resource === 'Helium-3') return 'he3';
  if (planet.resource === 'Crystals') return 'crystals';
  return 'biomass';
}

/** Fire a scan pulse from the ship. Reveals resources of planets in range. */
export function fireScan(world, addLog) {
  if (world.scanCooldown > 0 || world.fuel <= 0) return false;
  world.fuel = Math.max(0, world.fuel - 1);
  world.scanCooldown = SCAN_COOLDOWN;
  world.scan = { x: world.ship.x, y: world.ship.y, t: 0 };
  let found = 0;
  for (const p of world.planets) {
    if (!p.scanned && dist(world.ship.x, world.ship.y, p.x, p.y) < SCAN_RANGE + p.radius) {
      p.scanned = true;
      found += 1;
    }
  }
  addLog(found > 0
    ? `Scan pulse: ${found} signature${found > 1 ? 's' : ''} resolved`
    : 'Scan pulse: no signatures in range');
  return true;
}

/** Hold-to-survey. Call every frame while E is held near a planet. */
export function updateSurvey(world, holdingSurvey, dt, addLog) {
  const ship = world.ship;
  // Nearest planet in survey reach.
  let near = null;
  let nearD = Infinity;
  for (const p of world.planets) {
    const d = dist(ship.x, ship.y, p.x, p.y) - p.radius;
    if (d < SURVEY_RANGE && d < nearD) { near = p; nearD = d; }
  }

  if (!holdingSurvey || !near || near.surveyed) {
    // Survey decays if the pilot lets go or drifts off.
    if (world.survey.planet) {
      world.survey.progress = Math.max(0, world.survey.progress - dt * 0.6);
      if (world.survey.progress === 0) world.survey.planet = null;
    }
    return near;
  }

  if (world.survey.planet !== near) {
    world.survey.planet = near;
    world.survey.progress = 0;
  }
  world.survey.progress += dt / SURVEY_SECONDS;
  if (world.survey.progress >= 1) {
    completeSurvey(world, near, addLog);
    world.survey.planet = null;
    world.survey.progress = 0;
  }
  return near;
}

function completeSurvey(world, planet, addLog) {
  planet.surveyed = true;
  planet.scanned = true;
  world.surveyedCount += 1;
  const key = resourceKey(planet);
  world.resources[key] += planet.yield;
  world.credits += planet.credits;
  addLog(`Surveyed ${planet.name}: ${planet.resourceName} +${planet.yield}`);
  world.banner = {
    title: 'DISCOVERY',
    sub: `${planet.name} — ${planet.resourceName} +${planet.yield}  ·  +${planet.credits} credits`,
    t: 0,
  };
}

/** Derelict salvage: drift close and the Kestrel's drones strip the wreck. */
export function updateDerelicts(world, addLog) {
  for (const d of world.derelicts) {
    if (d.salvaged) continue;
    if (dist(world.ship.x, world.ship.y, d.x, d.y) < DERELICT_RANGE) {
      d.salvaged = true;
      world.credits += DERELICT_CREDITS;
      addLog(`Salvaged derelict probe: +${DERELICT_CREDITS} credits`);
      world.banner = {
        title: 'SALVAGE',
        sub: `Derelict probe stripped  ·  +${DERELICT_CREDITS} credits`,
        t: 0,
      };
    }
  }
}

/** Win: all six planets surveyed and the ship is back at Halcyon Gate. */
export function checkWin(world) {
  if (world.surveyedCount < 6) return false;
  const d = dist(world.ship.x, world.ship.y, STATION.x, STATION.y);
  if (d >= DOCK_RANGE) return false;
  const timeBonus = Math.round(world.timeLeft) * TIME_BONUS_PER_SECOND;
  world.winStats = {
    credits: world.credits,
    timeBonus,
    total: world.credits + timeBonus,
    timeLeft: Math.round(world.timeLeft),
  };
  world.screen = 'win';
  return true;
}
