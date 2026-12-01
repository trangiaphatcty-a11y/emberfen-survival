// Keyboard and mouse input controller with hotbar, crafting hotkeys, and HUD click hit-testing.
import { RECIPES } from './config.js';
import { craftRecipe, HOTBAR_SIZE } from './crafting.js';
import { performPrimaryAction, useConsumeOrFuel } from './entities.js';

export function attachInput(canvas, stateRef, audio) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    mouseX: 640,
    mouseY: 360,
    worldMouseX: 1180,
    worldMouseY: 930,
    hasMouseMoved: false,
    craftAction: null,
  };

  function hitRect(rect, x, y) {
    return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    const { world, player, uiState, startOrReset } = stateRef();
    audio.unlock();

    if ((uiState.screen === 'title' || world.gameOver) && (key === 'enter' || key === ' ')) {
      startOrReset();
      e.preventDefault();
      return;
    }

    if (key === 'w' || key === 'arrowup') input.up = true;
    if (key === 's' || key === 'arrowdown') input.down = true;
    if (key === 'a' || key === 'arrowleft') input.left = true;
    if (key === 'd' || key === 'arrowright') input.right = true;
    if (key === 'shift') input.sprint = true;

    if (key === 'c') uiState.craftOpen = !uiState.craftOpen;
    if (key === 'm') audio.toggleMute();
    if (key === 'e') useConsumeOrFuel(world, player, audio);
    if (key === ' ') {
      const tx = player.x + Math.cos(player.aimAngle) * 60;
      const ty = player.y + Math.sin(player.aimAngle) * 60;
      performPrimaryAction(world, player, tx, ty, audio);
      e.preventDefault();
    }

    if (key >= '1' && key <= String(HOTBAR_SIZE)) {
      player.selectedSlot = Number(key) - 1;
    }

    const recipe = RECIPES.find((r) => r.hotkey.toLowerCase() === key);
    if (recipe) craftRecipe(world, player, recipe, audio);
  });

  window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'w' || key === 'arrowup') input.up = false;
    if (key === 's' || key === 'arrowdown') input.down = false;
    if (key === 'a' || key === 'arrowleft') input.left = false;
    if (key === 'd' || key === 'arrowright') input.right = false;
    if (key === 'shift') input.sprint = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - rect.left;
    input.mouseY = e.clientY - rect.top;
    input.hasMouseMoved = true;
  });

  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    input.mouseX = mx;
    input.mouseY = my;
    input.hasMouseMoved = true;

    const { world, player, uiState, layout, camX, camY, startOrReset } = stateRef();
    audio.unlock();

    if ((uiState.screen === 'title' || world.gameOver) && hitRect(layout?.startButton, mx, my)) {
      startOrReset();
      return;
    }
    if (uiState.screen === 'title' || world.gameOver) return;

    if (e.button === 2) {
      useConsumeOrFuel(world, player, audio);
      return;
    }

    if (layout) {
      for (const slotRect of layout.hotbarRects) {
        if (hitRect(slotRect, mx, my)) {
          player.selectedSlot = slotRect.index;
          return;
        }
      }
      for (const craftRect of layout.craftRects) {
        if (hitRect(craftRect, mx, my)) {
          craftRecipe(world, player, craftRect.recipe, audio);
          return;
        }
      }
    }

    performPrimaryAction(world, player, mx + camX, my + camY, audio);
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}
