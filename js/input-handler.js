/* ==========================================================================
   LOCKED WARD — InputHandler (Keyboard & Mouse Aim Input)
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { LOGICAL_WIDTH, LOGICAL_HEIGHT } = LW;

  class InputHandler {
    constructor(canvas) {
      this.canvas = canvas;
      this.keysDown = new Set();
      this.justPressed = new Set();
      this.mouse = { x: LOGICAL_WIDTH * 0.5, y: LOGICAL_HEIGHT * 0.5, active: false, inCanvas: false, lastMoved: 0 };

      this._onKeyDown = (e) => {
        const code = e.code;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
          e.preventDefault();
        } else if (code === 'Space' && (document.activeElement === document.body || document.activeElement === this.canvas)) {
          e.preventDefault();
        }
        if (!this.keysDown.has(code)) {
          this.justPressed.add(code);
        }
        this.keysDown.add(code);
      };

      this._onKeyUp = (e) => {
        this.keysDown.delete(e.code);
      };

      this._onBlur = () => {
        this.keysDown.clear();
        this.justPressed.clear();
      };

      this._onMouseMove = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
        this.mouse.y = ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;
        this.mouse.active = true;
        this.mouse.inCanvas = true;
        this.mouse.lastMoved = performance.now();
      };

      this._onMouseLeave = () => {
        this.mouse.inCanvas = false;
      };

      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onBlur);
      canvas.addEventListener('mousemove', this._onMouseMove);
      canvas.addEventListener('mouseleave', this._onMouseLeave);
    }

    isDown(code) {
      return this.keysDown.has(code);
    }

    consumePress(code) {
      if (this.justPressed.has(code)) {
        this.justPressed.delete(code);
        return true;
      }
      return false;
    }

    clearJustPressed() {
      this.justPressed.clear();
    }

    clearAll() {
      this.keysDown.clear();
      this.justPressed.clear();
    }

    getMovementVector() {
      let dx = 0;
      let dy = 0;
      if (this.isDown('KeyW') || this.isDown('ArrowUp')) dy -= 1;
      if (this.isDown('KeyS') || this.isDown('ArrowDown')) dy += 1;
      if (this.isDown('KeyA') || this.isDown('ArrowLeft')) dx -= 1;
      if (this.isDown('KeyD') || this.isDown('ArrowRight')) dx += 1;
      if (dx !== 0 && dy !== 0) {
        const inv = 1 / Math.SQRT2;
        dx *= inv;
        dy *= inv;
      }
      return { dx, dy };
    }
  }

  LW.InputHandler = InputHandler;
})(typeof window !== 'undefined' ? window : globalThis);
