/* ==========================================================================
   LOCKED WARD — Renderer (Atmospheric Horror Diorama & Offscreen Lighting)
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { LOGICAL_WIDTH, LOGICAL_HEIGHT, DOOR_STATES, ITEM_META } = LW;
  const { clamp, dist, drawRoundedRect } = LW.utils;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');

      this.lightCanvas = document.createElement('canvas');
      this.lightCanvas.width = 640;
      this.lightCanvas.height = 360;
      this.lightCtx = this.lightCanvas.getContext('2d');

      // Pre-rendered soft radial fog puff for buttery 60fps drifting smoke
      this.fogCanvas = document.createElement('canvas');
      this.fogCanvas.width = 128;
      this.fogCanvas.height = 128;
      const fctx = this.fogCanvas.getContext('2d');
      const fogGrad = fctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      fogGrad.addColorStop(0, 'rgba(138, 124, 245, 0.24)');
      fogGrad.addColorStop(0.45, 'rgba(66, 128, 224, 0.13)');
      fogGrad.addColorStop(1, 'rgba(20, 12, 52, 0)');
      fctx.fillStyle = fogGrad;
      fctx.fillRect(0, 0, 128, 128);

      this.fogClouds = Array.from({ length: 18 }, (_, i) => ({
        x: (i * 197) % 1600,
        y: (i * 113) % 900,
        size: 240 + (i % 5) * 65,
        vx: (i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 5),
        vy: ((i % 3) - 1) * 4,
        alpha: 0.16 + (i % 4) * 0.05,
        phase: i * 1.17
      }));

      this.flickerBurstUntil = 0;
      this.nextFlickerCheck = 2.5;

      this.floorCache = {
        canvas: document.createElement('canvas'),
        levelId: null,
        width: 0,
        height: 0
      };
    }

    ensureFloorCache(level) {
      const cache = this.floorCache;
      if (cache.levelId === level.id && cache.width === level.mapWidth && cache.height === level.mapHeight) {
        return cache.canvas;
      }
      const mw = level.mapWidth;
      const mh = level.mapHeight;
      cache.canvas.width = mw;
      cache.canvas.height = mh;
      cache.levelId = level.id;
      cache.width = mw;
      cache.height = mh;

      const fctx = cache.canvas.getContext('2d');
      const floorGrad = fctx.createLinearGradient(0, 0, mw, mh);
      floorGrad.addColorStop(0, '#0b1530');
      floorGrad.addColorStop(0.5, '#170f33');
      floorGrad.addColorStop(1, '#0c1732');
      fctx.fillStyle = floorGrad;
      fctx.fillRect(0, 0, mw, mh);

      fctx.strokeStyle = 'rgba(84, 126, 206, 0.24)';
      fctx.lineWidth = 1;
      const tileSize = 64;
      fctx.beginPath();
      for (let x = 0; x <= mw; x += tileSize) {
        fctx.moveTo(x, 0);
        fctx.lineTo(x, mh);
      }
      for (let y = 0; y <= mh; y += tileSize) {
        fctx.moveTo(0, y);
        fctx.lineTo(mw, y);
      }
      fctx.stroke();

      fctx.fillStyle = 'rgba(148, 108, 255, 0.16)';
      for (let x = tileSize; x < mw; x += tileSize * 2) {
        for (let y = tileSize; y < mh; y += tileSize * 2) {
          fctx.fillRect(x - 1, y - 1, 2, 2);
        }
      }

      if (level.id === 1) {
        fctx.save();
        fctx.fillStyle = 'rgba(255, 62, 94, 0.18)';
        fctx.fillRect(230, 392, 36, 12);
        fctx.fillRect(242, 380, 12, 36);
        fctx.strokeStyle = 'rgba(62, 243, 255, 0.34)';
        fctx.lineWidth = 2;
        fctx.beginPath();
        fctx.moveTo(360, 396);
        fctx.lineTo(382, 410);
        fctx.lineTo(360, 424);
        fctx.stroke();
        fctx.restore();
      }

      if (Array.isArray(level.cfg.zones)) {
        fctx.save();
        fctx.font = 'bold 13px Consolas, monospace';
        fctx.textAlign = 'center';
        fctx.textBaseline = 'middle';
        fctx.fillStyle = 'rgba(130, 186, 255, 0.2)';
        for (const z of level.cfg.zones) {
          fctx.fillText(z.text, z.x, z.y);
        }
        fctx.restore();
      }

      return cache.canvas;
    }

    getRealisticFlicker(time, seed = 0, power = 0) {
      const wave = Math.sin(time * 7.5 + seed * 3.1) * 0.08 + Math.cos(time * 19.3 + seed * 5.7) * 0.06;
      const stutterGate = Math.sin(time * 1.9 + seed * 4.3) * Math.sin(time * 11.7 + seed);
      let dip = 1;
      if (power < 100 && stutterGate > 0.86) {
        dip = 0.24 + 0.18 * Math.sin(time * 48 + seed);
      } else if (power < 100 && stutterGate < -0.91) {
        dip = 0.48;
      }
      return clamp((0.88 + wave) * dip, 0.2, 1.05);
    }

    getAmbientSurgeFlicker(time, power, dangerTension) {
      if (time >= this.nextFlickerCheck) {
        const interval = dangerTension > 0.35 ? 1.4 + Math.random() * 2.2 : 3.2 + Math.random() * 4.5;
        this.nextFlickerCheck = time + interval;
        if (Math.random() < (power < 100 ? 0.65 : 0.25)) {
          this.flickerBurstUntil = time + 0.08 + Math.random() * 0.14;
        }
      }
      if (time < this.flickerBurstUntil) {
        return Math.sin(time * 72) > 0 ? 0.58 : 0.82;
      }
      return 1;
    }

    getProximityGlow(player, x, y, maxRange = 135) {
      if (!player) return 0;
      const d = dist(player.x, player.y, x, y);
      if (d >= maxRange) return 0;
      return clamp(1 - d / maxRange, 0, 1);
    }

    drawProximityAura(ctx, x, y, prox, color, baseRadius, time) {
      if (prox <= 0.02) return;
      const pulse = 0.8 + 0.2 * Math.sin(time * 6.2);
      const r = baseRadius + 18 + prox * 16;
      const aura = ctx.createRadialGradient(x, y, 2, x, y, r);
      aura.addColorStop(0, color + Math.round(clamp(prox * 0.42 * pulse, 0, 1) * 255).toString(16).padStart(2, '0'));
      aura.addColorStop(0.55, 'rgba(154, 96, 255, ' + (prox * 0.18 * pulse).toFixed(3) + ')');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = prox * (0.45 + 0.3 * Math.sin(time * 7));
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(x, y, baseRadius + 7 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawFogOverlay(ctx, camera, time, dangerTension, effectsEnabled) {
      if (!effectsEnabled) return;
      ctx.save();
      for (let i = 0; i < this.fogClouds.length; i++) {
        const f = this.fogClouds[i];
        const fx = (((f.x + time * f.vx - camera.x * 0.32) % (LOGICAL_WIDTH + f.size)) + (LOGICAL_WIDTH + f.size)) % (LOGICAL_WIDTH + f.size) - f.size * 0.5;
        const fy = (((f.y + time * f.vy - camera.y * 0.32) % (LOGICAL_HEIGHT + f.size)) + (LOGICAL_HEIGHT + f.size)) % (LOGICAL_HEIGHT + f.size) - f.size * 0.5;
        ctx.globalAlpha = f.alpha * (0.78 + 0.22 * Math.sin(time * 0.65 + f.phase));
        ctx.drawImage(this.fogCanvas, fx - f.size * 0.5, fy - f.size * 0.5, f.size, f.size);
      }
      ctx.globalAlpha = 1;

      if (dangerTension > 0.04) {
        const pulse = 0.72 + 0.28 * Math.sin(time * (4.5 + dangerTension * 6));
        const redFog = ctx.createRadialGradient(
          LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5, LOGICAL_HEIGHT * 0.24,
          LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5, LOGICAL_WIDTH * 0.68
        );
        redFog.addColorStop(0, 'rgba(255, 34, 72, 0)');
        redFog.addColorStop(1, `rgba(220, 20, 62, ${(dangerTension * 0.38 * pulse).toFixed(3)})`);
        ctx.fillStyle = redFog;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      }
      ctx.restore();
    }

    drawDangerGlitch(ctx, tension, damageFlash, flickerMult, time, effectsEnabled) {
      if (!effectsEnabled) return;
      const intensity = Math.max(tension > 0.42 ? (tension - 0.42) * 1.35 : 0, damageFlash * 0.9, flickerMult < 0.75 ? 0.35 : 0);
      if (intensity <= 0.04) return;

      // Occasional crisp chromatic tear bars without obscuring gameplay readability
      const trigger = damageFlash > 0.1 || flickerMult < 0.75 || Math.sin(time * 23) * Math.cos(time * 13.7) > (0.82 - intensity * 0.45);
      if (!trigger) return;

      ctx.save();
      const bandCount = Math.min(4, 1 + Math.floor(intensity * 3));
      for (let i = 0; i < bandCount; i++) {
        const y = ((Math.sin(time * 31 + i * 7.3) * 0.5 + 0.5) * (LOGICAL_HEIGHT - 28));
        const h = 4 + ((i * 7 + Math.floor(time * 30)) % 14);
        const shift = Math.sin(time * 57 + i * 2.1) * (8 + intensity * 14);
        ctx.fillStyle = i % 2 === 0
          ? `rgba(255, 50, 96, ${(0.08 + intensity * 0.11).toFixed(3)})`
          : `rgba(82, 238, 255, ${(0.07 + intensity * 0.09).toFixed(3)})`;
        ctx.fillRect(Math.max(0, shift), y, LOGICAL_WIDTH - Math.abs(shift), h);
      }
      ctx.restore();
    }

    renderMenuDiorama(time, effectsEnabled) {
      const ctx = this.ctx;
      const w = LOGICAL_WIDTH;
      const h = LOGICAL_HEIGHT;

      // Deep Navy-Blue to Deep Purple sci-fi horror backdrop
      const baseGrad = ctx.createLinearGradient(0, 0, w, h);
      baseGrad.addColorStop(0, '#060e24');
      baseGrad.addColorStop(0.52, '#170b33');
      baseGrad.addColorStop(1, '#07122a');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, w, h);

      // Perspective hospital corridor lines
      const cx = w * 0.68;
      const cy = h * 0.48;
      const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 580);
      grad.addColorStop(0, 'rgba(42, 74, 152, 0.48)');
      grad.addColorStop(0.5, 'rgba(38, 18, 76, 0.35)');
      grad.addColorStop(1, 'rgba(4, 7, 18, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Corridor floor & ceiling perspective beams with soft blue/violet neon tint
      ctx.save();
      for (let i = -4; i <= 4; i++) {
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(62, 198, 255, 0.24)' : 'rgba(164, 102, 255, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + i * 24, cy + 40);
        ctx.lineTo(cx + i * 190, h);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx + i * 24, cy - 40);
        ctx.lineTo(cx + i * 190, 0);
        ctx.stroke();
      }
      ctx.restore();

      // Purple atmospheric corridor depth bloom
      const violetGlow = ctx.createRadialGradient(cx - 180, cy + 80, 10, cx - 180, cy + 80, 360);
      violetGlow.addColorStop(0, 'rgba(154, 76, 255, 0.22)');
      violetGlow.addColorStop(1, 'rgba(154, 76, 255, 0)');
      ctx.fillStyle = violetGlow;
      ctx.fillRect(0, 0, w, h);

      // Red emergency beacon sweep
      const beaconPulse = 0.35 + 0.4 * Math.sin(time * 3.1);
      const redGlow = ctx.createRadialGradient(cx + 120, cy - 170, 5, cx + 120, cy - 170, 310);
      redGlow.addColorStop(0, `rgba(255, 52, 88, ${0.42 * beaconPulse})`);
      redGlow.addColorStop(1, 'rgba(255, 52, 88, 0)');
      ctx.fillStyle = redGlow;
      ctx.fillRect(0, 0, w, h);

      // Realistic flickering ceiling strip light
      const flick = this.getRealisticFlicker(time, 1.7, 0);
      const cyanGlow = ctx.createRadialGradient(cx - 40, cy - 40, 8, cx - 40, cy - 40, 340);
      cyanGlow.addColorStop(0, `rgba(62, 243, 255, ${0.28 * flick})`);
      cyanGlow.addColorStop(1, 'rgba(62, 243, 255, 0)');
      ctx.fillStyle = cyanGlow;
      ctx.fillRect(0, 0, w, h);

      // Distant locked door frame
      ctx.save();
      ctx.translate(cx, cy);
      ctx.shadowColor = '#7d5bff';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#0e1730';
      ctx.strokeStyle = 'rgba(72, 224, 255, 0.62)';
      ctx.lineWidth = 2;
      ctx.fillRect(-52, -74, 104, 148);
      ctx.strokeRect(-52, -74, 104, 148);
      ctx.shadowColor = '#ff3e5e';
      ctx.fillStyle = `rgba(255, 62, 94, ${0.55 + 0.45 * Math.sin(time * 4)})`;
      ctx.fillRect(-16, -54, 32, 8);
      ctx.restore();

      // Vital monitor ECG waveform at bottom right
      ctx.save();
      ctx.strokeStyle = 'rgba(62, 243, 255, 0.56)';
      ctx.shadowColor = '#3ef3ff';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const baseY = h * 0.84;
      for (let x = w * 0.56; x < w * 0.96; x += 4) {
        const phase = ((x + time * 140) % 160) / 160;
        let offset = 0;
        if (phase > 0.42 && phase < 0.48) offset = -12;
        else if (phase >= 0.48 && phase < 0.54) offset = 28;
        else if (phase >= 0.54 && phase < 0.60) offset = -42;
        else if (phase >= 0.60 && phase < 0.66) offset = 12;
        const py = baseY + offset;
        if (x === w * 0.56) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
      ctx.restore();

      // Subtle drifting fog & floating dust motes
      if (effectsEnabled) {
        this.drawFogOverlay(ctx, { x: 0, y: 0 }, time, 0, true);
        for (let i = 0; i < 36; i++) {
          const px = ((i * 173 + time * (12 + (i % 5) * 4)) % (w + 40)) - 20;
          const py = ((i * 97 + Math.sin(time * 0.8 + i) * 30) % h + h) % h;
          ctx.fillStyle = i % 3 === 0
            ? 'rgba(62, 243, 255, 0.34)'
            : i % 3 === 1
              ? 'rgba(176, 122, 255, 0.28)'
              : 'rgba(205, 228, 255, 0.22)';
          ctx.beginPath();
          ctx.arc(px, py, 1.4 + (i % 3) * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    renderGameplay(game) {
      const { level, player, powerSystem, camera, particles, time, activePrompt } = game;
      const settings = game.settings || game.saveSystem.data.settings;
      const tension = game.dangerTension || 0;
      const ctx = this.ctx;
      const flickerMult = settings.effectsEnabled ? this.getAmbientSurgeFlicker(time, powerSystem.power, tension) : 1;

      ctx.save();
      const bgGrad = ctx.createLinearGradient(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      bgGrad.addColorStop(0, '#071129');
      bgGrad.addColorStop(0.55, '#150c2e');
      bgGrad.addColorStop(1, '#081228');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Apply camera transform + optional screen shake (subtle extra tremor at very high tension)
      const tensionShake = settings.screenShakeEnabled && tension > 0.65 ? (tension - 0.65) * 4.5 : 0;
      const totalShake = game.shakeAmount + tensionShake;
      const shakeX = settings.screenShakeEnabled ? (Math.random() - 0.5) * totalShake : 0;
      const shakeY = settings.screenShakeEnabled ? (Math.random() - 0.5) * totalShake : 0;
      ctx.translate(-camera.x + shakeX, -camera.y + shakeY);

      this.drawFloorAndCables(ctx, level, powerSystem.power, time);
      this.drawDarkZoneBase(ctx, level, time);
      this.drawFurniture(ctx, level, powerSystem.power, time, camera);
      this.drawExit(ctx, level.cfg.exit, powerSystem.power, player, time);
      this.drawDoors(ctx, level.doors, player, time);
      this.drawTerminalsAndGenerators(ctx, level, player, time);
      this.drawSwitches(ctx, level.switches, player, time);
      this.drawItems(ctx, level.items, player, time);
      this.drawHazards(ctx, level.hazards, player, time);
      this.drawPlayer(ctx, player, time);
      this.drawWalls(ctx, level.walls, level.cfg.themeAccent, time, camera);
      this.drawParticles(ctx, particles.particles, time, camera);

      ctx.restore();

      // Dynamic Lighting, Flickering Hospital Tubes & Flashlight Overlay
      this.drawLighting(ctx, level, player, powerSystem.power, camera, time, settings.effectsEnabled, tension, flickerMult);

      // Drifting Fog Smoke & Red Danger Tension Overlay
      this.drawFogOverlay(ctx, camera, time, tension, settings.effectsEnabled);

      // Occasional Glitch / Dangerous Moment Chromatic Distortion
      this.drawDangerGlitch(ctx, tension, player.damageFlash, flickerMult, time, settings.effectsEnabled);

      // World-Space Interaction Prompt (drawn sharp over lighting & fog!)
      if (activePrompt) {
        this.drawWorldPrompt(ctx, activePrompt, camera);
      }

      // Directional Exit Beacon when 100% powered and exit is off-screen
      this.drawExitCompass(ctx, level.cfg.exit, powerSystem.power, camera, time);

      // Power surge & damage screen effects
      if (powerSystem.surgeFlash > 0) {
        ctx.fillStyle = `rgba(110, 248, 255, ${powerSystem.surgeFlash * 0.28})`;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      }
      if (player.damageFlash > 0) {
        const dmgGrad = ctx.createRadialGradient(
          LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5, LOGICAL_HEIGHT * 0.22,
          LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5, LOGICAL_WIDTH * 0.65
        );
        dmgGrad.addColorStop(0, 'rgba(255, 30, 60, 0)');
        dmgGrad.addColorStop(1, `rgba(255, 30, 60, ${player.damageFlash * 0.65})`);
        ctx.fillStyle = dmgGrad;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      }
    }

    drawFloorAndCables(ctx, level, power, time) {
      const floorBitmap = this.ensureFloorCache(level);
      ctx.drawImage(floorBitmap, 0, 0);

      // Subtle sector depth ambiance so corridors do not look flat
      for (let i = 0; i < level.lights.length; i++) {
        const lt = level.lights[i];
        const glowR = (lt.radius || 220) * 1.05;
        const zone = ctx.createRadialGradient(lt.x, lt.y, 10, lt.x, lt.y, glowR);
        const tinted = (power >= (lt.minPower || 0))
          ? 'rgba(54, 118, 224, 0.14)'
          : 'rgba(118, 62, 214, 0.08)';
        zone.addColorStop(0, tinted);
        zone.addColorStop(1, 'rgba(10, 14, 34, 0)');
        ctx.fillStyle = zone;
        ctx.beginPath();
        ctx.arc(lt.x, lt.y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floor power conduit cables connecting panels/generators to doors
      for (const cable of level.cables) {
        const energized = power >= (cable.powerThreshold || 100);
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = energized ? 5 : 4;
        ctx.strokeStyle = energized
          ? `rgba(62, 243, 255, ${0.72 + 0.24 * Math.sin(time * 6)})`
          : 'rgba(156, 54, 114, 0.48)';
        if (energized) {
          ctx.shadowColor = '#3ef3ff';
          ctx.shadowBlur = 12;
        }
        ctx.beginPath();
        cable.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.restore();
      }
    }

    drawDarkZoneBase(ctx, level, time) {
      for (const h of level.hazards) {
        if (h.type !== 'dark_zone') continue;
        const g = ctx.createRadialGradient(
          h.cfg.x + h.cfg.w * 0.5, h.cfg.y + h.cfg.h * 0.5, 20,
          h.cfg.x + h.cfg.w * 0.5, h.cfg.y + h.cfg.h * 0.5, Math.max(h.cfg.w, h.cfg.h) * 0.68
        );
        g.addColorStop(0, `rgba(22, 9, 44, ${0.58 + 0.08 * Math.sin(time * 2)})`);
        g.addColorStop(1, 'rgba(6, 5, 18, 0.28)');
        ctx.fillStyle = g;
        ctx.fillRect(h.cfg.x, h.cfg.y, h.cfg.w, h.cfg.h);
      }
    }

    isRectInView(camera, x, y, w, h, pad = 48) {
      if (!camera) return true;
      return (
        x + w >= camera.x - pad &&
        x <= camera.x + LOGICAL_WIDTH + pad &&
        y + h >= camera.y - pad &&
        y <= camera.y + LOGICAL_HEIGHT + pad
      );
    }

    drawWalls(ctx, walls, accent, time = 0, camera = null) {
      const neonPulse = 0.24 + 0.06 * Math.sin(time * 2.2);
      for (const w of walls) {
        if (!this.isRectInView(camera, w.x, w.y, w.w, w.h)) continue;
        // Wall drop shadow
        ctx.fillStyle = 'rgba(3, 5, 14, 0.56)';
        ctx.fillRect(w.x + 5, w.y + 6, w.w, w.h);

        // Soft blue & purple neon outer aura around walls (fast double-stroke glow)
        ctx.strokeStyle = `rgba(130, 82, 255, ${neonPulse.toFixed(3)})`;
        ctx.lineWidth = 6;
        ctx.strokeRect(w.x, w.y, w.w, w.h);

        // Main concrete wall with subtle navy-purple gradient
        const wallGrad = ctx.createLinearGradient(w.x, w.y, w.x + w.w, w.y + w.h);
        wallGrad.addColorStop(0, '#1e2c4e');
        wallGrad.addColorStop(1, '#261d46');
        ctx.fillStyle = wallGrad;
        ctx.fillRect(w.x, w.y, w.w, w.h);

        // Crisp neon blue bevel highlight
        ctx.strokeStyle = 'rgba(92, 168, 255, 0.85)';
        ctx.lineWidth = 2;
        ctx.strokeRect(w.x + 1, w.y + 1, w.w - 2, w.h - 2);

        // Hospital neon trim stripe detail
        ctx.fillStyle = accent || '#3ef3ff';
        ctx.globalAlpha = 0.32;
        if (w.w >= w.h) {
          ctx.fillRect(w.x + 2, w.y + w.h * 0.5 - 1, Math.max(0, w.w - 4), 2);
        } else {
          ctx.fillRect(w.x + w.w * 0.5 - 1, w.y + 2, 2, Math.max(0, w.h - 4));
        }
        ctx.globalAlpha = 1;
      }
    }

    drawFurniture(ctx, level, power, time, camera = null) {
      for (const f of level.furniture) {
        if (!this.isRectInView(camera, f.x, f.y, f.w, f.h)) continue;
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.fillRect(f.x + 4, f.y + 5, f.w, f.h);

        if (f.type === 'bed') {
          ctx.fillStyle = '#253952';
          ctx.strokeStyle = '#4f7196';
          ctx.lineWidth = 2;
          ctx.fillRect(f.x, f.y, f.w, f.h);
          ctx.strokeRect(f.x, f.y, f.w, f.h);
          // Blanket & pillow
          ctx.fillStyle = '#2c536e';
          ctx.fillRect(f.x + 28, f.y + 5, f.w - 34, f.h - 10);
          ctx.fillStyle = '#cddceb';
          ctx.fillRect(f.x + 6, f.y + 8, 18, f.h - 16);
        } else if (f.type === 'monitor') {
          ctx.fillStyle = '#1a2739';
          ctx.strokeStyle = '#476a8c';
          ctx.lineWidth = 2;
          ctx.fillRect(f.x, f.y, f.w, f.h);
          ctx.strokeRect(f.x, f.y, f.w, f.h);
          const on = power >= 25;
          ctx.fillStyle = on ? '#0c2f2a' : '#261018';
          ctx.fillRect(f.x + 5, f.y + 5, f.w - 10, f.h - 12);
          ctx.strokeStyle = on ? '#2ee69d' : '#ff3e5e';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          const midY = f.y + f.h * 0.45;
          if (on) {
            const p = (time * 2) % 1;
            ctx.moveTo(f.x + 6, midY);
            ctx.lineTo(f.x + 12, midY);
            ctx.lineTo(f.x + 15, midY - 6 * Math.sin(p * Math.PI));
            ctx.lineTo(f.x + 19, midY + 4);
            ctx.lineTo(f.x + f.w - 6, midY);
          } else {
            ctx.moveTo(f.x + 6, midY);
            ctx.lineTo(f.x + f.w - 6, midY);
          }
          ctx.stroke();
        } else if (f.type === 'table') {
          ctx.fillStyle = '#243c4d';
          ctx.strokeStyle = '#558aa8';
          ctx.lineWidth = 2;
          ctx.fillRect(f.x, f.y, f.w, f.h);
          ctx.strokeRect(f.x, f.y, f.w, f.h);
          ctx.fillStyle = 'rgba(130, 232, 255, 0.14)';
          ctx.fillRect(f.x + 10, f.y + 8, f.w - 20, f.h - 16);
        } else if (f.type === 'desk' || f.type === 'cabinet') {
          ctx.fillStyle = '#212f44';
          ctx.strokeStyle = '#4a6485';
          ctx.lineWidth = 2;
          ctx.fillRect(f.x, f.y, f.w, f.h);
          ctx.strokeRect(f.x, f.y, f.w, f.h);
        } else if (f.type === 'rubble') {
          ctx.fillStyle = '#292e3b';
          ctx.strokeStyle = '#ffb84d';
          ctx.lineWidth = 2;
          ctx.fillRect(f.x, f.y, f.w, f.h);
          ctx.strokeRect(f.x, f.y, f.w, f.h);
          ctx.strokeStyle = 'rgba(255, 184, 77, 0.45)';
          ctx.beginPath();
          ctx.moveTo(f.x + 6, f.y + 6);
          ctx.lineTo(f.x + f.w - 6, f.y + f.h - 6);
          ctx.moveTo(f.x + f.w - 6, f.y + 6);
          ctx.lineTo(f.x + 6, f.y + f.h - 6);
          ctx.stroke();
        } else if (f.type === 'pillar') {
          ctx.fillStyle = '#1b283c';
          ctx.strokeStyle = '#4c6d91';
          ctx.lineWidth = 2;
          ctx.fillRect(f.x, f.y, f.w, f.h);
          ctx.strokeRect(f.x, f.y, f.w, f.h);
          ctx.fillStyle = '#2d4363';
          ctx.fillRect(f.x + 12, f.y + 12, f.w - 24, f.h - 24);
        }
        ctx.restore();
      }
    }

    drawDoors(ctx, doors, player, time) {
      for (const d of doors) {
        ctx.save();
        const c = d.getCenter();
        const isUnlocked = d.state === DOOR_STATES.UNLOCKED;
        const isTimedOpen = d.state === DOOR_STATES.TIMED && d.timedOpen;
        const ledColor = isUnlocked || isTimedOpen
          ? '#2ee69d'
          : d.state === DOOR_STATES.TIMED
            ? '#ffb84d'
            : '#ff3e5e';
        const prox = this.getProximityGlow(player, c.x, c.y, 130);

        // Soft blue & purple neon frame aura + red emergency spill if locked
        const frameAura = ctx.createRadialGradient(c.x, c.y, 6, c.x, c.y, 58 + prox * 22);
        frameAura.addColorStop(0, isUnlocked ? 'rgba(46, 230, 157, 0.22)' : 'rgba(255, 58, 94, 0.2)');
        frameAura.addColorStop(0.55, 'rgba(130, 92, 255, 0.14)');
        frameAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = frameAura;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 58 + prox * 22, 0, Math.PI * 2);
        ctx.fill();

        if (!isUnlocked) {
          this.drawProximityAura(ctx, c.x, c.y, prox, ledColor, 26, time);
        }

        // Floor threshold frame
        ctx.fillStyle = '#121833';
        ctx.fillRect(d.x, d.y, d.w, d.h);

        // Retracting double door leaves
        const closedRatio = 1 - d.openProgress;
        if (closedRatio > 0.03) {
          ctx.fillStyle = isUnlocked ? '#1e4e5c' : '#321c3a';
          ctx.strokeStyle = ledColor;
          ctx.shadowColor = prox > 0.1 ? ledColor : '#7c5cff';
          ctx.shadowBlur = 8 + prox * 12;
          ctx.lineWidth = 2;
          if (d.orientation === 'horizontal') {
            const leafW = (d.w * 0.5) * closedRatio;
            ctx.fillRect(d.x, d.y + 2, leafW, d.h - 4);
            ctx.strokeRect(d.x, d.y + 2, leafW, d.h - 4);
            ctx.fillRect(d.x + d.w - leafW, d.y + 2, leafW, d.h - 4);
            ctx.strokeRect(d.x + d.w - leafW, d.y + 2, leafW, d.h - 4);
          } else {
            const leafH = (d.h * 0.5) * closedRatio;
            ctx.fillRect(d.x + 2, d.y, d.w - 4, leafH);
            ctx.strokeRect(d.x + 2, d.y, d.w - 4, leafH);
            ctx.fillRect(d.x + 2, d.y + d.h - leafH, d.w - 4, leafH);
            ctx.strokeRect(d.x + 2, d.y + d.h - leafH, d.w - 4, leafH);
          }
        }

        // Status indicator beacon
        ctx.fillStyle = ledColor;
        ctx.shadowColor = ledColor;
        ctx.shadowBlur = 14 + prox * 8;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 5.5 + Math.sin(time * 5) * 0.8, 0, Math.PI * 2);
        ctx.fill();

        if (d.state === DOOR_STATES.TIMED && !d.timedOverride) {
          const total = d.timedCycle.open + d.timedCycle.closed;
          const phase = (time + (d.timedCycle.phase || 0)) % total;
          const frac = d.timedOpen
            ? 1 - phase / d.timedCycle.open
            : 1 - (phase - d.timedCycle.open) / d.timedCycle.closed;
          ctx.shadowBlur = 0;
          ctx.strokeStyle = d.timedOpen ? '#2ee69d' : '#ffb84d';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(c.x, c.y, 13, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    drawTerminalsAndGenerators(ctx, level, player, time) {
      for (const term of level.terminals) {
        ctx.save();
        const c = term.getCenter();
        const activeColor = term.solved
          ? '#2ee69d'
          : term.kind === 'clue_terminal'
            ? '#b07aff'
            : term.kind === 'fuse_box'
              ? '#ffb84d'
              : '#3ef3ff';
        const prox = term.solved ? 0 : this.getProximityGlow(player, c.x, c.y, 135);

        // Soft blue/purple neon floor glow
        const baseHalo = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, 44);
        baseHalo.addColorStop(0, activeColor + '33');
        baseHalo.addColorStop(0.6, 'rgba(130, 88, 255, 0.14)');
        baseHalo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = baseHalo;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 44, 0, Math.PI * 2);
        ctx.fill();

        this.drawProximityAura(ctx, c.x, c.y, prox, activeColor, 22, time);

        ctx.fillStyle = '#141e3c';
        ctx.strokeStyle = activeColor;
        ctx.shadowColor = prox > 0.1 ? activeColor : '#6b7fff';
        ctx.shadowBlur = 8 + prox * 14;
        ctx.lineWidth = 2.2 + prox * 1.1;
        ctx.fillRect(term.x, term.y, term.w, term.h);
        ctx.strokeRect(term.x, term.y, term.w, term.h);

        ctx.fillStyle = activeColor;
        ctx.shadowColor = activeColor;
        ctx.shadowBlur = 12 + prox * 8;
        ctx.font = 'bold 14px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(term.kind === 'clue_terminal' ? '?' : '\u26A1', c.x, c.y);
        ctx.restore();
      }

      for (const gen of level.generators) {
        ctx.save();
        const c = gen.getCenter();
        const prox = gen.active ? 0 : this.getProximityGlow(player, c.x, c.y, 145);
        const genColor = gen.active ? '#3ef3ff' : '#ff944d';

        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.fillRect(gen.x + 5, gen.y + 6, gen.w, gen.h);

        // Ambient violet/cyan generator aura
        const genHalo = ctx.createRadialGradient(c.x, c.y, 8, c.x, c.y, 68);
        genHalo.addColorStop(0, gen.active ? 'rgba(62, 243, 255, 0.28)' : 'rgba(154, 92, 255, 0.2)');
        genHalo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = genHalo;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 68, 0, Math.PI * 2);
        ctx.fill();

        this.drawProximityAura(ctx, c.x, c.y, prox, genColor, 34, time);

        ctx.fillStyle = gen.active ? '#17384d' : '#241c3c';
        ctx.strokeStyle = genColor;
        ctx.shadowColor = prox > 0.1 ? genColor : '#7a6bff';
        ctx.shadowBlur = 10 + prox * 14;
        ctx.lineWidth = 2.5 + prox * 0.9;
        ctx.fillRect(gen.x, gen.y, gen.w, gen.h);
        ctx.strokeRect(gen.x, gen.y, gen.w, gen.h);

        // Spinning turbine rotor
        ctx.translate(c.x, c.y);
        ctx.rotate(gen.spinAngle);
        ctx.strokeStyle = gen.active ? '#7ef9ff' : '#9486b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.moveTo(-17, 0);
        ctx.lineTo(17, 0);
        ctx.moveTo(0, -17);
        ctx.lineTo(0, 17);
        ctx.stroke();

        // Pulse ring if waiting
        if (!gen.active) {
          ctx.rotate(-gen.spinAngle);
          ctx.strokeStyle = `rgba(255, 160, 77, ${0.38 + 0.34 * Math.sin(time * 4)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    drawSwitches(ctx, switches, player, time) {
      for (const sw of switches) {
        ctx.save();
        const col = sw.activated ? '#2ee69d' : sw.color;
        const prox = sw.activated && !sw.isDecoy ? 0 : this.getProximityGlow(player, sw.x, sw.y, 125);

        const swHalo = ctx.createRadialGradient(sw.x, sw.y, 2, sw.x, sw.y, 38);
        swHalo.addColorStop(0, col + '36');
        swHalo.addColorStop(0.6, 'rgba(130, 86, 255, 0.14)');
        swHalo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = swHalo;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, 38, 0, Math.PI * 2);
        ctx.fill();

        this.drawProximityAura(ctx, sw.x, sw.y, prox, col, 19, time);

        ctx.fillStyle = '#131d38';
        ctx.strokeStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 8 + prox * 12;
        ctx.lineWidth = 2.5 + prox * 0.8;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = sw.activated ? 16 : 9 + 4 * Math.sin(time * 4) + prox * 8;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.activated ? 9 : 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.fillStyle = '#e8f4ff';
        ctx.textAlign = 'center';
        ctx.fillText(sw.label, sw.x, sw.y - 25);
        ctx.restore();
      }
    }

    drawItems(ctx, items, player, time) {
      for (const item of items) {
        if (item.collected) continue;
        const meta = ITEM_META[item.type] || { icon: '\u2726', color: '#b07aff', label: item.label };
        const bob = Math.sin(time * 4 + item.bobOffset) * 3.5;
        const prox = this.getProximityGlow(player, item.x, item.y, 125);

        ctx.save();
        ctx.translate(item.x, item.y + bob);

        // Glowing aura halo + proximity surge
        const haloR = 26 + prox * 18;
        const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, haloR);
        glow.addColorStop(0, meta.color + (prox > 0.1 ? 'bb' : '88'));
        glow.addColorStop(0.55, 'rgba(138, 92, 255, 0.22)');
        glow.addColorStop(1, meta.color + '00');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, haloR, 0, Math.PI * 2);
        ctx.fill();

        if (prox > 0.05) {
          ctx.strokeStyle = meta.color;
          ctx.globalAlpha = prox * (0.55 + 0.35 * Math.sin(time * 7));
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, 18 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Pickup badge
        ctx.fillStyle = '#121b36';
        ctx.strokeStyle = meta.color;
        ctx.shadowColor = meta.color;
        ctx.shadowBlur = 8 + prox * 12;
        ctx.lineWidth = 2 + prox * 0.8;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.font = '14px Segoe UI Emoji, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(meta.icon, 0, 1);

        ctx.font = 'bold 10px Consolas, monospace';
        ctx.fillStyle = meta.color;
        ctx.fillText(item.label.toUpperCase(), 0, -22);
        ctx.restore();
      }
    }

    drawHazards(ctx, hazards, player, time) {
      for (const h of hazards) {
        if (h.type === 'spark_zone') {
          ctx.save();
          // Red emergency warning light floor spill in dangerous zone
          const cx = h.cfg.x + h.cfg.w * 0.5;
          const cy = h.cfg.y + h.cfg.h * 0.5;
          const er = Math.max(h.cfg.w, h.cfg.h) * 0.72;
          const warnGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, er);
          warnGlow.addColorStop(0, h.active ? 'rgba(255, 58, 94, 0.28)' : 'rgba(255, 58, 94, 0.14)');
          warnGlow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = warnGlow;
          ctx.fillRect(cx - er, cy - er, er * 2, er * 2);

          ctx.fillStyle = h.active
            ? 'rgba(62, 243, 255, 0.28)'
            : h.warning
              ? `rgba(255, 184, 77, ${0.18 + h.warnRatio * 0.26})`
              : 'rgba(34, 38, 72, 0.34)';
          ctx.strokeStyle = h.active ? '#3ef3ff' : h.warning ? '#ffb84d' : 'rgba(182, 86, 134, 0.52)';
          ctx.lineWidth = 2;
          ctx.fillRect(h.cfg.x, h.cfg.y, h.cfg.w, h.cfg.h);
          ctx.strokeRect(h.cfg.x, h.cfg.y, h.cfg.w, h.cfg.h);

          if (h.active || h.warning) {
            ctx.strokeStyle = h.active ? '#aafbff' : '#ffd27a';
            ctx.lineWidth = h.active ? 2.4 : 1.3;
            ctx.beginPath();
            for (let b = 0; b < 3; b++) {
              const sx = h.cfg.x + 8 + Math.random() * (h.cfg.w - 16);
              const sy = h.cfg.y + 8 + Math.random() * (h.cfg.h - 16);
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx + (Math.random() - 0.5) * 28, sy + (Math.random() - 0.5) * 28);
            }
            ctx.stroke();
          }
          ctx.restore();
        } else if (h.type === 'moving_orb') {
          ctx.save();
          // Faint patrol rail guide
          ctx.strokeStyle = 'rgba(130, 128, 224, 0.28)';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          h.points.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          if (!h.pingPong && h.points.length > 2) ctx.closePath();
          ctx.stroke();
          ctx.setLineDash([]);

          const dPlayer = player ? dist(player.x, player.y, h.x, h.y) : 999;
          const nearRatio = clamp(1 - dPlayer / 280, 0, 1);

          // Red emergency threat aura intensifying when near player
          const dangerAura = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.radius + 38 + nearRatio * 26);
          dangerAura.addColorStop(0, `rgba(255, 48, 86, ${(0.22 + nearRatio * 0.42).toFixed(3)})`);
          dangerAura.addColorStop(0.55, 'rgba(148, 64, 255, 0.16)');
          dangerAura.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = dangerAura;
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.radius + 38 + nearRatio * 26, 0, Math.PI * 2);
          ctx.fill();

          // Articulated eerie arachnid-drone filaments around core (cosmetic, hitbox unchanged)
          const r = h.radius;
          ctx.strokeStyle = nearRatio > 0.35 ? '#ff4d6d' : '#b07aff';
          ctx.lineWidth = 2;
          for (let leg = 0; leg < 8; leg++) {
            const baseA = (leg / 8) * Math.PI * 2 + Math.sin(time * 8 + leg) * 0.18;
            const elbowR = r * 0.95;
            const tipR = r * 1.48 + Math.sin(time * 12 + leg * 1.7) * 3;
            const bend = (leg % 2 === 0 ? 1 : -1) * 0.28;
            ctx.beginPath();
            ctx.moveTo(h.x + Math.cos(baseA) * (r * 0.35), h.y + Math.sin(baseA) * (r * 0.35));
            ctx.lineTo(h.x + Math.cos(baseA + bend) * elbowR, h.y + Math.sin(baseA + bend) * elbowR);
            ctx.lineTo(h.x + Math.cos(baseA) * tipR, h.y + Math.sin(baseA) * tipR);
            ctx.stroke();
          }

          // Electric core orb
          const grad = ctx.createRadialGradient(h.x, h.y, 2, h.x, h.y, r + 14);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.35, nearRatio > 0.45 ? '#ff4d6d' : h.color);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(h.x, h.y, r + 14, 0, Math.PI * 2);
          ctx.fill();

          // Crackling ring
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(h.x, h.y, r - 2 + Math.sin(time * 24) * 2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (h.type === 'laser') {
          ctx.save();
          // Red emergency warning beacon halos at emitters
          const pulse = 0.6 + 0.4 * Math.sin(time * 5.5);
          [ [h.cfg.x1, h.cfg.y1], [h.cfg.x2, h.cfg.y2] ].forEach(([ex, ey]) => {
            const eg = ctx.createRadialGradient(ex, ey, 2, ex, ey, 34);
            eg.addColorStop(0, `rgba(255, 50, 86, ${(0.34 * pulse).toFixed(3)})`);
            eg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = eg;
            ctx.beginPath();
            ctx.arc(ex, ey, 34, 0, Math.PI * 2);
            ctx.fill();
          });

          // Emitters
          ctx.fillStyle = '#38172e';
          ctx.strokeStyle = '#ff3e5e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(h.cfg.x1, h.cfg.y1, 7, 0, Math.PI * 2);
          ctx.arc(h.cfg.x2, h.cfg.y2, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          if (h.active) {
            ctx.strokeStyle = 'rgba(255, 62, 94, 0.38)';
            ctx.lineWidth = 12;
            ctx.beginPath();
            ctx.moveTo(h.cfg.x1, h.cfg.y1);
            ctx.lineTo(h.cfg.x2, h.cfg.y2);
            ctx.stroke();

            ctx.strokeStyle = '#ff4d6d';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(h.cfg.x1, h.cfg.y1);
            ctx.lineTo(h.cfg.x2, h.cfg.y2);
            ctx.stroke();
          } else if (h.warning) {
            ctx.strokeStyle = `rgba(255, 184, 77, ${0.4 + 0.5 * Math.sin(time * 28)})`;
            ctx.setLineDash([8, 6]);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(h.cfg.x1, h.cfg.y1);
            ctx.lineTo(h.cfg.x2, h.cfg.y2);
            ctx.stroke();
          }
          ctx.restore();
        } else if (h.type === 'falling_hazard') {
          const r = h.cfg.radius || 44;
          ctx.save();
          if (h.warning) {
            ctx.strokeStyle = '#ffb84d';
            ctx.fillStyle = 'rgba(255, 184, 77, 0.16)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(h.cfg.x, h.cfg.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(h.cfg.x, h.cfg.y, r * h.warnRatio, 0, Math.PI * 2);
            ctx.stroke();
          } else if (h.active) {
            const fg = ctx.createRadialGradient(h.cfg.x, h.cfg.y, 4, h.cfg.x, h.cfg.y, r + 24);
            fg.addColorStop(0, 'rgba(255, 58, 94, 0.52)');
            fg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.arc(h.cfg.x, h.cfg.y, r + 24, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(255, 62, 94, 0.45)';
            ctx.strokeStyle = '#ff5775';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(h.cfg.x, h.cfg.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    drawExit(ctx, exitCfg, power, player, time) {
      const unlocked = power >= (exitCfg.requiredPower || 100);
      const prox = this.getProximityGlow(player, exitCfg.x, exitCfg.y, 150);
      ctx.save();
      const pulse = 0.7 + 0.3 * Math.sin(time * 4.5);
      const col = unlocked ? '#2ee69d' : '#ff3e5e';

      const haloR = exitCfg.radius + 32 + prox * 20;
      const halo = ctx.createRadialGradient(exitCfg.x, exitCfg.y, 6, exitCfg.x, exitCfg.y, haloR);
      halo.addColorStop(0, unlocked ? `rgba(46, 230, 157, ${(0.46 + prox * 0.22) * pulse})` : 'rgba(255, 62, 94, 0.28)');
      halo.addColorStop(0.6, 'rgba(130, 88, 255, 0.16)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(exitCfg.x, exitCfg.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      if (unlocked) {
        this.drawProximityAura(ctx, exitCfg.x, exitCfg.y, Math.max(prox, 0.35), col, exitCfg.radius, time);
      } else {
        this.drawProximityAura(ctx, exitCfg.x, exitCfg.y, prox, col, exitCfg.radius, time);
      }

      ctx.fillStyle = unlocked ? '#133d3a' : '#2d152a';
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 10 + prox * 12;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(exitCfg.x, exitCfg.y, exitCfg.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.font = 'bold 12px Consolas, monospace';
      ctx.fillStyle = col;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('EXIT', exitCfg.x, exitCfg.y - 5);
      ctx.font = 'bold 9px Consolas, monospace';
      ctx.fillText(unlocked ? 'OPEN' : `${exitCfg.requiredPower || 100}%`, exitCfg.x, exitCfg.y + 10);
      ctx.restore();
    }

    drawPlayer(ctx, player, time) {
      if (player.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
        return; // Invulnerability blink
      }
      ctx.save();
      ctx.translate(player.x, player.y);

      // Subtle survivor aura ring
      ctx.strokeStyle = 'rgba(62, 243, 255, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius + 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(player.facingAngle);

      // Animated walking stride
      const stride = player.isMoving ? Math.sin(player.walkCycle) * 5 : 0;
      ctx.fillStyle = '#182b3d';
      ctx.beginPath();
      ctx.arc(stride, -7, 4.5, 0, Math.PI * 2);
      ctx.arc(-stride, 7, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Backpack
      ctx.fillStyle = '#253c52';
      ctx.strokeStyle = '#4e799e';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-13, -9, 7, 18);
      ctx.strokeRect(-13, -9, 7, 18);

      // Torso / Jacket
      ctx.fillStyle = '#2c688c';
      ctx.strokeStyle = '#7deeff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      drawRoundedRect(ctx, -9, -11, 18, 22, 6);
      ctx.fill();
      ctx.stroke();

      // Flashlight arm
      ctx.fillStyle = '#dbeeff';
      ctx.fillRect(6, 5, 12, 5);
      if (player.flashlightOn) {
        ctx.fillStyle = player.battery > 0 ? '#7ef9ff' : '#ffd27a';
        ctx.fillRect(16, 4.5, 4, 6);
      }

      // Head
      ctx.fillStyle = '#dceaf7';
      ctx.strokeStyle = '#182b3d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(1, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    drawParticles(ctx, list, time = 0, camera = null) {
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (!this.isRectInView(camera, p.x - p.size, p.y - p.size, p.size * 2, p.size * 2, 24)) continue;
        const ratio = clamp(p.life / p.maxLife, 0, 1);
        const pulse = p.kind === 'dust' ? (0.75 + 0.25 * Math.sin(time * 2.5 + (p.swaySeed || 0))) : 1;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha * ratio * pulse;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    drawLighting(ctx, level, player, power, camera, time, effectsEnabled, dangerTension = 0, flickerMult = 1) {
      const lctx = this.lightCtx;
      const lw = this.lightCanvas.width;
      const lh = this.lightCanvas.height;
      const sx = lw / LOGICAL_WIDTH;
      const sy = lh / LOGICAL_HEIGHT;

      // Ambient darkness diminishes strongly as power approaches 100%; navy-purple shadow tint
      const baseDark = level.cfg.ambientDarkness ?? 0.82;
      const powerFactor = clamp(power / 100, 0, 1);
      const darkAlpha = clamp(baseDark * (1 - powerFactor * 0.84) + (1 - flickerMult) * 0.14, 0.08, 0.92);

      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, lw, lh);
      lctx.fillStyle = `rgba(6, 7, 24, ${darkAlpha.toFixed(3)})`;
      lctx.fillRect(0, 0, lw, lh);

      lctx.globalCompositeOperation = 'destination-out';

      const px = (player.x - camera.x) * sx;
      const py = (player.y - camera.y) * sy;

      // Minimum safe personal aura around player (always fair & visible)
      const auraR = 142 * sx;
      const auraGrad = lctx.createRadialGradient(px, py, 14 * sx, px, py, auraR);
      auraGrad.addColorStop(0, 'rgba(0,0,0,0.98)');
      auraGrad.addColorStop(0.55, 'rgba(0,0,0,0.72)');
      auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = auraGrad;
      lctx.beginPath();
      lctx.arc(px, py, auraR, 0, Math.PI * 2);
      lctx.fill();

      // Directional Flashlight Cone
      const beamState = player.flashlightOn ? player.getFlashlightBeamState(time) : null;
      if (beamState) {
        const coneLen = beamState.coneLen * sx;
        const coneHalfAngle = beamState.coneHalfAngle;
        const flickerAlpha = beamState.hasJuice
          ? clamp(beamState.maskAlpha * (0.88 + 0.12 * flickerMult), 0.55, 1)
          : beamState.maskAlpha;

        const coneGrad = lctx.createRadialGradient(px, py, 12 * sx, px, py, coneLen);
        coneGrad.addColorStop(0, `rgba(0,0,0,${flickerAlpha})`);
        coneGrad.addColorStop(0.68, `rgba(0,0,0,${(flickerAlpha * 0.74).toFixed(3)})`);
        coneGrad.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = coneGrad;
        lctx.beginPath();
        lctx.moveTo(px, py);
        lctx.arc(px, py, coneLen, player.facingAngle - coneHalfAngle, player.facingAngle + coneHalfAngle);
        lctx.closePath();
        lctx.fill();
      }

      // Room & Beacon Lights with realistic ballast flicker
      for (let i = 0; i < level.lights.length; i++) {
        const light = level.lights[i];
        if (power < (light.minPower || 0)) continue;
        const lx = (light.x - camera.x) * sx;
        const ly = (light.y - camera.y) * sy;
        const lr = light.radius * sx;
        if (lx + lr < 0 || lx - lr > lw || ly + lr < 0 || ly - lr > lh) continue;

        let strength = 0.92 * flickerMult;
        if (light.flicker) {
          strength *= this.getRealisticFlicker(time, i + light.x * 0.01, power);
        }
        const lg = lctx.createRadialGradient(lx, ly, 4, lx, ly, lr);
        lg.addColorStop(0, `rgba(0,0,0,${clamp(strength, 0.22, 0.96).toFixed(3)})`);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = lg;
        lctx.beginPath();
        lctx.arc(lx, ly, lr, 0, Math.PI * 2);
        lctx.fill();
      }

      // Composite darkness mask onto main canvas
      ctx.drawImage(this.lightCanvas, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Visible volumetric flashlight beam, colored hospital bloom & emergency lights
      const wpx = player.x - camera.x;
      const wpy = player.y - camera.y;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (beamState) {
        const beamLen = beamState.coneLen;
        const beamHalf = beamState.beamHalfAngle;
        const beamAlpha = beamState.beamAlpha;
        const beamGrad = ctx.createRadialGradient(wpx, wpy, 10, wpx, wpy, beamLen);
        beamGrad.addColorStop(0, `rgba(175, 246, 255, ${beamAlpha.toFixed(3)})`);
        beamGrad.addColorStop(0.55, `rgba(104, 198, 255, ${(beamAlpha * 0.54).toFixed(3)})`);
        beamGrad.addColorStop(1, 'rgba(130, 88, 255, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(wpx, wpy);
        ctx.arc(wpx, wpy, beamLen, player.facingAngle - beamHalf, player.facingAngle + beamHalf);
        ctx.closePath();
        ctx.fill();
      }

      if (effectsEnabled) {
        // Colored blue/purple/cyan bloom around overhead lights
        for (let i = 0; i < level.lights.length; i++) {
          const light = level.lights[i];
          if (power < (light.minPower || 0)) continue;
          const lx = light.x - camera.x;
          const ly = light.y - camera.y;
          const r = light.radius * 0.92;
          if (lx + r < 0 || lx - r > LOGICAL_WIDTH || ly + r < 0 || ly - r > LOGICAL_HEIGHT) continue;
          const flick = light.flicker ? this.getRealisticFlicker(time, i + light.x * 0.01, power) : 1;
          const tint = ctx.createRadialGradient(lx, ly, 2, lx, ly, r);
          const col = light.color || (i % 2 === 0 ? '#3ef3ff' : '#9b6bff');
          tint.addColorStop(0, col + (flick > 0.65 ? '30' : '16'));
          tint.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = tint;
          ctx.beginPath();
          ctx.arc(lx, ly, r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Red emergency warning light pools in dangerous patrol/active areas
        const emerPulse = 0.55 + 0.45 * Math.sin(time * 4.2);
        for (const h of level.hazards) {
          if (h.type === 'dark_zone') continue;
          if (h.type !== 'moving_orb' && !h.active && !h.warning) continue;
          const c = h.getCenter();
          const hx = c.x - camera.x;
          const hy = c.y - camera.y;
          const er = h.type === 'moving_orb' ? 120 + dangerTension * 60 : 95;
          if (hx + er < 0 || hx - er > LOGICAL_WIDTH || hy + er < 0 || hy - er > LOGICAL_HEIGHT) continue;
          const redBloom = ctx.createRadialGradient(hx, hy, 4, hx, hy, er);
          redBloom.addColorStop(0, `rgba(255, 42, 82, ${(0.18 * emerPulse + dangerTension * 0.14).toFixed(3)})`);
          redBloom.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = redBloom;
          ctx.beginPath();
          ctx.arc(hx, hy, er, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawWorldPrompt(ctx, prompt, camera) {
      const sx = clamp(prompt.x - camera.x, 120, LOGICAL_WIDTH - 120);
      const sy = clamp(prompt.y - camera.y - 42, 74, LOGICAL_HEIGHT - 84);

      ctx.save();
      ctx.font = 'bold 13px Consolas, monospace';
      const w1 = ctx.measureText(prompt.title).width;
      const w2 = prompt.sub ? ctx.measureText(prompt.sub).width : 0;
      const boxW = Math.max(w1, w2) + 28;
      const boxH = prompt.sub ? 44 : 28;

      ctx.fillStyle = 'rgba(6, 11, 22, 0.92)';
      ctx.strokeStyle = prompt.color || '#3ef3ff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      drawRoundedRect(ctx, sx - boxW * 0.5, sy - boxH * 0.5, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = prompt.color || '#effaff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (prompt.sub) {
        ctx.fillText(prompt.title, sx, sy - 9);
        ctx.font = '11px Consolas, monospace';
        ctx.fillStyle = '#a7c2de';
        ctx.fillText(prompt.sub, sx, sy + 9);
      } else {
        ctx.fillText(prompt.title, sx, sy);
      }
      ctx.restore();
    }

    drawExitCompass(ctx, exitCfg, power, camera, time) {
      if (!exitCfg || power < (exitCfg.requiredPower || 100)) return;
      const sx = exitCfg.x - camera.x;
      const sy = exitCfg.y - camera.y;
      if (sx >= 24 && sx <= LOGICAL_WIDTH - 24 && sy >= 24 && sy <= LOGICAL_HEIGHT - 24) return;

      const cx = LOGICAL_WIDTH * 0.5;
      const cy = LOGICAL_HEIGHT * 0.5;
      const angle = Math.atan2(sy - cy, sx - cx);
      const padX = LOGICAL_WIDTH * 0.5 - 64;
      const padY = LOGICAL_HEIGHT * 0.5 - 78;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const tX = Math.abs(cos) > 0.001 ? padX / Math.abs(cos) : Infinity;
      const tY = Math.abs(sin) > 0.001 ? padY / Math.abs(sin) : Infinity;
      const t = Math.min(tX, tY);
      const ix = cx + cos * t;
      const iy = cy + sin * t;
      const pulse = 0.72 + 0.28 * Math.sin(time * 5.5);

      ctx.save();
      ctx.translate(ix, iy);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = 'rgba(8, 28, 30, 0.9)';
      ctx.strokeStyle = '#2ee69d';
      ctx.shadowColor = '#2ee69d';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = '#2ee69d';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-5, -6);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.shadowBlur = 0;
      ctx.font = 'bold 9px Consolas, monospace';
      ctx.fillStyle = '#a8ffdf';
      ctx.textAlign = 'center';
      ctx.fillText('EXIT', 0, 29);
      ctx.restore();
    }
  }


  LW.Renderer = Renderer;
})(typeof window !== 'undefined' ? window : globalThis);
