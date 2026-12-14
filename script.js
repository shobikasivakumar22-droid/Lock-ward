/* ==========================================================================
   LOCKED WARD — 2D Horror Escape / Puzzle / Survival Game
   Pure HTML5 + CSS3 + Vanilla JavaScript + HTML5 Canvas API
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = root.LockedWard;
  const { LOGICAL_WIDTH, LOGICAL_HEIGHT, GAME_STATES, DOOR_STATES, ITEM_META } = LW;
  const { clamp, lerp, dist, formatTime, computeTimedCycle, blurActiveControl, drawRoundedRect } = LW.utils;
  const { SaveSystem, AudioSystem, InputHandler, CollisionSystem, Inventory, PowerSystem, Door, Switch, Generator, Terminal, ItemPickup, Hazard, Player, PuzzleManager, ParticleSystem, LEVEL_CONFIGS, Level, Renderer, HUD } = LW;

  /* ==========================================================================
     14. MAIN GAME ENGINE & STATE MACHINE
     ========================================================================== */
  class Game {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.saveSystem = new SaveSystem();
      this.audio = new AudioSystem(this.saveSystem.data.settings);
      this.input = new InputHandler(this.canvas);
      this.renderer = new Renderer(this.canvas);
      this.hud = new HUD();
      this.particles = new ParticleSystem();
      this.puzzleManager = new PuzzleManager(this);

      this.state = GAME_STATES.MENU;
      this.previousMenuReturn = GAME_STATES.MENU;
      this.time = 0;
      this.lastFrameTime = performance.now();

      // Active run state
      this.currentLevelIndex = 0;
      this.level = null;
      this.player = null;
      this.inventory = null;
      this.powerSystem = null;
      this.camera = { x: 0, y: 0 };
      this.timerSeconds = 0;
      this.damageTakenTotal = 0;
      this.puzzlesSolvedCount = 0;
      this.itemsCollectedCount = 0;
      this.shakeAmount = 0;
      this.dangerTension = 0;
      this.currentObjective = '';
      this.activePrompt = null;
      this.resetConfirmPending = false;
      this.introTimers = [];
      this.victoryTimers = [];
      this.launchVisible = true;
      this.launchTimer = null;

      this.screens = {
        MENU: document.getElementById('menuScreen'),
        INTRO: document.getElementById('introScreen'),
        LEVEL_SELECT: document.getElementById('levelSelectScreen'),
        HOW_TO_PLAY: document.getElementById('howToPlayScreen'),
        SETTINGS: document.getElementById('settingsScreen'),
        PAUSED: document.getElementById('pauseScreen'),
        LEVEL_COMPLETE: document.getElementById('levelCompleteScreen'),
        GAME_OVER: document.getElementById('gameOverScreen'),
        VICTORY: document.getElementById('victoryScreen')
      };

      this.bindUI();
      this.setupLaunchOverlay();
      this.setupMenuGallery();
      this.refreshMenuUI();
      this.setState(GAME_STATES.MENU);
      requestAnimationFrame((t) => this.loop(t));
    }

    setupMenuGallery() {
      const showcase = document.getElementById('menuVisualShowcase');
      const heroImg = document.getElementById('menuShowcaseImg');
      const backdropImg = document.getElementById('menuBackdropArt');
      const tagEl = document.getElementById('menuShowcaseTag');
      const captionEl = document.getElementById('menuShowcaseCaption');
      const badgeEl = document.getElementById('menuShowcaseBadge');
      const thumbsWrap = document.getElementById('menuFeedThumbs');
      if (!showcase || !heroImg || !thumbsWrap) return;

      const scenes = [
        {
          src: 'assets/images/quarantine-icu.jpg',
          alt: 'Abandoned hospital ICU ward preview',
          tag: 'CAM 04 // ICU QUARANTINE',
          badge: 'SIGNAL CRITICAL',
          caption: 'Abandoned medical bay sealed in darkness. Follow conduit lines and restore power to escape.'
        },
        {
          src: 'assets/images/power-terminal.jpg',
          alt: 'Hospital basement electrical power core and breaker panel',
          tag: 'CAM 07 // BASEMENT POWER CORE',
          badge: 'CORE OFFLINE',
          caption: 'High-voltage breaker rooms require fuses, circuit routing, and turbine synchronization.'
        },
        {
          src: 'assets/images/ward-corridor.svg',
          alt: 'Locked quarantine corridor in Emergency Wing',
          tag: 'CAM 01 // EMERGENCY CORRIDOR',
          badge: 'SECTOR LOCKED',
          caption: 'Heavy quarantine doors block exit routes until emergency grid power reaches 100%.'
        }
      ];

      const thumbBtns = Array.from(thumbsWrap.querySelectorAll('.feed-thumb'));
      let currentIdx = 0;
      let isHovered = false;
      let switchTimer = null;

      const selectScene = (idx, withCue = false) => {
        const next = scenes[idx] || scenes[0];
        currentIdx = idx;
        if (withCue) this.audio.playCue('ui_click');

        heroImg.classList.add('is-switching');
        if (switchTimer) window.clearTimeout(switchTimer);
        switchTimer = window.setTimeout(() => {
          heroImg.src = next.src;
          heroImg.alt = next.alt;
          if (backdropImg) backdropImg.src = next.src;
          if (tagEl) tagEl.textContent = next.tag;
          if (captionEl) captionEl.textContent = next.caption;
          if (badgeEl) badgeEl.textContent = next.badge;
          heroImg.classList.remove('is-switching');
        }, 120);

        thumbBtns.forEach((btn, bIdx) => {
          const active = bIdx === idx;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      };

      thumbBtns.forEach((btn, idx) => {
        btn.addEventListener('click', () => selectScene(idx, true));
      });

      showcase.addEventListener('pointerenter', () => { isHovered = true; });
      showcase.addEventListener('pointerleave', () => { isHovered = false; });

      window.setInterval(() => {
        if (!document.hidden && this.state === GAME_STATES.MENU && !this.launchVisible && !isHovered) {
          selectScene((currentIdx + 1) % scenes.length, false);
        }
      }, 5800);
    }

    setupLaunchOverlay() {
      const overlay = document.getElementById('horrorLaunchOverlay');
      const enterBtn = document.getElementById('btnLaunchEnter');
      if (!overlay) {
        this.launchVisible = false;
        return;
      }

      const onLaunchKey = () => {
        if (this.launchVisible) dismissLaunch(true);
      };

      const dismissLaunch = (withSound = true) => {
        if (!this.launchVisible) return;
        this.launchVisible = false;
        window.removeEventListener('keydown', onLaunchKey);
        if (this.launchTimer) {
          window.clearTimeout(this.launchTimer);
          this.launchTimer = null;
        }
        overlay.classList.add('is-dismissing');
        if (withSound) {
          this.audio.unlockContext();
          this.audio.playCue('ui_click');
        }
        this.input.clearJustPressed();
        window.setTimeout(() => {
          overlay.classList.add('hidden');
        }, 550);
      };

      overlay.addEventListener('click', () => dismissLaunch(true));
      if (enterBtn) {
        enterBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          dismissLaunch(true);
        });
      }
      window.addEventListener('keydown', onLaunchKey);

      this.launchTimer = window.setTimeout(() => dismissLaunch(false), 4600);
    }

    get settings() {
      return this.saveSystem.data.settings;
    }

    bindUI() {
      // Unlock audio on first gesture anywhere
      const unlock = () => this.audio.unlockContext();
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });

      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.state === GAME_STATES.PLAYING) {
          this.setState(GAME_STATES.PAUSED);
        }
      });

      const clickSfx = () => this.audio.playCue('ui_click');

      document.getElementById('btnPlayGame').addEventListener('click', () => {
        clickSfx();
        const completedCount = this.saveSystem.data.completedLevels.length;
        if (completedCount === 0) {
          this.startIntro();
        } else if (completedCount >= LEVEL_CONFIGS.length) {
          this.startLevel(0);
        } else {
          this.startLevel(this.saveSystem.data.unlockedLevel - 1);
        }
      });

      document.getElementById('btnLevelSelect').addEventListener('click', () => {
        clickSfx();
        this.renderLevelSelect();
        this.setState(GAME_STATES.LEVEL_SELECT);
      });

      document.getElementById('btnHowToPlay').addEventListener('click', () => {
        clickSfx();
        this.setState(GAME_STATES.HOW_TO_PLAY);
      });

      document.getElementById('btnSettings').addEventListener('click', () => {
        clickSfx();
        this.previousMenuReturn = GAME_STATES.MENU;
        this.syncSettingsUI();
        this.setState(GAME_STATES.SETTINGS);
      });

      document.getElementById('btnMenuSoundToggle').addEventListener('click', () => {
        const next = !this.saveSystem.data.settings.soundEnabled;
        this.saveSystem.data.settings.soundEnabled = next;
        this.saveSystem.data.settings.musicEnabled = next;
        this.saveSystem.save();
        this.audio.updateSettings(this.saveSystem.data.settings);
        this.refreshMenuUI();
        if (next) clickSfx();
      });

      document.getElementById('btnIntroStart').addEventListener('click', () => {
        clickSfx();
        this.startLevel(0);
      });

      document.getElementById('btnIntroSkip').addEventListener('click', () => {
        clickSfx();
        this.startLevel(0);
      });

      document.getElementById('btnLevelSelectBack').addEventListener('click', () => {
        clickSfx();
        this.refreshMenuUI();
        this.setState(GAME_STATES.MENU);
      });

      document.getElementById('btnHowToBack').addEventListener('click', () => {
        clickSfx();
        this.setState(GAME_STATES.MENU);
      });

      document.getElementById('btnSettingsBack').addEventListener('click', () => {
        clickSfx();
        this.resetConfirmPending = false;
        document.getElementById('btnResetProgress').textContent = 'RESET SAVED PROGRESS';
        this.refreshMenuUI();
        this.setState(this.previousMenuReturn);
      });

      document.querySelectorAll('.toggle-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.setting;
          this.saveSystem.data.settings[key] = !this.saveSystem.data.settings[key];
          this.saveSystem.save();
          this.audio.updateSettings(this.saveSystem.data.settings);
          this.syncSettingsUI();
          this.refreshMenuUI();
          clickSfx();
        });
      });

      document.getElementById('btnResetProgress').addEventListener('click', (e) => {
        clickSfx();
        if (!this.resetConfirmPending) {
          this.resetConfirmPending = true;
          e.currentTarget.textContent = 'CLICK AGAIN TO CONFIRM WIPE';
          return;
        }
        this.resetConfirmPending = false;
        e.currentTarget.textContent = 'PROGRESS RESET';
        this.saveSystem.resetProgress();
        this.refreshMenuUI();
      });

      // Pause & HUD Buttons
      document.getElementById('btnHudPause').addEventListener('click', () => {
        clickSfx();
        if (this.state === GAME_STATES.PLAYING) this.setState(GAME_STATES.PAUSED);
      });

      document.getElementById('btnPauseResume').addEventListener('click', () => {
        clickSfx();
        this.setState(GAME_STATES.PLAYING);
      });

      document.getElementById('btnPauseRestart').addEventListener('click', () => {
        clickSfx();
        this.startLevel(this.currentLevelIndex);
      });

      document.getElementById('btnPauseSettings').addEventListener('click', () => {
        clickSfx();
        this.previousMenuReturn = GAME_STATES.PAUSED;
        this.syncSettingsUI();
        this.setState(GAME_STATES.SETTINGS);
      });

      document.getElementById('btnPauseMenu').addEventListener('click', () => {
        clickSfx();
        this.refreshMenuUI();
        this.setState(GAME_STATES.MENU);
      });

      // Level Complete Buttons
      document.getElementById('btnCompleteNext').addEventListener('click', () => {
        clickSfx();
        const nextIdx = this.currentLevelIndex + 1;
        if (nextIdx < LEVEL_CONFIGS.length) {
          this.startLevel(nextIdx);
        } else {
          this.showVictoryScreen();
        }
      });

      document.getElementById('btnCompleteReplay').addEventListener('click', () => {
        clickSfx();
        this.startLevel(this.currentLevelIndex);
      });

      document.getElementById('btnCompleteMenu').addEventListener('click', () => {
        clickSfx();
        this.refreshMenuUI();
        this.setState(GAME_STATES.MENU);
      });

      // Game Over Buttons
      document.getElementById('btnGameOverRetry').addEventListener('click', () => {
        clickSfx();
        this.startLevel(this.currentLevelIndex);
      });

      document.getElementById('btnGameOverMenu').addEventListener('click', () => {
        clickSfx();
        this.refreshMenuUI();
        this.setState(GAME_STATES.MENU);
      });

      // Victory Buttons
      document.getElementById('btnVictoryPlayAgain').addEventListener('click', () => {
        clickSfx();
        this.startLevel(0);
      });

      document.getElementById('btnVictoryLevelSelect').addEventListener('click', () => {
        clickSfx();
        this.renderLevelSelect();
        this.setState(GAME_STATES.LEVEL_SELECT);
      });

      document.getElementById('btnVictoryMenu').addEventListener('click', () => {
        clickSfx();
        this.refreshMenuUI();
        this.setState(GAME_STATES.MENU);
      });
    }

    setState(newState) {
      if (newState !== GAME_STATES.INTRO && this.introTimers.length > 0) {
        this.introTimers.forEach((id) => clearTimeout(id));
        this.introTimers = [];
      }
      if (newState !== GAME_STATES.VICTORY && this.victoryTimers.length > 0) {
        this.victoryTimers.forEach((id) => clearTimeout(id));
        this.victoryTimers = [];
      }
      if (newState === GAME_STATES.PLAYING) {
        blurActiveControl();
      }
      this.state = newState;
      if (newState === GAME_STATES.PAUSED && this.level) {
        const pauseSub = document.getElementById('pauseSubtitle');
        if (pauseSub) {
          pauseSub.textContent = `LEVEL ${this.level.id} \u2014 ${this.level.name}`;
        }
      }
      if (newState !== GAME_STATES.PLAYING) {
        this.dangerTension = 0;
        this.input.clearAll();
        if (this.hud && this.hud.tensionOverlay) {
          this.hud.tensionOverlay.style.opacity = '0';
        }
      }
      Object.entries(this.screens).forEach(([key, el]) => {
        el.classList.toggle('hidden', key !== newState);
      });

      const showHud = newState === GAME_STATES.PLAYING || newState === GAME_STATES.PUZZLE || newState === GAME_STATES.PAUSED;
      if (showHud && this.level) {
        this.hud.show();
      } else {
        this.hud.hide();
      }
      this.input.clearJustPressed();
    }

    refreshMenuUI() {
      const soundBtn = document.getElementById('btnMenuSoundToggle');
      const on = Boolean(this.saveSystem.data.settings.soundEnabled);
      soundBtn.textContent = `SOUND: ${on ? 'ON' : 'OFF'}`;
      soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');

      const completed = this.saveSystem.data.completedLevels.length;
      const bestTotal = this.saveSystem.getTotalBestScore();
      const note = document.getElementById('menuProgressSummary');
      if (completed > 0) {
        note.textContent = `WARDS CLEARED: ${completed} / ${LEVEL_CONFIGS.length}  \u2022  BEST CAMPAIGN SCORE: ${bestTotal}`;
      } else {
        note.textContent = `FACILITY STATUS: OFFLINE  \u2022  ${LEVEL_CONFIGS.length} WARDS QUARANTINED`;
      }

      const playBtn = document.getElementById('btnPlayGame');
      playBtn.textContent = completed > 0 && completed < LEVEL_CONFIGS.length
        ? `CONTINUE (LEVEL ${this.saveSystem.data.unlockedLevel})`
        : 'PLAY GAME';
    }

    syncSettingsUI() {
      this.resetConfirmPending = false;
      const resetBtn = document.getElementById('btnResetProgress');
      if (resetBtn) resetBtn.textContent = 'RESET SAVED PROGRESS';
      const s = this.saveSystem.data.settings;
      document.querySelectorAll('.toggle-btn').forEach((btn) => {
        const val = Boolean(s[btn.dataset.setting]);
        btn.textContent = val ? 'ON' : 'OFF';
        btn.classList.toggle('off', !val);
        btn.setAttribute('aria-pressed', val ? 'true' : 'false');
      });
    }

    startIntro() {
      this.introTimers.forEach((id) => clearTimeout(id));
      this.introTimers = [];
      const lines = document.querySelectorAll('#introLines .intro-line');
      lines.forEach((line) => line.classList.remove('visible'));
      this.setState(GAME_STATES.INTRO);

      lines.forEach((line, idx) => {
        const tid = window.setTimeout(() => {
          line.classList.add('visible');
          this.audio.playCue('warning');
        }, 350 + idx * 720);
        this.introTimers.push(tid);
      });
    }

    renderLevelSelect() {
      const grid = document.getElementById('levelSelectGrid');
      grid.innerHTML = '';
      const save = this.saveSystem.data;

      LEVEL_CONFIGS.forEach((cfg, idx) => {
        const unlocked = cfg.id <= save.unlockedLevel;
        const completed = save.completedLevels.includes(cfg.id);
        const bestScore = save.bestScores[String(cfg.id)];
        const bestTime = save.bestTimes[String(cfg.id)];

        const card = document.createElement('div');
        card.className = `level-card ${unlocked ? 'unlocked' : 'locked'} ${completed ? 'completed' : ''}`;
        const statusMarkup = completed
          ? '<span class="level-card-status status-completed">\u2713 COMPLETED</span>'
          : unlocked
            ? '<span class="level-card-status status-unlocked">UNLOCKED</span>'
            : '<span class="level-card-status status-locked">LOCKED</span>';

        card.innerHTML = `
          <div>
            <div class="level-card-num">LEVEL ${cfg.id}</div>
            <div class="level-card-name">${cfg.name}</div>
            <div class="level-card-diff">${cfg.difficulty}</div>
          </div>
          ${statusMarkup}
          <div class="level-card-meta">
            ${bestScore !== undefined ? `BEST: ${bestScore}<br>` : 'BEST: --<br>'}
            ${bestTime !== undefined ? `TIME: ${formatTime(bestTime)}` : 'TIME: --:--'}
          </div>
          <button class="btn ${unlocked ? 'btn-primary' : 'btn-ghost'} btn-sm" type="button" ${unlocked ? '' : 'disabled'}>
            ${unlocked ? 'ENTER WARD' : 'SEALED'}
          </button>
        `;

        const btn = card.querySelector('button');
        if (unlocked) {
          btn.addEventListener('click', () => {
            this.audio.playCue('ui_click');
            this.startLevel(idx);
          });
        }
        grid.appendChild(card);
      });
    }

    startLevel(index) {
      if (this.puzzleManager && this.puzzleManager.activeConfig) {
        this.puzzleManager.close();
      }
      const idx = clamp(index, 0, LEVEL_CONFIGS.length - 1);
      this.currentLevelIndex = idx;
      const cfg = LEVEL_CONFIGS[idx];

      this.level = new Level(cfg);
      this.player = new Player(cfg.playerStart.x, cfg.playerStart.y);
      this.inventory = new Inventory();
      this.powerSystem = new PowerSystem(0);
      this.particles.clear();
      if (this.settings.effectsEnabled) {
        this.particles.seedAmbientDust(this.level.mapWidth, this.level.mapHeight, 42);
      }
      this.timerSeconds = 0;
      this.damageTakenTotal = 0;
      this.puzzlesSolvedCount = 0;
      this.itemsCollectedCount = 0;
      this.shakeAmount = 0;
      this.dangerTension = 0;
      this.lastCountdownTick = -1;
      this.currentObjective = cfg.initialObjective;
      this.activePrompt = null;

      this.camera.x = clamp(this.player.x - LOGICAL_WIDTH * 0.5, 0, Math.max(0, this.level.mapWidth - LOGICAL_WIDTH));
      this.camera.y = clamp(this.player.y - LOGICAL_HEIGHT * 0.5, 0, Math.max(0, this.level.mapHeight - LOGICAL_HEIGHT));

      this.hud.lastInvHash = '';
      this.hud.lastClueHash = '';
      this.hud.lastPower = -1;
      this.hud.lastHealth = -1;
      this.hud.lastObjective = '';
      this.hud.lastTimeStr = '';
      this.hud.toastContainer.innerHTML = '';
      this.setState(GAME_STATES.PLAYING);
      this.hud.toast(`LEVEL ${cfg.id}: ${cfg.name}`, 'info');
    }

    updateDynamicObjective() {
      const id = this.level.id;
      const p = this.powerSystem.power;
      if (id === 1) {
        const exitGate = this.level.getDoorById('d1_exit_gate');
        if (exitGate && exitGate.state === DOOR_STATES.UNLOCKED) {
          this.currentObjective = 'Proceed through the open East Security Door to the Emergency Lift Exit!';
        } else if (p >= 100) {
          this.currentObjective = 'Unlock the East Security Door and reach the Emergency Lift Exit!';
        } else if (p >= 40) {
          this.currentObjective = 'Enter Generator Bay and activate the Emergency Generator.';
        } else if (this.inventory.hasItem('fuse')) {
          this.currentObjective = 'Install the Fuse at the Ward Fuse Box in Central Hall.';
        }
      } else if (id === 2) {
        if (p >= 100) this.currentObjective = 'Navigate the East Wing orbs and reach the Surgical Elevator Exit!';
        else if (p >= 75) this.currentObjective = 'Enter East Wing and flip the Exit Grid Override Switch.';
        else if (this.inventory.getCount('component') >= 3 && p < 50) this.currentObjective = 'Bring all 3 Components to the Surgical Power Panel.';
        else if (p >= 50) this.currentObjective = 'Unlock Morgue Annex (Keycard) and flip the Aux Breaker.';
      } else if (id === 3) {
        if (p >= 100) this.currentObjective = 'Cross Observation Wing and reach the Stairwell Exit!';
        else if (p >= 75) this.currentObjective = 'Unlock Security Gate and Breaker Control Door (Keycard) -> Flip Master Breaker.';
      } else if (id === 4) {
        if (p >= 100) this.currentObjective = 'Core stabilized! Sprint through the Blast Door to the Freight Elevator!';
        else if (this.inventory.hasItem('keycard') && this.inventory.hasItem('generator_handle')) {
          this.currentObjective = 'Unlock Power Core Chamber and synchronize the Main Generator!';
        } else if (p >= 25) {
          this.currentObjective = 'Retrieve Core Keycard from South Vault and Generator Handle from Boiler Maze.';
        }
      } else if (id === 5) {
        if (p >= 100) this.currentObjective = 'MAIN ENTRANCE UNLOCKED! Escape through the East Entrance Hall!';
        else if (p >= 50 && this.inventory.hasItem('keycard')) {
          this.currentObjective = 'Enter Master Core Chamber (East) with Fuse & 2 Coils to restore 100% Power!';
        }
      }
    }

    findNearestInteractive() {
      const px = this.player.x;
      const py = this.player.y;
      let best = null;
      let bestDist = 76;

      // Doors
      for (const door of this.level.doors) {
        if (door.state === DOOR_STATES.UNLOCKED) continue;
        const c = door.getCenter();
        const d = dist(px, py, c.x, c.y);
        if (d < 84 && d < bestDist + 10) {
          bestDist = d;
          best = { kind: 'door', entity: door, x: c.x, y: c.y };
        }
      }

      // Terminals / Fuse Boxes
      for (const term of this.level.terminals) {
        if (term.solved && term.kind !== 'clue_terminal') continue;
        const c = term.getCenter();
        const d = dist(px, py, c.x, c.y);
        if (d < 74 && d < bestDist) {
          bestDist = d;
          best = { kind: 'terminal', entity: term, x: c.x, y: c.y };
        }
      }

      // Generators
      for (const gen of this.level.generators) {
        if (gen.active) continue;
        const c = gen.getCenter();
        const d = dist(px, py, c.x, c.y);
        if (d < 86 && d < bestDist + 10) {
          bestDist = d;
          best = { kind: 'generator', entity: gen, x: c.x, y: c.y };
        }
      }

      // Switches
      for (const sw of this.level.switches) {
        if (sw.activated && !sw.isDecoy) continue;
        const d = dist(px, py, sw.x, sw.y);
        if (d < 68 && d < bestDist) {
          bestDist = d;
          best = { kind: 'switch', entity: sw, x: sw.x, y: sw.y };
        }
      }

      return best;
    }

    buildPromptForTarget(target) {
      if (!target) {
        const exitCfg = this.level.cfg.exit;
        if (dist(this.player.x, this.player.y, exitCfg.x, exitCfg.y) < exitCfg.radius + 45) {
          if (this.powerSystem.power < (exitCfg.requiredPower || 100)) {
            return {
              x: exitCfg.x,
              y: exitCfg.y,
              title: 'EXIT SEALED',
              sub: `REQUIRES ${exitCfg.requiredPower || 100}% POWER`,
              color: '#ff3e5e'
            };
          }
        }
        return null;
      }

      if (target.kind === 'door') {
        const info = target.entity.getPrompt(this.inventory, this.powerSystem.power);
        if (!info) return null;
        return {
          x: target.x,
          y: target.y,
          title: info.title,
          sub: info.sub,
          color: info.canAction ? '#2ee69d' : '#ff3e5e'
        };
      }
      if (target.kind === 'terminal') {
        return {
          x: target.x,
          y: target.y,
          title: '[ E ] INTERACT',
          sub: target.entity.label,
          color: '#3ef3ff'
        };
      }
      if (target.kind === 'generator') {
        return {
          x: target.x,
          y: target.y,
          title: '[ E ] ACTIVATE',
          sub: target.entity.label,
          color: '#ffb84d'
        };
      }
      if (target.kind === 'switch') {
        return {
          x: target.x,
          y: target.y,
          title: '[ E ] FLIP SWITCH',
          sub: target.entity.label,
          color: target.entity.color || '#3ef3ff'
        };
      }
      return null;
    }

    handleInteract() {
      const target = this.findNearestInteractive();
      if (!target) return;

      if (target.kind === 'door') {
        const door = target.entity;
        if (door.canUnlock(this.inventory, this.powerSystem.power)) {
          door.unlock(this.inventory);
          this.notifyDoorUnlocked(door, true);
          this.updateDynamicObjective();
        } else {
          const info = door.getPrompt(this.inventory, this.powerSystem.power);
          this.audio.playCue('door_locked');
          this.hud.toast(`${info.title}: ${info.sub}`, 'danger');
        }
      } else if (target.kind === 'terminal') {
        this.interactTerminal(target.entity);
      } else if (target.kind === 'generator') {
        this.interactGenerator(target.entity);
      } else if (target.kind === 'switch') {
        this.interactSwitch(target.entity);
      }
    }

    interactTerminal(term) {
      if (term.kind === 'clue_terminal') {
        this.audio.playCue('pickup');
        this.hud.toast(term.clueText, 'info');
        if (term.clueId && term.clueLabel) {
          this.inventory.addClue(term.clueId, term.clueLabel, term.clueLabel);
        }
        return;
      }

      if (term.requiresItem && !this.inventory.hasItem(term.requiresItem, term.requiresCount)) {
        const meta = ITEM_META[term.requiresItem] || { label: term.requiresItem };
        this.audio.playCue('door_locked');
        this.hud.toast(
          `REQUIRES ${term.requiresCount > 1 ? term.requiresCount + 'x ' : ''}${meta.label.toUpperCase()}`,
          'warn'
        );
        return;
      }

      if (term.puzzleConfig) {
        this.audio.playCue('ui_click');
        this.setState(GAME_STATES.PUZZLE);
        this.puzzleManager.open(term.puzzleConfig, () => {
          if (term.consumeOnSolve && term.requiresItem) {
            this.inventory.consumeItem(term.requiresItem, term.requiresCount);
          }
          term.solved = true;
          this.puzzlesSolvedCount += 1;
          this.grantPower(term.powerGrant, `${term.label} ONLINE`);
          if (term.unlocksDoorId) {
            const door = this.level.getDoorById(term.unlocksDoorId);
            if (door && door.state !== DOOR_STATES.UNLOCKED) {
              door.state = DOOR_STATES.UNLOCKED;
              this.notifyDoorUnlocked(door, true);
            }
          }
          this.updateDynamicObjective();
        });
      }
    }

    interactGenerator(gen) {
      if (gen.requiresItem && !this.inventory.hasItem(gen.requiresItem, gen.requiresCount)) {
        const meta = ITEM_META[gen.requiresItem] || { label: gen.requiresItem };
        this.audio.playCue('door_locked');
        this.hud.toast(`MISSING ${gen.requiresCount > 1 ? gen.requiresCount + 'x ' : ''}${meta.label.toUpperCase()}`, 'warn');
        return;
      }
      if (gen.requiresSecondItem && !this.inventory.hasItem(gen.requiresSecondItem, gen.requiresSecondCount)) {
        const meta2 = ITEM_META[gen.requiresSecondItem] || { label: gen.requiresSecondItem };
        this.audio.playCue('door_locked');
        this.hud.toast(`MISSING ${gen.requiresSecondCount}x ${meta2.label.toUpperCase()}`, 'warn');
        return;
      }

      const activateGen = () => {
        if (gen.requiresItem === 'fuse' || gen.requiresItem === 'generator_handle') {
          this.inventory.consumeItem(gen.requiresItem, gen.requiresCount);
        }
        if (gen.requiresSecondItem === 'component') {
          this.inventory.consumeItem(gen.requiresSecondItem, gen.requiresSecondCount);
        }
        gen.active = true;
        this.puzzlesSolvedCount += 1;
        this.grantPower(gen.powerGrant, `${gen.label} ACTIVATED`);
        if (this.level.id === 5 && this.powerSystem.power >= 100) {
          this.hud.toast('POWER RESTORED 100% — MAIN ENTRANCE UNLOCKED!', 'success');
          this.audio.playCue('door_unlock');
        }
        this.updateDynamicObjective();
      };

      if (gen.puzzleConfig) {
        this.audio.playCue('ui_click');
        this.setState(GAME_STATES.PUZZLE);
        this.puzzleManager.open(gen.puzzleConfig, activateGen);
      } else {
        activateGen();
      }
    }

    interactSwitch(sw) {
      if (sw.overrideTimedDoorId) {
        const door = this.level.getDoorById(sw.overrideTimedDoorId);
        if (door) {
          door.timedOverride = true;
          sw.activated = true;
          this.audio.playCue('door_unlock');
          this.hud.toast(`AIRLOCK OVERRIDDEN — ${door.label} HELD OPEN`, 'success');
        }
        return;
      }

      if (sw.sequenceGroup && this.level.sequenceStates[sw.sequenceGroup]) {
        const seq = this.level.sequenceStates[sw.sequenceGroup];
        if (seq.completed) return;

        if (sw.isDecoy || seq.order[seq.step] !== sw.id) {
          // Wrong switch or wrong order -> roll back exact power granted by this sequence!
          if (seq.powerAdded > 0) {
            this.powerSystem.power = Math.max(0, this.powerSystem.power - seq.powerAdded);
            seq.powerAdded = 0;
          }
          seq.step = 0;
          this.level.switches.forEach((other) => {
            if (other.sequenceGroup === sw.sequenceGroup) other.activated = false;
          });
          this.audio.playCue('puzzle_err');
          this.particles.spawnSpark(sw.x, sw.y, '#ff3e5e', 16);
          this.shakeAmount = 8;
          this.hud.toast(
            sw.isDecoy ? 'WRONG — DECOY SWITCH TRIGGERED! TRY AGAIN' : 'WRONG ORDER — SEQUENCE RESET! TRY AGAIN',
            'danger'
          );
          return;
        }

        // Correct step!
        sw.activated = true;
        seq.step += 1;
        const gained = this.powerSystem.addPower(sw.powerGrant);
        seq.powerAdded += gained;
        this.audio.playCue('power_surge');
        this.shakeAmount = Math.max(this.shakeAmount, 7);
        this.hud.toast(`CORRECT (${seq.step}/${seq.order.length}): ${sw.label} (+${gained}% POWER)`, 'success');
        this.particles.spawnSpark(sw.x, sw.y, sw.color, 12);

        if (seq.step >= seq.order.length) {
          seq.completed = true;
          this.puzzlesSolvedCount += 1;
          this.audio.playCue('puzzle_ok');
          this.hud.toast(seq.successToast || 'CORRECT SEQUENCE!', 'success');
          if (seq.unlocksDoorId) {
            const door = this.level.getDoorById(seq.unlocksDoorId);
            if (door && door.state !== DOOR_STATES.UNLOCKED) {
              door.state = DOOR_STATES.UNLOCKED;
              this.notifyDoorUnlocked(door, false);
            }
          }
        }
        this.updateDynamicObjective();
        return;
      }

      // Standard single switch
      if (sw.activated) return;
      sw.activated = true;
      this.audio.playCue('switch');
      this.particles.spawnSpark(sw.x, sw.y, sw.color, 12);
      if (sw.powerGrant > 0) {
        this.grantPower(sw.powerGrant, `${sw.label} ACTIVATED`);
      }
      this.updateDynamicObjective();
    }

    notifyDoorUnlocked(door, showToast = true) {
      if (!door) return;
      const center = door.getCenter();
      this.particles.spawnSpark(center.x, center.y, '#2ee69d', 14);
      this.audio.playCue('door_unlock');
      if (showToast) {
        this.hud.toast(`ACCESS GRANTED — ${door.label}`, 'success');
      }
    }

    grantPower(amount, label) {
      if (!amount) return;
      const gained = this.powerSystem.addPower(amount);
      if (gained > 0) {
        this.audio.playCue('power_surge');
        this.shakeAmount = Math.max(this.shakeAmount, 7);
        this.hud.toast(`${label} (+${Math.round(gained)}% POWER)`, 'success');
      }
    }

    updatePlaying(dt) {
      this.timerSeconds += dt;

      if (this.input.consumePress('Escape')) {
        this.setState(GAME_STATES.PAUSED);
        return;
      }
      if (this.input.consumePress('KeyR')) {
        this.startLevel(this.currentLevelIndex);
        return;
      }
      if (this.input.consumePress('KeyF')) {
        this.player.flashlightOn = !this.player.flashlightOn;
        this.audio.playCue('flashlight');
      }
      if (this.input.consumePress('KeyE')) {
        this.handleInteract();
      }

      // Check dark zone status
      let inDarkZone = false;
      for (const h of this.level.hazards) {
        if (h.type === 'dark_zone') {
          if (
            this.player.x >= h.cfg.x &&
            this.player.x <= h.cfg.x + h.cfg.w &&
            this.player.y >= h.cfg.y &&
            this.player.y <= h.cfg.y + h.cfg.h
          ) {
            inDarkZone = true;
            break;
          }
        }
      }

      const solids = this.level.getSolidRects();
      this.player.update(
        dt,
        this.input,
        solids,
        this.level.mapWidth,
        this.level.mapHeight,
        this.camera,
        inDarkZone,
        this.audio
      );

      const autoUnlockedDoors = this.level.update(dt, this.time, this.powerSystem.power);
      for (const door of autoUnlockedDoors) {
        this.notifyDoorUnlocked(door, door.id !== 'd5_main_entrance');
      }
      this.powerSystem.update(dt);
      this.particles.update(dt, this.level.mapWidth, this.level.mapHeight, this.saveSystem.data.settings.effectsEnabled);

      // Item pickups
      for (const item of this.level.items) {
        if (item.collected) continue;
        if (dist(this.player.x, this.player.y, item.x, item.y) < this.player.radius + 20) {
          item.collected = true;
          this.itemsCollectedCount += 1;
          this.audio.playCue('pickup');
          if (item.type === 'battery') {
            this.player.battery = 100;
            this.player.flashlightOn = true;
            this.inventory.addItem('battery', 1);
            this.hud.toast('BATTERY COLLECTED — FLASHLIGHT 100%', 'success');
          } else if (item.type === 'clue') {
            this.inventory.addClue(item.clueId || item.id, item.label, item.clueDetail);
            this.hud.toast(`CLUE FOUND: ${item.clueDetail}`, 'info');
          } else {
            this.inventory.addItem(item.type, item.count);
            this.hud.toast(`COLLECTED: ${item.label.toUpperCase()}`, 'info');
          }
          this.updateDynamicObjective();
        }
      }

      // Hazard collision & gradual enemy/hazard proximity tension
      let targetTension = 0;
      for (const h of this.level.hazards) {
        if (h.type !== 'dark_zone') {
          const d = h.distanceToPlayer(this.player);
          if (h.type === 'moving_orb') {
            targetTension = Math.max(targetTension, clamp(1 - (d - 42) / 260, 0, 1));
          } else if (h.active || h.warning) {
            const weight = h.active ? 0.78 : 0.42;
            targetTension = Math.max(targetTension, clamp(1 - d / 190, 0, 1) * weight);
          }
        }
        if (h.hitsPlayer(this.player)) {
          const center = h.getCenter();
          if (this.player.takeDamage(h.damage, center.x, center.y)) {
            this.damageTakenTotal += h.damage;
            this.shakeAmount = 14;
            this.audio.playCue('damage');
            this.particles.spawnSpark(this.player.x, this.player.y, '#ff3e5e', 16);
            this.hud.toast(`WARNING: -${h.damage} HEALTH`, 'danger');
            if (this.player.health <= 0) {
              this.triggerGameOver('Emergency vitals dropped to zero from electrical hazards.');
              return;
            }
          }
        }
      }
      const tensionRate = targetTension > this.dangerTension ? 5.5 : 2.8;
      this.dangerTension = lerp(this.dangerTension, targetTension, Math.min(1, dt * tensionRate));

      // Countdown check (Levels 4 & 5)
      if (this.level.cfg.countdown) {
        const remaining = Math.max(0, this.level.cfg.countdown - this.timerSeconds);
        const remSec = Math.ceil(remaining);
        if (remSec <= 10 && remSec > 0 && this.powerSystem.power < 100 && remSec !== this.lastCountdownTick) {
          this.lastCountdownTick = remSec;
          this.audio.playCue('countdown_tick');
        }
        if (this.timerSeconds >= this.level.cfg.countdown) {
          this.triggerGameOver('Emergency containment timer expired before escape.');
          return;
        }
      }

      // Smooth camera tracking
      const targetCamX = clamp(this.player.x - LOGICAL_WIDTH * 0.5, 0, Math.max(0, this.level.mapWidth - LOGICAL_WIDTH));
      const targetCamY = clamp(this.player.y - LOGICAL_HEIGHT * 0.5, 0, Math.max(0, this.level.mapHeight - LOGICAL_HEIGHT));
      this.camera.x = lerp(this.camera.x, targetCamX, Math.min(1, dt * 7.5));
      this.camera.y = lerp(this.camera.y, targetCamY, Math.min(1, dt * 7.5));

      if (this.shakeAmount > 0) {
        this.shakeAmount = Math.max(0, this.shakeAmount - dt * 28);
      }

      // World prompt check
      const target = this.findNearestInteractive();
      this.activePrompt = this.buildPromptForTarget(target);

      // Exit check
      const exitCfg = this.level.cfg.exit;
      if (
        this.powerSystem.power >= (exitCfg.requiredPower || 100) &&
        dist(this.player.x, this.player.y, exitCfg.x, exitCfg.y) < exitCfg.radius + this.player.radius - 4
      ) {
        this.completeCurrentLevel();
      }

      this.hud.update(this);
    }

    completeCurrentLevel() {
      const cfg = this.level.cfg;
      const baseCompletion = 400;
      const timeBonus = Math.max(0, Math.round((cfg.parTime - this.timerSeconds) * 5)) + 150;
      const powerBonus = Math.round(this.powerSystem.power * 3);
      const healthBonus = Math.round(this.player.health * 2);
      const puzzleBonus = this.puzzlesSolvedCount * 200;
      const itemBonus = this.itemsCollectedCount * 50;
      const totalScore = baseCompletion + timeBonus + powerBonus + healthBonus + puzzleBonus + itemBonus;

      this.saveSystem.recordLevelCompletion(cfg.id, totalScore, this.timerSeconds, LEVEL_CONFIGS.length);

      if (this.currentLevelIndex === LEVEL_CONFIGS.length - 1) {
        this.audio.playCue('victory');
        this.showVictoryScreen(totalScore);
        return;
      }

      this.audio.playCue('level_complete');
      document.getElementById('completeLevelTitle').textContent = `LEVEL ${cfg.id} \u2014 ${cfg.name}`;
      document.getElementById('completeTime').textContent = formatTime(this.timerSeconds);
      document.getElementById('completeParTime').textContent = formatTime(cfg.parTime);
      document.getElementById('completePower').textContent = `${Math.round(this.powerSystem.power)}%`;
      document.getElementById('completeHealth').textContent = String(Math.round(this.player.health));
      document.getElementById('completeDamage').textContent = String(Math.round(this.damageTakenTotal));

      const breakdown = document.getElementById('scoreBreakdown');
      breakdown.innerHTML = `
        <div class="score-row"><span>TIME BONUS</span><span>+${timeBonus}</span></div>
        <div class="score-row"><span>POWER BONUS</span><span>+${powerBonus}</span></div>
        <div class="score-row"><span>HEALTH BONUS</span><span>+${healthBonus}</span></div>
        <div class="score-row"><span>PUZZLE &amp; CLEARANCE BONUS</span><span>+${puzzleBonus + itemBonus + baseCompletion}</span></div>
        <div class="score-row total"><span>TOTAL SCORE</span><span>${totalScore}</span></div>
      `;

      this.setState(GAME_STATES.LEVEL_COMPLETE);
    }

    triggerGameOver(reason) {
      this.audio.playCue('game_over');
      if (this.state === GAME_STATES.PUZZLE) {
        this.puzzleManager.close();
      }
      document.getElementById('gameOverReason').textContent = reason;
      this.setState(GAME_STATES.GAME_OVER);
    }

    showVictoryScreen(lastRunScore = 0) {
      this.victoryTimers.forEach((id) => clearTimeout(id));
      this.victoryTimers = [];
      const seqLines = document.querySelectorAll('#victoryCinematic .victory-seq-line');
      seqLines.forEach((el) => el.classList.remove('visible'));

      document.getElementById('victoryScore').textContent = String(
        Math.max(lastRunScore, this.saveSystem.getTotalBestScore())
      );
      document.getElementById('victoryLevels').textContent = `${this.saveSystem.data.completedLevels.length} / ${LEVEL_CONFIGS.length}`;
      document.getElementById('victoryBestTime').textContent = formatTime(this.saveSystem.getBestTotalTime() || this.timerSeconds);

      this.setState(GAME_STATES.VICTORY);

      seqLines.forEach((el, idx) => {
        const tid = window.setTimeout(() => {
          el.classList.add('visible');
        }, 250 + idx * 650);
        this.victoryTimers.push(tid);
      });
    }

    loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      this.time += dt;

      try {
        if (this.state === GAME_STATES.PLAYING) {
          this.updatePlaying(dt);
          this.renderer.renderGameplay(this);
        } else if (this.state === GAME_STATES.PUZZLE) {
          if (this.input.consumePress('Escape')) {
            this.puzzleManager.close();
          } else if (this.input.consumePress('KeyR')) {
            this.audio.playCue('ui_click');
            this.puzzleManager.resetPuzzle();
          } else if (this.puzzleManager.activeConfig?.type === 'fuse_breaker') {
            for (let d = 1; d <= 9; d++) {
              if (this.input.consumePress(`Digit${d}`)) {
                this.puzzleManager.toggleBreaker(d - 1);
              }
            }
          } else if (this.puzzleManager.activeConfig?.type === 'generator_sync' &&
                     (this.input.consumePress('Space') || this.input.consumePress('Enter') || this.input.consumePress('KeyE'))) {
            this.puzzleManager.handleSubmit();
          }
          this.renderer.renderGameplay(this);
        } else if (this.state === GAME_STATES.PAUSED) {
          if (this.input.consumePress('Escape')) {
            this.setState(GAME_STATES.PLAYING);
          }
          if (this.level) this.renderer.renderGameplay(this);
        } else if (this.state === GAME_STATES.LEVEL_COMPLETE || this.state === GAME_STATES.GAME_OVER || this.state === GAME_STATES.VICTORY) {
          if (this.state === GAME_STATES.GAME_OVER && this.input.consumePress('KeyR')) {
            this.audio.playCue('ui_click');
            this.startLevel(this.currentLevelIndex);
            return;
          }
          if (this.state === GAME_STATES.LEVEL_COMPLETE && (this.input.consumePress('Enter') || this.input.consumePress('Space'))) {
            document.getElementById('btnCompleteNext').click();
            return;
          }
          if (this.level) this.renderer.renderGameplay(this);
        } else {
          // MENU / INTRO / LEVEL_SELECT / HOW_TO_PLAY / SETTINGS
          if (!this.launchVisible) {
            if (this.state === GAME_STATES.INTRO && (this.input.consumePress('Enter') || this.input.consumePress('Space'))) {
              this.startLevel(0);
            } else if (this.state === GAME_STATES.INTRO && this.input.consumePress('Escape')) {
              this.setState(GAME_STATES.MENU);
            } else if (this.state === GAME_STATES.SETTINGS && this.input.consumePress('Escape')) {
              this.setState(this.previousMenuReturn);
            } else if ((this.state === GAME_STATES.LEVEL_SELECT || this.state === GAME_STATES.HOW_TO_PLAY) && this.input.consumePress('Escape')) {
              this.setState(GAME_STATES.MENU);
            }
          }
          this.renderer.renderMenuDiorama(this.time, this.settings.effectsEnabled);
        }
      } catch (err) {
        if (!this._loggedLoopError) {
          this._loggedLoopError = true;
          console.error('LOCKED WARD loop error:', err);
        }
      } finally {
        this.input.clearJustPressed();
        requestAnimationFrame((t) => this.loop(t));
      }
    }
  }

  // Bootstrap safely regardless of script load timing
  function bootstrapGame() {
    if (window.__LOCKED_WARD_GAME__) return;
    const game = new Game();
    window.__LOCKED_WARD_GAME__ = game;
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootstrapGame);
  } else {
    bootstrapGame();
  }
})(typeof window !== 'undefined' ? window : globalThis);
