// Simulation step: player movement, survival meters, gathering, combat, Bog Boars & Ash Stalkers AI.
import { ITEMS, PLAYER_CFG, RECIPES, WORLD } from './config.js';
import {
  addItem,
  canPlaceStructure,
  countItem,
  craftRecipe,
  createInitialInventory,
  isNearCampfire,
  isNearShelter,
  placeStructure,
  removeItem,
} from './crafting.js';
import { createRng } from './rng.js';
import { getDaylightInfo, isWaterAt } from './world.js';

export function createPlayer(world) {
  return {
    x: world.spawnX,
    y: world.spawnY,
    vx: 0,
    vy: 0,
    aimAngle: -0.4,
    radius: PLAYER_CFG.radius,
    hp: PLAYER_CFG.maxHp,
    hunger: 92,
    warmth: 94,
    stamina: PLAYER_CFG.maxStamina,
    inventory: createInitialInventory(),
    selectedSlot: 0,
    attackTimer: 0,
    swingAnim: 0,
    swingAngle: 0,
    hurtFlash: 0,
    walkPhase: 0,
  };
}

function spawnParticles(world, x, y, color, count = 6, speed = 75) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (world.elapsed * 3.1 % 1);
    const s = speed * (0.45 + ((i * 37) % 10) * 0.08);
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 12,
      color,
      size: 2.5 + (i % 3),
      life: 0.38 + (i % 3) * 0.1,
      maxLife: 0.58,
    });
  }
}

function resolveCircleCollisions(world, entity) {
  entity.x = Math.max(40, Math.min(WORLD.width - 40, entity.x));
  entity.y = Math.max(40, Math.min(WORLD.height - 40, entity.y));

  for (const res of world.resources) {
    if (res.hp <= 0 || res.kind === 'reeds') continue;
    const dx = entity.x - res.x;
    const dy = entity.y - res.y;
    const minD = entity.radius + res.radius * 0.72;
    const d = Math.hypot(dx, dy);
    if (d > 0.001 && d < minD) {
      const push = minD - d;
      entity.x += (dx / d) * push;
      entity.y += (dy / d) * push;
    }
  }

  for (const st of world.structures) {
    if (st.kind === 'trap' || st.kind === 'shelter') continue;
    const dx = entity.x - st.x;
    const dy = entity.y - st.y;
    const minD = entity.radius + st.radius * 0.78;
    const d = Math.hypot(dx, dy);
    if (d > 0.001 && d < minD) {
      const push = minD - d;
      entity.x += (dx / d) * push;
      entity.y += (dy / d) * push;
    }
  }
}

export function performPrimaryAction(world, player, targetX, targetY, audio) {
  if (world.gameOver) return;
  const held = player.inventory[player.selectedSlot];

  // If holding a buildable structure, place it at mouse/target location within reach
  if (held && ITEMS[held.id]?.kind === 'build') {
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const dist = Math.hypot(dx, dy);
    const maxReach = 125;
    const px = dist > maxReach ? player.x + (dx / dist) * maxReach : targetX;
    const py = dist > maxReach ? player.y + (dy / dist) * maxReach : targetY;
    if (placeStructure(world, player, px, py, held.id, audio)) return;
  }

  // If holding food, eat on click if no creature/resource is in front
  if (player.attackTimer > 0) return;

  const weapon = held && ITEMS[held.id]?.damage ? ITEMS[held.id] : null;
  const reach = weapon?.range ?? PLAYER_CFG.attackRange;
  const dmg = weapon?.damage ?? PLAYER_CFG.baseDamage;

  player.attackTimer = PLAYER_CFG.attackCooldown;
  player.swingAnim = 0.24;
  player.swingAngle = Math.atan2(targetY - player.y, targetX - player.x);
  player.aimAngle = player.swingAngle;
  player.stamina = Math.max(0, player.stamina - 6);
  audio?.swing?.();

  let hitSomething = false;

  // Hit creatures first
  for (const cr of world.creatures) {
    if (cr.hp <= 0) continue;
    const dx = cr.x - player.x;
    const dy = cr.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= reach + cr.radius) {
      const angleDiff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - player.swingAngle), Math.cos(Math.atan2(dy, dx) - player.swingAngle)));
      if (angleDiff <= 1.15 || dist < 34) {
        cr.hp -= dmg;
        cr.hitFlash = 0.18;
        const k = dist > 0.1 ? 18 : 0;
        cr.vx += (dx / (dist || 1)) * 180;
        cr.vy += (dy / (dist || 1)) * 180;
        cr.x += (dx / (dist || 1)) * k * 0.25;
        world.popups.push({ x: cr.x, y: cr.y - 24, text: `-${dmg}`, color: '#fca5a5', life: 0.75 });
        spawnParticles(world, cr.x, cr.y, cr.kind === 'stalker' ? '#38bdf8' : '#f87171', 7, 95);
        audio?.hit?.();
        hitSomething = true;

        if (cr.hp <= 0) {
          world.kills++;
          world.score += cr.kind === 'stalker' ? 40 : 28;
          if (cr.kind === 'boar') {
            addItem(player.inventory, 'berries', 1);
            addItem(player.inventory, 'wood', 1);
          } else {
            addItem(player.inventory, 'flint', 1);
            addItem(player.inventory, 'iron', 1);
          }
          world.popups.push({
            x: cr.x,
            y: cr.y - 40,
            text: cr.kind === 'stalker' ? 'Stalker Banished!' : 'Boar Defeated!',
            color: '#fde047',
            life: 1.1,
          });
        }
      }
    }
  }

  if (hitSomething) return;

  // Harvest nearby resource node in front arc
  let bestRes = null;
  let bestScore = Infinity;
  for (const res of world.resources) {
    if (res.hp <= 0) continue;
    const dx = res.x - player.x;
    const dy = res.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > reach + res.radius) continue;
    const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - player.swingAngle), Math.cos(Math.atan2(dy, dx) - player.swingAngle)));
    if (diff <= 1.25 || dist < 36) {
      if (dist < bestScore) {
        bestScore = dist;
        bestRes = res;
      }
    }
  }

  if (bestRes) {
    const gatherPower = held?.id === 'axe' && (bestRes.kind === 'pine' || bestRes.kind === 'birch') ? 30 : 22;
    bestRes.hp -= gatherPower;
    bestRes.shake = 0.16;

    const isWood = bestRes.kind === 'pine' || bestRes.kind === 'birch';
    const isRock = bestRes.kind === 'flintRock' || bestRes.kind === 'ironRock';
    if (isWood) audio?.chop?.();
    else if (isRock) audio?.mine?.();
    else audio?.forage?.();

    const pColor = isWood ? '#d97706' : isRock ? '#cbd5e1' : bestRes.kind === 'berryBush' ? '#f43f5e' : '#84cc16';
    spawnParticles(world, bestRes.x, bestRes.y, pColor, 6, 80);

    if (bestRes.hp <= 0) {
      bestRes.respawn = 34;
      for (const [itemId, qty] of Object.entries(bestRes.yields)) {
        addItem(player.inventory, itemId, qty);
        world.gatheredCount += qty;
        world.score += qty * 6;
        world.popups.push({
          x: bestRes.x,
          y: bestRes.y - 26,
          text: `+${qty} ${ITEMS[itemId].name}`,
          color: ITEMS[itemId].color,
          life: 1.05,
        });
      }
    }
  }
}

export function useConsumeOrFuel(world, player, audio) {
  if (world.gameOver) return false;
  const held = player.inventory[player.selectedSlot];

  // If holding wood next to a campfire, add fuel
  const fire = isNearCampfire(world, player.x, player.y, 95);
  if (fire && held?.id === 'wood' && fire.fuel < fire.maxFuel - 5) {
    removeItem(player.inventory, 'wood', 1);
    fire.fuel = Math.min(fire.maxFuel, fire.fuel + 35);
    world.popups.push({ x: fire.x, y: fire.y - 28, text: 'Stoked Fire (+Fuel)', color: '#fb923c', life: 1.0 });
    audio?.build?.();
    return true;
  }

  // Eat selected food, or fall back to any food in hotbar
  let slotIdx = held && ITEMS[held.id]?.kind === 'food' ? player.selectedSlot : -1;
  if (slotIdx < 0) {
    slotIdx = player.inventory.findIndex((s) => s && s.id === 'roasted');
    if (slotIdx < 0) slotIdx = player.inventory.findIndex((s) => s && s.id === 'berries');
  }
  if (slotIdx >= 0) {
    const food = player.inventory[slotIdx];
    const def = ITEMS[food.id];
    removeItem(player.inventory, food.id, 1);
    player.hunger = Math.min(PLAYER_CFG.maxHunger, player.hunger + (def.hunger ?? 15));
    player.hp = Math.min(PLAYER_CFG.maxHp, player.hp + (def.hp ?? 0));
    player.warmth = Math.min(PLAYER_CFG.maxWarmth, player.warmth + (def.warmth ?? 0));
    world.popups.push({
      x: player.x,
      y: player.y - 30,
      text: `+${def.hunger} Hunger`,
      color: '#fbbf24',
      life: 1.0,
    });
    audio?.eat?.();
    return true;
  }
  return false;
}

function maybeSpawnCreatures(world, player, rng) {
  const { isNight, phase } = getDaylightInfo(world.timeOfDay);
  const targetBoars = 4;
  const targetStalkers = isNight ? Math.min(7, 2 + world.day) : phase === 'Dusk' ? 2 : 0;

  let boars = 0;
  let stalkers = 0;
  for (const c of world.creatures) {
    if (c.hp <= 0) continue;
    if (c.kind === 'boar') boars++;
    else stalkers++;
  }

  const spawnNearRing = (kind) => {
    for (let attempt = 0; attempt < 8; attempt++) {
      const ang = rng() * Math.PI * 2;
      const dist = 340 + rng() * 260;
      const x = Math.max(80, Math.min(WORLD.width - 80, player.x + Math.cos(ang) * dist));
      const y = Math.max(80, Math.min(WORLD.height - 80, player.y + Math.sin(ang) * dist));
      if (isWaterAt(x, y, world.seed)) continue;
      world.creatures.push({
        id: Math.floor(rng() * 1e9),
        kind,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: kind === 'boar' ? 16 : 15,
        hp: kind === 'boar' ? 48 : 54 + world.day * 6,
        maxHp: kind === 'boar' ? 48 : 54 + world.day * 6,
        speed: kind === 'boar' ? 112 : 132 + Math.min(28, world.day * 4),
        damage: kind === 'boar' ? 11 : 15,
        cooldown: 0,
        hitFlash: 0,
        telegraph: 0,
        wanderAngle: rng() * Math.PI * 2,
        wanderTimer: 1.5,
      });
      return;
    }
  };

  if (boars < targetBoars) spawnNearRing('boar');
  if (stalkers < targetStalkers) spawnNearRing('stalker');
}

export function stepWorld(world, player, input, dt, rng, audio) {
  if (world.gameOver) return;

  world.elapsed += dt;
  const prevTime = world.timeOfDay;
  world.timeOfDay = (world.timeOfDay + dt / WORLD.dayDuration) % 1;
  if (world.timeOfDay < prevTime) {
    world.day += 1;
    world.score += 100;
    world.popups.push({
      x: player.x,
      y: player.y - 44,
      text: `Dawn of Day ${world.day} (+100)`,
      color: '#fde047',
      life: 1.8,
    });
  }

  const daylight = getDaylightInfo(world.timeOfDay);

  // Subtle weather rhythm
  const wantRain = daylight.phase === 'Dusk' || (world.day % 2 === 0 && daylight.phase === 'Dawn');
  world.rainIntensity += ((wantRain ? 0.45 : 0) - world.rainIntensity) * Math.min(1, dt * 0.4);

  // Player movement
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const moving = mx !== 0 || my !== 0;
  if (moving) {
    const len = Math.hypot(mx, my);
    mx /= len;
    my /= len;
  }

  const sprinting = moving && input.sprint && player.stamina > 8;
  const inWater = isWaterAt(player.x, player.y, world.seed);
  const speed = (sprinting ? PLAYER_CFG.sprintSpeed : PLAYER_CFG.walkSpeed) * (inWater ? 0.62 : 1);
  player.vx = mx * speed;
  player.vy = my * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  resolveCircleCollisions(world, player);

  if (moving) {
    player.walkPhase += dt * (sprinting ? 14 : 9);
    if (!input.hasMouseMoved) {
      player.aimAngle = Math.atan2(my, mx);
    }
  }
  if (input.hasMouseMoved) {
    player.aimAngle = Math.atan2(input.worldMouseY - player.y, input.worldMouseX - player.x);
  }

  // Stamina, hunger, warmth
  if (sprinting) {
    player.stamina = Math.max(0, player.stamina - 22 * dt);
  } else {
    player.stamina = Math.min(PLAYER_CFG.maxStamina, player.stamina + 16 * dt);
  }

  player.hunger = Math.max(0, player.hunger - (sprinting ? 1.45 : 0.92) * dt);

  const nearFire = isNearCampfire(world, player.x, player.y, 145);
  const nearShelter = isNearShelter(world, player.x, player.y, 120);
  const heldTorch = player.inventory[player.selectedSlot]?.id === 'torch';

  let warmthDelta = daylight.isNight ? -2.4 : daylight.phase === 'Dusk' ? -0.9 : 1.1;
  if (inWater) warmthDelta -= 2.2;
  if (world.rainIntensity > 0.25 && !nearShelter) warmthDelta -= 0.7;
  if (nearShelter && warmthDelta < 0) warmthDelta *= 0.45;
  if (heldTorch) warmthDelta += 1.4;
  if (nearFire) warmthDelta += 9.5;
  player.warmth = Math.max(0, Math.min(PLAYER_CFG.maxWarmth, player.warmth + warmthDelta * dt));

  // Passive healing when warm, fed, and sheltered near campfire
  if (nearFire && player.hunger > 45 && player.warmth > 55 && player.hp < PLAYER_CFG.maxHp) {
    player.hp = Math.min(PLAYER_CFG.maxHp, player.hp + (nearShelter ? 3.5 : 1.6) * dt);
  }
  if (player.hunger <= 0) {
    player.hp = Math.max(0, player.hp - 3.2 * dt);
    if (player.hp <= 0) world.deathReason = 'Starved in the marsh';
  }
  if (player.warmth <= 0) {
    player.hp = Math.max(0, player.hp - 3.6 * dt);
    if (player.hp <= 0) world.deathReason = 'Froze in the night mist';
  }

  player.attackTimer = Math.max(0, player.attackTimer - dt);
  player.swingAnim = Math.max(0, player.swingAnim - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);

  // Resource respawn & shake
  for (const res of world.resources) {
    if (res.shake > 0) res.shake = Math.max(0, res.shake - dt);
    if (res.hp <= 0) {
      res.respawn -= dt;
      if (res.respawn <= 0) res.hp = res.maxHp;
    }
  }

  // Campfire fuel burn & ember particles
  for (const st of world.structures) {
    if (st.kind === 'campfire' && st.fuel > 0) {
      st.fuel = Math.max(0, st.fuel - 0.85 * dt);
      st.pulse += dt * 7;
      if (rng() < dt * 7) {
        world.particles.push({
          x: st.x + (rng() - 0.5) * 14,
          y: st.y - 6,
          vx: (rng() - 0.5) * 16,
          vy: -28 - rng() * 24,
          color: rng() < 0.5 ? '#fb923c' : '#fde047',
          size: 2.2,
          life: 0.55,
          maxLife: 0.55,
        });
      }
    }
  }

  // Creature spawning and AI
  if (Math.floor(world.elapsed * 2) !== Math.floor((world.elapsed - dt) * 2)) {
    maybeSpawnCreatures(world, player, rng);
  }

  for (const cr of world.creatures) {
    if (cr.hp <= 0) continue;
    cr.hitFlash = Math.max(0, cr.hitFlash - dt);
    cr.cooldown = Math.max(0, cr.cooldown - dt);

    const dx = player.x - cr.x;
    const dy = player.y - cr.y;
    const dist = Math.hypot(dx, dy);
    const aggroRange = cr.kind === 'stalker' ? 380 : 210;

    let tx = 0;
    let ty = 0;
    let moveSpeed = cr.speed * 0.45;

    if (dist < aggroRange) {
      moveSpeed = cr.speed;
      tx = dx / (dist || 1);
      ty = dy / (dist || 1);
      if (dist < 62 && cr.cooldown <= 0) {
        cr.telegraph = Math.min(0.4, cr.telegraph + dt);
      } else {
        cr.telegraph = Math.max(0, cr.telegraph - dt);
      }
    } else {
      cr.wanderTimer -= dt;
      if (cr.wanderTimer <= 0) {
        cr.wanderTimer = 1.8 + rng() * 2.2;
        cr.wanderAngle += (rng() - 0.5) * 2.4;
      }
      tx = Math.cos(cr.wanderAngle);
      ty = Math.sin(cr.wanderAngle);
    }

    // Ash Stalkers recoil slightly from active campfire glare unless already close
    if (cr.kind === 'stalker') {
      for (const st of world.structures) {
        if (st.kind === 'campfire' && st.fuel > 0) {
          const fx = cr.x - st.x;
          const fy = cr.y - st.y;
          const fd = Math.hypot(fx, fy);
          if (fd > 0.1 && fd < 92) {
            tx += (fx / fd) * 1.4;
            ty += (fy / fd) * 1.4;
          }
        }
      }
    }

    cr.vx = cr.vx * 0.85 + tx * moveSpeed * 0.15;
    cr.vy = cr.vy * 0.85 + ty * moveSpeed * 0.15;
    cr.x += cr.vx * dt;
    cr.y += cr.vy * dt;
    resolveCircleCollisions(world, cr);

    // Spike trap interaction
    for (const st of world.structures) {
      if (st.kind === 'trap' && st.hp > 0 && Math.hypot(cr.x - st.x, cr.y - st.y) < cr.radius + st.radius) {
        if (cr.hitFlash <= 0) {
          cr.hp -= 16;
          cr.hitFlash = 0.45;
          st.hp -= 18;
          world.popups.push({ x: cr.x, y: cr.y - 20, text: '-16 Trap', color: '#cbd5e1', life: 0.7 });
          spawnParticles(world, cr.x, cr.y, '#ef4444', 5, 70);
          if (cr.hp <= 0) world.kills++;
        }
      }
    }

    // Melee hit on player
    if (cr.hp > 0 && dist < cr.radius + player.radius + 10 && cr.cooldown <= 0) {
      cr.cooldown = 1.05;
      cr.telegraph = 0;
      player.hp = Math.max(0, player.hp - cr.damage);
      player.hurtFlash = 0.28;
      world.popups.push({ x: player.x, y: player.y - 28, text: `-${cr.damage} HP`, color: '#ef4444', life: 0.85 });
      audio?.hurt?.();
      if (player.hp <= 0) {
        world.gameOver = true;
        world.deathReason = cr.kind === 'stalker' ? 'Slain by an Ash Stalker' : 'Gored by a Bog Boar';
      }
    }
  }

  world.creatures = world.creatures.filter((c) => c.hp > 0);
  world.structures = world.structures.filter((s) => s.hp > 0);

  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  for (const pop of world.popups) {
    pop.y -= 24 * dt;
    pop.life -= dt;
  }
  world.popups = world.popups.filter((pop) => pop.life > 0);

  // Keyboard crafting shortcut handling triggered from main
  if (input.craftAction) {
    const recipe = RECIPES.find((r) => r.id === input.craftAction);
    if (recipe) craftRecipe(world, player, recipe, audio);
    input.craftAction = null;
  }
}

export function createFireflySeeds(seed = 1) {
  const rng = createRng(seed + 777);
  const flies = [];
  for (let i = 0; i < 65; i++) {
    flies.push({
      x: 80 + rng() * (WORLD.width - 160),
      y: 80 + rng() * (WORLD.height - 160),
      phase: rng() * Math.PI * 2,
      speed: 0.6 + rng() * 0.9,
    });
  }
  return flies;
}
