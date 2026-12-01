// Main game loop, canvas sizing, camera tracking, and screenshot query mode for Emberfen.
import { createAudio } from './audio.js';
import { STEP, WORLD } from './config.js';
import { createFireflySeeds, createPlayer, stepWorld } from './entities.js';
import { drawHud } from './hud.js';
import { attachInput } from './input.js';
import { createLightingOverlay } from './lighting.js';
import { renderWorld } from './render.js';
import { createRng } from './rng.js';
import { stageShot } from './shots.js';
import { createWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number(params.get('seed') ?? 1) || 1;

const audio = createAudio();
const lighting = createLightingOverlay();
const fireflies = createFireflySeeds(seedParam);

let world = createWorld(seedParam);
let player = createPlayer(world);
let rng = createRng(seedParam);
let camX = player.x - window.innerWidth / 2;
let camY = player.y - window.innerHeight / 2;
let layout = null;

const uiState = {
  screen: shotParam ? 'play' : 'title',
  craftOpen: true,
};

function startOrReset() {
  world = createWorld(seedParam);
  player = createPlayer(world);
  rng = createRng(seedParam);
  uiState.screen = 'play';
  camX = player.x - window.innerWidth / 2;
  camY = player.y - window.innerHeight / 2;
  statusEl.textContent = 'Entered Emberfen marshland. Gather wood, flint, and berries before nightfall.';
}

if (shotParam) {
  const staged = stageShot(shotParam, seedParam);
  world = staged.world;
  player = staged.player;
  rng = staged.rng;
  camX = player.x - window.innerWidth / 2;
  camY = player.y - window.innerHeight / 2;
}

const input = attachInput(
  canvas,
  () => ({ world, player, uiState, layout, camX, camY, startOrReset }),
  audio,
);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

let lastTs = performance.now();
let acc = 0;
let lastStatusTick = 0;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
  lastTs = now;

  const w = window.innerWidth;
  const h = window.innerHeight;

  if (!shotParam && uiState.screen === 'play' && !world.gameOver) {
    acc += dt;
    while (acc >= STEP) {
      input.worldMouseX = input.mouseX + camX;
      input.worldMouseY = input.mouseY + camY;
      stepWorld(world, player, input, STEP, rng, audio);
      acc -= STEP;
    }
  }

  // Smooth camera clamping inside world bounds
  const targetCamX = Math.max(0, Math.min(WORLD.width - w, player.x - w / 2));
  const targetCamY = Math.max(0, Math.min(WORLD.height - h, player.y - h / 2));
  if (shotParam) {
    camX = targetCamX;
    camY = targetCamY;
  } else {
    camX += (targetCamX - camX) * Math.min(1, dt * 8);
    camY += (targetCamY - camY) * Math.min(1, dt * 8);
  }

  renderWorld(ctx, w, h, camX, camY, world, player, input, lighting, fireflies);
  layout = drawHud(ctx, w, h, camX, camY, world, player, uiState);

  if (now - lastStatusTick > 2500) {
    lastStatusTick = now;
    statusEl.textContent = `Day ${world.day}, Health ${Math.ceil(player.hp)}, Hunger ${Math.ceil(player.hunger)}, Warmth ${Math.ceil(player.warmth)}, Score ${world.score}`;
  }

  if (!shotParam) {
    requestAnimationFrame(frame);
  }
}

requestAnimationFrame(frame);
