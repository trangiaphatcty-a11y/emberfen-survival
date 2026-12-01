// Deterministic screenshot scene staging (?shot=1|2|3|4) using live game rules and entities.
import { STEP } from './config.js';
import { addItem, craftRecipe, placeStructure } from './crafting.js';
import { createPlayer, performPrimaryAction, stepWorld } from './entities.js';
import { createRng } from './rng.js';
import { createWorld } from './world.js';

export function stageShot(shotParam, seed = 1) {
  const world = createWorld(seed);
  const player = createPlayer(world);
  const rng = createRng(seed + 42);
  const dummyInput = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    mouseX: 640,
    mouseY: 360,
    worldMouseX: player.x + 80,
    worldMouseY: player.y - 20,
    hasMouseMoved: false,
    craftAction: null,
  };

  // Give gathered resources as if explored earlier
  addItem(player.inventory, 'wood', 11);
  addItem(player.inventory, 'flint', 6);
  addItem(player.inventory, 'iron', 3);
  addItem(player.inventory, 'reeds', 4);
  addItem(player.inventory, 'berries', 4);
  world.gatheredCount = 19;
  world.score = 165;

  // Helper to place clean base pieces near spawn clearing
  const buildCamp = () => {
    addItem(player.inventory, 'campfire', 1);
    placeStructure(world, player, world.spawnX - 38, world.spawnY - 12, 'campfire', null);
    addItem(player.inventory, 'shelter', 1);
    placeStructure(world, player, world.spawnX - 102, world.spawnY - 46, 'shelter', null);
    addItem(player.inventory, 'wall', 2);
    placeStructure(world, player, world.spawnX + 68, world.spawnY - 58, 'wall', null);
    placeStructure(world, player, world.spawnX + 68, world.spawnY + 8, 'wall', null);
    addItem(player.inventory, 'trap', 1);
    placeStructure(world, player, world.spawnX + 114, world.spawnY - 22, 'trap', null);
    world.structures.forEach((s) => { s.pulse = 1.2; });
    world.popups = [];
  };

  if (shotParam === '2' || shotParam === 'day') {
    world.timeOfDay = 0.46;
    player.x = world.spawnX + 35;
    player.y = world.spawnY - 95;
    player.hp = 96;
    player.hunger = 84;
    player.warmth = 95;
    player.selectedSlot = 0; // Hand Axe
    world.creatures.push({
      id: 201,
      kind: 'boar',
      x: player.x + 165,
      y: player.y + 38,
      vx: 0,
      vy: 0,
      radius: 16,
      hp: 48,
      maxHp: 48,
      speed: 112,
      damage: 11,
      cooldown: 0,
      hitFlash: 0,
      telegraph: 0,
      wanderAngle: 0.3,
      wanderTimer: 4,
    });
    for (let i = 0; i < 45; i++) stepWorld(world, player, dummyInput, STEP, rng, null);
    world.popups = [];
    // Mid-chop animation on nearest tree (clear of boar)
    const nearTree = world.resources.find((r) => (r.kind === 'pine' || r.kind === 'birch') && Math.hypot(r.x - player.x, r.y - player.y) < 150);
    if (nearTree) {
      player.x = nearTree.x - 42;
      player.y = nearTree.y + 8;
      performPrimaryAction(world, player, nearTree.x, nearTree.y, null);
    }
    world.creatures = world.creatures.filter((c) => c.id === 201);
    world.creatures[0].x = player.x + 180;
    world.creatures[0].y = player.y + 42;
    world.creatures[0].hitFlash = 0;
    world.popups = [{ x: player.x + 18, y: player.y - 36, text: '+3 Timber', color: '#fde047', life: 1.0 }];
  } else if (shotParam === '3' || shotParam === 'night') {
    buildCamp();
    const spearRec = { id: 'spear', cost: { wood: 2, flint: 2 }, output: { id: 'spear', count: 1 } };
    craftRecipe(world, player, spearRec, null);
    world.popups = [];
    world.timeOfDay = 0.93;
    player.x = world.spawnX + 12;
    player.y = world.spawnY - 12;
    player.hp = 78;
    player.hunger = 68;
    player.warmth = 81;
    world.kills = 2;
    world.score = 310;
    world.creatures.push(
      {
        id: 301,
        kind: 'stalker',
        x: player.x + 62,
        y: player.y - 16,
        vx: -20,
        vy: 5,
        radius: 15,
        hp: 58,
        maxHp: 58,
        speed: 136,
        damage: 15,
        cooldown: 0,
        hitFlash: 0,
        telegraph: 0.25,
        wanderAngle: 3,
        wanderTimer: 1,
      },
      {
        id: 302,
        kind: 'stalker',
        x: player.x + 132,
        y: player.y + 52,
        vx: -30,
        vy: -10,
        radius: 15,
        hp: 58,
        maxHp: 58,
        speed: 136,
        damage: 15,
        cooldown: 0,
        hitFlash: 0,
        telegraph: 0.15,
        wanderAngle: 3,
        wanderTimer: 1,
      },
    );
    for (let i = 0; i < 40; i++) stepWorld(world, player, dummyInput, STEP, rng, null);
    world.popups = [];
    performPrimaryAction(world, player, player.x + 62, player.y - 16, null);
  } else if (shotParam === '4' || shotParam === 'dawn') {
    buildCamp();
    addItem(player.inventory, 'wall', 1);
    placeStructure(world, player, world.spawnX - 68, world.spawnY + 58, 'wall', null);
    addItem(player.inventory, 'trap', 1);
    placeStructure(world, player, world.spawnX + 104, world.spawnY + 46, 'trap', null);
    craftRecipe(world, player, { id: 'spear', cost: { wood: 2, flint: 2 }, output: { id: 'spear', count: 1 } }, null);
    craftRecipe(world, player, { id: 'roasted', cost: { berries: 2 }, nearFire: true, output: { id: 'roasted', count: 1 } }, null);
    world.popups = [];
    world.day = 2;
    world.timeOfDay = 0.245;
    player.x = world.spawnX - 18;
    player.y = world.spawnY + 12;
    player.hp = 94;
    player.hunger = 88;
    player.warmth = 92;
    world.kills = 4;
    world.score = 485;
    for (let i = 0; i < 50; i++) stepWorld(world, player, dummyInput, STEP, rng, null);
    world.popups = [{ x: player.x, y: player.y - 38, text: 'Dawn of Day 2 (+100)', color: '#fde047', life: 1.4 }];
  } else {
    // Shot 1 (Cover): Dusk camp with fire, shelter, walls, spear, resources, HUD & threats
    buildCamp();
    craftRecipe(world, player, { id: 'spear', cost: { wood: 2, flint: 2 }, output: { id: 'spear', count: 1 } }, null);
    craftRecipe(world, player, { id: 'roasted', cost: { berries: 2 }, nearFire: true, output: { id: 'roasted', count: 1 } }, null);
    world.popups = [];
    const spearIdx = player.inventory.findIndex((s) => s && s.id === 'spear');
    if (spearIdx >= 0) player.selectedSlot = spearIdx;
    world.timeOfDay = 0.748;
    player.x = world.spawnX + 18;
    player.y = world.spawnY + 6;
    player.hp = 88;
    player.hunger = 76;
    player.warmth = 89;
    world.kills = 1;
    world.score = 265;
    world.creatures.push(
      {
        id: 101,
        kind: 'stalker',
        x: player.x + 126,
        y: player.y - 28,
        vx: -18,
        vy: 4,
        radius: 15,
        hp: 54,
        maxHp: 54,
        speed: 132,
        damage: 15,
        cooldown: 0,
        hitFlash: 0,
        telegraph: 0.24,
        wanderAngle: 3.1,
        wanderTimer: 2,
      },
      {
        id: 102,
        kind: 'boar',
        x: player.x - 135,
        y: player.y + 56,
        vx: 10,
        vy: -4,
        radius: 16,
        hp: 48,
        maxHp: 48,
        speed: 112,
        damage: 11,
        cooldown: 0,
        hitFlash: 0,
        telegraph: 0,
        wanderAngle: 0.2,
        wanderTimer: 2,
      },
    );
    for (let i = 0; i < 48; i++) stepWorld(world, player, dummyInput, STEP, rng, null);
    world.popups = [{ x: player.x - 36, y: player.y - 44, text: '+1 Flint Spear', color: '#fde047', life: 1.2 }];
  }

  // Clear initial popups from setup if any expired, ensure aim faces threat
  player.aimAngle = -0.18;
  return { world, player, rng };
}
