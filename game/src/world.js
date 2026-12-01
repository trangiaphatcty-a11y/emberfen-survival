// Procedural twilight marshland & pine forest world generation, river geometry, and day-night cycle math.
import { WORLD } from './config.js';
import { createRng, fbm2D } from './rng.js';

export const BIOME = {
  WATER: 0,
  BANK: 1,
  MEADOW: 2,
  MARSH: 3,
};

export function riverCenterY(x) {
  return 680 + Math.sin(x * 0.0032) * 165 + Math.cos(x * 0.0075) * 48;
}

export function getBiomeAt(x, y, seed = 1) {
  const ry = riverCenterY(x);
  const distRiver = Math.abs(y - ry);
  const ford = Math.abs(x - 1180) < 95;
  if (distRiver < (ford ? 22 : 46)) return BIOME.WATER;
  if (distRiver < 82) return BIOME.BANK;
  const n = fbm2D(x * 0.0038, y * 0.0038, seed + 91);
  return n < 0.45 ? BIOME.MARSH : BIOME.MEADOW;
}

export function isWaterAt(x, y, seed = 1) {
  return getBiomeAt(x, y, seed) === BIOME.WATER;
}

export function createWorld(seed = 1) {
  const rng = createRng(seed);
  const resources = [];
  const decor = [];
  const spawnX = 1180;
  const spawnY = 930;

  // Decor tufts, wildflowers, stepping pebbles
  for (let i = 0; i < 420; i++) {
    const x = 40 + rng() * (WORLD.width - 80);
    const y = 40 + rng() * (WORLD.height - 80);
    const biome = getBiomeAt(x, y, seed);
    if (biome === BIOME.WATER) continue;
    decor.push({
      x,
      y,
      kind: biome === BIOME.BANK ? 'pebble' : rng() < 0.28 ? 'flower' : 'tuft',
      size: 3 + rng() * 5,
      tint: rng(),
    });
  }

  let nextId = 1;
  const tooClose = (x, y, minDist) => {
    if (Math.hypot(x - spawnX, y - spawnY) < 95) return true;
    for (const r of resources) {
      if (Math.hypot(r.x - x, r.y - y) < minDist) return true;
    }
    return false;
  };

  // Pine and birch trees
  for (let i = 0; i < 210 && resources.length < 135; i++) {
    const x = 80 + rng() * (WORLD.width - 160);
    const y = 80 + rng() * (WORLD.height - 160);
    const biome = getBiomeAt(x, y, seed);
    if (biome === BIOME.WATER || biome === BIOME.BANK) continue;
    if (tooClose(x, y, 64)) continue;
    resources.push({
      id: nextId++,
      kind: rng() < 0.72 ? 'pine' : 'birch',
      x,
      y,
      radius: 20,
      hp: 60,
      maxHp: 60,
      yields: { wood: 3 },
      respawn: 0,
      shake: 0,
      scale: 0.9 + rng() * 0.25,
    });
  }

  // Flint and bog-iron boulders
  for (let i = 0; i < 110; i++) {
    const x = 90 + rng() * (WORLD.width - 180);
    const y = 90 + rng() * (WORLD.height - 180);
    if (isWaterAt(x, y, seed)) continue;
    if (tooClose(x, y, 58)) continue;
    const isIron = rng() < 0.3;
    resources.push({
      id: nextId++,
      kind: isIron ? 'ironRock' : 'flintRock',
      x,
      y,
      radius: 18,
      hp: isIron ? 75 : 55,
      maxHp: isIron ? 75 : 55,
      yields: isIron ? { iron: 2, flint: 1 } : { flint: 2 },
      respawn: 0,
      shake: 0,
      scale: 0.9 + rng() * 0.22,
    });
  }

  // Berry bushes
  for (let i = 0; i < 95; i++) {
    const x = 90 + rng() * (WORLD.width - 180);
    const y = 90 + rng() * (WORLD.height - 180);
    const biome = getBiomeAt(x, y, seed);
    if (biome === BIOME.WATER || biome === BIOME.BANK) continue;
    if (tooClose(x, y, 52)) continue;
    resources.push({
      id: nextId++,
      kind: 'berryBush',
      x,
      y,
      radius: 16,
      hp: 30,
      maxHp: 30,
      yields: { berries: 2 },
      respawn: 0,
      shake: 0,
      scale: 0.9 + rng() * 0.2,
    });
  }

  // Riverbank reeds
  for (let i = 0; i < 95; i++) {
    const x = 90 + rng() * (WORLD.width - 180);
    const side = rng() < 0.5 ? -1 : 1;
    const y = riverCenterY(x) + side * (50 + rng() * 24);
    if (y < 70 || y > WORLD.height - 70 || isWaterAt(x, y, seed)) continue;
    if (tooClose(x, y, 42)) continue;
    resources.push({
      id: nextId++,
      kind: 'reeds',
      x,
      y,
      radius: 14,
      hp: 24,
      maxHp: 24,
      yields: { reeds: 2 },
      respawn: 0,
      shake: 0,
      scale: 0.9 + rng() * 0.2,
    });
  }

  return {
    seed,
    spawnX,
    spawnY,
    resources,
    decor,
    structures: [],
    creatures: [],
    popups: [],
    particles: [],
    timeOfDay: 0.28, // 0..1: 0.0 midnight, 0.25 dawn, 0.5 noon, 0.75 dusk
    day: 1,
    elapsed: 0,
    score: 0,
    kills: 0,
    gatheredCount: 0,
    builtCount: 0,
    rainIntensity: 0,
    gameOver: false,
    deathReason: '',
  };
}

/**
 * Returns phase name and darkness intensity (0 = bright day, 0.84 = deep night).
 */
export function getDaylightInfo(timeOfDay) {
  // 0.00 - 0.18 Night, 0.18 - 0.30 Dawn, 0.30 - 0.68 Day, 0.68 - 0.82 Dusk, 0.82 - 1.00 Night
  let darkness = 0;
  let phase = 'Day';
  let tint = [10, 18, 36];

  if (timeOfDay < 0.18 || timeOfDay >= 0.82) {
    phase = 'Night';
    darkness = 0.82;
    tint = [8, 14, 34];
  } else if (timeOfDay < 0.30) {
    phase = 'Dawn';
    const t = (timeOfDay - 0.18) / 0.12;
    darkness = 0.82 * (1 - t);
    tint = [48, 36, 54];
  } else if (timeOfDay < 0.68) {
    phase = 'Day';
    darkness = 0;
  } else {
    phase = 'Dusk';
    const t = (timeOfDay - 0.68) / 0.14;
    darkness = 0.72 * t;
    tint = [56, 28, 32];
  }

  const isNight = phase === 'Night' || (phase === 'Dusk' && timeOfDay > 0.77);
  return { phase, darkness, tint, isNight };
}
