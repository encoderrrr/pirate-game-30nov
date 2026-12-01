// Chart constants for Salt & Thunder: a top-down pirate sailing game.
// Every number here is a gameplay tuning value, named so the dossier outline
// reads like a chart table.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3600, height: 2600 };
export const SHIP = {
  length: 68,
  beam: 24,
  turnRate: 1.55,
  baseSpeed: 150,
  maxHull: 100,
  maxCrew: 16,
  maxCargo: 20,
  maxBalls: 40,
  reloadSeconds: 1.7,
};
export const CANNON = {
  range: 300,
  ballSpeed: 460,
  ballDamage: 26,
  volley: 3,
  spread: 0.09,
  arcHalfAngle: 0.16,
};
export const WIND = { minSpeed: 4, maxSpeed: 11, drift: 0.05, gustEvery: 9 };
export const ENEMY = { hp: 60, speed: 118, fireRange: 330, spawnEvery: 17, maxAlive: 3 };
export const TREASURE = { digSeconds: 2.5, gold: 80, cargo: 2 };
export const PORT = { sellPrice: 25, repairCost: 1, repairPerGold: 2 };
export const GAME = { startGold: 0, startCrew: 12, startBalls: 30, startCargo: 0 };
