/* ==========================================================================
   LOCKED WARD — PuzzleManager (Fuse Breaker, Conduit Routing, Generator Sync)
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { GAME_STATES } = LW;
  const { clamp, blurActiveControl } = LW.utils;

  class PuzzleManager {
    constructor(game) {
      this.game = game;
      this.modal = document.getElementById('puzzleModal');
      this.titleEl = document.getElementById('puzzleTitle');
      this.instrEl = document.getElementById('puzzleInstructions');
      this.bodyEl = document.getElementById('puzzleBody');
      this.feedbackEl = document.getElementById('puzzleFeedback');
      this.submitBtn = document.getElementById('puzzleSubmitBtn');
      this.resetBtn = document.getElementById('puzzleResetBtn');
      this.closeBtn = document.getElementById('puzzleCloseBtn');

      this.activeConfig = null;
      this.onSolve = null;
      this.state = null;
      this.syncRaf = null;
      this.isCompleting = false;
      this.completeTimeout = null;

      if (this.closeBtn) {
        this.closeBtn.addEventListener('click', () => {
          blurActiveControl();
          this.close();
        });
      }
      if (this.resetBtn) {
        this.resetBtn.addEventListener('click', () => {
          blurActiveControl();
          this.game.audio.playCue('ui_click');
          this.resetPuzzle();
        });
      }
      if (this.submitBtn) {
        this.submitBtn.addEventListener('click', () => {
          blurActiveControl();
          this.handleSubmit();
        });
      }
    }

    open(config, onSolve) {
      blurActiveControl();
      this.activeConfig = config;
      this.onSolve = onSolve;
      this.titleEl.textContent = config.title || 'ELECTRICAL TERMINAL';
      this.instrEl.textContent = config.instructions || 'Complete circuit restoration.';
      this.setFeedback('', '');
      this.modal.classList.remove('hidden');
      this.resetPuzzle();
    }

    close() {
      if (this.completeTimeout) {
        window.clearTimeout(this.completeTimeout);
        this.completeTimeout = null;
      }
      this.isCompleting = false;
      if (this.syncRaf) {
        cancelAnimationFrame(this.syncRaf);
        this.syncRaf = null;
      }
      this.modal.classList.add('hidden');
      this.activeConfig = null;
      this.onSolve = null;
      if (this.game.state === GAME_STATES.PUZZLE) {
        this.game.state = GAME_STATES.PLAYING;
      }
    }

    setFeedback(text, kind) {
      this.feedbackEl.textContent = text;
      this.feedbackEl.className = 'puzzle-feedback' + (kind ? ` ${kind}` : '');
    }

    resetPuzzle() {
      if (!this.activeConfig) return;
      if (this.completeTimeout) {
        window.clearTimeout(this.completeTimeout);
        this.completeTimeout = null;
      }
      this.isCompleting = false;
      if (this.syncRaf) {
        cancelAnimationFrame(this.syncRaf);
        this.syncRaf = null;
      }
      this.setFeedback('', '');
      const type = this.activeConfig.type;
      if (type === 'fuse_breaker') {
        const breakers = Array.isArray(this.activeConfig.breakers) ? this.activeConfig.breakers : [];
        this.submitBtn.textContent = 'ENGAGE';
        this.submitBtn.classList.remove('hidden');
        this.state = {
          fuseInstalled: !this.activeConfig.requiresFuse,
          toggled: breakers.map(() => false)
        };
        this.renderFuseBreaker();
      } else if (type === 'power_routing') {
        const tiles = Array.isArray(this.activeConfig.tiles) ? this.activeConfig.tiles : [];
        this.submitBtn.textContent = 'ENERGIZE';
        this.submitBtn.classList.remove('hidden');
        this.state = {
          rows: this.activeConfig.rows || 3,
          cols: this.activeConfig.cols || 3,
          tiles: tiles.map((t) => ({ ...t }))
        };
        this.renderPowerRouting();
      } else if (type === 'generator_sync') {
        this.submitBtn.textContent = 'LOCK PHASE [SPACE]';
        this.submitBtn.classList.remove('hidden');
        const cols = this.activeConfig.columns || 3;
        this.state = {
          columns: Array.from({ length: cols }, (_, idx) => ({
            locked: false,
            lockedPos: 50,
            pos: 50,
            speed: (this.activeConfig.baseSpeed || 2.5) + idx * 0.65,
            phase: idx * 1.4,
            minZone: this.activeConfig.minZone || 35,
            maxZone: this.activeConfig.maxZone || 65
          })),
          activeIndex: 0,
          startTime: performance.now()
        };
        this.renderGeneratorSync();
        this.startSyncLoop();
      }
    }

    /* ----- FUSE & BREAKER PUZZLE ----- */
    renderFuseBreaker() {
      const cfg = this.activeConfig;
      const currentLoad = cfg.breakers.reduce(
        (sum, br, i) => sum + (this.state.toggled[i] ? br.amps : 0),
        0
      );
      this.bodyEl.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'breaker-panel';

      if (cfg.requiresFuse) {
        const fuseBtn = document.createElement('button');
        fuseBtn.type = 'button';
        fuseBtn.className = 'fuse-slot-btn' + (this.state.fuseInstalled ? ' installed' : '');
        fuseBtn.setAttribute('aria-pressed', this.state.fuseInstalled ? 'true' : 'false');
        fuseBtn.textContent = this.state.fuseInstalled
          ? '\u26A1 FUSE SEATED IN SOCKET'
          : 'CLICK TO INSERT FUSE';
        fuseBtn.addEventListener('click', () => {
          if (this.isCompleting) return;
          if (!this.state.fuseInstalled) {
            this.state.fuseInstalled = true;
            this.game.audio.playCue('switch');
            this.renderFuseBreaker();
          }
        });
        wrap.appendChild(fuseBtn);
      }

      const targetLine = document.createElement('div');
      targetLine.className = 'breaker-target';
      targetLine.textContent = `TARGET LOAD: ${cfg.targetLoad}A  |  CURRENT: ${currentLoad}A`;
      wrap.appendChild(targetLine);

      const grid = document.createElement('div');
      grid.className = 'breaker-grid';
      cfg.breakers.forEach((br, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'breaker-switch' + (this.state.toggled[idx] ? ' active' : '');
        btn.setAttribute('aria-pressed', this.state.toggled[idx] ? 'true' : 'false');
        btn.innerHTML = `<span>${br.label}</span><span>+${br.amps}A</span><span>${this.state.toggled[idx] ? 'ON' : 'OFF'}</span>`;
        btn.addEventListener('click', () => {
          this.toggleBreaker(idx);
        });
        grid.appendChild(btn);
      });
      wrap.appendChild(grid);
      this.bodyEl.appendChild(wrap);
    }

    toggleBreaker(idx) {
      if (!this.activeConfig || this.activeConfig.type !== 'fuse_breaker' || this.isCompleting) return;
      if (!this.state || !Array.isArray(this.state.toggled) || idx < 0 || idx >= this.state.toggled.length) return;
      this.state.toggled[idx] = !this.state.toggled[idx];
      this.game.audio.playCue('switch');
      this.renderFuseBreaker();
    }

    /* ----- POWER ROUTING PUZZLE ----- */
    static getTilePorts(shape, rot) {
      // Base ports [N, E, S, W]
      const baseMap = {
        I: [1, 0, 1, 0],
        L: [1, 1, 0, 0],
        T: [1, 1, 1, 0],
        X: [1, 1, 1, 1]
      };
      const base = baseMap[shape] || baseMap.I;
      const r = ((rot % 4) + 4) % 4;
      return [
        base[(4 - r) % 4],
        base[(5 - r) % 4],
        base[(6 - r) % 4],
        base[(7 - r) % 4]
      ];
    }

    static evaluateRoutingGrid(rows, cols, tiles, inRow = 1, outRow = 1) {
      const powered = new Set();
      if (!Array.isArray(tiles) || rows <= 0 || cols <= 0 || tiles.length < rows * cols) {
        return { powered, solved: false };
      }
      if (inRow < 0 || inRow >= rows || outRow < 0 || outRow >= rows) {
        return { powered, solved: false };
      }

      const startIdx = inRow * cols + 0;
      const startTile = tiles[startIdx];
      if (!startTile) return { powered, solved: false };
      const startPorts = PuzzleManager.getTilePorts(startTile.shape, startTile.rot);
      if (startPorts[3]) {
        const queue = [startIdx];
        powered.add(startIdx);
        while (queue.length > 0) {
          const idx = queue.shift();
          const r = Math.floor(idx / cols);
          const c = idx % cols;
          const ports = PuzzleManager.getTilePorts(tiles[idx].shape, tiles[idx].rot);
          const neighbors = [
            { nr: r - 1, nc: c, myDir: 0, oppDir: 2 },
            { nr: r, nc: c + 1, myDir: 1, oppDir: 3 },
            { nr: r + 1, nc: c, myDir: 2, oppDir: 0 },
            { nr: r, nc: c - 1, myDir: 3, oppDir: 1 }
          ];
          for (const n of neighbors) {
            if (n.nr < 0 || n.nr >= rows || n.nc < 0 || n.nc >= cols) continue;
            if (!ports[n.myDir]) continue;
            const nIdx = n.nr * cols + n.nc;
            if (powered.has(nIdx)) continue;
            const nPorts = PuzzleManager.getTilePorts(tiles[nIdx].shape, tiles[nIdx].rot);
            if (nPorts[n.oppDir]) {
              powered.add(nIdx);
              queue.push(nIdx);
            }
          }
        }
      }

      const endIdx = outRow * cols + (cols - 1);
      const endTile = tiles[endIdx];
      const endPorts = endTile ? PuzzleManager.getTilePorts(endTile.shape, endTile.rot) : [0, 0, 0, 0];
      const solved = powered.has(endIdx) && Boolean(endPorts[1]);
      return { powered, solved };
    }

    getTilePorts(shape, rot) {
      return PuzzleManager.getTilePorts(shape, rot);
    }

    evaluateRouting() {
      const { rows, cols, tiles } = this.state;
      const inRow = this.activeConfig.inRow ?? 1;
      const outRow = this.activeConfig.outRow ?? 1;
      return PuzzleManager.evaluateRoutingGrid(rows, cols, tiles, inRow, outRow);
    }

    renderPowerRouting() {
      const { rows, cols, tiles } = this.state;
      const { powered, solved } = this.evaluateRouting();
      this.bodyEl.innerHTML = '';

      const wrap = document.createElement('div');
      wrap.className = 'routing-wrapper';

      const inTag = document.createElement('div');
      inTag.className = 'routing-endpoint';
      inTag.textContent = '\u26A1 IN';
      wrap.appendChild(inTag);

      const grid = document.createElement('div');
      grid.className = 'routing-grid';
      grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

      tiles.forEach((tile, idx) => {
        const isPow = powered.has(idx);
        const r = Math.floor(idx / cols) + 1;
        const c = (idx % cols) + 1;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pipe-tile' + (isPow ? ' powered' : '');
        btn.setAttribute('aria-label', `Rotate conduit tile row ${r} column ${c}`);
        const ports = this.getTilePorts(tile.shape, tile.rot);
        let d = '';
        if (ports[0]) d += 'M50,50 L50,0 ';
        if (ports[1]) d += 'M50,50 L100,50 ';
        if (ports[2]) d += 'M50,50 L50,100 ';
        if (ports[3]) d += 'M50,50 L0,50 ';

        const strokeColor = isPow ? '#3ef3ff' : '#537194';
        btn.innerHTML = `
          <svg class="pipe-svg" viewBox="0 0 100 100" aria-hidden="true">
            <path d="${d}" stroke="${strokeColor}" stroke-width="14" stroke-linecap="round" fill="none" />
            <circle cx="50" cy="50" r="11" fill="${strokeColor}" />
          </svg>
        `;
        btn.addEventListener('click', () => {
          if (this.isCompleting) return;
          tile.rot = (tile.rot + 1) % 4;
          this.game.audio.playCue('switch');
          this.renderPowerRouting();
        });
        grid.appendChild(btn);
      });
      wrap.appendChild(grid);

      const outTag = document.createElement('div');
      outTag.className = 'routing-endpoint out' + (solved ? ' powered' : '');
      outTag.textContent = solved ? 'OUT \u2713' : 'OUT';
      wrap.appendChild(outTag);

      this.bodyEl.appendChild(wrap);
      if (solved) {
        this.setFeedback('CIRCUIT CONNECTED — PRESS ENERGIZE', 'ok');
      }
    }

    /* ----- GENERATOR SYNC CALIBRATION PUZZLE ----- */
    renderGeneratorSync() {
      this.bodyEl.innerHTML = '';
      const panel = document.createElement('div');
      panel.className = 'sync-panel';
      const colsWrap = document.createElement('div');
      colsWrap.className = 'sync-columns';

      this.state.columnEls = [];
      this.state.columns.forEach((col, idx) => {
        const colDiv = document.createElement('div');
        colDiv.className = 'sync-col' + (col.locked ? ' locked' : '');
        const track = document.createElement('div');
        track.className = 'sync-track';

        const zone = document.createElement('div');
        zone.className = 'sync-zone';
        zone.style.top = `${col.minZone}%`;
        zone.style.height = `${col.maxZone - col.minZone}%`;

        const needle = document.createElement('div');
        needle.className = 'sync-needle';
        needle.style.top = `${col.pos}%`;

        track.appendChild(zone);
        track.appendChild(needle);

        const lbl = document.createElement('div');
        lbl.className = 'eyebrow';
        lbl.textContent = `PHASE ${idx + 1}`;

        colDiv.appendChild(track);
        colDiv.appendChild(lbl);
        colsWrap.appendChild(colDiv);
        this.state.columnEls.push({ colDiv, needle });
      });

      panel.appendChild(colsWrap);
      this.bodyEl.appendChild(panel);
    }

    startSyncLoop() {
      const tick = (now) => {
        if (!this.activeConfig || this.activeConfig.type !== 'generator_sync') return;
        const elapsed = (now - this.state.startTime) / 1000;
        this.state.columns.forEach((col, i) => {
          if (!col.locked) {
            col.pos = 48 + 42 * Math.sin(elapsed * col.speed + col.phase);
          } else {
            col.pos = col.lockedPos;
          }
          if (this.state.columnEls && this.state.columnEls[i]) {
            this.state.columnEls[i].needle.style.top = `${clamp(col.pos, 4, 91)}%`;
          }
        });
        this.syncRaf = requestAnimationFrame(tick);
      };
      this.syncRaf = requestAnimationFrame(tick);
    }

    handleSubmit() {
      if (!this.activeConfig || this.isCompleting) return;
      const type = this.activeConfig.type;

      if (type === 'fuse_breaker') {
        const cfg = this.activeConfig;
        if (cfg.requiresFuse && !this.state.fuseInstalled) {
          this.setFeedback('WRONG — INSERT FUSE FIRST! TRY AGAIN', 'err');
          this.game.audio.playCue('puzzle_err');
          return;
        }
        const sum = cfg.breakers.reduce(
          (acc, br, i) => acc + (this.state.toggled[i] ? br.amps : 0),
          0
        );
        if (sum === cfg.targetLoad) {
          this.completeSuccess('CORRECT — CIRCUIT ENERGIZED!');
        } else {
          this.setFeedback(`WRONG LOAD (${sum}A / ${cfg.targetLoad}A) — TRY AGAIN`, 'err');
          this.game.audio.playCue('puzzle_err');
        }
      } else if (type === 'power_routing') {
        const { solved } = this.evaluateRouting();
        if (solved) {
          this.completeSuccess('CORRECT — POWER ROUTED!');
        } else {
          this.setFeedback('WRONG ROUTE — CONNECT IN TO OUT. TRY AGAIN', 'err');
          this.game.audio.playCue('puzzle_err');
        }
      } else if (type === 'generator_sync') {
        const idx = this.state.activeIndex;
        const col = this.state.columns[idx];
        if (!col) return;
        if (col.pos >= col.minZone - 2 && col.pos <= col.maxZone + 2) {
          col.locked = true;
          col.lockedPos = col.pos;
          this.state.columnEls[idx].colDiv.classList.add('locked');
          this.game.audio.playCue('switch');
          this.state.activeIndex += 1;
          if (this.state.activeIndex >= this.state.columns.length) {
            this.completeSuccess('CORRECT — GENERATOR SYNCHRONIZED!');
          } else {
            this.setFeedback(`CORRECT — PHASE ${idx + 1} LOCKED!`, 'ok');
          }
        } else {
          this.setFeedback('WRONG TIMING — AIM FOR GREEN ZONE. TRY AGAIN', 'err');
          this.game.audio.playCue('puzzle_err');
        }
      }
    }

    completeSuccess(msg) {
      if (this.isCompleting) return;
      this.isCompleting = true;
      if (this.syncRaf) {
        cancelAnimationFrame(this.syncRaf);
        this.syncRaf = null;
      }
      this.setFeedback(msg, 'ok');
      this.game.audio.playCue('puzzle_ok');
      const callback = this.onSolve;
      this.completeTimeout = window.setTimeout(() => {
        this.completeTimeout = null;
        this.close();
        if (callback) callback();
      }, 650);
    }
  }

  LW.PuzzleManager = PuzzleManager;
})(typeof window !== 'undefined' ? window : globalThis);
