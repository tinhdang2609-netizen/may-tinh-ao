// Window Manager (WM) for NovaOS — drag, 8-way resize, snap, minimize, maximize, touch & mobile support

import { h, iconEl } from './utils.js';

export class WindowManager {
  constructor(layerEl, snapPreviewEl, getSettings) {
    this.layerEl = layerEl;
    this.snapPreviewEl = snapPreviewEl;
    this.getSettings = getSettings;
    this.windows = new Map();
    this.zCounter = 100;
    this.pidCounter = 1001;
    this.activePid = null;
    this.cascadeIdx = 0;
    this.listeners = new Set();

    window.addEventListener('resize', () => this._clampAll());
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

  open({ appId, title, icon, width = 760, height = 520, minWidth = 300, minHeight = 240, singleton = false, content, onClose }) {
    if (singleton) {
      const existing = this.findByApp(appId);
      if (existing) {
        if (existing.minimized) this.restore(existing.pid);
        this.focus(existing.pid);
        return existing;
      }
    }

    const pid = this.pidCounter++;
    const vw = this.layerEl.clientWidth || window.innerWidth;
    const vh = this.layerEl.clientHeight || (window.innerHeight - 52);
    const isMobile = vw < 740;
    const settings = this.getSettings();

    const w = Math.min(width, Math.max(280, vw - 24));
    const hVal = Math.min(height, Math.max(240, vh - 24));
    const offset = (this.cascadeIdx % 7) * 26;
    this.cascadeIdx++;

    const x = Math.max(8, Math.min(vw - w - 8, Math.round((vw - w) / 2 - 40 + offset)));
    const y = Math.max(8, Math.min(vh - hVal - 8, Math.round((vh - hVal) / 2 - 30 + offset)));

    const titleSpan = h('span', { class: 'win-title-text' }, title);
    const btnMin = h('button', {
      type: 'button', class: 'win-ctrl', title: 'Thu nhỏ', 'aria-label': 'Thu nhỏ',
      onClick: (e) => { e.stopPropagation(); this.minimize(pid); }
    }, iconEl('minus', 14));
    const btnMax = h('button', {
      type: 'button', class: 'win-ctrl', title: 'Phóng to / Khôi phục', 'aria-label': 'Phóng to',
      onClick: (e) => { e.stopPropagation(); this.toggleMaximize(pid); }
    }, iconEl('square', 13));
    const btnClose = h('button', {
      type: 'button', class: 'win-ctrl win-ctrl-close', title: 'Đóng', 'aria-label': 'Đóng cửa sổ',
      onClick: (e) => { e.stopPropagation(); this.close(pid); }
    }, iconEl('x', 14));

    const titlebar = h('div', { class: 'win-titlebar' },
      h('div', { class: 'win-title-left' },
        h('span', { class: 'win-app-icon' }, iconEl(icon || 'file', 16)),
        titleSpan
      ),
      h('div', { class: 'win-controls' }, btnMin, btnMax, btnClose)
    );

    const bodyEl = h('div', { class: 'win-body' });
    if (content instanceof Node) bodyEl.appendChild(content);

    const winEl = h('section', {
      class: 'os-window',
      role: 'dialog',
      'aria-label': title,
      dataset: { pid: String(pid), app: appId }
    }, titlebar, bodyEl);

    // 8-way resize handles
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
      memMb: Math.round(28 + Math.random() * 64),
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

  toggleMaximize(pid, forceMax = null) {
    const win = this.getByPid(pid);
    if (!win) return;
    const vw = this.layerEl.clientWidth || window.innerWidth;
    const vh = this.layerEl.clientHeight || (window.innerHeight - 52);
    const shouldMax = forceMax !== null ? forceMax : !win.maximized;

    if (shouldMax) {
      if (!win.maximized && !win.snapped) {
        win.prevRect = { x: win.x, y: win.y, w: win.w, h: win.h };
      }
      win.maximized = true;
      win.snapped = null;
      win.x = 0;
      win.y = 0;
      win.w = vw;
      win.h = vh;
    } else {
      win.maximized = false;
      win.snapped = null;
      const r = win.prevRect || {
        x: Math.max(12, Math.round((vw - Math.min(760, vw - 24)) / 2)),
        y: Math.max(12, Math.round((vh - Math.min(520, vh - 24)) / 2)),
        w: Math.min(760, vw - 24),
        h: Math.min(520, vh - 24)
      };
      win.x = r.x;
      win.y = r.y;
      win.w = Math.min(r.w, vw - 16);
      win.h = Math.min(r.h, vh - 16);
    }
    this._applyRect(win);
    this._emit();
  }

  snap(pid, side) {
    const win = this.getByPid(pid);
    if (!win) return;
    const vw = this.layerEl.clientWidth || window.innerWidth;
    const vh = this.layerEl.clientHeight || (window.innerHeight - 52);
    if (!win.maximized && !win.snapped) {
      win.prevRect = { x: win.x, y: win.y, w: win.w, h: win.h };
    }
    win.maximized = false;
    win.snapped = side;
    win.y = 0;
    win.h = vh;
    if (side === 'left') {
      win.x = 0;
      win.w = Math.floor(vw / 2);
    } else if (side === 'right') {
      win.x = Math.floor(vw / 2);
      win.w = vw - Math.floor(vw / 2);
    }
    this._applyRect(win);
    this._emit();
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
      try { win.onClose(); } catch { /* ignore cleanup error */ }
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
    for (const pid of Array.from(this.windows.keys())) {
      this.close(pid);
    }
  }

  _clampAll() {
    const vw = this.layerEl.clientWidth || window.innerWidth;
    const vh = this.layerEl.clientHeight || (window.innerHeight - 52);
    for (const win of this.windows.values()) {
      if (win.maximized) {
        win.x = 0; win.y = 0; win.w = vw; win.h = vh;
      } else if (win.snapped === 'left') {
        win.x = 0; win.y = 0; win.w = Math.floor(vw / 2); win.h = vh;
      } else if (win.snapped === 'right') {
        win.x = Math.floor(vw / 2); win.y = 0; win.w = vw - Math.floor(vw / 2); win.h = vh;
      } else {
        win.w = Math.min(win.w, Math.max(win.minWidth, vw - 16));
        win.h = Math.min(win.h, Math.max(win.minHeight, vh - 16));
        win.x = Math.max(-win.w + 90, Math.min(vw - 90, win.x));
        win.y = Math.max(0, Math.min(vh - 42, win.y));
      }
      this._applyRect(win);
    }
  }

  _bindDrag(titlebar, pid) {
    titlebar.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      if (ev.target.closest('.win-controls')) return;
      const win = this.getByPid(pid);
      if (!win) return;

      this.focus(pid);
      const startX = ev.clientX;
      const startY = ev.clientY;
      let origX = win.x;
      let origY = win.y;
      let moved = false;
      let snapTarget = null;

      titlebar.setPointerCapture(ev.pointerId);

      const onMove = (e) => {
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        moved = true;

        if (win.maximized || win.snapped) {
          const vw = this.layerEl.clientWidth || window.innerWidth;
          const ratio = Math.max(0.15, Math.min(0.85, e.clientX / vw));
          const r = win.prevRect || { w: Math.min(760, vw - 24), h: 500 };
          win.maximized = false;
          win.snapped = null;
          win.w = Math.min(r.w, vw - 20);
          win.h = r.h;
          origX = e.clientX - win.w * ratio;
          origY = e.clientY - 18;
        }

        const vw = this.layerEl.clientWidth || window.innerWidth;
        const vh = this.layerEl.clientHeight || (window.innerHeight - 52);
        win.x = Math.max(-win.w + 80, Math.min(vw - 80, origX + (e.clientX - startX)));
        win.y = Math.max(0, Math.min(vh - 40, origY + (e.clientY - startY)));
        this._applyRect(win);

        // Edge snap hints on wider viewports
        if (vw >= 740) {
          if (e.clientY <= 10) snapTarget = 'max';
          else if (e.clientX <= 14) snapTarget = 'left';
          else if (e.clientX >= vw - 14) snapTarget = 'right';
          else snapTarget = null;
          this._showSnapPreview(snapTarget, vw, vh);
        }
      };

      const onUp = () => {
        titlebar.removeEventListener('pointermove', onMove);
        titlebar.removeEventListener('pointerup', onUp);
        titlebar.removeEventListener('pointercancel', onUp);
        this._showSnapPreview(null);
        if (snapTarget === 'max') this.toggleMaximize(pid, true);
        else if (snapTarget === 'left' || snapTarget === 'right') this.snap(pid, snapTarget);
      };

      titlebar.addEventListener('pointermove', onMove);
      titlebar.addEventListener('pointerup', onUp);
      titlebar.addEventListener('pointercancel', onUp);
    });
  }

  _showSnapPreview(target, vw = 0, vh = 0) {
    if (!this.snapPreviewEl) return;
    if (!target) {
      this.snapPreviewEl.classList.add('hidden');
      return;
    }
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

      const startX = ev.clientX;
      const startY = ev.clientY;
      const init = { x: win.x, y: win.y, w: win.w, h: win.h };
      handle.setPointerCapture(ev.pointerId);

      const onMove = (e) => {
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        const vh = this.layerEl.clientHeight || (window.innerHeight - 52);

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
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onUp);
        handle.removeEventListener('pointercancel', onUp);
      };

      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onUp);
      handle.addEventListener('pointercancel', onUp);
    });
  }
}
