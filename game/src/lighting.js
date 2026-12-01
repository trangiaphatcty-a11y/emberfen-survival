// Atmospheric day/dusk/night lighting cutout mask, campfire bloom, fireflies, and marsh mist.
import { getDaylightInfo } from './world.js';

export function createLightingOverlay() {
  let maskCanvas = null;
  let maskCtx = null;

  function ensureMask(w, h) {
    if (!maskCanvas) {
      maskCanvas = document.createElement('canvas');
      maskCtx = maskCanvas.getContext('2d');
    }
    if (maskCanvas.width !== w || maskCanvas.height !== h) {
      maskCanvas.width = w;
      maskCanvas.height = h;
    }
    return maskCtx;
  }

  function punchLight(ctx, sx, sy, radius, strength = 1) {
    const grad = ctx.createRadialGradient(sx, sy, radius * 0.12, sx, sy, radius);
    grad.addColorStop(0, `rgba(0,0,0,${strength})`);
    grad.addColorStop(0.55, `rgba(0,0,0,${strength * 0.68})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    draw(mainCtx, width, height, camX, camY, world, player, fireflies) {
      const { phase, darkness, tint } = getDaylightInfo(world.timeOfDay);

      // Fireflies glow at dusk, dawn, and night
      if (darkness > 0.12) {
        mainCtx.save();
        for (const f of fireflies) {
          const fx = f.x + Math.sin(world.elapsed * f.speed + f.phase) * 18 - camX;
          const fy = f.y + Math.cos(world.elapsed * f.speed * 0.8 + f.phase) * 14 - camY;
          if (fx < -20 || fx > width + 20 || fy < -20 || fy > height + 20) continue;
          const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(world.elapsed * 2.6 + f.phase));
          mainCtx.fillStyle = `rgba(190, 242, 100, ${pulse * Math.min(1, darkness * 1.4)})`;
          mainCtx.beginPath();
          mainCtx.arc(fx, fy, 2.3, 0, Math.PI * 2);
          mainCtx.fill();
        }
        mainCtx.restore();
      }

      // Dynamic darkness mask with carved radial light pools
      if (darkness > 0.02) {
        const lctx = ensureMask(width, height);
        lctx.globalCompositeOperation = 'source-over';
        lctx.clearRect(0, 0, width, height);
        lctx.fillStyle = `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, ${darkness})`;
        lctx.fillRect(0, 0, width, height);

        lctx.globalCompositeOperation = 'destination-out';
        const heldTorch = player.inventory[player.selectedSlot]?.id === 'torch';
        const playerLight = heldTorch ? 210 : 125;
        punchLight(lctx, player.x - camX, player.y - camY, playerLight, 0.96);

        for (const st of world.structures) {
          if (st.kind === 'campfire' && st.fuel > 0) {
            const flicker = Math.sin(world.elapsed * 11 + st.id) * 9;
            punchLight(lctx, st.x - camX, st.y - camY, 240 + flicker, 1);
          }
        }

        mainCtx.drawImage(maskCanvas, 0, 0);
      }

      // Warm additive fire glow over campfires & torch
      mainCtx.save();
      mainCtx.globalCompositeOperation = 'lighter';
      for (const st of world.structures) {
        if (st.kind === 'campfire' && st.fuel > 0) {
          const sx = st.x - camX;
          const sy = st.y - camY;
          const rad = 110 + Math.sin(world.elapsed * 9 + st.id) * 10;
          const g = mainCtx.createRadialGradient(sx, sy, 6, sx, sy, rad);
          g.addColorStop(0, 'rgba(255, 165, 65, 0.28)');
          g.addColorStop(0.5, 'rgba(249, 115, 22, 0.11)');
          g.addColorStop(1, 'rgba(249, 115, 22, 0)');
          mainCtx.fillStyle = g;
          mainCtx.beginPath();
          mainCtx.arc(sx, sy, rad, 0, Math.PI * 2);
          mainCtx.fill();
        }
      }
      if (player.inventory[player.selectedSlot]?.id === 'torch') {
        const px = player.x - camX + Math.cos(player.aimAngle) * 14;
        const py = player.y - camY + Math.sin(player.aimAngle) * 14;
        const g = mainCtx.createRadialGradient(px, py, 4, px, py, 85);
        g.addColorStop(0, 'rgba(251, 146, 60, 0.24)');
        g.addColorStop(1, 'rgba(251, 146, 60, 0)');
        mainCtx.fillStyle = g;
        mainCtx.beginPath();
        mainCtx.arc(px, py, 85, 0, Math.PI * 2);
        mainCtx.fill();
      }
      mainCtx.restore();

      // Gentle marsh rain streaks during dusk/dawn drizzle
      if (world.rainIntensity > 0.08) {
        mainCtx.save();
        mainCtx.strokeStyle = `rgba(186, 230, 253, ${0.18 * world.rainIntensity})`;
        mainCtx.lineWidth = 1.2;
        mainCtx.beginPath();
        for (let i = 0; i < 60; i++) {
          const rx = ((i * 97 + world.elapsed * 190) % (width + 80)) - 40;
          const ry = ((i * 151 + world.elapsed * 460) % (height + 80)) - 40;
          mainCtx.moveTo(rx, ry);
          mainCtx.lineTo(rx - 7, ry + 18);
        }
        mainCtx.stroke();
        mainCtx.restore();
      }

      // Subtle low-health danger vignette
      if (player.hp < 40 || player.hurtFlash > 0) {
        const alpha = Math.max(player.hurtFlash * 0.85, (40 - player.hp) / 80);
        const vg = mainCtx.createRadialGradient(width / 2, height / 2, width * 0.28, width / 2, height / 2, width * 0.65);
        vg.addColorStop(0, 'rgba(185, 28, 28, 0)');
        vg.addColorStop(1, `rgba(185, 28, 28, ${Math.min(0.45, alpha)})`);
        mainCtx.fillStyle = vg;
        mainCtx.fillRect(0, 0, width, height);
      }

      // Subtle golden dawn/dusk horizon glow
      if (phase === 'Dawn' || phase === 'Dusk') {
        mainCtx.fillStyle = phase === 'Dawn' ? 'rgba(251, 191, 36, 0.06)' : 'rgba(249, 115, 22, 0.08)';
        mainCtx.fillRect(0, 0, width, height);
      }
    },
  };
}
