// The player's brig, the Salt Fox: helm, sails, cargo and crew. Speed is a
// bargain with the wind — full sail with the wind behind you, a crawl
// straight into it — and every crate of cargo aboard drags the hull down.
import { SHIP, WORLD } from './config.js';
import { clamp, angleDifference, distance } from './random.js';
import { hitsLand } from './world.js';

export function createShip() {
  return {
    name: 'Salt Fox',
    x: 480,
    y: 1290,
    angle: 0,
    speed: 0,
    sail: 1, // 0 furled, 1 half, 2 full
    hull: SHIP.maxHull,
    crew: 12,
    cargo: 0,
    gold: 0,
    balls: 30,
    earned: 0,
    reload: 0,
    digTarget: null,
    damageFlash: 0,
    wake: 0,
  };
}

/** How much of the wind the sails can catch on this heading: 1 with the wind, 0.25 into it. */
export function windFactor(heading, windDirection) {
  const diff = Math.abs(angleDifference(heading, windDirection));
  return 0.25 + 0.75 * (0.5 + 0.5 * Math.cos(diff));
}

/** Cargo is profit and drag at once: a full hold costs a third of your speed. */
export function cargoFactor(cargo) {
  return 1 - (cargo / SHIP.maxCargo) * 0.33;
}

export function updateShip(ship, input, wind, world, dt) {
  if (input.turnLeft) ship.angle -= SHIP.turnRate * dt * (0.5 + Math.min(1, Math.abs(ship.speed) / 80));
  if (input.turnRight) ship.angle += SHIP.turnRate * dt * (0.5 + Math.min(1, Math.abs(ship.speed) / 80));
  if (input.sailUp) { ship.sail = Math.min(2, ship.sail + 1); input.sailUp = false; }
  if (input.sailDown) { ship.sail = Math.max(0, ship.sail - 1); input.sailDown = false; }

  const sailFractions = [0, 0.45, 1];
  const windSpeed = wind.speed * 14;
  const target = sailFractions[ship.sail] * windSpeed * windFactor(ship.angle, wind.direction) * cargoFactor(ship.cargo);
  const accel = target > ship.speed ? 55 : 90;
  ship.speed += clamp(target - ship.speed, -accel * dt, accel * dt);

  const nx = ship.x + Math.cos(ship.angle) * ship.speed * dt;
  const ny = ship.y + Math.sin(ship.angle) * ship.speed * dt;
  const land = hitsLand(world, nx, ny, 14);
  if (land) {
    // Run aground: scrape the hull, kill the way, slide along the shore.
    const impact = Math.abs(ship.speed);
    if (impact > 60) {
      ship.hull = Math.max(0, ship.hull - Math.round((impact - 60) / 12));
      ship.damageFlash = 0.5;
    }
    ship.speed *= 0.2;
  } else {
    ship.x = clamp(nx, 40, WORLD.width - 40);
    ship.y = clamp(ny, 40, WORLD.height - 40);
  }
  if (ship.reload > 0) ship.reload -= dt;
  if (ship.damageFlash > 0) ship.damageFlash -= dt;
  ship.wake += dt * Math.max(0, ship.speed);
}

/** Reload time: a full crew works the guns faster than a skeleton one. */
export function reloadSeconds(ship) {
  return SHIP.reloadSeconds * (1.25 - (ship.crew / SHIP.maxCrew) * 0.5);
}

export function distanceTo(ship, x, y) {
  return distance(ship.x, ship.y, x, y);
}
