// Enemy sloops: black-sailed raiders that close in from the horizon, hold
// a firing range off your beam and loose broadsides at you. Sink one and
// its cargo floats free.
import { ENEMY, CANNON } from './config.js';
import { clamp, angleDifference, distance, range } from './random.js';
import { hitsLand } from './world.js';

const NAMES = ['Black Gull', 'Widow’s Revenge', 'Salt Rat', 'The Grinning Eel', 'Hollow Crown'];

export function createEnemy(x, y, index) {
  return {
    name: NAMES[index % NAMES.length],
    x,
    y,
    angle: Math.atan2(600 - y, 600 - x),
    speed: 0,
    hp: ENEMY.hp,
    maxHp: ENEMY.hp,
    reload: range(Math.random, 1, 2.5),
    fireFlash: 0,
    damageFlash: 0,
    sinking: 0,
    wake: 0,
  };
}

export function spawnPosition(world, player, rand) {
  // Appear on the horizon: just off the edge of what the player can see.
  const a = rand() * Math.PI * 2;
  const r = 700 + rand() * 250;
  return {
    x: clamp(player.x + Math.cos(a) * r, 80, world.bounds.width - 80),
    y: clamp(player.y + Math.sin(a) * r, 80, world.bounds.height - 80),
  };
}

/** Steer toward the player, keep a broadside range, fire when abeam. */
export function updateEnemy(enemy, player, world, dt, onFire) {
  if (enemy.sinking > 0) {
    enemy.sinking += dt;
    enemy.speed *= 0.94;
    enemy.y += Math.sin(enemy.sinking * 6) * 0.4;
    return;
  }
  const dist = distance(enemy.x, enemy.y, player.x, player.y);
  const toPlayer = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  // Want the player off the beam: aim for a point circling the player.
  const orbit = toPlayer + Math.PI / 2;
  const wantDist = ENEMY.fireRange * 0.85;
  const targetAngle = dist > wantDist + 60 ? toPlayer : dist < wantDist - 60 ? toPlayer + Math.PI : orbit;
  const turn = clamp(angleDifference(targetAngle, enemy.angle), -1.4 * dt, 1.4 * dt);
  enemy.angle += turn;
  const targetSpeed = dist > wantDist + 60 ? ENEMY.speed : ENEMY.speed * 0.55;
  enemy.speed += clamp(targetSpeed - enemy.speed, -70 * dt, 70 * dt);
  const nx = enemy.x + Math.cos(enemy.angle) * enemy.speed * dt;
  const ny = enemy.y + Math.sin(enemy.angle) * enemy.speed * dt;
  if (!hitsLand(world, nx, ny, 12)) {
    enemy.x = nx;
    enemy.y = ny;
  } else {
    enemy.angle += Math.PI * 0.5 * dt * 4;
  }
  if (enemy.reload > 0) enemy.reload -= dt;
  if (enemy.fireFlash > 0) enemy.fireFlash -= dt;
  if (enemy.damageFlash > 0) enemy.damageFlash -= dt;
  enemy.wake += dt * Math.max(0, enemy.speed);
  // Fire a broadside when the player is roughly abeam and in range.
  const beam = Math.abs(angleDifference(toPlayer, enemy.angle + Math.PI / 2));
  const beamOther = Math.abs(angleDifference(toPlayer, enemy.angle - Math.PI / 2));
  if (enemy.reload <= 0 && dist < ENEMY.fireRange && Math.min(beam, beamOther) < 0.45) {
    enemy.reload = 3.2 + Math.random();
    enemy.fireFlash = 0.35;
    onFire(enemy);
  }
}

/** A cannonball's damage to an enemy; returns true when it sinks. */
export function damageEnemy(enemy, amount) {
  if (enemy.sinking > 0) return false;
  enemy.hp -= amount;
  enemy.damageFlash = 0.4;
  if (enemy.hp <= 0) {
    enemy.sinking = 0.01;
    return true;
  }
  return false;
}

export function enemyCannonAngle(enemy, player) {
  const toPlayer = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  const beam = Math.abs(angleDifference(toPlayer, enemy.angle + Math.PI / 2));
  const beamOther = Math.abs(angleDifference(toPlayer, enemy.angle - Math.PI / 2));
  return beam < beamOther ? enemy.angle + Math.PI / 2 : enemy.angle - Math.PI / 2;
}

export { CANNON };
