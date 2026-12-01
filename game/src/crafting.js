// Inventory hotbar, crafting recipes, campfire cooking, and structure placement validation.
import { ITEMS, RECIPES } from './config.js';
import { isWaterAt } from './world.js';

export const HOTBAR_SIZE = 8;

export function createInitialInventory() {
  const slots = new Array(HOTBAR_SIZE).fill(null);
  slots[0] = { id: 'axe', count: 1 };
  slots[1] = { id: 'torch', count: 1 };
  slots[2] = { id: 'berries', count: 3 };
  slots[3] = { id: 'wood', count: 2 };
  return slots;
}

export function countItem(slots, itemId) {
  let total = 0;
  for (const s of slots) {
    if (s && s.id === itemId) total += s.count;
  }
  return total;
}

export function addItem(slots, itemId, amount = 1) {
  const def = ITEMS[itemId];
  if (!def || amount <= 0) return false;
  if (def.stackable) {
    for (const s of slots) {
      if (s && s.id === itemId) {
        s.count += amount;
        return true;
      }
    }
  }
  let remaining = def.stackable ? 1 : amount;
  for (let i = 0; i < slots.length && remaining > 0; i++) {
    if (!slots[i]) {
      slots[i] = { id: itemId, count: def.stackable ? amount : 1 };
      remaining--;
    }
  }
  return remaining === 0;
}

export function removeItem(slots, itemId, amount = 1) {
  if (countItem(slots, itemId) < amount) return false;
  let left = amount;
  for (let i = 0; i < slots.length && left > 0; i++) {
    const s = slots[i];
    if (!s || s.id !== itemId) continue;
    const take = Math.min(s.count, left);
    s.count -= take;
    left -= take;
    if (s.count <= 0) slots[i] = null;
  }
  return true;
}

export function isNearCampfire(world, x, y, range = 130) {
  for (const st of world.structures) {
    if (st.kind === 'campfire' && st.fuel > 0 && Math.hypot(st.x - x, st.y - y) <= range) {
      return st;
    }
  }
  return null;
}

export function isNearShelter(world, x, y, range = 115) {
  for (const st of world.structures) {
    if (st.kind === 'shelter' && Math.hypot(st.x - x, st.y - y) <= range) {
      return st;
    }
  }
  return null;
}

export function canCraft(world, player, recipe) {
  if (recipe.nearFire && !isNearCampfire(world, player.x, player.y, 130)) return false;
  for (const [itemId, qty] of Object.entries(recipe.cost)) {
    if (countItem(player.inventory, itemId) < qty) return false;
  }
  return true;
}

export function craftRecipe(world, player, recipe, audio) {
  if (!canCraft(world, player, recipe)) return false;
  for (const [itemId, qty] of Object.entries(recipe.cost)) {
    removeItem(player.inventory, itemId, qty);
  }
  addItem(player.inventory, recipe.output.id, recipe.output.count);
  const idx = player.inventory.findIndex((s) => s && s.id === recipe.output.id);
  if (idx >= 0) player.selectedSlot = idx;
  world.score += 18;
  world.popups.push({
    x: player.x,
    y: player.y - 30,
    text: `+1 ${ITEMS[recipe.output.id].name}`,
    color: '#fde047',
    life: 1.2,
  });
  audio?.craft?.();
  return true;
}

export function canPlaceStructure(world, x, y, kind) {
  const def = ITEMS[kind];
  if (!def || def.kind !== 'build') return false;
  if (x < 60 || x > 2340 || y < 60 || y > 1740) return false;
  if (isWaterAt(x, y, world.seed)) return false;
  const r = def.radius + 8;
  for (const st of world.structures) {
    if (Math.hypot(st.x - x, st.y - y) < st.radius + r - 8) return false;
  }
  for (const res of world.resources) {
    if (res.hp > 0 && Math.hypot(res.x - x, res.y - y) < res.radius + r - 6) return false;
  }
  return true;
}

export function placeStructure(world, player, x, y, kind, audio) {
  if (!canPlaceStructure(world, x, y, kind)) return false;
  if (!removeItem(player.inventory, kind, 1)) return false;
  const def = ITEMS[kind];
  world.structures.push({
    id: Date.now() + world.structures.length,
    kind,
    x,
    y,
    radius: def.radius,
    hp: def.hp,
    maxHp: def.hp,
    fuel: kind === 'campfire' ? 85 : 0,
    maxFuel: kind === 'campfire' ? 100 : 0,
    pulse: 0,
  });
  world.builtCount++;
  world.score += 25;
  world.popups.push({
    x,
    y: y - 28,
    text: `Built ${def.name}`,
    color: '#fb923c',
    life: 1.25,
  });
  audio?.build?.();
  return true;
}
