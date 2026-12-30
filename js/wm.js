// Window Manager (WM) for NovaOS 2.5 — drag, 8-way resize, Snap Layouts (halves & quarters),
// touch & mobile auto-maximize, Windows 11 & macOS window chrome support

import { h, iconEl, appIconEl } from './utils.js';

export class WindowManager {
  constructor(layerEl, snapPreviewEl, getSettings, scaler = null) {
    this.layerEl = layerEl;
    this.snapPreviewEl = snapPreviewEl;
    this.getSettings = getSettings;
    this.scaler = scaler;
    this.windows = new Map();
    this.zCounter = 100;
    this.pidCounter = 1001;
    this.activePid = null;
    this.cascadeIdx = 0;
    this.listeners = new Set();

    window.addEventListener('resize', () => this._clampAll());
  }

  _toStage(clientX, clientY) {
    if (this.scaler) return this.scaler.toStage(clientX, clientY);
    return { x: clientX, y: clientY };
  }

  _scaleFactor() {
    return this.scaler?.isScaledPC() ? (this.scaler.scale || 1) : 1;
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

  getAll() {
    return Array.from(this.windows.values());
  }

  getByPid(pid) {
    return this.windows.get(Number(pid)) || null;
  }

  findByApp(appId) {
    return this.getAll().find((w) => w.appId === appId) || null;
  }

  open({ appId, title, icon, width = 820, height = 560, minWidth = 300, minHeight = 240, singleton = false, content, onClose }) {
    if (singleton) {
      const existing = this.findByApp(appId);
      if (existing) {
        if (existing.minimized) this.restore(existing.pid);
        this.focus(existing.pid);
        return existing;
      }
    }

    const pid = this.pidCounter++;
    const vw = this.layerEl.clientWidth || (this.scaler ? this.scaler.getSize().w : window.innerWidth);
    const vh = this.layerEl.clientHeight || (this.scaler ? this.scaler.getSize().h - 90 : window.innerHeight - 56);
    const isMobile = !this.scaler?.isScaledPC() && vw < 740;
    const settings = this.getSettings();

    const w = Math.min(width, Math.max(280, vw - 24));
    const topSafe = (settings.showDynamicIsland !== false && settings.layout !== 'macos') ? 46 : 0;
    const hVal = Math.min(height, Math.max(240, vh - topSafe - 20));
    const offset = (this.cascadeIdx % 7) * 26;
    this.cascadeIdx++;

    const x = Math.max(8, Math.min(vw - w - 8, Math.round((vw - w) / 2 - 40 + offset)));
    const y = Math.max(topSafe + 4, Math.min(vh - hVal - 8, Math.round(topSafe + (vh - topSafe - hVal) / 2 - 20 + offset)));

    const titleSpan = h('span', { class: 'win-title-text' }, title);
    const btnMin = h('button', {
      type: 'button', class: 'win-ctrl win-ctrl-min', title: 'Thu nhỏ', 'aria-label': 'Thu nhỏ',
      onPointerdown: (e) => e.stopPropagation(),
      onClick: (e) => { e.stopPropagation(); this.minimize(pid); }
    }, iconEl('minus', 14));

    const snapMenu = h('div', { class: 'snap-layout-menu', role: 'menu', 'aria-label': 'Bố cục chia cửa sổ' },
      h('div', { class: 'snap-group', title: 'Chia đôi Trái / Phải' },
        h('button', { type: 'button', class: 'snap-zone', title: 'Nửa trái', onPointerdown: (e) => e.stopPropagation(), onClick: (e) => { e.stopPropagation(); this.snap(pid, 'left'); } }),
        h('button', { type: 'button', class: 'snap-zone', title: 'Nửa phải', onPointerdown: (e) => e.stopPropagation(), onClick: (e) => { e.stopPropagation(); this.snap(pid, 'right'); } })
      ),
      h('div', { class: 'snap-group snap-quad', title: 'Chia tư màn hình' },
        h('button', { type: 'button', class: 'snap-zone', title: 'Góc trên trái', onPointerdown: (e) => e.stopPropagation(), onClick: (e) => { e.stopPropagation(); this.snap(pid, 'tl'); } }),
        h('button', { type: 'button', class: 'snap-zone', title: 'Góc trên phải', onPointerdown: (e) => e.stopPropagation(), onClick: (e) => { e.stopPropagation(); this.snap(pid, 'tr'); } }),
        h('button', { type: 'button', class: 'snap-zone', title: 'Góc dưới trái', onPointerdown: (e) => e.stopPropagation(), onClick: (e) => { e.stopPropagation(); this.snap(pid, 'bl'); } }),
        h('button', { type: 'button', class: 'snap-zone', title: 'Góc dưới phải', onPointerdown: (e) => e.stopPropagation(), onClick: (e) => { e.stopPropagation(); this.snap(pid, 'br'); } })
      )
    );

    const btnMaxWrap = h('div', { class: 'win-ctrl-max-wrap' },
      h('button', {
        type: 'button', class: 'win-ctrl win-ctrl-max', title: 'Phóng to / Rê chuột để chia bố cục', 'aria-label': 'Phóng to',
        onPointerdown: (e) => e.stopPropagation(),
        onClick: (e) => { e.stopPropagation(); this.toggleMaximize(pid); }
      }, iconEl('square', 13)),
      snapMenu
    );

    const btnClose = h('button', {
      type: 'button', class: 'win-ctrl win-ctrl-close', title: 'Đóng', 'aria-label': 'Đóng cửa sổ',
      onPointerdown: (e) => e.stopPropagation(),
      onClick: (e) => { e.stopPropagation(); this.close(pid); }
    }, iconEl('x', 14));

    const titlebar = h('div', { class: 'win-titlebar' },
      h('div', { class: 'win-title-left' },
        h('span', { class: 'win-app-icon' }, appIconEl(appId, 18)),
        titleSpan
      ),
      h('div', { class: 'win-controls' }, btnMin, btnMaxWrap, btnClose)
    );

    const bodyEl = h('div', { class: 'win-body' });
    if (content instanceof Node) bodyEl.appendChild(content);

    const winEl = h('section', {
      class: 'os-window is-opening',
      role: 'dialog',
      'aria-label': title,
      dataset: { pid: String(pid), app: appId }
    }, titlebar, bodyEl);

    const dirs = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
    for (const dir of dirs) {
      const handle = h('div', { class: `win-resize win-resize-${dir}`, dataset: { dir } });
      this._bindResize(handle, pid, dir);
      winEl.appendChild(handle);
    }

    const state = {
      pid,
      appId,
      title,
      icon,
      el: winEl,
      bodyEl,
      titleSpan,
      x,
      y,
      w,
      h: hVal,
      minWidth,
      minHeight,
      prevRect: null,
      maximized: false,
      minimized: false,
      snapped: null,
      openedAt: Date.now(),
      memMb: Math.round(32 + Math.random() * 72),
      onClose: onClose || null
    };

    winEl.addEventListener('pointerdown', () => this.focus(pid));
    this._bindDrag(titlebar, pid);
    titlebar.addEventListener('dblclick', (e) => {
      if (!e.target.closest('.win-controls')) this.toggleMaximize(pid);
    });

    this.windows.set(pid, state);
    this.layerEl.appendChild(winEl);
    this._applyRect(state);
    requestAnimationFrame(() => winEl.classList.remove('is-opening'));

    if (isMobile && settings.autoMaxMobile !== false) {
      this.toggleMaximize(pid, true);
    }

    this.focus(pid);
    this._emit();
    return state;
  }

  _applyRect(win) {
    win.el.style.transform = `translate3d(${Math.round(win.x)}px, ${Math.round(win.y)}px, 0)`;
    win.el.style.width = `${Math.round(win.w)}px`;
    win.el.style.height = `${Math.round(win.h)}px`;
    win.el.classList.toggle('is-maximized', win.maximized);
    win.el.classList.toggle('is-minimized', win.minimized);
  }

  focus(pid) {
    const win = this.getByPid(pid);
    if (!win) return;
    if (this.activePid === pid && !win.minimized) return;
    if (win.minimized) {
      win.minimized = false;
      this._applyRect(win);
    }
    this.zCounter++;
    win.el.style.zIndex = String(this.zCounter);
    this.activePid = pid;
    for (const w of this.windows.values()) {
      w.el.classList.toggle('is-active', w.pid === pid);
    }
    this._emit();
  }

  minimize(pid) {
    const win = this.getByPid(pid);
    if (!win) return;
    win.minimized = true;
    this._applyRect(win);
    if (this.activePid === pid) {
      this.activePid = null;
      const topOther = this.getAll()
        .filter((w) => !w.minimized)
        .sort((a, b) => Number(b.el.style.zIndex || 0) - Number(a.el.style.zIndex || 0))[0];
      if (topOther) this.focus(topOther.pid);
    }
    this._emit();
  }

  restore(pid) {
    const win = this.getByPid(pid);
    if (!win) return;
    win.minimized = false;
    this._applyRect(win);
    this.focus(pid);
  }

  _topSafe() {
    const settings = this.getSettings?.() || {};
    return (settings.showDynamicIsland !== false && settings.layout !== 'macos') ? 46 : 0;
  }

  toggleMaximize(pid, forceMax = null) {
    const win = this.getByPid(pid);
    if (!win) return;
    const vw = this.layerEl.clientWidth || window.innerWidth;
    const vh = this.layerEl.clientHeight || (window.innerHeight - 56);
    const topSafe = this._topSafe();
    const shouldMax = forceMax !== null ? forceMax : !win.maximized;

    if (shouldMax) {
      if (!win.maximized && !win.snapped) {
        win.prevRect = { x: win.x, y: win.y, w: win.w, h: win.h };
      }
      win.maximized = true;
      win.snapped = null;
      win.x = 0; win.y = topSafe; win.w = vw; win.h = Math.max(220, vh - topSafe);
    } else {
      win.maximized = false;
      win.snapped = null;
      const r = win.prevRect || {
        x: Math.max(12, Math.round((vw - Math.min(820, vw - 24)) / 2)),
        y: Math.max(topSafe + 8, Math.round(topSafe + (vh - topSafe - Math.min(560, vh - topSafe - 24)) / 2)),
        w: Math.min(820, vw - 24),
        h: Math.min(560, vh - topSafe - 24)
      };
      win.x = r.x; win.y = Math.max(topSafe, r.y);
      win.w = Math.min(r.w, vw - 16);
      win.h = Math.min(r.h, Math.max(220, vh - topSafe - 16));
    }
    this._applyRect(win);
    this._emit();
  }

  snap(pid, mode) {
    const win = this.getByPid(pid);
    if (!win) return;
    const vw = this.layerEl.clientWidth || window.innerWidth;
    const vh = this.layerEl.clientHeight || (window.innerHeight - 56);
    const topSafe = this._topSafe();
    const availH = Math.max(240, vh - topSafe);
    if (!win.maximized && !win.snapped) {
      win.prevRect = { x: win.x, y: win.y, w: win.w, h: win.h };
    }
    win.maximized = false;
    win.snapped = mode;
    const hw = Math.floor(vw / 2);
    const hh = Math.floor(availH / 2);

    if (mode === 'left') { win.x = 0; win.y = topSafe; win.w = hw; win.h = availH; }
    else if (mode === 'right') { win.x = hw; win.y = topSafe; win.w = vw - hw; win.h = availH; }
    else if (mode === 'tl') { win.x = 0; win.y = topSafe; win.w = hw; win.h = hh; }
    else if (mode === 'tr') { win.x = hw; win.y = topSafe; win.w = vw - hw; win.h = hh; }
    else if (mode === 'bl') { win.x = 0; win.y = topSafe + hh; win.w = hw; win.h = availH - hh; }
    else if (mode === 'br') { win.x = hw; win.y = topSafe + hh; win.w = vw - hw; win.h = availH - hh; }

    this._applyRect(win);
    this.focus(pid);
  }

  minimizeAll() {
    for (const w of this.windows.values()) {
      w.minimized = true;
      this._applyRect(w);
    }
    this.activePid = null;
    this._emit();
  }

  updateTitle(pid, newTitle) {
    const win = this.getByPid(pid);
    if (!win) return;
    win.title = newTitle;
    win.titleSpan.textContent = newTitle;
    win.el.setAttribute('aria-label', newTitle);
    this._emit();
  }

  close(pid) {
    const win = this.getByPid(pid);
    if (!win) return false;
    if (typeof win.onClose === 'function') {
      try { win.onClose(); } catch { /* ignore */ }
    }
    win.el.remove();
    this.windows.delete(pid);
    if (this.activePid === pid) {
      this.activePid = null;
      const next = this.getAll()
        .filter((w) => !w.minimized)
        .sort((a, b) => Number(b.el.style.zIndex || 0) - Number(a.el.style.zIndex || 0))[0];
      if (next) this.focus(next.pid);
    }
    this._emit();
    return true;
  }

  closeAll() {
    for (const pid of Array.from(this.windows.keys())) this.close(pid);
  }

  _clampAll() {
    const vw = this.layerEl.clientWidth || window.innerWidth;
    const vh = this.layerEl.clientHeight || (window.innerHeight - 56);
    const topSafe = this._topSafe();
    for (const win of this.windows.values()) {
      if (win.maximized) {
        win.x = 0; win.y = topSafe; win.w = vw; win.h = Math.max(220, vh - topSafe);
        this._applyRect(win);
      } else if (win.snapped) {
        this.snap(win.pid, win.snapped);
      } else {
        win.w = Math.min(win.w, Math.max(win.minWidth, vw - 16));
        win.h = Math.min(win.h, Math.max(win.minHeight, vh - topSafe - 16));
        win.x = Math.max(-win.w + 90, Math.min(vw - 90, win.x));
        win.y = Math.max(topSafe, Math.min(vh - 42, win.y));
        this._applyRect(win);
      }
    }
  }

  _bindDrag(titlebar, pid) {
    titlebar.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      if (ev.target.closest('.win-controls')) return;
      const win = this.getByPid(pid);
      if (!win) return;

      this.focus(pid);
      const startPt = this._toStage(ev.clientX, ev.clientY);
      let origX = win.x;
      let origY = win.y;
      let moved = false;
      let snapTarget = null;

      try { titlebar.setPointerCapture(ev.pointerId); } catch { /* synthetic trackpad pointer */ }

      const onMove = (e) => {
        const curPt = this._toStage(e.clientX, e.clientY);
        const dx = curPt.x - startPt.x;
        const dy = curPt.y - startPt.y;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        moved = true;

        const vw = this.layerEl.clientWidth || window.innerWidth;
        const vh = this.layerEl.clientHeight || (window.innerHeight - 56);

        if (win.maximized || win.snapped) {
          const ratio = Math.max(0.15, Math.min(0.85, curPt.x / vw));
          const r = win.prevRect || { w: Math.min(820, vw - 24), h: 520 };
          win.maximized = false;
          win.snapped = null;
          win.w = Math.min(r.w, vw - 20);
          win.h = r.h;
          origX = curPt.x - win.w * ratio;
          origY = curPt.y - 18;
        }

        win.x = Math.max(-win.w + 80, Math.min(vw - 80, origX + dx));
        win.y = Math.max(0, Math.min(vh - 40, origY + dy));
        this._applyRect(win);

        if (vw >= 740) {
          const layerTop = this.scaler?.isScaledPC() ? 28 : this.layerEl.getBoundingClientRect().top;
          if (curPt.y - layerTop <= 10) snapTarget = 'max';
          else if (curPt.x <= 14) snapTarget = 'left';
          else if (curPt.x >= vw - 14) snapTarget = 'right';
          else snapTarget = null;
          this._showSnapPreview(snapTarget, vw, vh);
        }
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        this._showSnapPreview(null);
        if (snapTarget === 'max') this.toggleMaximize(pid, true);
        else if (snapTarget === 'left' || snapTarget === 'right') this.snap(pid, snapTarget);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
  }

  _showSnapPreview(target, vw = 0, vh = 0) {
    if (!this.snapPreviewEl) return;
    if (!target) { this.snapPreviewEl.classList.add('hidden'); return; }
    this.snapPreviewEl.classList.remove('hidden');
    if (target === 'max') {
      this.snapPreviewEl.style.transform = 'translate3d(6px, 6px, 0)';
      this.snapPreviewEl.style.width = `${vw - 12}px`;
      this.snapPreviewEl.style.height = `${vh - 12}px`;
    } else if (target === 'left') {
      this.snapPreviewEl.style.transform = 'translate3d(6px, 6px, 0)';
      this.snapPreviewEl.style.width = `${Math.floor(vw / 2) - 9}px`;
      this.snapPreviewEl.style.height = `${vh - 12}px`;
    } else if (target === 'right') {
      this.snapPreviewEl.style.transform = `translate3d(${Math.floor(vw / 2) + 3}px, 6px, 0)`;
      this.snapPreviewEl.style.width = `${vw - Math.floor(vw / 2) - 9}px`;
      this.snapPreviewEl.style.height = `${vh - 12}px`;
    }
  }

  _bindResize(handle, pid, dir) {
    handle.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      ev.stopPropagation();
      const win = this.getByPid(pid);
      if (!win || win.maximized) return;
      this.focus(pid);

      const startPt = this._toStage(ev.clientX, ev.clientY);
      const init = { x: win.x, y: win.y, w: win.w, h: win.h };
      try { handle.setPointerCapture(ev.pointerId); } catch { /* synthetic pointer */ }

      const onMove = (e) => {
        const curPt = this._toStage(e.clientX, e.clientY);
        const dx = curPt.x - startPt.x;
        const dy = curPt.y - startPt.y;
        const vh = this.layerEl.clientHeight || (window.innerHeight - 56);
        if (dir.includes('e')) win.w = Math.max(win.minWidth, init.w + dx);
        if (dir.includes('s')) win.h = Math.max(win.minHeight, Math.min(vh - init.y, init.h + dy));
        if (dir.includes('w')) {
          const newW = Math.max(win.minWidth, init.w - dx);
          win.x = init.x + (init.w - newW);
          win.w = newW;
        }
        if (dir.includes('n')) {
          const newH = Math.max(win.minHeight, init.h - dy);
          const newY = Math.max(0, init.y + (init.h - newH));
          win.h = init.y + init.h - newY;
          win.y = newY;
        }
        win.snapped = null;
        this._applyRect(win);
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
  }
}
