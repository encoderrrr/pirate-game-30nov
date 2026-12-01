// The charted sea: islands, rocks, the home port, buried treasure and the
// wind that rules every voyage. The world is generated once from a seed, so
// the same chart is dealt every time a voyage starts.
import { WORLD, WIND, PORT } from './config.js';
import { mulberry32, range, clamp, distance } from './random.js';

const ISLAND_NAMES = ['Skull Cay', 'Rum Barrel Isle', 'Gull Rock', 'Widow’s Point', 'Salt Tooth', 'Parrot Nest', 'Dead Calm Reef'];

function makeIsland(rand, name, x, y, radius) {
  return {
    name,
    x,
    y,
    radius,
    palms: Array.from({ length: Math.floor(radius / 22) }, () => ({
      x: x + range(rand, -radius * 0.55, radius * 0.55),
      y: y + range(rand, -radius * 0.55, radius * 0.55),
      lean: range(rand, -0.4, 0.4),
    })),
  };
}

export function createWorld(seed = 20261130) {
  const rand = mulberry32(seed);
  const islands = [];
  const spots = [
    [560, 520, 150], [1450, 420, 120], [2450, 560, 170], [3050, 1250, 130],
    [2650, 2050, 160], [1500, 2150, 140], [620, 1950, 120], [2050, 1350, 90],
  ];
  for (let i = 0; i < spots.length; i += 1) {
    const [x, y, r] = spots[i];
    islands.push(makeIsland(rand, ISLAND_NAMES[i % ISLAND_NAMES.length], x, y, r));
  }
  const rocks = [];
  for (let i = 0; i < 26; i += 1) {
    const x = range(rand, 120, WORLD.width - 120);
    const y = range(rand, 120, WORLD.height - 120);
    if (islands.some((is) => distance(x, y, is.x, is.y) < is.radius + 90)) continue;
    rocks.push({ x, y, radius: range(rand, 10, 22) });
  }
  const port = { name: 'Port Gull', x: 330, y: 1290, radius: 130 };
  const treasures = islands.slice(0, 3).map((island, i) => ({
    island: island.name,
    x: island.x + (i === 0 ? 60 : i === 1 ? -50 : 30),
    y: island.y + (i === 0 ? 30 : i === 1 ? 55 : -45),
    dug: false,
    progress: 0,
  }));
  const pickups = [];
  for (let i = 0; i < 10; i += 1) {
    pickups.push({
      kind: i % 3 === 0 ? 'balls' : 'cargo',
      x: range(rand, 300, WORLD.width - 300),
      y: range(rand, 300, WORLD.height - 300),
      taken: false,
      bob: range(rand, 0, Math.PI * 2),
    });
  }
  return {
    seed,
    islands,
    rocks,
    port,
    treasures,
    pickups,
    bounds: { width: WORLD.width, height: WORLD.height },
    wind: { direction: range(rand, 0, Math.PI * 2), speed: 7, gustTimer: 0, gust: 0 },
    time: 0,
  };
}

/** The wind wanders: a slow drift of direction plus a gust every few seconds. */
export function updateWind(world, dt) {
  const w = world.wind;
  w.direction += (Math.sin(world.time * 0.11) * WIND.drift + Math.sin(world.time * 0.031) * 0.02) * dt;
  w.gustTimer -= dt;
  if (w.gustTimer <= 0) {
    w.gustTimer = WIND.gustEvery + Math.random() * 4;
    w.gust = (Math.random() - 0.5) * 3;
  }
  w.speed = clamp(7 + w.gust + Math.sin(world.time * 0.05) * 1.5, WIND.minSpeed, WIND.maxSpeed);
}

/** True when the point is on dry land (an island) or on a rock. */
export function hitsLand(world, x, y, margin = 0) {
  for (const island of world.islands) {
    if (distance(x, y, island.x, island.y) < island.radius * 0.82 + margin) return island;
  }
  for (const rock of world.rocks) {
    if (distance(x, y, rock.x, rock.y) < rock.radius + margin) return rock;
  }
  return null;
}

/** True when the ship is inside the port's sheltered water. */
export function inPort(world, x, y) {
  return distance(x, y, world.port.x, world.port.y) < PORT_RADIUS + 40;
}

export const PORT_RADIUS = 130;

/** The nearest undug treasure within digging reach of the ship, or null. */
export function treasureInReach(world, x, y) {
  for (const t of world.treasures) {
    if (!t.dug && distance(x, y, t.x, t.y) < 95) return t;
  }
  return null;
}
