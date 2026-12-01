// Painterly Canvas 2D world renderer: biomes, animated water, trees, structures, creatures, player, and VFX.
import { ITEMS, PALETTE, WORLD } from './config.js';
import { canPlaceStructure } from './crafting.js';
import { BIOME, getBiomeAt, riverCenterY } from './world.js';

function drawShadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(7, 12, 18, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTerrain(ctx, camX, camY, width, height, world) {
  const ts = WORLD.tileSize;
  const startCol = Math.max(0, Math.floor(camX / ts) - 1);
  const endCol = Math.min(Math.ceil(WORLD.width / ts), Math.ceil((camX + width) / ts) + 1);
  const startRow = Math.max(0, Math.floor(camY / ts) - 1);
  const endRow = Math.min(Math.ceil(WORLD.height / ts), Math.ceil((camY + height) / ts) + 1);

  for (let row = startRow; row < endRow; row++) {
    for (let col = startCol; col < endCol; col++) {
      const wx = col * ts + ts * 0.5;
      const wy = row * ts + ts * 0.5;
      const biome = getBiomeAt(wx, wy, world.seed);
      const checker = (row + col) & 1;

      if (biome === BIOME.WATER) ctx.fillStyle = PALETTE.waterDeep;
      else if (biome === BIOME.BANK) ctx.fillStyle = PALETTE.sand;
      else if (biome === BIOME.MARSH) ctx.fillStyle = checker ? PALETTE.marshA : PALETTE.marshB;
      else ctx.fillStyle = checker ? PALETTE.meadowA : PALETTE.meadowB;

      ctx.fillRect(col * ts - camX, row * ts - camY, ts + 1, ts + 1);
    }
  }

  // Smooth river ribbon and animated water ripples
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let wx = Math.max(0, camX - 40); wx <= Math.min(WORLD.width, camX + width + 40); wx += 24) {
    const wy = riverCenterY(wx);
    if (wx === Math.max(0, camX - 40)) ctx.moveTo(wx - camX, wy - camY);
    else ctx.lineTo(wx - camX, wy - camY);
  }
  ctx.strokeStyle = PALETTE.waterEdge;
  ctx.lineWidth = 104;
  ctx.stroke();

  ctx.strokeStyle = PALETTE.waterDeep;
  ctx.lineWidth = 82;
  ctx.stroke();

  // Ford stepping stones near spawn bridge
  for (let i = -3; i <= 3; i++) {
    const sx = 1180 + i * 16 - camX;
    const sy = riverCenterY(1180 + i * 16) + ((i % 2) * 14 - 7) - camY;
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 14, 9, 0.2 * i, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated water shimmer lines
  ctx.strokeStyle = 'rgba(148, 210, 235, 0.28)';
  ctx.lineWidth = 2;
  for (let wx = Math.floor(camX / 90) * 90; wx < camX + width + 90; wx += 90) {
    const offset = (world.elapsed * 26 + wx * 0.3) % 90;
    const rx = wx + offset;
    const ry = riverCenterY(rx) + Math.sin(rx * 0.05) * 18;
    if (Math.abs(rx - 1180) < 60) continue;
    ctx.beginPath();
    ctx.moveTo(rx - camX - 14, ry - camY);
    ctx.lineTo(rx - camX + 14, ry - camY);
    ctx.stroke();
  }
  ctx.restore();

  // Ground decor
  for (const d of world.decor) {
    const sx = d.x - camX;
    const sy = d.y - camY;
    if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;
    if (d.kind === 'pebble') {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.48)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, d.size, d.size * 0.65, d.tint * 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'flower') {
      ctx.fillStyle = '#3f6212';
      ctx.fillRect(sx - 1, sy - 4, 2, 5);
      ctx.fillStyle = d.tint < 0.5 ? '#fde047' : '#f9a8d4';
      ctx.beginPath();
      ctx.arc(sx, sy - 5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(101, 163, 13, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx - 3, sy + 2);
      ctx.lineTo(sx - 5, sy - 4);
      ctx.moveTo(sx + 1, sy + 2);
      ctx.lineTo(sx + 3, sy - 5);
      ctx.stroke();
    }
  }
}

function drawResource(ctx, res, camX, camY, elapsed) {
  if (res.hp <= 0) return;
  const sx = res.x - camX + (res.shake > 0 ? Math.sin(elapsed * 55) * 3 : 0);
  const sy = res.y - camY;
  const s = res.scale;

  if (res.kind === 'pine') {
    drawShadow(ctx, sx + 4, sy + 10, 22 * s, 11 * s);
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(sx - 5 * s, sy - 8 * s, 10 * s, 20 * s);
    const sway = Math.sin(elapsed * 1.4 + res.x * 0.02) * 1.8;
    const layers = [
      { y: -6, r: 24, c: '#1b4332' },
      { y: -20, r: 19, c: '#2d6a4f' },
      { y: -33, r: 13, c: '#40916c' },
    ];
    for (const l of layers) {
      ctx.fillStyle = l.c;
      ctx.beginPath();
      ctx.moveTo(sx + sway, sy + (l.y - l.r) * s);
      ctx.lineTo(sx - l.r * s, sy + (l.y + 10) * s);
      ctx.lineTo(sx + l.r * s, sy + (l.y + 10) * s);
      ctx.closePath();
      ctx.fill();
    }
  } else if (res.kind === 'birch') {
    drawShadow(ctx, sx + 4, sy + 10, 20 * s, 10 * s);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(sx - 4 * s, sy - 10 * s, 8 * s, 22 * s);
    ctx.fillStyle = '#334155';
    ctx.fillRect(sx - 4 * s, sy - 2 * s, 5 * s, 2);
    ctx.fillRect(sx - 1 * s, sy + 4 * s, 5 * s, 2);
    const sway = Math.sin(elapsed * 1.6 + res.y * 0.02) * 2;
    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.arc(sx - 8 * s + sway, sy - 22 * s, 14 * s, 0, Math.PI * 2);
    ctx.arc(sx + 8 * s + sway, sy - 20 * s, 13 * s, 0, Math.PI * 2);
    ctx.arc(sx + sway, sy - 30 * s, 15 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#84cc16';
    ctx.beginPath();
    ctx.arc(sx - 3 * s + sway, sy - 28 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (res.kind === 'flintRock' || res.kind === 'ironRock') {
    const isIron = res.kind === 'ironRock';
    drawShadow(ctx, sx + 2, sy + 8, 19 * s, 9 * s);
    ctx.fillStyle = isIron ? '#475569' : '#64748b';
    ctx.beginPath();
    ctx.moveTo(sx - 16 * s, sy + 7 * s);
    ctx.lineTo(sx - 12 * s, sy - 10 * s);
    ctx.lineTo(sx + 3 * s, sy - 14 * s);
    ctx.lineTo(sx + 16 * s, sy - 2 * s);
    ctx.lineTo(sx + 13 * s, sy + 9 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = isIron ? '#60a5fa' : '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(sx - 6 * s, sy - 7 * s);
    ctx.lineTo(sx + 3 * s, sy - 11 * s);
    ctx.lineTo(sx + 7 * s, sy - 2 * s);
    ctx.closePath();
    ctx.fill();
  } else if (res.kind === 'berryBush') {
    drawShadow(ctx, sx + 2, sy + 7, 16 * s, 8 * s);
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.arc(sx - 6 * s, sy - 2 * s, 11 * s, 0, Math.PI * 2);
    ctx.arc(sx + 6 * s, sy - 1 * s, 10 * s, 0, Math.PI * 2);
    ctx.arc(sx, sy - 8 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    const berries = [[-6, -5], [5, -6], [-1, 1], [7, 2], [-8, 2]];
    for (const [bx, by] of berries) {
      ctx.beginPath();
      ctx.arc(sx + bx * s, sy + by * s, 2.7 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (res.kind === 'reeds') {
    ctx.strokeStyle = '#65a30d';
    ctx.lineWidth = 2.2;
    const sway = Math.sin(elapsed * 2.2 + res.x) * 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 4, sy + 6);
      ctx.quadraticCurveTo(sx + i * 4 + sway * 0.5, sy - 6, sx + i * 5 + sway, sy - 16 - Math.abs(i));
      ctx.stroke();
      if (i === -1 || i === 1) {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(sx + i * 5 + sway - 1.5, sy - 16, 3, 6);
      }
    }
  }
}

function drawStructure(ctx, st, camX, camY, elapsed) {
  const sx = st.x - camX;
  const sy = st.y - camY;

  if (st.kind === 'campfire') {
    drawShadow(ctx, sx, sy + 6, 22, 11);
    // Stone ring
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? '#64748b' : '#475569';
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * 14, sy + Math.sin(a) * 10, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crossed logs
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx - 10, sy + 4);
    ctx.lineTo(sx + 10, sy - 4);
    ctx.moveTo(sx - 10, sy - 4);
    ctx.lineTo(sx + 10, sy + 4);
    ctx.stroke();

    if (st.fuel > 0) {
      const f = 0.8 + 0.2 * Math.sin(elapsed * 14 + st.id);
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(sx - 9, sy + 2);
      ctx.quadraticCurveTo(sx - 4, sy - 20 * f, sx, sy - 22 * f);
      ctx.quadraticCurveTo(sx + 8, sy - 16 * f, sx + 9, sy + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(sx - 4, sy + 2);
      ctx.quadraticCurveTo(sx, sy - 13 * f, sx + 1, sy - 14 * f);
      ctx.quadraticCurveTo(sx + 4, sy - 10 * f, sx + 4, sy + 2);
      ctx.closePath();
      ctx.fill();
    }
  } else if (st.kind === 'wall') {
    drawShadow(ctx, sx + 2, sy + 7, 22, 10);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(sx - 18, sy - 12, 36, 20);
    ctx.fillStyle = '#92400e';
    for (let i = -14; i <= 14; i += 7) {
      ctx.fillRect(sx + i - 2.5, sy - 16, 5, 22);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(sx + i - 1.5, sy - 16, 2, 18);
      ctx.fillStyle = '#92400e';
    }
    ctx.fillStyle = '#451a03';
    ctx.fillRect(sx - 18, sy - 5, 36, 4);
  } else if (st.kind === 'trap') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(sx - 15, sy - 8, 30, 16);
    ctx.fillStyle = '#cbd5e1';
    for (const [tx, ty] of [[-9, -4], [0, -6], [9, -4], [-5, 4], [6, 4]]) {
      ctx.beginPath();
      ctx.moveTo(sx + tx - 3, sy + ty + 5);
      ctx.lineTo(sx + tx, sy + ty - 7);
      ctx.lineTo(sx + tx + 3, sy + ty + 5);
      ctx.closePath();
      ctx.fill();
    }
  } else if (st.kind === 'shelter') {
    drawShadow(ctx, sx + 4, sy + 14, 38, 16);
    // Warm woven mat
    ctx.fillStyle = '#713f12';
    ctx.fillRect(sx - 24, sy - 6, 48, 22);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(sx - 20, sy - 2, 40, 14);
    // Timber support posts & pitched moss-thatch canopy
    ctx.fillStyle = '#451a03';
    ctx.fillRect(sx - 28, sy - 22, 5, 34);
    ctx.fillRect(sx + 23, sy - 22, 5, 34);
    ctx.fillStyle = '#854d0e';
    ctx.beginPath();
    ctx.moveTo(sx - 34, sy - 10);
    ctx.lineTo(sx, sy - 34);
    ctx.lineTo(sx + 34, sy - 10);
    ctx.lineTo(sx + 28, sy - 4);
    ctx.lineTo(sx, sy - 24);
    ctx.lineTo(sx - 28, sy - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3f6212';
    ctx.beginPath();
    ctx.moveTo(sx - 31, sy - 12);
    ctx.lineTo(sx, sy - 33);
    ctx.lineTo(sx + 31, sy - 12);
    ctx.lineTo(sx, sy - 26);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCreature(ctx, cr, camX, camY, elapsed) {
  const sx = cr.x - camX;
  const sy = cr.y - camY;
  const flash = cr.hitFlash > 0;

  if (cr.telegraph > 0.1) {
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, cr.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (cr.kind === 'boar') {
    drawShadow(ctx, sx, sy + 9, 17, 8);
    ctx.fillStyle = flash ? '#fca5a5' : '#6b4423';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Mane ridge
    ctx.fillStyle = flash ? '#f87171' : '#3e2723';
    ctx.beginPath();
    ctx.ellipse(sx - 2, sy - 5, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tusks & fierce red eyes
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(sx + 13, sy + 2);
    ctx.lineTo(sx + 19, sy - 4);
    ctx.lineTo(sx + 15, sy + 5);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(sx + 8, sy - 3, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ash Stalker: hunched smoky cloak + glowing twin eyes
    const hover = Math.sin(elapsed * 5 + cr.id) * 2.5;
    drawShadow(ctx, sx, sy + 11, 15, 7);
    ctx.fillStyle = flash ? '#334155' : '#111827';
    ctx.beginPath();
    ctx.moveTo(sx - 13, sy + 10);
    ctx.lineTo(sx - 10, sy - 10 + hover);
    ctx.lineTo(sx, sy - 19 + hover);
    ctx.lineTo(sx + 10, sy - 10 + hover);
    ctx.lineTo(sx + 13, sy + 10);
    ctx.quadraticCurveTo(sx, sy + 5, sx - 13, sy + 10);
    ctx.closePath();
    ctx.fill();

    // Jagged horns
    ctx.strokeStyle = flash ? '#94a3b8' : '#334155';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sx - 5, sy - 14 + hover);
    ctx.lineTo(sx - 10, sy - 22 + hover);
    ctx.moveTo(sx + 5, sy - 14 + hover);
    ctx.lineTo(sx + 10, sy - 22 + hover);
    ctx.stroke();

    // Glowing eyes
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(sx - 4, sy - 7 + hover, 2.4, 0, Math.PI * 2);
    ctx.arc(sx + 4, sy - 7 + hover, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Health bar when damaged
  if (cr.hp < cr.maxHp) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(sx - 16, sy - 27, 32, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(sx - 15, sy - 26, Math.max(0, 30 * (cr.hp / cr.maxHp)), 3);
  }
}

function drawPlayer(ctx, player, camX, camY) {
  const sx = player.x - camX;
  const sy = player.y - camY;
  const bob = Math.sin(player.walkPhase) * (Math.hypot(player.vx, player.vy) > 5 ? 2 : 0.4);
  const flash = player.hurtFlash > 0;

  drawShadow(ctx, sx, sy + 12, 15, 7);

  // Swing arc
  if (player.swingAnim > 0) {
    const prog = 1 - player.swingAnim / 0.24;
    ctx.save();
    ctx.strokeStyle = `rgba(253, 224, 71, ${0.85 * (1 - prog * 0.6)})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(sx, sy, 42, player.swingAngle - 0.9, player.swingAngle + 0.9);
    ctx.stroke();
    ctx.restore();
  }

  // Ranger cloak
  ctx.fillStyle = flash ? '#fca5a5' : '#1e3a5f';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2 + bob, 13, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm scarf / collar
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.ellipse(sx, sy - 5 + bob, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head + ranger hood
  ctx.fillStyle = flash ? '#ffffff' : '#fde68a';
  ctx.beginPath();
  ctx.arc(sx, sy - 11 + bob, 8.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#14532d';
  ctx.beginPath();
  ctx.arc(sx, sy - 13 + bob, 9.2, Math.PI, Math.PI * 2);
  ctx.fill();

  // Held tool / weapon / torch in aim direction
  const held = player.inventory[player.selectedSlot]?.id;
  const hx = sx + Math.cos(player.aimAngle) * 16;
  const hy = sy + Math.sin(player.aimAngle) * 16 + bob;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(player.aimAngle);
  if (held === 'spear') {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(18, 0);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(16, -4);
    ctx.lineTo(25, 0);
    ctx.lineTo(16, 4);
    ctx.closePath();
    ctx.fill();
  } else if (held === 'torch') {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(11, 0);
    ctx.stroke();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(13, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(13, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(12, 0);
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(8, -5, 5, 7);
  }
  ctx.restore();
}

export function renderWorld(ctx, width, height, camX, camY, world, player, input, lighting, fireflies) {
  drawTerrain(ctx, camX, camY, width, height, world);

  // Depth-sorted render list (structures, resources, creatures, player)
  const drawables = [];
  for (const st of world.structures) {
    drawables.push({ y: st.y, draw: () => drawStructure(ctx, st, camX, camY, world.elapsed) });
  }
  for (const res of world.resources) {
    if (res.hp <= 0) continue;
    drawables.push({ y: res.y, draw: () => drawResource(ctx, res, camX, camY, world.elapsed) });
  }
  for (const cr of world.creatures) {
    drawables.push({ y: cr.y, draw: () => drawCreature(ctx, cr, camX, camY, world.elapsed) });
  }
  drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, camX, camY) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Build ghost preview when a structure is selected
  const held = player.inventory[player.selectedSlot];
  if (held && ITEMS[held.id]?.kind === 'build' && !world.gameOver) {
    const dx = input.worldMouseX - player.x;
    const dy = input.worldMouseY - player.y;
    const dist = Math.hypot(dx, dy);
    const maxReach = 125;
    const gx = dist > maxReach ? player.x + (dx / (dist || 1)) * maxReach : input.worldMouseX;
    const gy = dist > maxReach ? player.y + (dy / (dist || 1)) * maxReach : input.worldMouseY;
    const valid = canPlaceStructure(world, gx, gy, held.id);
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = valid ? '#4ade80' : '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gx - camX, gy - camY, ITEMS[held.id].radius + 4, 0, Math.PI * 2);
    ctx.stroke();
    drawStructure(ctx, { id: 0, kind: held.id, x: gx, y: gy, fuel: 80 }, camX, camY, world.elapsed);
    ctx.restore();
  }

  // Particles
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - camX, p.y - camY, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Dynamic day/dusk/night lighting & weather
  lighting.draw(ctx, width, height, camX, camY, world, player, fireflies);

  // Floating gather & damage popups above darkness so they read cleanly at night
  ctx.save();
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const pop of world.popups) {
    const sx = pop.x - camX;
    const sy = pop.y - camY;
    ctx.globalAlpha = Math.min(1, pop.life * 1.3);
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillText(pop.text, sx + 1, sy + 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, sx, sy);
  }
  ctx.restore();
}
