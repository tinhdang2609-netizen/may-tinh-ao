// MacBook Pro PC Display Scaler & Virtual Force-Touch Trackpad with real macOS Pointer Cursor

export class StageScaler {
  constructor(stageEl, viewportEl) {
    this.stageEl = stageEl;
    this.viewportEl = viewportEl;
    this.mode = 'pc'; // 'pc' (1280x800 MacBook display) | 'native'
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.virtualW = 1280;
    this.virtualH = 800;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.listeners = new Set();

    window.addEventListener('resize', () => this.apply());
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    for (const fn of this.listeners) {
      try { fn(); } catch { /* ignore */ }
    }
  }

  setMode(mode) {
    this.mode = mode === 'native' ? 'native' : 'pc';
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.apply();
  }

  toggleZoom() {
    this.zoom = this.zoom > 1.05 ? 1 : 1.45;
    if (this.zoom === 1) { this.panX = 0; this.panY = 0; }
    this.apply();
    return this.zoom;
  }

  isScaledPC() {
    // Only engage scaled 1280x800 virtual PC frame on screens narrower than 1180px when mode === 'pc'
    return this.mode === 'pc' && window.innerWidth < 1180;
  }

  getSize() {
    if (this.isScaledPC()) return { w: this.virtualW, h: this.virtualH };
    return { w: window.innerWidth, h: window.innerHeight };
  }

  apply() {
    const pcScaled = this.isScaledPC();
    document.documentElement.classList.toggle('pc-scaled', pcScaled);

    if (!pcScaled) {
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;
      this.stageEl.style.width = '100%';
      this.stageEl.style.height = '100%';
      this.stageEl.style.transform = 'none';
      this._emit();
      return;
    }

    const barH = 44; // Space reserved for bottom PC helper bar on scaled screens
    const availW = window.innerWidth;
    const availH = Math.max(240, window.innerHeight - barH);

    // Pick crisp 16:10 MacBook aspect ratio (1280x800 in landscape, or 1180x820 in portrait for sharper text)
    this.virtualW = 1280;
    this.virtualH = availW < availH ? 880 : 800;

    const fitScale = Math.min(availW / this.virtualW, availH / this.virtualH);
    this.scale = fitScale * this.zoom;

    const scaledW = this.virtualW * this.scale;
    const scaledH = this.virtualH * this.scale;

    const baseOx = Math.round((availW - scaledW) / 2);
    const baseOy = Math.round((availH - scaledH) / 2);

    // Clamp pan when zoomed in
    const maxPanX = Math.max(0, (scaledW - availW) / 2 + 12);
    const maxPanY = Math.max(0, (scaledH - availH) / 2 + 12);
    this.panX = Math.max(-maxPanX, Math.min(maxPanX, this.panX));
    this.panY = Math.max(-maxPanY, Math.min(maxPanY, this.panY));

    this.offsetX = baseOx + this.panX;
    this.offsetY = baseOy + this.panY;

    this.stageEl.style.width = `${this.virtualW}px`;
    this.stageEl.style.height = `${this.virtualH}px`;
    this.stageEl.style.transform = `translate3d(${Math.round(this.offsetX)}px, ${Math.round(this.offsetY)}px, 0) scale(${this.scale})`;
    this._emit();
  }

  toStage(clientX, clientY) {
    if (!this.isScaledPC()) return { x: clientX, y: clientY };
    return {
      x: (clientX - this.offsetX) / this.scale,
      y: (clientY - this.offsetY) / this.scale
    };
  }

  toClient(stageX, stageY) {
    if (!this.isScaledPC()) return { clientX: stageX, clientY: stageY };
    return {
      clientX: this.offsetX + stageX * this.scale,
      clientY: this.offsetY + stageY * this.scale
    };
  }
}

export class VirtualTrackpad {
  constructor({ scaler, cursorEl, panelEl, padEl, btnLeft, btnRight, btnDrag, btnScrollUp, btnScrollDown, btnClose }) {
    this.scaler = scaler;
    this.cursorEl = cursorEl;
    this.panelEl = panelEl;
    this.padEl = padEl;
    this.btnDrag = btnDrag;

    this.visible = false;
    this.x = 640;
    this.y = 400;
    this.dragLocked = false;
    this.dragTarget = null;
    this.lastTapTime = 0;

    this._bindPad();
    btnLeft?.addEventListener('click', () => this.leftClick(false));
    btnRight?.addEventListener('click', () => this.rightClick());
    btnDrag?.addEventListener('click', () => this.toggleDrag());
    btnScrollUp?.addEventListener('click', () => this.scrollUnderCursor(-160));
    btnScrollDown?.addEventListener('click', () => this.scrollUnderCursor(160));
    btnClose?.addEventListener('click', () => this.setVisible(false));
  }

  setVisible(show) {
    this.visible = Boolean(show);
    this.panelEl.classList.toggle('hidden', !this.visible);
    this.cursorEl.classList.toggle('hidden', !this.visible);
    if (this.visible) {
      const sz = this.scaler.getSize();
      this.x = Math.min(sz.w - 20, Math.max(20, this.x));
      this.y = Math.min(sz.h - 20, Math.max(20, this.y));
      this._renderCursor();
    } else if (this.dragLocked) {
      this.toggleDrag(false);
    }
  }

  toggle() {
    this.setVisible(!this.visible);
    return this.visible;
  }

  _renderCursor() {
    this.cursorEl.style.transform = `translate3d(${Math.round(this.x)}px, ${Math.round(this.y)}px, 0)`;
    this.cursorEl.classList.toggle('dragging', this.dragLocked);
  }

  _targetAtCursor() {
    const { clientX, clientY } = this.scaler.toClient(this.x, this.y);
    const target = document.elementFromPoint(clientX, clientY);
    return { target, clientX, clientY };
  }

  leftClick(allowDouble = true) {
    const { target, clientX, clientY } = this._targetAtCursor();
    if (!target) return;
    const now = Date.now();
    const isDbl = allowDouble && (now - this.lastTapTime < 380);
    this.lastTapTime = now;

    const opts = { bubbles: true, cancelable: true, clientX, clientY, button: 0, pointerId: 1, pointerType: 'mouse' };
    target.dispatchEvent(new PointerEvent('pointerdown', opts));
    target.dispatchEvent(new MouseEvent('mousedown', opts));
    target.dispatchEvent(new PointerEvent('pointerup', opts));
    target.dispatchEvent(new MouseEvent('mouseup', opts));
    target.dispatchEvent(new MouseEvent('click', opts));
    if (target.focus) { try { target.focus(); } catch { /* ignore */ } }
    if (isDbl) target.dispatchEvent(new MouseEvent('dblclick', opts));
  }

  rightClick() {
    const { target, clientX, clientY } = this._targetAtCursor();
    if (!target) return;
    target.dispatchEvent(new MouseEvent('contextmenu', {
      bubbles: true, cancelable: true, clientX, clientY, button: 2
    }));
  }

  toggleDrag(force = null) {
    const next = force !== null ? force : !this.dragLocked;
    const { target, clientX, clientY } = this._targetAtCursor();
    if (next && !this.dragLocked) {
      this.dragLocked = true;
      this.dragTarget = target;
      if (target) {
        target.dispatchEvent(new PointerEvent('pointerdown', {
          bubbles: true, cancelable: true, clientX, clientY, button: 0, pointerId: 99, pointerType: 'mouse'
        }));
      }
    } else if (!next && this.dragLocked) {
      this.dragLocked = false;
      const t = this.dragTarget || target;
      if (t) {
        t.dispatchEvent(new PointerEvent('pointerup', {
          bubbles: true, cancelable: true, clientX, clientY, button: 0, pointerId: 99, pointerType: 'mouse'
        }));
      }
      this.dragTarget = null;
    }
    this.btnDrag?.classList.toggle('active', this.dragLocked);
    this._renderCursor();
  }

  scrollUnderCursor(deltaY) {
    let { target } = this._targetAtCursor();
    while (target && target !== document.body) {
      if (target.scrollHeight > target.clientHeight + 4) {
        target.scrollBy({ top: deltaY, behavior: 'smooth' });
        return;
      }
      target = target.parentElement;
    }
  }

  _bindPad() {
    let lastX = 0, lastY = 0, movedDist = 0, activePtr = null;

    this.padEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      activePtr = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDist = 0;
      this.padEl.setPointerCapture(e.pointerId);
    });

    this.padEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activePtr) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDist += Math.hypot(dx, dy);

      // Sensitivity scaled nicely for 1280x800 MacBook display
      const mult = this.scaler.isScaledPC() ? 2.4 : 1.5;
      const sz = this.scaler.getSize();
      this.x = Math.max(0, Math.min(sz.w - 2, this.x + dx * mult));
      this.y = Math.max(0, Math.min(sz.h - 2, this.y + dy * mult));
      this._renderCursor();

      // Auto-pan zoomed desktop smoothly when cursor approaches edges
      if (this.scaler.zoom > 1.05 && this.scaler.isScaledPC()) {
        const { clientX, clientY } = this.scaler.toClient(this.x, this.y);
        if (clientX < 40) { this.scaler.panX += 16; this.scaler.apply(); }
        else if (clientX > window.innerWidth - 40) { this.scaler.panX -= 16; this.scaler.apply(); }
        if (clientY < 40) { this.scaler.panY += 16; this.scaler.apply(); }
        else if (clientY > window.innerHeight - 90) { this.scaler.panY -= 16; this.scaler.apply(); }
      }

      if (this.dragLocked && this.dragTarget) {
        const { clientX, clientY } = this.scaler.toClient(this.x, this.y);
        this.dragTarget.dispatchEvent(new PointerEvent('pointermove', {
          bubbles: true, cancelable: true, clientX, clientY, button: 0, pointerId: 99, pointerType: 'mouse'
        }));
      }
    });

    const onEnd = (e) => {
      if (e.pointerId !== activePtr) return;
      activePtr = null;
      if (movedDist < 7 && !this.dragLocked) this.leftClick(true);
    };
    this.padEl.addEventListener('pointerup', onEnd);
    this.padEl.addEventListener('pointercancel', onEnd);
  }
}
