// NovaOS Kernel & Desktop Shell Orchestrator

import { VirtualFS, normalizePath } from './vfs.js';
import { WindowManager } from './wm.js';
import { h, iconEl, isImageFile, playTone, sha256Hex, formatTime } from './utils.js';
import { APP_CATALOG, openExplorer, openTerminal, openEditor, openBrowser } from './apps-core.js';
import { openCalculator, openPaint, openNotes, openTaskManager, openViewer, openSettings, WALLPAPERS } from './apps-tools.js';

const SETTINGS_KEY = 'novaos_settings_v1';

const DEFAULT_SETTINGS = {
  theme: 'dark',
  accent: 'amber',
  wallpaper: 'aurora',
  customWallpaper: '',
  username: 'Người dùng',
  hostname: 'novaos-pc',
  brightness: 100,
  volume: 65,
  soundEnabled: true,
  autoMaxMobile: true,
  pinHash: ''
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return { ...DEFAULT_SETTINGS };
}

class NovaOS {
  constructor() {
    this.bootTime = Date.now();
    this.settings = loadSettings();
    this.vfs = new VirtualFS();
    this.fileClipboard = null;
    this.notifications = [];
    this.calViewDate = new Date();
    this.selectedDesktopKey = null;

    this.wm = new WindowManager(
      document.getElementById('windows-layer'),
      document.getElementById('snap-preview'),
      () => this.settings
    );

    this.appOpeners = {
      explorer: (opts) => openExplorer(this, opts),
      terminal: (opts) => openTerminal(this, opts),
      editor: (opts) => openEditor(this, opts),
      browser: (opts) => openBrowser(this, opts),
      calculator: (opts) => openCalculator(this, opts),
      paint: (opts) => openPaint(this, opts),
      notes: (opts) => openNotes(this, opts),
      taskmgr: (opts) => openTaskManager(this, opts),
      viewer: (opts) => openViewer(this, opts),
      settings: (opts) => openSettings(this, opts)
    };

    this._initStaticIcons();
    this._applySettings();
    this._bindChrome();
    this._renderDesktop();
    this._renderStartMenu('');
    this._renderTaskbar();
    this._startClocks();

    this.vfs.subscribe(() => this._renderDesktop());
    this.wm.subscribe(() => {
      this._renderTaskbar();
      if (!document.getElementById('task-view').classList.contains('hidden')) {
        this._renderTaskView();
      }
    });

    this.toast('NovaOS đã sẵn sàng — bấm biểu tượng hoặc Menu Bắt đầu để sử dụng.');
  }

  getSettings() {
    return this.settings;
  }

  updateSettings(patch) {
    this.settings = { ...this.settings, ...patch };
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch { /* ignore */ }
    this._applySettings();
  }

  setCustomWallpaper(dataUrl) {
    this.updateSettings({ customWallpaper: dataUrl });
  }

  _applySettings() {
    const cfg = this.settings;
    document.documentElement.dataset.theme = cfg.theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.accent = cfg.accent || 'amber';

    const wpEl = document.getElementById('desktop-wallpaper');
    if (cfg.customWallpaper) {
      wpEl.style.backgroundImage = `url("${cfg.customWallpaper}")`;
      wpEl.style.backgroundSize = 'cover';
      wpEl.style.backgroundPosition = 'center';
    } else {
      const found = WALLPAPERS.find((w) => w.id === cfg.wallpaper) || WALLPAPERS[0];
      wpEl.style.backgroundImage = found.preview;
      wpEl.style.backgroundSize = 'cover';
    }

    const bright = Math.max(35, Math.min(100, Number(cfg.brightness) || 100));
    const dimOpacity = ((100 - bright) / 100) * 0.72;
    document.getElementById('brightness-overlay').style.opacity = String(dimOpacity.toFixed(2));
    document.getElementById('qs-brightness').value = String(bright);
    document.getElementById('qs-bright-val').textContent = `${bright}%`;

    const vol = Math.max(0, Math.min(100, Number(cfg.volume) ?? 65));
    document.getElementById('qs-volume').value = String(vol);
    document.getElementById('qs-vol-val').textContent = `${vol}%`;

    // Sync user display info
    const uname = cfg.username || 'Người dùng';
    const initial = uname.trim().charAt(0).toUpperCase() || 'N';
    document.getElementById('start-user-name').textContent = uname;
    document.getElementById('start-host-name').textContent = cfg.hostname || 'novaos-pc';
    document.getElementById('start-user-avatar').textContent = initial;
    document.getElementById('lock-username').textContent = uname;
    document.getElementById('lock-avatar').textContent = initial;

    // Sync quick setting tiles
    const themeTile = document.getElementById('qs-theme');
    themeTile.classList.toggle('active', cfg.theme === 'dark');
    document.getElementById('qs-theme-label').textContent = cfg.theme === 'dark' ? 'Giao diện tối' : 'Giao diện sáng';

    const soundTile = document.getElementById('qs-sound');
    soundTile.classList.toggle('active', cfg.soundEnabled !== false && vol > 0);
    const volIconSlot = document.getElementById('tray-vol-icon');
    volIconSlot.innerHTML = '';
    volIconSlot.appendChild(iconEl(cfg.soundEnabled !== false && vol > 0 ? 'volume' : 'volumeMute', 15));
  }

  _initStaticIcons() {
    const put = (id, name, size = 18) => {
      const el = document.getElementById(id);
      if (el) { el.innerHTML = ''; el.appendChild(iconEl(name, size)); }
    };
    put('power-logo', 'os', 44);
    put('btn-start', 'grid', 19);
    put('btn-search-tb', 'search', 18);
    put('btn-task-view', 'layers', 18);
    put('start-search-icon', 'search', 16);
    put('btn-start-lock', 'lock', 16);
    put('btn-start-restart', 'refresh', 16);
    put('btn-start-shutdown', 'power', 16);
    put('tray-wifi-icon', navigator.onLine ? 'wifi' : 'wifiOff', 15);
    put('tray-vol-icon', 'volume', 15);
    put('tray-bell-icon', 'bell', 15);
    put('qs-wifi-icon', navigator.onLine ? 'wifi' : 'wifiOff', 18);
    put('qs-theme-icon', 'moon', 18);
    put('qs-fs-icon', 'maximize', 18);
    put('qs-sound-icon', 'volume', 18);
    put('qs-bright-icon', 'sun', 16);
    put('qs-vol-icon', 'volume', 16);
    put('cal-prev', 'chevLeft', 16);
    put('cal-next', 'chevRight', 16);
  }

  openApp(appId, opts = {}) {
    const opener = this.appOpeners[appId];
    if (!opener) return null;
    this.closeFlyouts();
    playTone('click', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
    return opener(opts);
  }

  openPath(path, preferredApp = null) {
    const norm = normalizePath(path);
    const st = this.vfs.stat(norm);
    if (!st) {
      this.toast(`Không tìm thấy ${norm}`, 'error');
      return;
    }
    if (st.type === 'dir') {
      this.openApp('explorer', { path: norm });
      return;
    }
    if (preferredApp) {
      this.openApp(preferredApp, { path: norm });
      return;
    }
    if (isImageFile(st.name)) {
      this.openApp('viewer', { path: norm });
    } else {
      this.openApp('editor', { path: norm });
    }
  }

  _renderDesktop() {
    const container = document.getElementById('desktop-icons');
    container.innerHTML = '';

    const entries = [];
    for (const app of APP_CATALOG.filter((a) => a.desktop)) {
      entries.push({
        key: `app:${app.id}`,
        label: app.name,
        icon: app.icon,
        color: app.color,
        open: () => this.openApp(app.id)
      });
    }
    entries.push({
      key: 'folder:/Trash',
      label: 'Thùng rác',
      icon: 'trash',
      color: '#94a3b8',
      open: () => this.openApp('explorer', { path: '/Trash' })
    });

    // Live files/folders inside /Desktop
    try {
      const desktopFiles = this.vfs.ls('/Desktop');
      for (const f of desktopFiles) {
        entries.push({
          key: `vfs:${f.path}`,
          label: f.name,
          icon: f.type === 'dir' ? 'folder' : (isImageFile(f.name) ? 'image' : 'file'),
          color: f.type === 'dir' ? '#f59e0b' : '#cbd5e1',
          vfsItem: f,
          open: () => this.openPath(f.path)
        });
      }
    } catch { /* ignore */ }

    for (const item of entries) {
      const btn = h('button', {
        type: 'button',
        class: `desk-icon ${this.selectedDesktopKey === item.key ? 'selected' : ''}`,
        onClick: (e) => {
          e.stopPropagation();
          this.closeFlyouts();
          // Single tap opens on touch devices for smooth phone UX; mouse uses select + dblclick
          if (e.pointerType === 'touch' || window.matchMedia('(pointer: coarse)').matches) {
            item.open();
            return;
          }
          this.selectedDesktopKey = item.key;
          this._renderDesktop();
        },
        onDblclick: (e) => {
          e.stopPropagation();
          item.open();
        },
        onContextmenu: (e) => {
          e.preventDefault();
          e.stopPropagation();
          const menu = [{ label: 'Mở', icon: 'external', action: item.open }];
          if (item.vfsItem) {
            menu.push({
              label: 'Đổi tên', icon: 'edit',
              action: async () => {
                const next = await this.prompt('Đổi tên', `Tên mới cho "${item.vfsItem.name}":`, item.vfsItem.name);
                if (!next) return;
                try { this.vfs.rename(item.vfsItem.path, next); } catch (err) { this.toast(err.message, 'error'); }
              }
            });
            menu.push({
              label: 'Xóa vào Thùng rác', icon: 'trash', danger: true,
              action: () => { this.vfs.remove(item.vfsItem.path, false); this.toast(`Đã chuyển "${item.vfsItem.name}" vào Thùng rác`); }
            });
          }
          this.showContextMenu(e.clientX, e.clientY, menu);
        }
      },
        h('span', { class: 'desk-icon-badge', style: { '--badge-color': item.color } }, iconEl(item.icon, 26)),
        h('span', { class: 'desk-icon-label' }, item.label)
      );
      container.appendChild(btn);
    }
  }

  _renderStartMenu(query) {
    const q = String(query || '').trim().toLowerCase();
    const grid = document.getElementById('start-apps-grid');
    const filesSec = document.getElementById('start-files-section');
    const filesList = document.getElementById('start-files-list');
    grid.innerHTML = '';

    const matchedApps = APP_CATALOG.filter((a) => !q || a.name.toLowerCase().includes(q) || a.id.includes(q));
    document.getElementById('start-apps-heading').textContent = q ? 'Ứng dụng phù hợp' : 'Tất cả ứng dụng';

    for (const app of matchedApps) {
      grid.appendChild(h('button', {
        type: 'button', class: 'start-app-tile',
        onClick: () => this.openApp(app.id)
      },
        h('span', { class: 'start-app-icon', style: { '--badge-color': app.color } }, iconEl(app.icon, 22)),
        h('span', { class: 'start-app-name' }, app.name)
      ));
    }

    if (q) {
      const matchedFiles = this.vfs.search(q, '/').slice(0, 8);
      filesSec.classList.toggle('hidden', matchedFiles.length === 0);
      filesList.innerHTML = '';
      for (const f of matchedFiles) {
        filesList.appendChild(h('button', {
          type: 'button', class: 'start-file-row',
          onClick: () => { this.closeFlyouts(); this.openPath(f.path); }
        },
          iconEl(f.type === 'dir' ? 'folder' : 'file', 15),
          h('span', { class: 'start-file-name' }, f.name),
          h('small', { class: 'start-file-path' }, f.path)
        ));
      }
    } else {
      filesSec.classList.add('hidden');
    }
  }

  _renderTaskbar() {
    const strip = document.getElementById('tb-apps');
    strip.innerHTML = '';
    const openWins = this.wm.getAll();

    // Show pinned apps + any non-pinned currently open apps
    const pinnedIds = APP_CATALOG.filter((a) => a.pinned).map((a) => a.id);
    const extraIds = [...new Set(openWins.map((w) => w.appId).filter((id) => !pinnedIds.includes(id)))];
    const displayIds = [...pinnedIds, ...extraIds];

    for (const id of displayIds) {
      const app = APP_CATALOG.find((a) => a.id === id);
      if (!app) continue;
      const appWins = openWins.filter((w) => w.appId === id);
      const isRunning = appWins.length > 0;
      const isActive = appWins.some((w) => w.pid === this.wm.activePid && !w.minimized);

      const btn = h('button', {
        type: 'button',
        class: `tb-app-btn ${isRunning ? 'running' : ''} ${isActive ? 'active' : ''}`,
        title: app.name,
        'aria-label': app.name,
        style: { '--badge-color': app.color },
        onClick: () => {
          this.closeFlyouts();
          if (!appWins.length) {
            this.openApp(id);
            return;
          }
          const top = appWins[appWins.length - 1];
          if (top.pid === this.wm.activePid && !top.minimized) {
            this.wm.minimize(top.pid);
          } else {
            this.wm.focus(top.pid);
          }
        }
      },
        iconEl(app.icon, 19),
        h('span', { class: 'tb-app-dot', 'aria-hidden': 'true' })
      );
      strip.appendChild(btn);
    }
  }

  _renderTaskView() {
    const grid = document.getElementById('task-view-grid');
    grid.innerHTML = '';
    const wins = this.wm.getAll();
    if (!wins.length) {
      grid.appendChild(h('div', { class: 'empty-state' }, iconEl('layers', 38), h('p', null, 'Chưa có cửa sổ ứng dụng nào đang mở.')));
      return;
    }
    for (const w of wins) {
      grid.appendChild(h('div', {
        class: `tv-card ${w.pid === this.wm.activePid ? 'active' : ''}`,
        onClick: () => {
          document.getElementById('task-view').classList.add('hidden');
          this.wm.focus(w.pid);
        }
      },
        h('div', { class: 'tv-card-head' },
          iconEl(w.icon || 'file', 16),
          h('strong', null, w.title),
          h('button', {
            type: 'button', class: 'icon-btn', 'aria-label': 'Đóng cửa sổ',
            onClick: (e) => { e.stopPropagation(); this.wm.close(w.pid); this._renderTaskView(); }
          }, iconEl('x', 14))
        ),
        h('div', { class: 'tv-card-meta' }, `PID ${w.pid} • ${w.minimized ? 'Đang thu nhỏ' : 'Đang hiển thị'} • ${w.memMb} MB`)
      ));
    }
  }

  _renderCalendar() {
    const d = this.calViewDate;
    const year = d.getFullYear();
    const month = d.getMonth();
    const now = new Date();
    document.getElementById('cal-month-label').textContent = `Tháng ${month + 1}, ${year}`;

    const daysEl = document.getElementById('cal-days');
    daysEl.innerHTML = '';
    const firstDay = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
    const startOffset = firstDay === 0 ? 6 : firstDay - 1; // Mon=0..Sun=6
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < startOffset; i++) {
      daysEl.appendChild(h('span', { class: 'cal-day muted' }, ''));
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const isToday = day === now.getDate() && month === now.getMonth() && year === now.getFullYear();
      daysEl.appendChild(h('span', { class: `cal-day ${isToday ? 'today' : ''}` }, String(day)));
    }
  }

  _startClocks() {
    const tick = () => {
      const now = new Date();
      const hm = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      const hms = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const shortDate = now.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
      const longDate = now.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

      document.getElementById('tb-time').textContent = hm;
      document.getElementById('tb-date').textContent = shortDate;
      document.getElementById('cal-time').textContent = hms;
      document.getElementById('cal-full-date').textContent = longDate;
      document.getElementById('lock-time').textContent = hm;
      document.getElementById('lock-date').textContent = longDate;
    };
    tick();
    setInterval(tick, 1000);
    this._renderCalendar();

    // Battery API if available on Android/Chrome
    if (navigator.getBattery) {
      navigator.getBattery().then((bat) => {
        const upd = () => {
          const pct = Math.round(bat.level * 100);
          document.getElementById('qs-battery-info').textContent = `Pin thiết bị: ${pct}%${bat.charging ? ' (Đang sạc)' : ''}`;
        };
        upd();
        bat.addEventListener('levelchange', upd);
        bat.addEventListener('chargingchange', upd);
      }).catch(() => {});
    }
  }

  toggleFlyout(id) {
    const flyouts = ['start-menu', 'quick-settings', 'calendar-popup', 'notif-center'];
    const target = document.getElementById(id);
    const wasHidden = target.classList.contains('hidden');
    for (const fid of flyouts) {
      document.getElementById(fid).classList.add('hidden');
    }
    document.getElementById('context-menu').classList.add('hidden');
    document.getElementById('btn-start').setAttribute('aria-expanded', String(id === 'start-menu' && wasHidden));
    if (wasHidden) {
      target.classList.remove('hidden');
      if (id === 'start-menu') {
        const s = document.getElementById('start-search');
        s.value = '';
        this._renderStartMenu('');
        setTimeout(() => s.focus(), 30);
      } else if (id === 'calendar-popup') {
        this.calViewDate = new Date();
        this._renderCalendar();
      } else if (id === 'notif-center') {
        this._renderNotifCenter();
      }
    }
  }

  closeFlyouts() {
    for (const fid of ['start-menu', 'quick-settings', 'calendar-popup', 'notif-center', 'context-menu']) {
      document.getElementById(fid).classList.add('hidden');
    }
    document.getElementById('btn-start').setAttribute('aria-expanded', 'false');
  }

  showContextMenu(x, y, items) {
    const menu = document.getElementById('context-menu');
    menu.innerHTML = '';
    for (const it of items) {
      if (it.divider) {
        menu.appendChild(h('div', { class: 'ctx-divider' }));
        continue;
      }
      menu.appendChild(h('button', {
        type: 'button',
        class: `ctx-item ${it.danger ? 'danger' : ''}`,
        onClick: () => { menu.classList.add('hidden'); it.action(); }
      }, it.icon ? iconEl(it.icon, 15) : null, h('span', null, it.label)));
    }
    menu.classList.remove('hidden');
    const mw = menu.offsetWidth || 210;
    const mh = menu.offsetHeight || 200;
    const px = Math.max(8, Math.min(window.innerWidth - mw - 8, x));
    const py = Math.max(8, Math.min(window.innerHeight - mh - 60, y));
    menu.style.left = `${px}px`;
    menu.style.top = `${py}px`;
  }

  toast(message, kind = 'info') {
    this.notifications.unshift({ id: Date.now() + Math.random(), message, kind, time: Date.now() });
    if (this.notifications.length > 30) this.notifications.pop();
    this._updateNotifBadge();

    if (kind === 'error') {
      playTone('error', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
    }

    const box = document.getElementById('toast-container');
    const item = h('div', { class: `toast toast-${kind}` }, String(message));
    box.appendChild(item);
    setTimeout(() => {
      item.classList.add('toast-out');
      setTimeout(() => item.remove(), 220);
    }, 3200);
  }

  _updateNotifBadge() {
    const badge = document.getElementById('notif-badge');
    const count = this.notifications.length;
    badge.textContent = count > 9 ? '9+' : String(count);
    badge.classList.toggle('hidden', count === 0);
  }

  _renderNotifCenter() {
    const list = document.getElementById('notif-list');
    list.innerHTML = '';
    if (!this.notifications.length) {
      list.appendChild(h('div', { class: 'empty-state' }, h('p', null, 'Không có thông báo mới.')));
      return;
    }
    for (const n of this.notifications) {
      list.appendChild(h('div', { class: `notif-item notif-${n.kind}` },
        h('div', { class: 'notif-msg' }, n.message),
        h('small', { class: 'notif-time' }, formatTime(n.time))
      ));
    }
  }

  // Non-blocking custom Modal Dialogs
  _openDialog({ title, message, showInput = false, defaultValue = '', okText = 'Đồng ý', showCancel = true }) {
    return new Promise((resolve) => {
      const backdrop = document.getElementById('dialog-backdrop');
      const titleEl = document.getElementById('dialog-title');
      const msgEl = document.getElementById('dialog-message');
      const inputEl = document.getElementById('dialog-input');
      const btnOk = document.getElementById('dialog-ok');
      const btnCancel = document.getElementById('dialog-cancel');

      titleEl.textContent = title;
      msgEl.textContent = message;
      btnOk.textContent = okText;
      btnCancel.classList.toggle('hidden', !showCancel);
      inputEl.classList.toggle('hidden', !showInput);
      inputEl.value = defaultValue;
      backdrop.classList.remove('hidden');

      const cleanup = (val) => {
        backdrop.classList.add('hidden');
        btnOk.onclick = null;
        btnCancel.onclick = null;
        inputEl.onkeydown = null;
        resolve(val);
      };

      btnOk.onclick = () => cleanup(showInput ? inputEl.value.trim() : true);
      btnCancel.onclick = () => cleanup(showInput ? null : false);
      inputEl.onkeydown = (e) => {
        if (e.key === 'Enter') cleanup(inputEl.value.trim());
        else if (e.key === 'Escape') cleanup(null);
      };

      setTimeout(() => (showInput ? (inputEl.focus(), inputEl.select()) : btnOk.focus()), 25);
    });
  }

  confirm(title, message) {
    return this._openDialog({ title, message, showInput: false, okText: 'Xác nhận', showCancel: true });
  }

  prompt(title, message, defaultValue = '') {
    return this._openDialog({ title, message, showInput: true, defaultValue, okText: 'Lưu', showCancel: true });
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        this.toast('Trình duyệt không cho phép chế độ toàn màn hình ở ngữ cảnh này', 'error');
      });
    } else {
      document.exitFullscreen?.();
    }
  }

  lockScreen() {
    this.closeFlyouts();
    const lock = document.getElementById('lock-screen');
    const pinIn = document.getElementById('lock-pin-input');
    const errEl = document.getElementById('lock-error');
    const hasPin = Boolean(this.settings.pinHash);
    pinIn.classList.toggle('hidden', !hasPin);
    pinIn.value = '';
    errEl.classList.add('hidden');
    lock.classList.remove('hidden');
    if (hasPin) setTimeout(() => pinIn.focus(), 40);
  }

  restartSystem() {
    this.closeFlyouts();
    const ps = document.getElementById('power-screen');
    document.getElementById('power-title').textContent = 'NovaOS';
    document.getElementById('power-status').textContent = 'Đang khởi động lại hệ điều hành...';
    document.getElementById('power-spinner').classList.remove('hidden');
    document.getElementById('btn-power-on').classList.add('hidden');
    ps.classList.remove('hidden');
    this.wm.closeAll();
    setTimeout(() => {
      ps.classList.add('hidden');
      this.bootTime = Date.now();
      playTone('startup', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
      this.toast('Hệ thống đã khởi động lại thành công.');
    }, 1100);
  }

  shutdownSystem() {
    this.closeFlyouts();
    this.wm.closeAll();
    const ps = document.getElementById('power-screen');
    document.getElementById('power-title').textContent = 'Máy tính đã tắt';
    document.getElementById('power-status').textContent = 'Dữ liệu của bạn đã được lưu an toàn trong ổ đĩa ảo.';
    document.getElementById('power-spinner').classList.add('hidden');
    document.getElementById('btn-power-on').classList.remove('hidden');
    ps.classList.remove('hidden');
  }

  factoryReset() {
    this.wm.closeAll();
    this.vfs.reset();
    localStorage.removeItem(SETTINGS_KEY);
    this.settings = { ...DEFAULT_SETTINGS };
    this._applySettings();
    this._renderDesktop();
    this.toast('Đã đặt lại NovaOS về trạng thái ban đầu.');
  }

  _bindChrome() {
    // Taskbar controls
    document.getElementById('btn-start').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('start-menu'); });
    document.getElementById('btn-search-tb').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('start-menu'); });
    document.getElementById('btn-quick-settings').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('quick-settings'); });
    document.getElementById('btn-clock').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('calendar-popup'); });
    document.getElementById('btn-notif-center').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('notif-center'); });
    document.getElementById('btn-show-desktop').addEventListener('click', () => { this.closeFlyouts(); this.wm.minimizeAll(); });

    // Task View
    document.getElementById('btn-task-view').addEventListener('click', () => {
      this.closeFlyouts();
      const tv = document.getElementById('task-view');
      tv.classList.toggle('hidden');
      if (!tv.classList.contains('hidden')) this._renderTaskView();
    });
    document.getElementById('btn-close-task-view').addEventListener('click', () => {
      document.getElementById('task-view').classList.add('hidden');
    });
    document.getElementById('btn-close-all-windows').addEventListener('click', () => {
      this.wm.closeAll();
      this._renderTaskView();
    });

    // Start menu search & power actions
    document.getElementById('start-search').addEventListener('input', (e) => this._renderStartMenu(e.target.value));
    document.getElementById('start-user-btn').addEventListener('click', () => this.openApp('settings'));
    document.getElementById('btn-start-lock').addEventListener('click', () => this.lockScreen());
    document.getElementById('btn-start-restart').addEventListener('click', () => this.restartSystem());
    document.getElementById('btn-start-shutdown').addEventListener('click', () => this.shutdownSystem());

    // Power-on button
    document.getElementById('btn-power-on').addEventListener('click', () => {
      document.getElementById('power-status').textContent = 'Đang khởi động NovaOS...';
      document.getElementById('power-spinner').classList.remove('hidden');
      document.getElementById('btn-power-on').classList.add('hidden');
      setTimeout(() => {
        document.getElementById('power-screen').classList.add('hidden');
        this.bootTime = Date.now();
        playTone('startup', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
      }, 900);
    });

    // Lock screen form
    document.getElementById('lock-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('lock-error');
      if (this.settings.pinHash) {
        const entered = document.getElementById('lock-pin-input').value;
        const hash = await sha256Hex(entered);
        if (hash !== this.settings.pinHash) {
          errEl.textContent = 'Mã PIN không đúng, vui lòng thử lại.';
          errEl.classList.remove('hidden');
          playTone('error', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
          return;
        }
      }
      document.getElementById('lock-screen').classList.add('hidden');
      playTone('startup', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
    });

    // Quick settings controls
    document.getElementById('qs-theme').addEventListener('click', () => {
      this.updateSettings({ theme: this.settings.theme === 'dark' ? 'light' : 'dark' });
    });
    document.getElementById('qs-fullscreen').addEventListener('click', () => this.toggleFullscreen());
    document.getElementById('qs-sound').addEventListener('click', () => {
      this.updateSettings({ soundEnabled: this.settings.soundEnabled === false });
    });
    document.getElementById('qs-brightness').addEventListener('input', (e) => {
      this.updateSettings({ brightness: Number(e.target.value) });
    });
    document.getElementById('qs-volume').addEventListener('input', (e) => {
      this.updateSettings({ volume: Number(e.target.value) });
    });
    document.getElementById('qs-open-settings').addEventListener('click', () => this.openApp('settings'));

    // Calendar navigation
    document.getElementById('cal-prev').addEventListener('click', () => {
      this.calViewDate.setMonth(this.calViewDate.getMonth() - 1);
      this._renderCalendar();
    });
    document.getElementById('cal-next').addEventListener('click', () => {
      this.calViewDate.setMonth(this.calViewDate.getMonth() + 1);
      this._renderCalendar();
    });

    // Clear notifications
    document.getElementById('btn-clear-notifs').addEventListener('click', () => {
      this.notifications = [];
      this._updateNotifBadge();
      this._renderNotifCenter();
    });

    // Online / offline status sync
    const syncNet = () => {
      const online = navigator.onLine;
      document.getElementById('qs-wifi').classList.toggle('active', online);
      document.getElementById('qs-wifi-label').textContent = online ? 'Mạng trực tuyến' : 'Ngoại tuyến';
      const ico = online ? 'wifi' : 'wifiOff';
      const t = document.getElementById('tray-wifi-icon');
      const q = document.getElementById('qs-wifi-icon');
      t.innerHTML = ''; t.appendChild(iconEl(ico, 15));
      q.innerHTML = ''; q.appendChild(iconEl(ico, 18));
    };
    window.addEventListener('online', syncNet);
    window.addEventListener('offline', syncNet);

    // Desktop clicks & right-click menu
    const desktop = document.getElementById('desktop');
    desktop.addEventListener('click', () => {
      this.closeFlyouts();
      if (this.selectedDesktopKey) {
        this.selectedDesktopKey = null;
        this._renderDesktop();
      }
    });

    desktop.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.os-window') || e.target.closest('.desk-icon')) return;
      e.preventDefault();
      this.showContextMenu(e.clientX, e.clientY, [
        {
          label: 'Tạo thư mục trên Màn hình', icon: 'folder',
          action: async () => {
            const name = await this.prompt('Tạo thư mục', 'Nhập tên thư mục mới:', 'Thu_muc_moi');
            if (!name) return;
            try { this.vfs.mkdir(normalizePath(name, '/Desktop')); } catch (err) { this.toast(err.message, 'error'); }
          }
        },
        {
          label: 'Tạo tệp văn bản mới', icon: 'file',
          action: async () => {
            const name = await this.prompt('Tạo tệp mới', 'Nhập tên tệp:', 'ghi_chu.txt');
            if (!name) return;
            try { this.vfs.writeFile(normalizePath(name, '/Desktop'), ''); } catch (err) { this.toast(err.message, 'error'); }
          }
        },
        { divider: true },
        { label: 'Mở Terminal tại Desktop', icon: 'terminal', action: () => this.openApp('terminal', { cwd: '/Desktop' }) },
        { label: 'Quản lý tác vụ', icon: 'activity', action: () => this.openApp('taskmgr') },
        { divider: true },
        { label: 'Đổi hình nền & Giao diện', icon: 'settings', action: () => this.openApp('settings') },
        { label: 'Bật / Tắt toàn màn hình', icon: 'maximize', action: () => this.toggleFullscreen() }
      ]);
    });

    // Global click-outside closes flyouts
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.flyout') && !e.target.closest('#taskbar') && !e.target.closest('#context-menu')) {
        this.closeFlyouts();
      }
    });

    // Global keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        this.toggleFlyout('start-menu');
      } else if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        const tv = document.getElementById('task-view');
        tv.classList.toggle('hidden');
        if (!tv.classList.contains('hidden')) this._renderTaskView();
      } else if (e.key === 'Escape') {
        this.closeFlyouts();
        document.getElementById('task-view').classList.add('hidden');
      }
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.novaOS = new NovaOS();
});
