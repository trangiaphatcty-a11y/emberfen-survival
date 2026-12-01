// World dimensions, survival balance constants, items, and crafting recipes for Emberfen.
export const STEP = 1 / 60;

export const WORLD = {
  width: 2400,
  height: 1800,
  tileSize: 48,
  dayDuration: 96, // seconds per full day/night cycle
};

export const PLAYER_CFG = {
  radius: 15,
  walkSpeed: 185,
  sprintSpeed: 270,
  maxHp: 100,
  maxHunger: 100,
  maxWarmth: 100,
  maxStamina: 100,
  attackRange: 64,
  baseDamage: 16,
  attackCooldown: 0.36,
};

export const ITEMS = {
  axe: { id: 'axe', name: 'Hand Axe', stackable: false, kind: 'tool', color: '#cbd5e1', damage: 22 },
  spear: { id: 'spear', name: 'Flint Spear', stackable: false, kind: 'weapon', color: '#f59e0b', damage: 34, range: 82 },
  torch: { id: 'torch', name: 'Torch', stackable: false, kind: 'light', color: '#fb923c', damage: 18 },
  wood: { id: 'wood', name: 'Timber', stackable: true, kind: 'mat', color: '#a16207' },
  flint: { id: 'flint', name: 'Flint', stackable: true, kind: 'mat', color: '#94a3b8' },
  iron: { id: 'iron', name: 'Bog Iron', stackable: true, kind: 'mat', color: '#60a5fa' },
  berries: { id: 'berries', name: 'Wild Berries', stackable: true, kind: 'food', color: '#f43f5e', hunger: 16, hp: 3 },
  roasted: { id: 'roasted', name: 'Roasted Berries', stackable: true, kind: 'food', color: '#fb7185', hunger: 36, hp: 12, warmth: 12 },
  reeds: { id: 'reeds', name: 'Marsh Reeds', stackable: true, kind: 'mat', color: '#84cc16' },
  campfire: { id: 'campfire', name: 'Campfire', stackable: true, kind: 'build', color: '#f97316', radius: 22, hp: 140 },
  wall: { id: 'wall', name: 'Timber Wall', stackable: true, kind: 'build', color: '#92400e', radius: 22, hp: 180 },
  trap: { id: 'trap', name: 'Spike Trap', stackable: true, kind: 'build', color: '#cbd5e1', radius: 20, hp: 110 },
  shelter: { id: 'shelter', name: 'Lean-to Shelter', stackable: true, kind: 'build', color: '#eab308', radius: 34, hp: 240 },
};

export const RECIPES = [
  {
    id: 'campfire',
    label: 'Campfire',
    hotkey: 'F',
    cost: { wood: 3, flint: 1 },
    output: { id: 'campfire', count: 1 },
    desc: 'Warmth, light & cooking',
  },
  {
    id: 'torch',
    label: 'Torch',
    hotkey: 'T',
    cost: { wood: 2, reeds: 1 },
    output: { id: 'torch', count: 1 },
    desc: 'Portable night light',
  },
  {
    id: 'spear',
    label: 'Flint Spear',
    hotkey: 'G',
    cost: { wood: 2, flint: 2 },
    output: { id: 'spear', count: 1 },
    desc: 'Long-reach 34 DMG',
  },
  {
    id: 'wall',
    label: 'Timber Wall',
    hotkey: 'B',
    cost: { wood: 3 },
    output: { id: 'wall', count: 1 },
    desc: 'Blocks stalkers & boars',
  },
  {
    id: 'trap',
    label: 'Spike Trap',
    hotkey: 'V',
    cost: { wood: 2, flint: 2 },
    output: { id: 'trap', count: 1 },
    desc: 'Damages & slows threats',
  },
  {
    id: 'shelter',
    label: 'Shelter',
    hotkey: 'H',
    cost: { wood: 5, reeds: 3 },
    output: { id: 'shelter', count: 1 },
    desc: 'Halves cold & heals near fire',
  },
  {
    id: 'roasted',
    label: 'Roast Berries',
    hotkey: 'R',
    cost: { berries: 2 },
    nearFire: true,
    output: { id: 'roasted', count: 1 },
    desc: '+36 Hunger, +12 HP (near fire)',
  },
];

export const PALETTE = {
  meadowA: '#2b4933',
  meadowB: '#2e4e36',
  marshA: '#233b35',
  marshB: '#264039',
  sand: '#6c6348',
  waterDeep: '#1a384c',
  waterEdge: '#285269',
  hudBg: 'rgba(13, 18, 27, 0.84)',
  hudBorder: 'rgba(235, 198, 126, 0.28)',
  hudText: '#f1f5f9',
  hudMuted: '#94a3b8',
  hp: '#ef4444',
  hunger: '#f59e0b',
  warmth: '#38bdf8',
  stamina: '#22c55e',
};
