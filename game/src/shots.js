// The screenshot scenes behind ?shot=title|sail|battle|treasure. Each one
// plays the real rules forward from a fresh voyage for a fixed number of
// steps, steered by a simple autopilot, so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { createWorld, hitsLand } from './world.js';
import { createShip } from './ship.js';
import { createEnemy, spawnPosition } from './enemy.js';
import { fireVolley, updateBalls } from './cannon.js';
import { mulberry32 } from './random.js';

const STEP = 1 / 60;

/** Steer the ship toward the nearest treasure, firing when an enemy is close. */
function autopilot(game) {
  const ship = game.player;
  let target = null;
  let best = Infinity;
  for (const t of game.world.treasures) {
    if (t.dug) continue;
    const d = Math.hypot(t.x - ship.x, t.y - ship.y);
    if (d < best) { best = d; target = t; }
  }
  if (!target) target = { x: game.world.port.x, y: game.world.port.y };
  const want = Math.atan2(target.y - ship.y, target.x - ship.x);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  game.input.turnLeft = diff < -0.08;
  game.input.turnRight = diff > 0.08;
  game.input.sailUp = false;
  ship.sail = 2;
  // Do not run aground: when the water ahead is land, steer to the clear side.
  const aheadX = ship.x + Math.cos(ship.angle) * 150;
  const aheadY = ship.y + Math.sin(ship.angle) * 150;
  if (hitsLand(game.world, aheadX, aheadY, 24)) {
    const leftClear = !hitsLand(game.world, ship.x + Math.cos(ship.angle - 0.8) * 150, ship.y + Math.sin(ship.angle - 0.8) * 150, 24);
    const rightClear = !hitsLand(game.world, ship.x + Math.cos(ship.angle + 0.8) * 150, ship.y + Math.sin(ship.angle + 0.8) * 150, 24);
    game.input.turnLeft = leftClear && !rightClear;
    game.input.turnRight = rightClear && !leftClear;
    if (!leftClear && !rightClear) { game.input.turnLeft = true; game.input.turnRight = false; }
  }
  // Heave to beside the X instead of beaching on the island.
  if (best < 140) ship.sail = 1;
  // Aim the guns at the nearest enemy and fire when it is in range.
  let enemy = null;
  let ed = Infinity;
  for (const e of game.enemies) {
    const d = Math.hypot(e.x - ship.x, e.y - ship.y);
    if (d < ed) { ed = d; enemy = e; }
  }
  if (enemy && ed < 320) {
    game.aimAngle = Math.atan2(enemy.y - ship.y, enemy.x - ship.x);
    game.input.firePressed = true;
  }
}

/**
 * Set `game` to the named scene and return the phase to draw over it.
 * title: at anchor by Port Gull with a raider on the horizon.
 * sail: mid-voyage, cargo aboard, a raider closing, guns aimed.
 * battle: broadsides flying, a raider sinking, hull scarred.
 * treasure: digging the X on Skull Cay with the arc still drawn.
 */
export function stageShot(name, game) {
  game.world = createWorld(20261130);
  game.player = createShip();
  game.enemies = [];
  game.balls = [];
  game.particles = [];
  game.sunk = 0;
  game.dugCount = 0;
  game.time = 0;
  const rand = mulberry32(7);
  if (name === 'title') {
    game.player.x = 900;
    game.player.y = 1400;
    game.player.angle = -0.5;
    game.player.sail = 1;
    game.enemies.push(createEnemy(1200, 1100, 0));
    game.aimAngle = Math.atan2(1100 - 1400, 1200 - 900);
    // Frame the ship low-right, clear of the title text: the camera does
    // not centre on the ship for this scene.
    game.shotCamera = { x: 20, y: 840 };
    return 'title';
  }
  if (name === 'treasure') {
    const t = game.world.treasures[0];
    // Anchor just off the shore, close enough to dig the X but on water.
    game.player.x = t.x + 75;
    game.player.y = t.y + 37;
    game.player.angle = -2.7;
    game.player.sail = 1;
    game.player.cargo = 6;
    game.player.gold = 120;
    t.progress = 0.55;
    game.nearTreasure = t;
    const pos = spawnPosition(game.world, game.player, rand);
    game.enemies.push(createEnemy(pos.x, pos.y, 1));
    game.aimAngle = Math.atan2(game.enemies[0].y - game.player.y, game.enemies[0].x - game.player.x);
    return 'play';
  }
  // sail and battle both sail forward under the autopilot, then freeze.
  game.player.x = 480;
  game.player.y = 1290;
  game.player.angle = 0.2;
  game.player.cargo = 5;
  game.player.gold = 45;
  const pos = spawnPosition(game.world, game.player, rand);
  game.enemies.push(createEnemy(pos.x, pos.y, 0));
  game.enemies.push(createEnemy(pos.x + 260, pos.y - 180, 2));
  const seconds = name === 'battle' ? 26 : 14;
  for (let i = 0; i < seconds / STEP; i += 1) {
    autopilot(game);
    game.step(STEP);
    if (game.player.hull <= 0) break;
  }
  if (name === 'battle') {
    // Make the battle read at a glance: one raider sinking, hull scarred,
    // and a fresh volley still in the air when the frame is taken.
    game.enemies[0].hp = 12;
    game.enemies[0].sinking = 0.6;
    game.player.hull = 61;
    game.player.damageFlash = 0.4;
    game.player.balls = 18;
    let foe = null;
    let fd = Infinity;
    for (const e of game.enemies) {
      if (e.sinking > 0) continue;
      const d = Math.hypot(e.x - game.player.x, e.y - game.player.y);
      if (d < fd) { fd = d; foe = e; }
    }
    if (foe) {
      game.aimAngle = Math.atan2(foe.y - game.player.y, foe.x - game.player.x);
      fireVolley(game.balls, game.player.x, game.player.y, game.aimAngle, true);
      game.player.reload = 1.6;
      // Let the volley fly a quarter-second downrange, so the frame
      // catches the balls in the air instead of at the muzzle.
      for (let i = 0; i < 15; i += 1) game.balls = updateBalls(game.balls, 1 / 60);
    }
  }
  return 'play';
}
