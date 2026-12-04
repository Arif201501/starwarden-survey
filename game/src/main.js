// STARWARDEN — main.js
// Game loop + state machine. Title → play → win / lose, with Enter to
// start and restart. Screenshot mode (?shot=...&seed=...) freezes a staged
// deterministic state and renders it, so captures are reproducible.

import { VIEW, WORLD, STATION } from './config.js';
import { createWorld, resetWorld, updateCamera } from './world.js';
import { updateShip, updateHazards } from './ship.js';
import { fireScan, updateSurvey, updateDerelicts, checkWin } from './scan.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { addLog } from './log.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7) || 7;

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();

const log = (text) => addLog(world.log, text, world.timeLeft);

function startRun() {
  resetWorld(world);
  world.log = { entries: [] };
  world.screen = 'play';
  log('KSV Kestrel launched — survey all six planets');
  log('Dock at Halcyon Gate to refuel + repair');
  audio.ensure();
}

function lose(reason) {
  world.screen = 'lose';
  world.loseReason = reason;
  audio.setThrust(false, false);
  audio.alarm();
}

function onHazardEvent(kind) {
  if (kind === 'asteroid') {
    log('Hull impact! Asteroid strike −8');
    audio.thud();
  } else if (kind === 'flare') {
    log('Warning: solar flare erosion');
    audio.alarm();
  } else if (kind === 'docked') {
    log('Docked at Halcyon Gate: refuel + repair');
    audio.chime();
  }
}

function step(dt) {
  world.time += dt;

  if (world.screen === 'title') {
    // Gentle drift behind the title screen.
    updateCamera(world, VIEW.width, VIEW.height);
    return;
  }
  if (world.screen === 'win' || world.screen === 'lose') return;

  // --- play ---
  world.timeLeft -= dt;
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    lose('Mission window closed — the 12 minutes ran out.');
    return;
  }

  if (input.scanPressed) {
    if (fireScan(world, log)) audio.ping();
  }
  if (input.click) {
    const wx = input.click.x + world.camera.x;
    const wy = input.click.y + world.camera.y;
    // Snap the nav target to the nearest planet if the click is close to one.
    let best = null;
    let bestD = 130;
    for (const p of world.planets) {
      const d = Math.hypot(wx - p.x, wy - p.y);
      if (d < p.radius + bestD) { best = p; bestD = d; }
    }
    if (best) world.navTarget = { x: best.x, y: best.y, label: best.name };
    else if (Math.hypot(wx - STATION.x, wy - STATION.y) < STATION.radius + 130) {
      world.navTarget = { x: STATION.x, y: STATION.y, label: STATION.name };
    } else {
      world.navTarget = { x: Math.max(0, Math.min(WORLD.width, wx)), y: Math.max(0, Math.min(WORLD.height, wy)), label: 'Waypoint' };
    }
  }

  updateShip(world, input, dt);
  updateHazards(world, dt, onHazardEvent);
  updateSurvey(world, input.survey, dt, log);
  updateDerelicts(world, log);

  // Scan pulse animation.
  if (world.scan) {
    world.scan.t += dt / 1.1;
    if (world.scan.t >= 1) world.scan = null;
  }
  if (world.scanCooldown > 0) world.scanCooldown -= dt;

  // Discovery banner lifetime.
  if (world.banner && world.time - world.banner.t > 3) world.banner = null;

  // Survey-complete fanfare: play once when the banner appears.
  if (world.banner && !world.banner.sounded) {
    world.banner.sounded = true;
    if (world.banner.title === 'DISCOVERY') audio.fanfare();
    else audio.chime();
  }

  audio.setThrust(world.ship.thrusting, world.ship.boosting);

  // Lose conditions.
  if (world.fuel <= 0) {
    lose('Out of fuel — KSV Kestrel drifts dark in the Reach.');
    return;
  }
  if (world.hull <= 0) {
    lose('Hull breach — KSV Kestrel broke apart in the Reach.');
    return;
  }

  // Win condition: 6/6 surveyed and home at the gate.
  if (checkWin(world)) {
    audio.win();
    log('All planets surveyed — mission complete!');
  }

  updateCamera(world, VIEW.width, VIEW.height);
}

let last = performance.now();
let shotMode = false;

if (shotName) {
  // Screenshot mode: stage the deterministic scene, render it frozen.
  const staged = stageShot(shotName, world);
  shotMode = true;
  // Keep the banner visible: its age is measured against world.time.
  render(ctx, world);
  // Re-render on animation frames so twinkle/flame stay alive in the capture
  // window, but never advance the simulation.
  const frozenRender = () => {
    render(ctx, world);
    requestAnimationFrame(frozenRender);
  };
  requestAnimationFrame(frozenRender);
} else {
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (input.mutePressed) {
      audio.setMuted(!audio.muted);
      input.muted = audio.muted;
    }
    if (input.enterPressed) {
      if (world.screen !== 'play') startRun();
    }
    if (input.scanPressed && world.screen === 'title') audio.ensure();

    step(dt);
    render(ctx, world);
    input.clearEdges();
    requestAnimationFrame(loop);
  };
  updateCamera(world, VIEW.width, VIEW.height);
  requestAnimationFrame(loop);
}

export { shotMode };
