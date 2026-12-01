// Cannon fire: the volley, the balls in flight, and the arc the gunner
// draws on the water before every shot.
import { CANNON } from './config.js';
import { distance } from './random.js';

/** The predicted arc for a shot from (x, y) along `angle`: range fan + landing dots. */
export function arcPoints(x, y, angle) {
  const points = [];
  const steps = 14;
  for (let i = 1; i <= steps; i += 1) {
    const r = (CANNON.range * i) / steps;
    points.push({ x: x + Math.cos(angle) * r, y: y + Math.sin(angle) * r, r });
  }
  return points;
}

/** Loose a volley of balls along `angle` from the ship's side. */
export function fireVolley(balls, x, y, angle, fromPlayer) {
  for (let i = 0; i < CANNON.volley; i += 1) {
    const spread = (i - (CANNON.volley - 1) / 2) * CANNON.spread;
    const a = angle + spread;
    balls.push({
      x: x + Math.cos(a) * 26,
      y: y + Math.sin(a) * 26,
      vx: Math.cos(a) * CANNON.ballSpeed,
      vy: Math.sin(a) * CANNON.ballSpeed,
      travelled: 0,
      fromPlayer,
      alive: true,
    });
  }
}

export function updateBalls(balls, dt) {
  for (const ball of balls) {
    if (!ball.alive) continue;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.travelled += CANNON.ballSpeed * dt;
    if (ball.travelled > CANNON.range) ball.alive = false;
  }
  return balls.filter((b) => b.alive);
}

/** A ball that reaches its mark: test it against a ship's hull circle. */
export function ballHitsShip(ball, x, y, radius) {
  return distance(ball.x, ball.y, x, y) < radius;
}
