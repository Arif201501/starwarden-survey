// STARWARDEN — ship.js
// Newtonian ship flight: rotate, thrust with visible drift, brake, boost.
// Fuel is the real limiter — thrust and boost burn it, the station refills it.

import { SHIP, STATION, DOCK_RANGE, ASTEROID_DAMAGE, FLARE_DAMAGE_PER_SECOND } from './config.js';
import { dist } from './world.js';

function clampSpeed(ship, max) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > max) {
    ship.vx = (ship.vx / speed) * max;
    ship.vy = (ship.vy / speed) * max;
  }
}

/**
 * Advance the ship one step. `input` is the live key state.
 * Returns event flags the caller turns into log lines and sounds.
 */
export function updateShip(world, input, dt) {
  const ship = world.ship;
  const events = [];
  ship.thrusting = false;
  ship.boosting = false;

  if (world.fuel <= 0) {
    // Out of fuel: the Kestrel drifts on, engines dead.
    ship.vx *= 1 - SHIP.damping * dt;
    ship.vy *= 1 - SHIP.damping * dt;
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    return events;
  }

  if (input.left) ship.angle -= SHIP.turnSpeed * dt;
  if (input.right) ship.angle += SHIP.turnSpeed * dt;

  const boosting = input.boost && input.thrust;
  if (input.thrust) {
    const accel = SHIP.thrust * (boosting ? SHIP.boostMult : 1);
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    ship.thrusting = true;
    ship.boosting = boosting;
    world.fuel -= (boosting ? SHIP.fuelBurnBoost : SHIP.fuelBurnThrust) * dt;
  }
  if (input.brake) {
    // Retro burn against the velocity vector.
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 4) {
      ship.vx -= (ship.vx / speed) * SHIP.brake * dt;
      ship.vy -= (ship.vy / speed) * SHIP.brake * dt;
      world.fuel -= SHIP.fuelBurnBrake * dt;
    }
  }

  // Gentle drag: drift is obvious, but the ship never slides forever.
  ship.vx *= 1 - SHIP.damping * dt;
  ship.vy *= 1 - SHIP.damping * dt;
  clampSpeed(ship, boosting ? SHIP.maxBoostSpeed : SHIP.maxSpeed);

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Sector edge: bounce softly back inside, it costs a little hull.
  const m = SHIP.radius + 4;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > 3200 - m) { ship.x = 3200 - m; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > 2400 - m) { ship.y = 2400 - m; ship.vy = -Math.abs(ship.vy) * 0.5; }

  if (world.fuel < 0) world.fuel = 0;
  return events;
}

/** Asteroid hits, flare erosion and station docking. Runs after movement. */
export function updateHazards(world, dt, onEvent) {
  const ship = world.ship;

  // Docked at Halcyon Gate: fuel and hull come back.
  const dStation = dist(ship.x, ship.y, STATION.x, STATION.y);
  const wasDocked = world.docked;
  world.docked = dStation < DOCK_RANGE;
  if (world.docked) {
    world.fuel = Math.min(100, world.fuel + STATION.refuelRate * dt);
    world.hull = Math.min(100, world.hull + STATION.repairRate * dt);
    if (!wasDocked && !world.dockLogged) {
      onEvent('docked');
      world.dockLogged = true;
    }
  } else {
    world.dockLogged = false;
  }

  // Asteroid impacts.
  if (world.asteroidCooldown > 0) world.asteroidCooldown -= dt;
  for (const rock of world.asteroids) {
    rock.rot += rock.spin * dt;
    if (world.asteroidCooldown > 0) continue;
    const d = dist(ship.x, ship.y, rock.x, rock.y);
    if (d < rock.r + SHIP.radius) {
      world.hull -= ASTEROID_DAMAGE;
      world.asteroidCooldown = 1.0;
      world.shake = 7;
      // Shove the ship away from the rock.
      const nx = (ship.x - rock.x) / (d || 1);
      const ny = (ship.y - rock.y) / (d || 1);
      ship.vx = nx * 130 + ship.vx * 0.3;
      ship.vy = ny * 130 + ship.vy * 0.3;
      onEvent('asteroid');
      break;
    }
  }

  // Solar flare zones slowly eat hull.
  for (const zone of world.flareZones) {
    if (dist(ship.x, ship.y, zone.x, zone.y) < zone.radius) {
      world.hull -= FLARE_DAMAGE_PER_SECOND * dt;
      if (world.alarmCooldown <= 0) {
        onEvent('flare');
        world.alarmCooldown = 2.5;
      }
      break;
    }
  }
  if (world.alarmCooldown > 0) world.alarmCooldown -= dt;

  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 22);
  if (world.hull < 0) world.hull = 0;
}
