// STARWARDEN — render.js
// All drawing is procedural canvas: starfield, nebulae, planets, station,
// ship, HUD, discovery log, minimap and the title / win / lose screens.

import { VIEW, WORLD, STATION } from './config.js';

const TAU = Math.PI * 2;

function fmtClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#1a2433';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.fillStyle = '#e8f2ff';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 5, y + h / 2 + 0.5);
}

export function render(ctx, world) {
  const cam = world.camera;
  const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
  const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  drawSpace(ctx, world, cam);
  drawFlareZones(ctx, world, cam);
  drawStation(ctx, world, cam);
  drawPlanets(ctx, world, cam);
  drawDerelicts(ctx, world, cam);
  drawAsteroids(ctx, world, cam);
  drawNavLine(ctx, world, cam);
  drawScanPulse(ctx, world, cam);
  drawShip(ctx, world, cam);

  ctx.restore();

  if (world.screen === 'play' || world.screen === 'win' || world.screen === 'lose') {
    drawHUD(ctx, world);
    drawLogPanel(ctx, world);
    drawMinimap(ctx, world);
    drawHint(ctx, world);
  }
  if (world.banner && world.screen === 'play') drawBanner(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'win') drawEndScreen(ctx, world, true);
  if (world.screen === 'lose') drawEndScreen(ctx, world, false);
}

// ---- space ----

function drawSpace(ctx, world, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#050914');
  g.addColorStop(0.55, '#0a1024');
  g.addColorStop(1, '#04060d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (const n of world.nebulae) {
    const sx = n.x - cam.x * 0.6;
    const sy = n.y - cam.y * 0.6;
    if (sx < -n.r || sx > VIEW.width + n.r || sy < -n.r || sy > VIEW.height + n.r) continue;
    const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    rg.addColorStop(0, n.color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = n.alpha;
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(sx, sy, n.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const s of world.stars) {
    // Parallax field: each star wraps across the screen so it never runs out.
    const wx = (((s.x - cam.x * s.depth) % VIEW.width) + VIEW.width) % VIEW.width;
    const wy = (((s.y - cam.y * s.depth) % VIEW.height) + VIEW.height) % VIEW.height;
    const tw = 0.55 + 0.45 * Math.sin(world.time * 1.7 + s.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dfeaff';
    ctx.beginPath();
    ctx.arc(wx, wy, s.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFlareZones(ctx, world, cam) {
  for (const z of world.flareZones) {
    const sx = z.x - cam.x;
    const sy = z.y - cam.y;
    if (sx < -z.radius || sx > VIEW.width + z.radius || sy < -z.radius || sy > VIEW.height + z.radius) continue;
    const pulse = 0.10 + 0.05 * Math.sin(world.time * 2.4);
    const rg = ctx.createRadialGradient(sx, sy, z.radius * 0.2, sx, sy, z.radius);
    rg.addColorStop(0, `rgba(255, 90, 20, ${pulse + 0.08})`);
    rg.addColorStop(1, 'rgba(255, 90, 20, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(sx, sy, z.radius, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 140, 60, 0.5)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, z.radius, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffb37a';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SOLAR FLARE ZONE', sx, sy - z.radius - 10);
  }
}

// ---- bodies ----

function planetSurface(ctx, p, sx, sy) {
  const g = ctx.createRadialGradient(sx - p.radius * 0.35, sy - p.radius * 0.4, p.radius * 0.1, sx, sy, p.radius);
  g.addColorStop(0, p.colors.light);
  g.addColorStop(0.45, p.colors.base);
  g.addColorStop(1, p.colors.deep);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, TAU);
  ctx.clip();
  ctx.globalAlpha = 0.5;
  if (p.kind === 'gas') {
    // Horizontal bands.
    for (let i = 0; i < 7; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? p.colors.light : p.colors.deep;
      const by = sy - p.radius + (i + 0.5) * (2 * p.radius / 7);
      ctx.fillRect(sx - p.radius, by - p.radius * 0.07, p.radius * 2, p.radius * 0.14);
    }
    // One great storm spot.
    ctx.fillStyle = p.colors.light;
    ctx.beginPath();
    ctx.ellipse(sx + p.radius * 0.3, sy + p.radius * 0.25, p.radius * 0.28, p.radius * 0.14, 0, 0, TAU);
    ctx.fill();
  } else if (p.kind === 'ocean') {
    ctx.fillStyle = p.colors.deep;
    for (let i = 0; i < 5; i += 1) {
      const ax = sx + Math.sin(i * 2.3) * p.radius * 0.5;
      const ay = sy + Math.cos(i * 1.7) * p.radius * 0.45;
      ctx.beginPath();
      ctx.ellipse(ax, ay, p.radius * 0.34, p.radius * 0.2, i, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(sx - p.radius * 0.3, sy - p.radius * 0.55, p.radius * 0.3, p.radius * 0.1, -0.4, 0, TAU);
    ctx.fill();
  } else if (p.kind === 'desert' || p.kind === 'volcanic') {
    ctx.strokeStyle = p.kind === 'volcanic' ? '#ffb13c' : p.colors.deep;
    ctx.lineWidth = p.kind === 'volcanic' ? 3 : 2;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      const y0 = sy - p.radius * 0.6 + i * p.radius * 0.4;
      ctx.moveTo(sx - p.radius, y0);
      ctx.bezierCurveTo(sx - p.radius * 0.3, y0 + 14, sx + p.radius * 0.3, y0 - 14, sx + p.radius, y0);
      ctx.stroke();
    }
    if (p.kind === 'volcanic') {
      ctx.fillStyle = '#ff5a1e';
      ctx.beginPath();
      ctx.arc(sx + p.radius * 0.35, sy - p.radius * 0.2, 6, 0, TAU);
      ctx.fill();
    }
  } else if (p.kind === 'ice') {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      const x0 = sx - p.radius + i * p.radius * 0.45;
      ctx.moveTo(x0, sy - p.radius);
      ctx.lineTo(x0 + p.radius * 0.2, sy + p.radius);
      ctx.stroke();
    }
  } else if (p.kind === 'jungle') {
    ctx.fillStyle = p.colors.light;
    for (let i = 0; i < 8; i += 1) {
      const ax = sx + Math.sin(i * 3.1) * p.radius * 0.6;
      const ay = sy + Math.cos(i * 2.2) * p.radius * 0.55;
      ctx.beginPath();
      ctx.arc(ax, ay, p.radius * 0.16, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();

  // Atmosphere rim.
  ctx.strokeStyle = p.colors.atmo;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius + 2, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawPlanets(ctx, world, cam) {
  for (const p of world.planets) {
    const sx = p.x - cam.x;
    const sy = p.y - cam.y;
    if (sx < -p.radius - 160 || sx > VIEW.width + p.radius + 160
      || sy < -p.radius - 80 || sy > VIEW.height + p.radius + 80) continue;
    planetSurface(ctx, p, sx, sy);

    // Survey progress ring while surveying.
    if (world.survey.planet === p && world.survey.progress > 0) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(sx, sy, p.radius + 10, -Math.PI / 2, -Math.PI / 2 + TAU * world.survey.progress);
      ctx.stroke();
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`SURVEYING ${Math.round(world.survey.progress * 100)}%`, sx, sy - p.radius - 22);
    }

    // Name + status under the planet.
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(p.name.toUpperCase(), sx, sy + p.radius + 20);
    ctx.font = '12px monospace';
    if (p.surveyed) {
      ctx.fillStyle = '#7ddb8f';
      ctx.fillText('SURVEYED ✓', sx, sy + p.radius + 37);
    } else if (p.scanned) {
      ctx.fillStyle = '#ffd94d';
      ctx.fillText(`${p.resourceName} detected`, sx, sy + p.radius + 37);
    } else {
      ctx.fillStyle = '#9fb4cc';
      ctx.fillText('Unscanned — press SPACE near it', sx, sy + p.radius + 37);
    }

    // In-range hint for the survey key.
    if (world.survey.planet === p && !p.surveyed) {
      ctx.fillStyle = '#e8f2ff';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('HOLD E TO SURVEY', sx, sy + p.radius + 55);
    }
  }
}

function drawStation(ctx, world, cam) {
  const sx = STATION.x - cam.x;
  const sy = STATION.y - cam.y;
  const r = STATION.radius;
  ctx.save();
  ctx.translate(sx, sy);
  // Docking ring.
  ctx.strokeStyle = '#8fb8d8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#d8ecff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r - 9, 0, TAU);
  ctx.stroke();
  // Spokes + hub.
  ctx.strokeStyle = '#8fb8d8';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + world.time * 0.05;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
    ctx.lineTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, TAU);
  ctx.fill();
  // Blinking dock lights.
  const blink = Math.sin(world.time * 4) > 0;
  ctx.fillStyle = blink ? '#ff5a5a' : '#7a2020';
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 3.5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  // Dock radius + label.
  ctx.strokeStyle = world.docked ? 'rgba(125,219,143,0.8)' : 'rgba(143,184,216,0.35)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sx, sy, 220, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = '#d8ecff';
  ctx.fillText('HALCYON GATE', sx, sy + r + 20);
  ctx.font = '12px monospace';
  ctx.fillStyle = world.docked ? '#7ddb8f' : '#9fb4cc';
  ctx.fillText(world.docked ? 'DOCKED — refuel + repair' : 'Home station — refuel + repair', sx, sy + r + 37);
}

function drawDerelicts(ctx, world, cam) {
  for (const d of world.derelicts) {
    const sx = d.x - cam.x;
    const sy = d.y - cam.y;
    if (sx < -60 || sx > VIEW.width + 60 || sy < -60 || sy > VIEW.height + 60) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(0.6);
    ctx.fillStyle = d.salvaged ? '#4a5566' : '#9aa7b8';
    ctx.fillRect(-16, -6, 32, 12);
    ctx.fillStyle = d.salvaged ? '#39424f' : '#6b7a8c';
    ctx.fillRect(10, -10, 10, 8);
    ctx.fillRect(-24, -3, 8, 6);
    ctx.restore();
    if (!d.salvaged) {
      const blink = Math.sin(world.time * 3 + d.id * 2) > 0;
      ctx.fillStyle = blink ? '#ff5a5a' : '#5a1010';
      ctx.beginPath();
      ctx.arc(sx, sy - 10, 3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DERELICT — fly close to salvage', sx, sy + 28);
    }
  }
}

function drawAsteroids(ctx, world, cam) {
  for (const rock of world.asteroids) {
    const sx = rock.x - cam.x;
    const sy = rock.y - cam.y;
    if (sx < -rock.r - 10 || sx > VIEW.width + rock.r + 10
      || sy < -rock.r - 10 || sy > VIEW.height + rock.r + 10) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.rot);
    ctx.fillStyle = `rgb(${rock.shade},${rock.shade + 8},${rock.shade + 16})`;
    ctx.beginPath();
    rock.verts.forEach(([vx, vy], i) => {
      const px = vx * rock.r;
      const py = vy * rock.r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawNavLine(ctx, world, cam) {
  if (!world.navTarget) return;
  const sx = world.ship.x - cam.x;
  const sy = world.ship.y - cam.y;
  const tx = world.navTarget.x - cam.x;
  const ty = world.navTarget.y - cam.y;
  ctx.strokeStyle = 'rgba(255, 217, 77, 0.75)';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`NAV → ${world.navTarget.label}`, tx, ty - 12);
  ctx.strokeStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(tx, ty, 8, 0, TAU);
  ctx.stroke();
}

function drawScanPulse(ctx, world, cam) {
  if (!world.scan) return;
  const t = world.scan.t; // 0..1
  const radius = 40 + t * 560;
  const sx = world.scan.x - cam.x;
  const sy = world.scan.y - cam.y;
  ctx.strokeStyle = `rgba(89, 200, 239, ${0.9 * (1 - t)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, radius, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = `rgba(89, 200, 239, ${0.45 * (1 - t)})`;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(sx, sy, radius * 0.85, 0, TAU);
  ctx.stroke();
}

function drawShip(ctx, world, cam) {
  const ship = world.ship;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  // Engine flame.
  if (ship.thrusting) {
    const flick = 14 + Math.sin(world.time * 40) * 5 + Math.random() * 4;
    const len = ship.boosting ? flick * 1.9 : flick;
    const g = ctx.createLinearGradient(-12, 0, -12 - len, 0);
    g.addColorStop(0, '#fff3b0');
    g.addColorStop(0.5, '#ff9a3c');
    g.addColorStop(1, 'rgba(255, 60, 20, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(-12 - len, 0);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a survey arrow with swept wings.
  ctx.fillStyle = '#e8eef5';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2a6f9e';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#59c8ef';
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, TAU);
  ctx.fill();
  // Survey dish.
  ctx.strokeStyle = '#c9d6e2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-8, 0, 5, -Math.PI / 2 - 0.9, -Math.PI / 2 + 0.9);
  ctx.stroke();
  ctx.restore();

  // Low-fuel / low-hull warning ring.
  if ((world.fuel < 20 || world.hull < 25) && Math.sin(world.time * 6) > 0) {
    ctx.strokeStyle = '#ff5a5a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, TAU);
    ctx.stroke();
  }
}

// ---- HUD ----

function drawHUD(ctx, world) {
  ctx.fillStyle = 'rgba(4, 10, 22, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, 52);
  ctx.fillStyle = '#2a3a52';
  ctx.fillRect(0, 52, VIEW.width, 1);

  // Title block.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('STARWARDEN', 14, 21);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = '11px monospace';
  ctx.fillText('KSV Kestrel · Veyl Reach', 14, 39);

  bar(ctx, 220, 12, 150, 15, world.fuel / 100, world.fuel < 20 ? '#ff5a5a' : '#59c8ef', `FUEL ${Math.round(world.fuel)}%`);
  bar(ctx, 220, 31, 150, 15, world.hull / 100, world.hull < 25 ? '#ff5a5a' : '#7ddb8f', `HULL ${Math.round(world.hull)}%`);

  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = '#e8f2ff';
  const r = world.resources;
  ctx.fillText(`He-3 ${r.he3}`, 392, 21);
  ctx.fillText(`Crystals ${r.crystals}`, 392, 41);
  ctx.fillText(`Biomass ${r.biomass}`, 500, 21);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`Credits ${world.credits}`, 500, 41);

  ctx.fillStyle = '#7ddb8f';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`SURVEY ${world.surveyedCount}/6`, 660, 21);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = '11px monospace';
  ctx.fillText(world.surveyedCount >= 6 ? 'Return to Halcyon Gate!' : 'Survey all six planets', 660, 39);

  // Mission clock, top right.
  const urgent = world.timeLeft < 60;
  ctx.textAlign = 'right';
  ctx.fillStyle = urgent && Math.sin(world.time * 6) > 0 ? '#ff5a5a' : '#e8f2ff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(fmtClock(world.timeLeft), VIEW.width - 16, 24);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = '11px monospace';
  ctx.fillText('MISSION CLOCK', VIEW.width - 16, 42);
  ctx.textAlign = 'left';
}

function drawLogPanel(ctx, world) {
  const x = VIEW.width - 376;
  const y = 64;
  const w = 360;
  const entries = world.log.entries.slice(0, 6);
  const h = 30 + entries.length * 19 + 8;
  ctx.fillStyle = 'rgba(4, 10, 22, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#2a3a52';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 10, y + 19);
  ctx.font = '11px monospace';
  const maxW = w - 20;
  entries.forEach((e, i) => {
    const ey = y + 40 + i * 19;
    let line = `${e.stamp}  ${e.text}`;
    while (line.length > 1 && ctx.measureText(line).width > maxW) {
      line = `${line.slice(0, -2)}…`;
    }
    ctx.fillStyle = i === 0 ? '#e8f2ff' : '#9fb4cc';
    ctx.fillText(line, x + 10, ey);
  });
  if (entries.length === 0) {
    ctx.fillStyle = '#9fb4cc';
    ctx.fillText('No discoveries yet — scan, then survey.', x + 10, y + 40);
  }
}

function drawMinimap(ctx, world) {
  const mw = 190;
  const mh = 142;
  const x = VIEW.width - mw - 14;
  const y = VIEW.height - mh - 14;
  const sx = mw / WORLD.width;
  const my = (mh - 14) / WORLD.height;
  const mapX = (wx) => x + wx * sx;
  const mapY = (wy) => y + 14 + wy * my;
  ctx.fillStyle = 'rgba(4, 10, 22, 0.72)';
  ctx.fillRect(x, y, mw, mh);
  ctx.strokeStyle = '#2a3a52';
  ctx.strokeRect(x + 0.5, y + 0.5, mw, mh);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR MAP', x + 6, y + 13);
  // Flare zones.
  ctx.fillStyle = 'rgba(255, 90, 20, 0.35)';
  for (const z of world.flareZones) {
    ctx.beginPath();
    ctx.arc(mapX(z.x), mapY(z.y), z.radius * sx, 0, TAU);
    ctx.fill();
  }
  // Planets: green = surveyed, yellow = scanned, grey = unknown.
  for (const p of world.planets) {
    ctx.fillStyle = p.surveyed ? '#7ddb8f' : p.scanned ? '#ffd94d' : '#8fa8c0';
    ctx.beginPath();
    ctx.arc(mapX(p.x), mapY(p.y), p.surveyed ? 4.5 : 3.5, 0, TAU);
    ctx.fill();
  }
  // Station.
  ctx.fillStyle = '#59c8ef';
  ctx.fillRect(mapX(STATION.x) - 3, mapY(STATION.y) - 3, 6, 6);
  // Ship.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mapX(world.ship.x), mapY(world.ship.y), 3, 0, TAU);
  ctx.fill();
  // Viewport rectangle.
  ctx.strokeStyle = 'rgba(232, 242, 255, 0.5)';
  ctx.strokeRect(mapX(world.camera.x), mapY(world.camera.y), VIEW.width * sx, VIEW.height * my);
}

function drawHint(ctx, world) {
  ctx.fillStyle = 'rgba(4, 10, 22, 0.6)';
  ctx.fillRect(14, VIEW.height - 30, 560, 18);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('W thrust · A/D turn · S brake · SHIFT boost · SPACE scan · E survey · Click set nav · M mute', 20, VIEW.height - 17);
}

function drawBanner(ctx, world) {
  const b = world.banner;
  const age = world.time - b.t;
  if (age > 3) return;
  const alpha = age < 0.3 ? age / 0.3 : age > 2.2 ? Math.max(0, (3 - age) / 0.8) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4, 10, 22, 0.55)';
  ctx.fillRect(0, 240, VIEW.width, 110);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 52px monospace';
  ctx.fillText(b.title, VIEW.width / 2, 292);
  ctx.fillStyle = '#e8f2ff';
  ctx.font = 'bold 19px monospace';
  ctx.fillText(b.sub, VIEW.width / 2, 328);
  ctx.restore();
}

// ---- screens ----

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 84px monospace';
  ctx.fillText('STARWARDEN', VIEW.width / 2, 210);
  ctx.fillStyle = '#e8f2ff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('Survey starship KSV Kestrel  ·  Sector Veyl Reach', VIEW.width / 2, 252);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = '16px monospace';
  ctx.fillText('Six uncharted planets. One 12-minute window. Map them all —', VIEW.width / 2, 300);
  ctx.fillText('then bring the Kestrel home to Halcyon Gate.', VIEW.width / 2, 324);

  ctx.fillStyle = '#e8f2ff';
  ctx.font = '15px monospace';
  const lines = [
    'W / ↑  thrust      A / D  turn      S  brake      SHIFT  boost',
    'SPACE  scan pulse      E (hold)  survey planet      CLICK  set nav target',
    'Dock at Halcyon Gate to refuel + repair  ·  Avoid the asteroid belt + flare zones',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 392 + i * 26));

  if (world.frozen || Math.sin(world.time * 3) > -0.2) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('— PRESS ENTER TO LAUNCH —', VIEW.width / 2, 520);
  }
  ctx.fillStyle = '#5a6f88';
  ctx.font = '12px monospace';
  ctx.fillText('A make.fun entry · all art procedural · no network requests', VIEW.width / 2, 690);
}

function drawEndScreen(ctx, world, won) {
  ctx.fillStyle = won ? 'rgba(6, 26, 12, 0.72)' : 'rgba(26, 6, 6, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7ddb8f' : '#ff7a7a';
  ctx.font = 'bold 56px monospace';
  ctx.fillText(won ? 'MISSION COMPLETE' : 'MISSION FAILED', VIEW.width / 2, 190);
  ctx.fillStyle = '#e8f2ff';
  ctx.font = '20px monospace';
  if (won) {
    ctx.fillText('All six planets surveyed. The Veyl Reach is mapped.', VIEW.width / 2, 232);
  } else {
    ctx.fillText(world.loseReason || 'The Kestrel did not come home.', VIEW.width / 2, 232);
  }

  const stats = won && world.winStats
    ? [
      `Survey credits      ${world.winStats.credits}`,
      `Time bonus (${world.winStats.timeLeft}s left × 2)   ${world.winStats.timeBonus}`,
      `TOTAL SCORE         ${world.winStats.total}`,
    ]
    : [
      `Planets surveyed    ${world.surveyedCount} / 6`,
      `Credits earned      ${world.credits}`,
      `Resources           He-3 ${world.resources.he3} · Crystals ${world.resources.crystals} · Biomass ${world.resources.biomass}`,
    ];
  ctx.font = 'bold 19px monospace';
  stats.forEach((line, i) => {
    ctx.fillStyle = i === stats.length - 1 && won ? '#ffd94d' : '#e8f2ff';
    ctx.fillText(line, VIEW.width / 2, 310 + i * 34);
  });

  if (world.frozen || Math.sin(world.time * 3) > -0.2) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('— PRESS ENTER TO FLY AGAIN —', VIEW.width / 2, 560);
  }
}
