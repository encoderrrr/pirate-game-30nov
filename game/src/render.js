// Everything the eye sees: the charted sea, the ships with their own
// silhouettes, the cannon arc drawn on the water, the crew and cargo panel
// and the little chart in the corner.
import { VIEW, CANNON, SHIP } from './config.js';
import { clamp } from './random.js';
import { arcPoints } from './cannon.js';
import { windFactor } from './ship.js';

const SEA_DEEP = '#0d3b4d';
const SEA_SHALLOW = '#14607a';
const SAND = '#e8d39a';
const GRASS = '#4d8a4a';
const PARCHMENT = '#efe3c2';
const INK = '#2a2118';

function drawSea(ctx, camera, time, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, SEA_SHALLOW);
  grad.addColorStop(1, SEA_DEEP);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Chart grid: faint latitude and longitude lines across the whole sea.
  ctx.strokeStyle = 'rgba(239, 227, 194, 0.07)';
  ctx.lineWidth = 1;
  const step = 200;
  const x0 = -((camera.x % step) + step) % step;
  const y0 = -((camera.y % step) + step) % step;
  ctx.beginPath();
  for (let x = x0; x < VIEW.width; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, VIEW.height); }
  for (let y = y0; y < VIEW.height; y += step) { ctx.moveTo(0, y); ctx.lineTo(VIEW.width, y); }
  ctx.stroke();
  // Swell: long slow wave strokes drifting with the wind.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i += 1) {
    const wx = ((i * 173.3 + time * 12) % (VIEW.width + 240)) - 120;
    const wy = (i * 97.7) % VIEW.height;
    const len = 26 + (i % 5) * 9;
    ctx.beginPath();
    ctx.moveTo(wx, wy + Math.sin(time * 0.8 + i) * 3);
    ctx.quadraticCurveTo(wx + len / 2, wy + Math.sin(time * 0.8 + i) * 3 - 4, wx + len, wy + Math.sin(time * 0.8 + i) * 3);
    ctx.stroke();
  }
  // Sea monsters and compass roses printed on the chart, far apart.
  drawChartRose(ctx, 300 - camera.x, 300 - camera.y, time);
  drawChartRose(ctx, 2900 - camera.x, 2100 - camera.y, time);
}

function drawChartRose(ctx, x, y, time) {
  if (x < -80 || x > VIEW.width + 80 || y < -80 || y > VIEW.height + 80) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(239, 227, 194, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 + time * 0.02;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
    ctx.lineTo(Math.cos(a) * 46, Math.sin(a) * 46);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(239, 227, 194, 0.4)';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -52);
  ctx.restore();
}

function drawIsland(ctx, island, camera, time) {
  const x = island.x - camera.x;
  const y = island.y - camera.y;
  if (x < -island.radius - 60 || x > VIEW.width + island.radius + 60 || y < -island.radius - 60 || y > VIEW.height + island.radius + 60) return;
  // Sand ring, then green heart, then palms.
  ctx.fillStyle = SAND;
  ctx.beginPath();
  ctx.arc(x, y, island.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GRASS;
  ctx.beginPath();
  ctx.arc(x, y, island.radius * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, island.radius * 0.94, 0, Math.PI * 2);
  ctx.stroke();
  for (const palm of island.palms) {
    const px = palm.x - camera.x;
    const py = palm.y - camera.y;
    ctx.strokeStyle = '#5a3d22';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + palm.lean * 12, py - 14);
    ctx.stroke();
    ctx.strokeStyle = '#2f7a33';
    ctx.lineWidth = 2;
    for (let f = 0; f < 4; f += 1) {
      const a = -Math.PI / 2 + (f - 1.5) * 0.5 + Math.sin(time + px) * 0.06;
      ctx.beginPath();
      ctx.moveTo(px + palm.lean * 12, py - 14);
      ctx.lineTo(px + palm.lean * 12 + Math.cos(a) * 12, py - 14 + Math.sin(a) * 12);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(42, 33, 24, 0.85)';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(island.name, x, y + island.radius * 0.45);
}

function drawPort(ctx, port, camera, time) {
  const x = port.x - camera.x;
  const y = port.y - camera.y;
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.arc(x, y, port.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(x - 70, y - 14, 140, 28);
  ctx.fillStyle = '#8a6a42';
  for (let i = -2; i <= 2; i += 1) {
    ctx.fillRect(x + i * 26 - 9, y - 34, 18, 22);
    ctx.fillStyle = '#b3402e';
    ctx.beginPath();
    ctx.moveTo(x + i * 26 - 11, y - 34);
    ctx.lineTo(x + i * 26, y - 46);
    ctx.lineTo(x + i * 26 + 11, y - 34);
    ctx.fill();
    ctx.fillStyle = '#8a6a42';
  }
  ctx.strokeStyle = 'rgba(255, 215, 130, 0.5)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, port.radius + 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚓ PORT GULL — sell cargo, mend hull', x, y + port.radius + 42);
}

function drawTreasure(ctx, treasure, camera, time) {
  if (treasure.dug) return;
  const x = treasure.x - camera.x;
  const y = treasure.y - camera.y;
  const pulse = 1 + Math.sin(time * 3) * 0.12;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, -10); ctx.lineTo(10, 10);
  ctx.moveTo(10, -10); ctx.lineTo(-10, 10);
  ctx.stroke();
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(-11, 8, 22, 14);
  ctx.fillStyle = '#e8c85a';
  ctx.fillRect(-11, 8, 22, 4);
  ctx.restore();
  if (treasure.progress > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x - 30, y - 34, 60, 8);
    ctx.fillStyle = '#e8c85a';
    ctx.fillRect(x - 29, y - 33, 58 * treasure.progress, 6);
  }
}

/** A ship drawn in code: hull, deck, masts and sails. Crimson sails are the
 *  Salt Fox; black sails are the raiders — tell them apart by silhouette. */
function drawShip(ctx, x, y, angle, opts) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (opts.sinking > 0) {
    ctx.rotate(Math.sin(opts.sinking * 2) * 0.12 * opts.sinking);
    ctx.globalAlpha = clamp(1 - opts.sinking * 0.45, 0, 1);
    ctx.translate(0, opts.sinking * 14);
  }
  // Wake foam behind the stern.
  if (opts.speed > 20) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-SHIP.length / 2, -6);
    ctx.lineTo(-SHIP.length / 2 - 18 - opts.speed * 0.12, -10);
    ctx.moveTo(-SHIP.length / 2, 6);
    ctx.lineTo(-SHIP.length / 2 - 18 - opts.speed * 0.12, 10);
    ctx.stroke();
  }
  // Hull: a long pointed shape with a stern castle.
  ctx.fillStyle = opts.hullColor;
  ctx.beginPath();
  ctx.moveTo(SHIP.length / 2, 0);
  ctx.quadraticCurveTo(SHIP.length / 2 - 8, -SHIP.beam / 2, 0, -SHIP.beam / 2);
  ctx.lineTo(-SHIP.length / 2 + 8, -SHIP.beam / 2 + 3);
  ctx.quadraticCurveTo(-SHIP.length / 2 - 6, 0, -SHIP.length / 2 + 8, SHIP.beam / 2 - 3);
  ctx.lineTo(0, SHIP.beam / 2);
  ctx.quadraticCurveTo(SHIP.length / 2 - 8, SHIP.beam / 2, SHIP.length / 2, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = opts.deckColor;
  ctx.fillRect(-SHIP.length / 2 + 12, -SHIP.beam / 2 + 4, SHIP.length - 26, SHIP.beam - 8);
  // Stern castle and bowsprit.
  ctx.fillStyle = opts.hullColor;
  ctx.fillRect(-SHIP.length / 2 + 2, -SHIP.beam / 2 + 2, 12, SHIP.beam - 4);
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(SHIP.length / 2, 0);
  ctx.lineTo(SHIP.length / 2 + 14, 0);
  ctx.stroke();
  // Masts and sails: two triangular sails, full when the sail is set.
  const sailScale = opts.sailFractions[opts.sail];
  if (sailScale > 0) {
    ctx.fillStyle = opts.sailColor;
    ctx.globalAlpha = 0.95;
    for (const mx of [-8, 17]) {
      ctx.beginPath();
      ctx.moveTo(mx, -SHIP.beam / 2 - 32 * sailScale);
      ctx.lineTo(mx - 16 * sailScale, 2);
      ctx.lineTo(mx + 16 * sailScale, 2);
      ctx.closePath();
      ctx.fill();
      // A pale seam so even black sails read against the dark sea.
      ctx.strokeStyle = opts.sailSeam || 'rgba(239, 227, 194, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = opts.flagColor;
    ctx.beginPath();
    ctx.moveTo(-8, -SHIP.beam / 2 - 32 * sailScale);
    ctx.lineTo(8, -SHIP.beam / 2 - 27 * sailScale);
    ctx.lineTo(-8, -SHIP.beam / 2 - 22 * sailScale);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 2;
  for (const mx of [-8, 17]) {
    ctx.beginPath();
    ctx.moveTo(mx, -SHIP.beam / 2 - 32 * sailScale);
    ctx.lineTo(mx, SHIP.beam / 2 - 2);
    ctx.stroke();
  }
  if (opts.damageFlash > 0) {
    ctx.globalAlpha = Math.min(0.7, opts.damageFlash);
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.ellipse(0, 0, SHIP.length / 2, SHIP.beam / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawCannonArc(ctx, ship, aimAngle, camera) {
  const x = ship.x - camera.x;
  const y = ship.y - camera.y;
  const points = arcPoints(ship.x, ship.y, aimAngle);
  // Range fan on the water.
  ctx.fillStyle = 'rgba(255, 214, 90, 0.10)';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, CANNON.range, aimAngle - CANNON.arcHalfAngle, aimAngle + CANNON.arcHalfAngle);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 214, 90, 0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.arc(x, y, CANNON.range, aimAngle - CANNON.arcHalfAngle, aimAngle + CANNON.arcHalfAngle);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(aimAngle - CANNON.arcHalfAngle) * CANNON.range, y + Math.sin(aimAngle - CANNON.arcHalfAngle) * CANNON.range);
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(aimAngle + CANNON.arcHalfAngle) * CANNON.range, y + Math.sin(aimAngle + CANNON.arcHalfAngle) * CANNON.range);
  ctx.stroke();
  ctx.setLineDash([]);
  // Landing dots along the shot's path.
  for (const p of points) {
    ctx.fillStyle = 'rgba(255, 214, 90, 0.8)';
    ctx.beginPath();
    ctx.arc(p.x - camera.x, p.y - camera.y, p.r > CANNON.range * 0.9 ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Muzzle flash when the guns just fired.
  if (ship.reload > 1.45) {
    ctx.fillStyle = 'rgba(255, 190, 60, 0.85)';
    ctx.beginPath();
    ctx.arc(x + Math.cos(aimAngle) * 30, y + Math.sin(aimAngle) * 30, 12, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, particles, camera) {
  for (const p of particles) {
    const x = p.x - camera.x;
    const y = p.y - camera.y;
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(x, y, p.size * (1 + (1 - p.life / p.maxLife) * 1.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPickup(ctx, pickup, camera, time) {
  const x = pickup.x - camera.x;
  const y = pickup.y - camera.y + Math.sin(time * 2 + pickup.bob) * 3;
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(x - 10, y - 7, 20, 14);
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 10, y - 7, 20, 14);
  ctx.fillStyle = pickup.kind === 'balls' ? '#2a2a2a' : '#e8c85a';
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
}

/** The crew and cargo panel: hull, crew, cargo, gold, balls and the wind. */
function drawPanel(ctx, game) {
  const ship = game.player;
  const x = 16;
  const y = 16;
  const w = 268;
  const h = 196;
  ctx.fillStyle = 'rgba(239, 227, 194, 0.94)';
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('⚓ SALT FOX — crew & cargo', x + 14, y + 26);
  ctx.font = '15px Georgia, serif';
  // Hull bar.
  ctx.fillText('Hull', x + 14, y + 52);
  ctx.fillStyle = '#c9b896';
  ctx.fillRect(x + 64, y + 40, 180, 14);
  ctx.fillStyle = ship.hull > 50 ? '#4d8a4a' : ship.hull > 25 ? '#d98a2b' : '#b3402e';
  ctx.fillRect(x + 64, y + 40, 180 * (ship.hull / SHIP.maxHull), 14);
  ctx.fillStyle = INK;
  ctx.fillText(`${Math.round(ship.hull)}`, x + 248, y + 52);
  const rows = [
    `Crew   ${ship.crew} / ${SHIP.maxCrew}  — reload ${game.reloadSeconds.toFixed(1)}s`,
    `Cargo  ${ship.cargo} / ${SHIP.maxCargo} crates  — slows the ship`,
    `Gold   ${ship.gold} doubloons   •   Sunk ${game.sunk}`,
    `Shot   ${ship.balls} balls  •  Sails ${['furled', 'half', 'full'][ship.sail]}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, x + 14, y + 78 + i * 22));
  // Wind arrow and strength.
  const wx = x + 228;
  const wy = y + 168;
  ctx.save();
  ctx.translate(wx, wy);
  ctx.rotate(game.world.wind.direction);
  ctx.fillStyle = '#2a6a8a';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Wind ${Math.round(game.world.wind.speed)} kn`, x + 14, y + 172);
  const wf = windFactor(ship.angle, game.world.wind.direction);
  ctx.fillText(wf > 0.8 ? '— running free!' : wf < 0.4 ? '— beating into the wind' : '— on a reach', x + 14, y + 188);
}

/** The little chart: islands, port, treasure, enemies and the player. */
function drawChart(ctx, game) {
  const size = 190;
  const x = VIEW.width - size - 16;
  const y = 16;
  const sx = size / game.world.bounds.width;
  const sy = size / game.world.bounds.height;
  ctx.fillStyle = 'rgba(239, 227, 194, 0.92)';
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, size, size, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#14607a';
  ctx.fillRect(x + 6, y + 6, size - 12, size - 12);
  for (const island of game.world.islands) {
    ctx.fillStyle = SAND;
    ctx.beginPath();
    ctx.arc(x + 6 + island.x * sx, y + 6 + island.y * sy, Math.max(3, island.radius * sx), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.arc(x + 6 + game.world.port.x * sx, y + 6 + game.world.port.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const t of game.world.treasures) {
    if (t.dug) continue;
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 2;
    const tx = x + 6 + t.x * sx;
    const ty = y + 6 + t.y * sy;
    ctx.beginPath();
    ctx.moveTo(tx - 4, ty - 4); ctx.lineTo(tx + 4, ty + 4);
    ctx.moveTo(tx + 4, ty - 4); ctx.lineTo(tx - 4, ty + 4);
    ctx.stroke();
  }
  for (const enemy of game.enemies) {
    if (enemy.sinking > 0) continue;
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(x + 6 + enemy.x * sx, y + 6 + enemy.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const px = x + 6 + game.player.x * sx;
  const py = y + 6 + game.player.y * sy;
  ctx.fillStyle = '#b3402e';
  ctx.beginPath();
  ctx.arc(px, py, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(px, py, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE CHART', x + 8, y + size - 8);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHintBar(ctx, game) {
  ctx.fillStyle = 'rgba(20, 30, 40, 0.72)';
  ctx.fillRect(0, VIEW.height - 34, VIEW.width, 34);
  ctx.fillStyle = '#efe3c2';
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'center';
  let hint = '← → steer   •   ↑ ↓ sails   •   mouse aims, click / Space fires   •   E digs treasure & trades at Port Gull   •   M music';
  if (game.nearTreasure) hint = 'Press E to dig for the buried treasure!';
  else if (game.inPort) hint = 'At Port Gull — press E to sell cargo and mend the hull!';
  ctx.fillText(hint, VIEW.width / 2, VIEW.height - 12);
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(10, 25, 35, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4e6b8';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('SALT & THUNDER', VIEW.width / 2, 190);
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillStyle = '#e8c85a';
  ctx.fillText('A pirate voyage on a charted sea', VIEW.width / 2, 232);
  ctx.fillStyle = PARCHMENT;
  ctx.font = '18px Georgia, serif';
  const lines = [
    'Sail with the wind, not against it. Heavy cargo slows you down —',
    'sell it at Port Gull, dig the buried X, and sink the black-sailed raiders',
    'that close in from the horizon. Your cannons speak where you point.',
    '',
    '← → steer      ↑ ↓ trim sails      mouse aims      click / Space fires      E digs & trades',
    '',
    'Press ENTER or click to set sail',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 300 + i * 30));
  if (game.best > 0) {
    ctx.fillStyle = '#e8c85a';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(`Best voyage: ${game.best} doubloons`, VIEW.width / 2, 540);
  }
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(10, 25, 35, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4e6b8';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('THE FOX WENT DOWN', VIEW.width / 2, 250);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = PARCHMENT;
  ctx.fillText(`Gold earned: ${game.player.earned} doubloons   •   Ships sunk: ${game.sunk}   •   Treasure dug: ${game.dugCount}`, VIEW.width / 2, 300);
  ctx.fillText('The sea keeps what it takes. Press R to sail again.', VIEW.width / 2, 350);
  if (game.best > 0) {
    ctx.fillStyle = '#e8c85a';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(`Best voyage: ${game.best} doubloons`, VIEW.width / 2, 390);
  }
}

export function drawGame(ctx, game) {
  const camera = game.camera;
  drawSea(ctx, camera, game.time, game.world);
  for (const island of game.world.islands) drawIsland(ctx, island, camera, game.time);
  drawPort(ctx, game.world.port, camera, game.time);
  for (const rock of game.world.rocks) {
    const x = rock.x - camera.x;
    const y = rock.y - camera.y;
    if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) continue;
    ctx.fillStyle = '#5a5a5a';
    ctx.beginPath();
    ctx.arc(x, y, rock.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a7a7a';
    ctx.beginPath();
    ctx.arc(x - rock.radius * 0.25, y - rock.radius * 0.25, rock.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const t of game.world.treasures) drawTreasure(ctx, t, camera, game.time);
  for (const pickup of game.world.pickups) {
    if (!pickup.taken) drawPickup(ctx, pickup, camera, game.time);
  }
  // Enemies first (they sit behind the player's ship in the draw order).
  for (const enemy of game.enemies) {
    drawShip(ctx, enemy.x - camera.x, enemy.y - camera.y, enemy.angle, {
      hullColor: '#23232a',
      deckColor: '#3a3a44',
      sailColor: '#1c1c22',
      flagColor: '#c0392b',
      sailFractions: [0, 0.45, 1],
      sail: 2,
      speed: enemy.speed,
      sinking: enemy.sinking,
      damageFlash: enemy.damageFlash,
    });
    if (enemy.sinking <= 0) {
      const ex = enemy.x - camera.x;
      const ey = enemy.y - camera.y;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(ex - 26, ey - 48, 52, 6);
      ctx.fillStyle = '#b3402e';
      ctx.fillRect(ex - 25, ey - 47, 50 * (enemy.hp / enemy.maxHp), 4);
      ctx.fillStyle = '#efe3c2';
      ctx.font = '11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(enemy.name, ex, ey - 52);
    }
  }
  // The cannon arc is drawn on the water under the player's ship.
  if (game.phase === 'play') drawCannonArc(ctx, game.player, game.aimAngle, camera);
  drawShip(ctx, game.player.x - camera.x, game.player.y - camera.y, game.player.angle, {
    hullColor: '#6a3a22',
    deckColor: '#a97a4a',
    sailColor: '#b3402e',
    flagColor: '#e8c85a',
    sailFractions: [0, 0.45, 1],
    sail: game.player.sail,
    speed: game.player.speed,
    sinking: 0,
    damageFlash: game.player.damageFlash,
  });
  // Cannonballs in flight, with a splash ring where they land.
  for (const ball of game.balls) {
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(ball.x - camera.x, ball.y - camera.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ball.x - camera.x - ball.vx * 0.02, ball.y - camera.y - ball.vy * 0.02);
    ctx.lineTo(ball.x - camera.x, ball.y - camera.y);
    ctx.stroke();
  }
  drawParticles(ctx, game.particles, camera);
  drawPanel(ctx, game);
  drawChart(ctx, game);
  drawHintBar(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, game);
  if (game.phase === 'over') drawGameOver(ctx, game);
}
