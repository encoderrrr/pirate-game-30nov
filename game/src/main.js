// Salt & Thunder: the game loop, the voyage state, and the rules that tie
// the modules together — spawning raiders, trading at the port, digging
// treasure, and the cannonballs that decide both.
import { VIEW, CANNON, SHIP, ENEMY, TREASURE, PORT } from './config.js';
import { createWorld, updateWind, inPort, treasureInReach } from './world.js';
import { createShip, updateShip, reloadSeconds } from './ship.js';
import { createEnemy, spawnPosition, updateEnemy, damageEnemy, enemyCannonAngle } from './enemy.js';
import { fireVolley, updateBalls, ballHitsShip } from './cannon.js';
import { createInput, bindInput, consumeFire, consumeInteract } from './input.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';
import { mulberry32, clamp, distance } from './random.js';
import { ensureAudio, startMusic, stopMusic, toggleMute, playCannon, playSplash, playCoin, playHit, playDig, playSail } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function newGame() {
  const world = createWorld(20261130);
  return {
    world,
    player: createShip(),
    enemies: [],
    balls: [],
    particles: [],
    input: createInput(),
    camera: { x: 0, y: 0 },
    phase: 'title',
    time: 0,
    aimAngle: 0,
    spawnTimer: 8,
    sunk: 0,
    dugCount: 0,
    best: Number(localStorage.getItem('salt-thunder-best') || 0),
    nearTreasure: null,
    inPort: false,
    reloadSeconds: reloadSeconds(createShip()),
    message: '',
    messageTimer: 0,
  };
}

const game = newGame();

function addParticles(x, y, count, color, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    game.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.7 + Math.random() * 0.6,
      maxLife: 1.3,
      size: 2 + Math.random() * 4,
      color,
    });
  }
}

function burstSplash(x, y) {
  addParticles(x, y, 8, '#bfe8f2', 60);
  playSplash();
}

function enemyFire(enemy) {
  const angle = enemyCannonAngle(enemy, game.player);
  fireVolley(game.balls, enemy.x, enemy.y, angle, false);
  playCannon();
}

function playerFire() {
  const ship = game.player;
  if (ship.reload > 0 || ship.balls < CANNON.volley) return;
  ship.balls -= CANNON.volley;
  ship.reload = reloadSeconds(ship);
  fireVolley(game.balls, ship.x, ship.y, game.aimAngle, true);
  playCannon();
  addParticles(
    ship.x + Math.cos(game.aimAngle) * 30,
    ship.y + Math.sin(game.aimAngle) * 30,
    6, '#ffb43c', 90,
  );
}

function sinkEnemy(enemy) {
  game.sunk += 1;
  const loot = 30 + Math.floor(Math.random() * 40);
  game.player.gold += loot;
  game.player.earned += loot;
  addParticles(enemy.x, enemy.y, 26, '#ff7a3c', 130);
  addParticles(enemy.x, enemy.y, 18, '#5a5a5a', 80);
  // Its cargo floats free where it went down.
  game.world.pickups.push({
    kind: 'cargo', x: enemy.x + 30, y: enemy.y - 20, taken: false, bob: Math.random() * 6,
  });
  game.message = `Sunk the ${enemy.name}! +${loot} doubloons`;
  game.messageTimer = 3;
  playHit();
}

function digTreasure(treasure, dt) {
  treasure.progress += dt / TREASURE.digSeconds;
  if (Math.random() < dt * 6) playDig();
  if (treasure.progress >= 1) {
    treasure.dug = true;
    treasure.progress = 0;
    game.dugCount += 1;
    game.player.gold += TREASURE.gold;
    game.player.earned += TREASURE.gold;
    game.player.cargo = Math.min(SHIP.maxCargo, game.player.cargo + TREASURE.cargo);
    game.message = `Treasure! +${TREASURE.gold} doubloons, +${TREASURE.cargo} crates`;
    game.messageTimer = 3;
    addParticles(treasure.x, treasure.y, 20, '#e8c85a', 100);
    playCoin();
  }
}

function tradeAtPort() {
  const ship = game.player;
  if (ship.cargo > 0) {
    const value = ship.cargo * PORT.sellPrice;
    ship.gold += value;
    ship.earned += value;
    ship.cargo = 0;
    game.message = `Sold the cargo at Port Gull! +${value} doubloons`;
    game.messageTimer = 3;
    playCoin();
  }
  if (ship.hull < SHIP.maxHull && ship.gold > 0) {
    const missing = SHIP.maxHull - ship.hull;
    const afford = Math.min(missing, Math.floor(ship.gold / PORT.repairCost) * PORT.repairPerGold);
    const cost = Math.ceil(afford / PORT.repairPerGold);
    if (afford > 0) {
      ship.hull += afford;
      ship.gold -= cost;
      game.message += game.message ? `  Mended ${afford} hull for ${cost} gold.` : `Mended ${afford} hull for ${cost} gold.`;
      game.messageTimer = 3;
    }
  }
  if (!game.message) {
    game.message = 'Port Gull: bring cargo to sell, gold to mend the hull.';
    game.messageTimer = 3;
  }
}

function updateParticles(dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

function step(dt) {
  const ship = game.player;
  game.time += dt;
  game.world.time += dt;
  updateWind(game.world, dt);
  game.reloadSeconds = reloadSeconds(ship);

  // The mouse aims the guns; the arc follows the cursor over the water.
  game.aimAngle = Math.atan2(
    game.input.mouseY + game.camera.y - ship.y,
    game.input.mouseX + game.camera.x - ship.x,
  );

  updateShip(ship, game.input, game.world.wind, game.world, dt);

  // Raiders close in from the horizon on a slow timer.
  game.spawnTimer -= dt;
  const alive = game.enemies.filter((e) => e.sinking <= 0 || e.sinking < 2.5).length;
  if (game.spawnTimer <= 0 && alive < ENEMY.maxAlive) {
    game.spawnTimer = ENEMY.spawnEvery * (0.8 + Math.random() * 0.5);
    const pos = spawnPosition(game.world, ship, mulberry32(Math.floor(Math.random() * 1e9)));
    game.enemies.push(createEnemy(pos.x, pos.y, game.sunk + game.enemies.length));
  }
  for (const enemy of game.enemies) updateEnemy(enemy, ship, game.world, dt, enemyFire);
  game.enemies = game.enemies.filter((e) => !(e.sinking > 0 && e.sinking > 2.5));

  // Cannonballs: hits on ships, splashes on the water.
  game.balls = updateBalls(game.balls, dt);
  for (const ball of game.balls) {
    if (!ball.alive) continue;
    if (ball.fromPlayer) {
      for (const enemy of game.enemies) {
        if (enemy.sinking > 0) continue;
        if (ballHitsShip(ball, enemy.x, enemy.y, 36)) {
          ball.alive = false;
          addParticles(ball.x, ball.y, 6, '#ffb43c', 70);
          if (damageEnemy(enemy, CANNON.ballDamage)) sinkEnemy(enemy);
          else playHit();
          break;
        }
      }
    } else if (ballHitsShip(ball, ship.x, ship.y, 36)) {
      ball.alive = false;
      ship.hull = Math.max(0, ship.hull - 9);
      ship.damageFlash = 0.5;
      addParticles(ball.x, ball.y, 8, '#ff5a3c', 80);
      playHit();
    }
    if (ball.alive && ball.travelled > CANNON.range - 5) burstSplash(ball.x, ball.y);
  }
  game.balls = game.balls.filter((b) => b.alive);

  // Pickups: floating crates and shot.
  for (const pickup of game.world.pickups) {
    if (pickup.taken) continue;
    if (distance(ship.x, ship.y, pickup.x, pickup.y) < 42) {
      pickup.taken = true;
      if (pickup.kind === 'cargo' && ship.cargo < SHIP.maxCargo) {
        ship.cargo += 1;
        game.message = 'Fished a crate out of the sea! +1 cargo';
      } else {
        ship.balls = Math.min(SHIP.maxBalls, ship.balls + 8);
        game.message = 'Recovered shot! +8 cannonballs';
      }
      game.messageTimer = 2.5;
      playCoin();
    }
  }

  // Digging and trading: E, held near the X or inside the port.
  game.nearTreasure = treasureInReach(game.world, ship.x, ship.y);
  game.inPort = inPort(game.world, ship.x, ship.y);
  if (consumeInteract(game.input)) {
    if (game.nearTreasure) digTreasure(game.nearTreasure, 0.4);
    else if (game.inPort) tradeAtPort();
  }
  if (game.nearTreasure && game.input.interact === false && game.nearTreasure.progress > 0) {
    game.nearTreasure.progress = Math.max(0, game.nearTreasure.progress - dt * 0.2);
  }
  if (consumeFire(game.input)) playerFire();

  updateParticles(dt);
  if (game.messageTimer > 0) game.messageTimer -= dt;

  // The camera follows the ship, clamped to the chart.
  game.camera.x = clamp(ship.x - VIEW.width / 2, 0, game.world.bounds.width - VIEW.width);
  game.camera.y = clamp(ship.y - VIEW.height / 2, 0, game.world.bounds.height - VIEW.height);

  if (ship.hull <= 0) {
    game.phase = 'over';
    if (ship.earned > game.best) {
      game.best = ship.earned;
      localStorage.setItem('salt-thunder-best', String(game.best));
    }
    stopMusic();
  }
}

game.step = step;

function startVoyage() {
  ensureAudio();
  startMusic();
  if (game.phase !== 'play') {
    const best = game.best;
    const fresh = newGame();
    fresh.best = best;
    Object.assign(game, fresh);
    game.phase = 'play';
    playSail();
  }
}

function restartVoyage() {
  const best = game.best;
  const fresh = newGame();
  fresh.best = best;
  Object.assign(game, fresh);
  game.phase = 'play';
  ensureAudio();
  startMusic();
}

bindInput(game.input, canvas, {
  onEnter: () => { if (game.phase === 'title') startVoyage(); },
  onRestart: () => { if (game.phase === 'over') restartVoyage(); },
  onMute: () => { toggleMute(); },
  onClick: () => { if (game.phase === 'title') startVoyage(); },
});

// Screenshot scenes: ?shot=title|sail|battle|treasure stages the real game.
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  game.phase = stageShot(shot, game);
  // A staged scene is a still frame: the game does not keep sailing, firing
  // or taking damage while the screenshot is being taken.
  game.frozen = true;
  game.camera.x = clamp(game.player.x - VIEW.width / 2, 0, game.world.bounds.width - VIEW.width);
  game.camera.y = clamp(game.player.y - VIEW.height / 2, 0, game.world.bounds.height - VIEW.height);
  if (game.shotCamera) {
    game.camera.x = game.shotCamera.x;
    game.camera.y = game.shotCamera.y;
  }
  game.aimAngle = Math.atan2(
    game.player.y - game.player.y, 1,
  );
  // Aim the guns at the nearest enemy so the arc reads in the frame.
  let nearest = null;
  let nd = Infinity;
  for (const e of game.enemies) {
    const d = distance(e.x, e.y, game.player.x, game.player.y);
    if (d < nd) { nd = d; nearest = e; }
  }
  if (nearest) game.aimAngle = Math.atan2(nearest.y - game.player.y, nearest.x - game.player.x);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.phase === 'play' && !game.frozen) step(dt);
  else if (game.phase === 'title') {
    game.time += dt;
    game.world.time += dt;
    updateWind(game.world, dt);
    updateParticles(dt);
  }
  drawGame(ctx, game);
  if (game.messageTimer > 0) {
    ctx.fillStyle = 'rgba(20, 30, 40, 0.8)';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    const text = game.message;
    const w = ctx.measureText(text).width + 28;
    ctx.fillRect((VIEW.width - w) / 2, 224, w, 32);
    ctx.fillStyle = '#f4e6b8';
    ctx.fillText(text, VIEW.width / 2, 246);
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Exposed for the play-tester and the screenshot driver.
window.__saltThunder = { game, startVoyage, restartVoyage };
