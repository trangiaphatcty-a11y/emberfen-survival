// Translucent survival HUD: HP/Hunger/Warmth/Stamina, Day clock, Mini-map, Hotbar, Craft panel, and Overlays.
import { ITEMS, PALETTE, RECIPES, WORLD } from './config.js';
import { canCraft, countItem, HOTBAR_SIZE } from './crafting.js';
import { getDaylightInfo, riverCenterY } from './world.js';

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawItemGlyph(ctx, itemId, cx, cy, size = 14) {
  ctx.save();
  if (itemId === 'axe') {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.45, cy + size * 0.45);
    ctx.lineTo(cx + size * 0.35, cy - size * 0.35);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(cx + 1, cy - size * 0.5, size * 0.45, size * 0.4);
  } else if (itemId === 'spear') {
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.55, cy + size * 0.55);
    ctx.lineTo(cx + size * 0.35, cy - size * 0.35);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(cx + size * 0.2, cy - size * 0.45);
    ctx.lineTo(cx + size * 0.65, cy - size * 0.65);
    ctx.lineTo(cx + size * 0.45, cy - size * 0.2);
    ctx.closePath();
    ctx.fill();
  } else if (itemId === 'torch') {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy + 8);
    ctx.lineTo(cx + 3, cy - 2);
    ctx.stroke();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(cx + 4, cy - 5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx + 4, cy - 5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'wood') {
    ctx.fillStyle = '#a16207';
    ctx.fillRect(cx - 9, cy - 5, 18, 10);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(cx + 9, cy, 4.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'flint' || itemId === 'iron') {
    ctx.fillStyle = itemId === 'iron' ? '#60a5fa' : '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 6);
    ctx.lineTo(cx - 4, cy - 8);
    ctx.lineTo(cx + 7, cy - 3);
    ctx.lineTo(cx + 6, cy + 7);
    ctx.closePath();
    ctx.fill();
  } else if (itemId === 'berries' || itemId === 'roasted') {
    ctx.fillStyle = itemId === 'roasted' ? '#fb7185' : '#f43f5e';
    ctx.beginPath();
    ctx.arc(cx - 4, cy + 2, 4.5, 0, Math.PI * 2);
    ctx.arc(cx + 4, cy + 2, 4.5, 0, Math.PI * 2);
    ctx.arc(cx, cy - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (itemId === 'roasted') {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (itemId === 'reeds') {
    ctx.strokeStyle = '#84cc16';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy + 8);
    ctx.lineTo(cx - 2, cy - 8);
    ctx.moveTo(cx + 3, cy + 8);
    ctx.lineTo(cx + 5, cy - 7);
    ctx.stroke();
  } else if (itemId === 'campfire') {
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy + 5);
    ctx.quadraticCurveTo(cx, cy - 11, cx + 6, cy + 5);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'wall') {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(cx - 9, cy - 7, 18, 14);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(cx - 9, cy - 1, 18, 3);
  } else if (itemId === 'trap') {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy + 6);
    ctx.lineTo(cx - 4, cy - 7);
    ctx.lineTo(cx - 1, cy + 6);
    ctx.moveTo(cx + 1, cy + 6);
    ctx.lineTo(cx + 4, cy - 7);
    ctx.lineTo(cx + 7, cy + 6);
    ctx.fill();
  } else if (itemId === 'shelter') {
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + 5);
    ctx.lineTo(cx, cy - 8);
    ctx.lineTo(cx + 10, cy + 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawMeter(ctx, x, y, w, label, value, max, color) {
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 10);
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(value)}/${max}`, x + w, y + 10);

  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  roundRectPath(ctx, x, y + 14, w, 9, 4);
  ctx.fill();

  const ratio = Math.max(0, Math.min(1, value / max));
  if (ratio > 0) {
    ctx.fillStyle = color;
    roundRectPath(ctx, x, y + 14, Math.max(6, w * ratio), 9, 4);
    ctx.fill();
  }
}

export function drawHud(ctx, width, height, camX, camY, world, player, uiState) {
  const layout = { hotbarRects: [], craftRects: [] };

  // 1. Top-Left Vitals Card
  const cardW = 228;
  const cardH = 128;
  ctx.fillStyle = PALETTE.hudBg;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, 14, 14, cardW, cardH, 10);
  ctx.fill();
  ctx.stroke();

  drawMeter(ctx, 26, 22, cardW - 24, 'HEALTH', player.hp, 100, PALETTE.hp);
  drawMeter(ctx, 26, 50, cardW - 24, 'HUNGER', player.hunger, 100, PALETTE.hunger);
  drawMeter(ctx, 26, 78, cardW - 24, 'WARMTH', player.warmth, 100, PALETTE.warmth);
  drawMeter(ctx, 26, 106, cardW - 24, 'STAMINA', player.stamina, 100, PALETTE.stamina);

  // 2. Top-Right Day/Time Clock & Minimap
  const daylight = getDaylightInfo(world.timeOfDay);
  const topRW = 196;
  ctx.fillStyle = PALETTE.hudBg;
  ctx.strokeStyle = PALETTE.hudBorder;
  roundRectPath(ctx, width - topRW - 14, 14, topRW, 56, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = daylight.isNight ? '#38bdf8' : daylight.phase === 'Dusk' ? '#fb923c' : '#fde047';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`DAY ${world.day} · ${daylight.phase.toUpperCase()}`, width - topRW - 2, 36);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`Score ${world.score} · Kills ${world.kills}`, width - topRW - 2, 56);

  // Minimap
  const mmW = 138;
  const mmH = 104;
  const mmX = width - mmW - 14;
  const mmY = 78;
  ctx.fillStyle = 'rgba(13, 18, 27, 0.86)';
  ctx.strokeStyle = PALETTE.hudBorder;
  roundRectPath(ctx, mmX, mmY, mmW, mmH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  roundRectPath(ctx, mmX + 2, mmY + 2, mmW - 4, mmH - 4, 6);
  ctx.clip();
  ctx.fillStyle = '#1f362d';
  ctx.fillRect(mmX, mmY, mmW, mmH);
  ctx.strokeStyle = '#285269';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let wx = 0; wx <= WORLD.width; wx += 120) {
    const px = mmX + (wx / WORLD.width) * mmW;
    const py = mmY + (riverCenterY(wx) / WORLD.height) * mmH;
    if (wx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  for (const st of world.structures) {
    ctx.fillStyle = st.kind === 'campfire' ? '#fb923c' : '#eab308';
    ctx.fillRect(mmX + (st.x / WORLD.width) * mmW - 2, mmY + (st.y / WORLD.height) * mmH - 2, 4, 4);
  }
  for (const cr of world.creatures) {
    ctx.fillStyle = cr.kind === 'stalker' ? '#38bdf8' : '#ef4444';
    ctx.fillRect(mmX + (cr.x / WORLD.width) * mmW - 1.5, mmY + (cr.y / WORLD.height) * mmH - 1.5, 3, 3);
  }
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(mmX + (player.x / WORLD.width) * mmW, mmY + (player.y / WORLD.height) * mmH, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Left Crafting Drawer (compact, crisp, readable)
  if (uiState.craftOpen) {
    const cw = 216;
    const rowH = 38;
    const ch = 34 + RECIPES.length * rowH;
    const cx = 14;
    const cy = 152;
    ctx.fillStyle = PALETTE.hudBg;
    ctx.strokeStyle = PALETTE.hudBorder;
    roundRectPath(ctx, cx, cy, cw, ch, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CRAFTING & BUILD [C]', cx + 12, cy + 20);

    RECIPES.forEach((rec, i) => {
      const ry = cy + 28 + i * rowH;
      const rx = cx + 8;
      const rw = cw - 16;
      const rh = rowH - 4;
      const affordable = canCraft(world, player, rec);
      layout.craftRects.push({ x: rx, y: ry, w: rw, h: rh, recipe: rec });

      ctx.fillStyle = affordable ? 'rgba(34, 197, 94, 0.16)' : 'rgba(255, 255, 255, 0.04)';
      ctx.strokeStyle = affordable ? 'rgba(74, 222, 128, 0.55)' : 'rgba(148, 163, 184, 0.16)';
      roundRectPath(ctx, rx, ry, rw, rh, 6);
      ctx.fill();
      ctx.stroke();

      drawItemGlyph(ctx, rec.output.id, rx + 16, ry + rh / 2, 11);
      ctx.fillStyle = affordable ? PALETTE.hudText : PALETTE.hudMuted;
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${rec.label} [${rec.hotkey}]`, rx + 32, ry + 14);

      const costStr = Object.entries(rec.cost)
        .map(([k, v]) => `${countItem(player.inventory, k)}/${v} ${ITEMS[k].name.split(' ').pop()}`)
        .join(' · ');
      ctx.fillStyle = affordable ? '#86efac' : '#94a3b8';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText(rec.nearFire ? `${costStr} (Fire)` : costStr, rx + 32, ry + 27);
    });
  }

  // 4. Bottom 8-Slot Inventory Hotbar
  const slotSize = 52;
  const gap = 6;
  const totalW = HOTBAR_SIZE * slotSize + (HOTBAR_SIZE - 1) * gap;
  const hx0 = Math.round((width - totalW) / 2);
  const hy0 = height - slotSize - 30;

  ctx.fillStyle = PALETTE.hudBg;
  ctx.strokeStyle = PALETTE.hudBorder;
  roundRectPath(ctx, hx0 - 8, hy0 - 8, totalW + 16, slotSize + 16, 12);
  ctx.fill();
  ctx.stroke();

  for (let i = 0; i < HOTBAR_SIZE; i++) {
    const sx = hx0 + i * (slotSize + gap);
    const selected = i === player.selectedSlot;
    layout.hotbarRects.push({ x: sx, y: hy0, w: slotSize, h: slotSize, index: i });

    ctx.fillStyle = selected ? 'rgba(251, 191, 36, 0.22)' : 'rgba(255, 255, 255, 0.05)';
    ctx.strokeStyle = selected ? '#fbbf24' : 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = selected ? 2 : 1;
    roundRectPath(ctx, sx, hy0, slotSize, slotSize, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), sx + 5, hy0 + 13);

    const slot = player.inventory[i];
    if (slot) {
      drawItemGlyph(ctx, slot.id, sx + slotSize / 2, hy0 + slotSize / 2 + 2, 15);
      if (slot.count > 1) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(String(slot.count), sx + slotSize - 5, hy0 + slotSize - 5);
      }
    }
  }

  // Controls hint line at very bottom
  ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const heldName = player.inventory[player.selectedSlot]?.id ? ITEMS[player.inventory[player.selectedSlot].id].name : 'Empty';
  ctx.fillText(
    `Selected: ${heldName}  |  WASD Move · Shift Sprint · Click/Space Gather/Attack/Build · E Eat/Fuel · 1-8 Slot · C Craft · M Mute`,
    width / 2,
    height - 9,
  );

  // Off-screen threat edge indicators
  for (const cr of world.creatures) {
    const sx = cr.x - camX;
    const sy = cr.y - camY;
    if (sx >= 24 && sx <= width - 24 && sy >= 24 && sy <= height - 24) continue;
    const d = Math.hypot(cr.x - player.x, cr.y - player.y);
    if (d > 480) continue;
    const a = Math.atan2(sy - height / 2, sx - width / 2);
    const ex = Math.max(26, Math.min(width - 26, width / 2 + Math.cos(a) * (width * 0.44)));
    const ey = Math.max(26, Math.min(height - 26, height / 2 + Math.sin(a) * (height * 0.42)));
    ctx.fillStyle = cr.kind === 'stalker' ? '#38bdf8' : '#ef4444';
    ctx.beginPath();
    ctx.arc(ex, ey, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Title / Game Over overlay
  if (uiState.screen === 'title' || world.gameOver) {
    ctx.fillStyle = 'rgba(9, 13, 22, 0.72)';
    ctx.fillRect(0, 0, width, height);
    const bw = 460;
    const bh = 230;
    const bx = (width - bw) / 2;
    const by = (height - bh) / 2;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    roundRectPath(ctx, bx, by, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(world.gameOver ? 'FALLEN IN EMBERFEN' : 'EMBERFEN', width / 2, by + 56);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '15px system-ui, sans-serif';
    if (world.gameOver) {
      ctx.fillText(`${world.deathReason} · Survived ${world.day} Days · Score ${world.score}`, width / 2, by + 94);
    } else {
      ctx.fillText('Gather timber, flint & berries by day. Light fires & survive the Stalkers at night.', width / 2, by + 94);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText('WASD Move · Click/Space Gather, Attack & Build · E Eat/Stoke Fire', width / 2, by + 124);
    }

    const btnW = 200;
    const btnH = 44;
    const btnX = (width - btnW) / 2;
    const btnY = by + 154;
    layout.startButton = { x: btnX, y: btnY, w: btnW, h: btnH };
    ctx.fillStyle = '#ea580c';
    roundRectPath(ctx, btnX, btnY, btnW, btnH, 9);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(world.gameOver ? 'PLAY AGAIN [ENTER]' : 'ENTER THE MARSH', width / 2, btnY + 28);
  }

  return layout;
}
