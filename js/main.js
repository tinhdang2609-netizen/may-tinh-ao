// macOS Nova 3.0 Kernel — True 1280x800 MacBook PC Display, Virtual Trackpad & Cursor,
// Draggable Desktop Icons, Linux x86 VM, Python 3.12, Keynote, Mac App Store, Launchpad, Spotlight

import { VirtualFS, normalizePath } from './vfs.js';
import { WindowManager } from './wm.js';
import { StageScaler, VirtualTrackpad } from './trackpad.js';
import {
  h, iconEl, appIconEl, getExt, isImageFile, playTone, sha256Hex,
  formatTime, formatBytes, evalMath, WALLPAPERS
} from './utils.js';
import { APP_CATALOG, openExplorer, openTerminal, openEditor, openBrowser } from './apps-core.js';
import { openWord, openSheet, openCalendarApp, openToolbox } from './apps-office.js';
import { openMusic, openCamera, openWeather, openArcade, fetchLiveWeather, weatherCodeText } from './apps-media.js';
import { openCalculator, openPaint, openNotes, openTaskManager, openViewer, openSettings } from './apps-tools.js';
import { openLinuxVM, openKeynote, openAppStore, openPomodoro, openKanban, openTyping, openDiff } from './apps-pro.js';
import {
  openSkillHub, openLiveWebApp, routeSkillQuery,
  SKILLS_AGENTS_CATALOG, LIVE_WEB_APPS, PINNED_SKILLS_KEY,
  getPinnedSkills, togglePinnedSkill, activateSkill
} from './skills-hub.js';

const SETTINGS_KEY = 'novaos_settings_v3';
const STICKY_KEY = 'novaos_sticky_v1';
const ICON_POS_KEY = 'novaos_icon_pos_v1';
const INSTALLED_KEY = 'novaos_installed_v1';

const DEFAULT_SETTINGS = {
  theme: 'dark',
  accent: 'sky',
  layout: 'macos',
  pcMode: 'pc', // 'pc' (true 1280x800 MacBook display) | 'native'
  wallpaper: 'sequoia',
  customWallpaper: '',
  showWidgets: true,
  username: 'Người dùng',
  hostname: 'macbook-nova',
  brightness: 100,
  volume: 65,
  soundEnabled: true,
  autoMaxMobile: true,
  pinHash: ''
};

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return fallback;
}

class NovaOS {
  constructor() {
    this.bootTime = Date.now();
    this.settings = { ...DEFAULT_SETTINGS, ...loadJSON(SETTINGS_KEY, {}) };
    this.iconPositions = loadJSON(ICON_POS_KEY, {});
    this.installedStoreApps = loadJSON(INSTALLED_KEY, []);
    this.vfs = new VirtualFS();
    this.fileClipboard = null;
    this.notifications = [];
    this.calViewDate = new Date();
    this.selectedDesktopKey = null;
    this.startCategory = 'Tất cả';

    // Initialize 1280x800 MacBook PC Display Scaler & Virtual Trackpad
    this.scaler = new StageScaler(
      document.getElementById('pc-stage'),
      document.getElementById('pc-viewport')
    );
    this.scaler.setMode(this.settings.pcMode || 'pc');

    this.trackpad = new VirtualTrackpad({
      scaler: this.scaler,
      cursorEl: document.getElementById('mac-cursor'),
      panelEl: document.getElementById('virtual-trackpad'),
      padEl: document.getElementById('vt-pad'),
      btnLeft: document.getElementById('vt-left'),
      btnRight: document.getElementById('vt-right'),
      btnDrag: document.getElementById('vt-drag'),
      btnScrollUp: document.getElementById('vt-up'),
      btnScrollDown: document.getElementById('vt-down'),
      btnClose: document.getElementById('vt-close')
    });

    this.wm = new WindowManager(
      document.getElementById('windows-layer'),
      document.getElementById('snap-preview'),
      () => this.settings,
      this.scaler
    );

    this.appOpeners = {
      explorer: (opts) => openExplorer(this, opts),
      browser: (opts) => openBrowser(this, opts),
      word: (opts) => openWord(this, opts),
      sheet: (opts) => openSheet(this, opts),
      keynote: (opts) => openKeynote(this, opts),
      editor: (opts) => openEditor(this, opts),
      terminal: (opts) => openTerminal(this, opts),
      linuxvm: (opts) => openLinuxVM(this, opts),
      skillhub: (opts) => openSkillHub(this, opts),
      appstore: (opts) => openAppStore(this, opts),
      music: (opts) => openMusic(this, opts),
      paint: (opts) => openPaint(this, opts),
      camera: (opts) => openCamera(this, opts),
      viewer: (opts) => openViewer(this, opts),
      notes: (opts) => openNotes(this, opts),
      calendar: (opts) => openCalendarApp(this, opts),
      weather: (opts) => openWeather(this, opts),
      calculator: (opts) => openCalculator(this, opts),
      tools: (opts) => openToolbox(this, opts),
      arcade: (opts) => openArcade(this, opts),
      taskmgr: (opts) => openTaskManager(this, opts),
      settings: (opts) => openSettings(this, opts),
      // Installable Mac App Store apps
      pomodoro: (opts) => openPomodoro(this, opts),
      kanban: (opts) => openKanban(this, opts),
      typing: (opts) => openTyping(this, opts),
      diff: (opts) => openDiff(this, opts)
    };

    this._initStaticIcons();
    this._applySettings();
    this._bindChrome();
    this._initWidgets();
    this._renderDesktop();
    this._renderStartMenu('');
    this._renderLaunchpad('');
    this._renderTaskbar();
    this._startClocks();
    this._runBootSplash();

    this.scaler.subscribe(() => {
      this._syncPcBar();
      this.wm._clampAll();
      this._renderDesktop();
    });
    this.vfs.subscribe(() => {
      this._renderDesktop();
      this._updateSysWidget();
    });
    this.wm.subscribe(() => {
      this._renderTaskbar();
      this._updateSysWidget();
      this._syncActiveAppMenu();
      if (!document.getElementById('task-view').classList.contains('hidden')) this._renderTaskView();
    });
  }

  _runBootSplash() {
    const splash = document.getElementById('boot-splash');
    const bar = document.getElementById('boot-bar-fill');
    if (!splash || !bar) return;
    requestAnimationFrame(() => { bar.style.width = '100%'; });
    setTimeout(() => {
      splash.classList.add('fade-out');
      setTimeout(() => splash.remove(), 340);
      this.toast('macOS Nova 3.0 sẵn sàng — chạm "Chuột Trackpad" bên dưới nếu muốn di chuột như MacBook!');
    }, 900);
  }

  getSettings() { return this.settings; }

  updateSettings(patch) {
    const prevLayout = this.settings.layout;
    this.settings = { ...this.settings, ...patch };
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch { /* ignore */ }
    this._applySettings();
    if (patch.layout && patch.layout !== prevLayout) {
      this._renderTaskbar();
      this._renderDesktop();
    }
  }

  setPcDisplayMode(mode) {
    this.settings.pcMode = mode === 'native' ? 'native' : 'pc';
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch { /* ignore */ }
    this.scaler.setMode(this.settings.pcMode);
    this._syncPcBar();
    this.toast(this.settings.pcMode === 'pc' ? 'Chế độ màn hình MacBook PC (1280px)' : 'Chế độ tự động theo màn hình thiết bị');
  }

  _syncPcBar() {
    const btnMode = document.getElementById('pc-btn-mode');
    const btnZoom = document.getElementById('pc-btn-zoom');
    const btnTp = document.getElementById('pc-btn-trackpad');
    if (btnMode) {
      btnMode.classList.toggle('active', this.scaler.mode === 'pc');
      btnMode.textContent = this.scaler.mode === 'pc' ? 'PC 1280px' : 'Tự động';
    }
    if (btnZoom) {
      btnZoom.classList.toggle('active', this.scaler.zoom > 1.05);
      btnZoom.textContent = this.scaler.zoom > 1.05 ? 'Thu 100%' : 'Phóng to';
    }
    if (btnTp) btnTp.classList.toggle('active', this.trackpad.visible);
  }

  getVisibleCatalog() {
    return APP_CATALOG.filter((a) => !a.storeOnly || this.installedStoreApps.includes(a.id));
  }

  getInstalledStoreApps() { return [...this.installedStoreApps]; }

  installStoreApp(id) {
    if (!this.installedStoreApps.includes(id)) {
      this.installedStoreApps.push(id);
      try { localStorage.setItem(INSTALLED_KEY, JSON.stringify(this.installedStoreApps)); } catch { /* ignore */ }
      this._renderLaunchpad('');
      this._renderStartMenu('');
      this.toast('Đã cài đặt ứng dụng mới vào Launchpad!');
    }
  }

  uninstallStoreApp(id) {
    this.installedStoreApps = this.installedStoreApps.filter((x) => x !== id);
    try { localStorage.setItem(INSTALLED_KEY, JSON.stringify(this.installedStoreApps)); } catch { /* ignore */ }
    const win = this.wm.findByApp(id);
    if (win) this.wm.close(win.pid);
    this._renderLaunchpad('');
    this._renderStartMenu('');
    this.toast('Đã gỡ cài đặt ứng dụng.');
  }

  setCustomWallpaper(dataUrl) { this.updateSettings({ customWallpaper: dataUrl }); }

  _applySettings() {
    const cfg = this.settings;
    const isMac = cfg.layout !== 'win11';
    document.documentElement.dataset.theme = cfg.theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.accent = cfg.accent || 'sky';
    document.documentElement.dataset.layout = isMac ? 'macos' : 'win11';

    const wpEl = document.getElementById('desktop-wallpaper');
    const lockBg = document.getElementById('lock-bg');
    const bgVal = cfg.customWallpaper
      ? `url("${cfg.customWallpaper}")`
      : (WALLPAPERS.find((w) => w.id === cfg.wallpaper) || WALLPAPERS[0]).bg;
    wpEl.style.backgroundImage = bgVal;
    lockBg.style.backgroundImage = bgVal;

    document.getElementById('desktop-widgets').classList.toggle('hidden', cfg.showWidgets === false);
    document.getElementById('qs-widgets').classList.toggle('active', cfg.showWidgets !== false);
    document.getElementById('qs-layout').classList.toggle('active', isMac);
    document.getElementById('qs-layout-label').textContent = isMac ? 'Kiểu macOS' : 'Kiểu Windows 11';

    const bright = Math.max(35, Math.min(100, Number(cfg.brightness) || 100));
    document.getElementById('brightness-overlay').style.opacity = String((((100 - bright) / 100) * 0.72).toFixed(2));
    document.getElementById('qs-brightness').value = String(bright);
    document.getElementById('qs-bright-val').textContent = `${bright}%`;

    const vol = Math.max(0, Math.min(100, Number(cfg.volume) ?? 65));
    document.getElementById('qs-volume').value = String(vol);
    document.getElementById('qs-vol-val').textContent = `${vol}%`;

    const uname = cfg.username || 'Người dùng';
    const initial = uname.trim().charAt(0).toUpperCase() || 'N';
    document.getElementById('start-user-name').textContent = uname;
    document.getElementById('start-host-name').textContent = cfg.hostname || 'macbook-nova';
    document.getElementById('start-user-avatar').textContent = initial;
    document.getElementById('lock-username').textContent = uname;
    document.getElementById('lock-avatar').textContent = initial;

    document.getElementById('qs-theme').classList.toggle('active', cfg.theme === 'dark');
    document.getElementById('qs-theme-label').textContent = cfg.theme === 'dark' ? 'Giao diện tối' : 'Giao diện sáng';
    document.getElementById('qs-sound').classList.toggle('active', cfg.soundEnabled !== false && vol > 0);
    const volIconSlot = document.getElementById('tray-vol-icon');
    volIconSlot.innerHTML = '';
    volIconSlot.appendChild(iconEl(cfg.soundEnabled !== false && vol > 0 ? 'volume' : 'volumeMute', 15));

    this._syncPcBar();
    setTimeout(() => this.wm._clampAll(), 30);
  }

  _initStaticIcons() {
    const put = (id, name, size = 18) => {
      const el = document.getElementById(id);
      if (el) { el.innerHTML = ''; el.appendChild(iconEl(name, size)); }
    };
    put('boot-emblem', 'macMark', 64);
    put('power-logo', 'macMark', 48);
    put('about-mac-emblem', 'macMark', 44);
    put('mb-apple', 'macMark', 16);
    put('mb-skills-icon', 'sparkles', 13);
    put('mb-battery-icon', 'battery', 16);
    put('mb-wifi-icon', navigator.onLine ? 'wifi' : 'wifiOff', 14);
    put('mb-spotlight', 'search', 14);
    put('mb-quick', 'controlCenter', 15);
    put('pc-ico-skills', 'sparkles', 13);
    put('pc-ico-cursor', 'cursor', 14);
    put('btn-start', 'grid', 20);
    put('btn-search-tb', 'search', 18);
    put('btn-task-view', 'layers', 18);
    put('start-search-icon', 'search', 16);
    put('lp-search-icon', 'search', 17);
    put('spotlight-icon', 'search', 18);
    put('sl-icon', 'sparkles', 18);
    put('btn-start-lock', 'lock', 16);
    put('btn-start-restart', 'refresh', 16);
    put('btn-start-shutdown', 'power', 16);
    put('tray-wifi-icon', navigator.onLine ? 'wifi' : 'wifiOff', 15);
    put('tray-vol-icon', 'volume', 15);
    put('tray-bell-icon', 'bell', 15);
    put('qs-wifi-icon', navigator.onLine ? 'wifi' : 'wifiOff', 18);
    put('qs-theme-icon', 'moon', 18);
    put('qs-layout-icon', 'layout', 18);
    put('qs-widgets-icon', 'widget', 18);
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
    document.getElementById('launchpad').classList.add('hidden');
    playTone('click', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
    return opener(opts);
  }

  openPath(path, preferredApp = null) {
    const norm = normalizePath(path);
    const st = this.vfs.stat(norm);
    if (!st) { this.toast(`Không tìm thấy ${norm}`, 'error'); return; }
    if (st.type === 'dir') { this.openApp('explorer', { path: norm }); return; }
    if (preferredApp) { this.openApp(preferredApp, { path: norm }); return; }
    const ext = getExt(st.name);
    if (st.name.endsWith('.keynote.json')) this.openApp('keynote', { path: norm });
    else if (ext === 'ndoc') this.openApp('word', { path: norm });
    else if (ext === 'csv') this.openApp('sheet', { path: norm });
    else if (isImageFile(st.name)) this.openApp('viewer', { path: norm });
    else this.openApp('editor', { path: norm });
  }

  _syncActiveAppMenu() {
    const win = this.wm.getByPid(this.wm.activePid);
    const app = win ? APP_CATALOG.find((a) => a.id === win.appId) : null;
    document.getElementById('mb-active-app').textContent = app ? app.name : 'Finder';
  }

  openLaunchpad() {
    this.closeFlyouts();
    const lp = document.getElementById('launchpad');
    const inp = document.getElementById('lp-search');
    const wasHidden = lp.classList.contains('hidden');
    lp.classList.toggle('hidden');
    if (wasHidden) {
      inp.value = '';
      this._renderLaunchpad('');
      setTimeout(() => inp.focus(), 30);
    }
  }

  _renderLaunchpad(query) {
    const q = String(query || '').trim().toLowerCase();
    const grid = document.getElementById('lp-grid');
    grid.innerHTML = '';
    const list = this.getVisibleCatalog().filter((a) => !q || a.name.toLowerCase().includes(q) || a.id.includes(q) || a.category.toLowerCase().includes(q));
    for (const app of list) {
      grid.appendChild(h('button', {
        type: 'button', class: 'lp-tile',
        onClick: () => this.openApp(app.id)
      }, appIconEl(app.id, 60), h('span', { class: 'lp-name' }, app.name)));
    }
  }

  openAboutMac() {
    this.closeFlyouts();
    const st = this.vfs.getUsageStats();
    const sz = this.scaler.getSize();
    const specs = document.getElementById('about-mac-specs');
    specs.innerHTML = '';
    const rows = [
      ['Chip', 'Nova Silicon M4 + v86 x86 VM'],
      ['Bộ nhớ', '16 GB Unified RAM'],
      ['macOS', 'macOS Nova 3.0 Sequoia'],
      ['Màn hình', `${sz.w} × ${sz.h} Retina`],
      ['Runtime', 'Linux x86 + Python 3.12 + JS'],
      ['Ổ đĩa SSD ảo', `${formatBytes(st.totalBytes)} (${st.files} tệp)`]
    ];
    for (const [k, v] of rows) specs.appendChild(h('div', { class: 'about-row' }, h('span', null, k), h('strong', null, v)));
    document.getElementById('about-mac-backdrop').classList.remove('hidden');
  }

  _initWidgets() {
    const sticky = document.getElementById('w-sticky-text');
    try { sticky.value = localStorage.getItem(STICKY_KEY) || ''; } catch { /* ignore */ }
    sticky.addEventListener('input', () => {
      try { localStorage.setItem(STICKY_KEY, sticky.value); } catch { /* ignore */ }
    });
    document.getElementById('widget-weather-card').addEventListener('click', () => this.openApp('weather'));
    document.getElementById('widget-sys-card').addEventListener('click', () => this.openApp('taskmgr'));
    document.getElementById('w-skills-manage').addEventListener('click', () => this.openSkillLauncher());
    this._renderPinnedSkillsWidget();

    fetchLiveWeather(21.0285, 105.8542).then((data) => {
      const cur = data?.current;
      if (!cur) return;
      document.getElementById('w-weather-temp').textContent = `${Math.round(cur.temperature_2m)}°C`;
      document.getElementById('w-weather-desc').textContent = `${weatherCodeText(cur.weather_code)} • Ẩm ${cur.relative_humidity_2m}%`;
    }).catch(() => {
      document.getElementById('w-weather-desc').textContent = 'Chạm để mở Thời tiết';
    });

    this._updateSysWidget();
    setInterval(() => this._updateSysWidget(), 3500);
  }

  onPinnedSkillsChanged() {
    this._renderPinnedSkillsWidget();
    const sl = document.getElementById('skill-launcher');
    if (sl && !sl.classList.contains('hidden')) {
      this._renderSkillLauncher(document.getElementById('sl-input').value);
    }
  }

  _renderPinnedSkillsWidget() {
    const wrap = document.getElementById('w-skills-chips');
    if (!wrap) return;
    wrap.innerHTML = '';
    const pinned = getPinnedSkills()
      .map((id) => SKILLS_AGENTS_CATALOG.find((s) => s.id === id))
      .filter(Boolean)
      .slice(0, 6);
    for (const sk of pinned) {
      const shortName = sk.name.replace(/\s*\([^)]*\)/g, '').slice(0, 20);
      wrap.appendChild(h('button', {
        type: 'button',
        class: `w-skill-chip ${sk.liveUrl ? 'is-live' : ''}`,
        title: `${sk.name} — bấm 1 chạm để ${sk.liveUrl ? 'mở Web App' : 'kích hoạt'}`,
        onClick: () => activateSkill(this, sk)
      }, sk.liveUrl ? '● ' : '⚡ ', shortName));
    }
  }

  _updateSysWidget() {
    const wins = this.wm.getAll();
    const cpu = Math.min(88, Math.max(6, Math.round(8 + wins.length * 5.5 + Math.random() * 5)));
    const st = this.vfs.getUsageStats();
    const diskPct = Math.min(100, Math.max(1, Math.round((st.totalBytes / st.quotaBytes) * 100)));
    document.getElementById('w-sys-procs').textContent = `${wins.length} ứng dụng`;
    document.getElementById('w-cpu-bar').style.width = `${cpu}%`;
    document.getElementById('w-cpu-val').textContent = `${cpu}%`;
    document.getElementById('w-disk-bar').style.width = `${diskPct}%`;
    document.getElementById('w-disk-val').textContent = `${diskPct}%`;
  }

  _saveIconPositions() {
    try { localStorage.setItem(ICON_POS_KEY, JSON.stringify(this.iconPositions)); } catch { /* ignore */ }
  }

  tidyDesktopIcons() {
    this.iconPositions = {};
    this._saveIconPositions();
    this._renderDesktop();
    this.toast('Đã sắp xếp gọn các biểu tượng màn hình.');
  }

  _renderDesktop() {
    const container = document.getElementById('desktop-icons');
    container.innerHTML = '';

    const entries = [];
    entries.push({
      key: 'hd:/',
      label: 'Macintosh HD',
      iconNode: appIconEl('explorer', 44),
      open: () => this.openApp('explorer', { path: '/' })
    });
    for (const app of this.getVisibleCatalog().filter((a) => a.desktop && a.id !== 'explorer')) {
      entries.push({
        key: `app:${app.id}`,
        label: app.name,
        iconNode: appIconEl(app.id, 44),
        open: () => this.openApp(app.id)
      });
    }

    try {
      for (const f of this.vfs.ls('/Desktop')) {
        const ext = getExt(f.name);
        let iconNode;
        if (f.type === 'dir') iconNode = appIconEl('explorer', 44);
        else if (f.name.endsWith('.keynote.json')) iconNode = appIconEl('keynote', 44);
        else if (ext === 'ndoc') iconNode = appIconEl('word', 44);
        else if (ext === 'csv') iconNode = appIconEl('sheet', 44);
        else if (isImageFile(f.name)) iconNode = appIconEl('viewer', 44);
        else iconNode = h('span', { class: 'desk-file-badge' }, iconEl('file', 26));
        entries.push({
          key: `vfs:${f.path}`,
          label: f.name,
          iconNode,
          vfsItem: f,
          open: () => this.openPath(f.path)
        });
      }
    } catch { /* ignore */ }

    const sz = this.scaler.getSize();
    const isDesktopCanvas = this.scaler.isScaledPC() || sz.w >= 740;
    const isMac = this.settings.layout !== 'win11';
    const maxRows = Math.max(4, Math.floor((sz.h - 130) / 96));

    entries.forEach((item, idx) => {
      const col = Math.floor(idx / maxRows);
      const row = idx % maxRows;
      const defaultX = isMac ? (sz.w - 108 - col * 98) : (18 + col * 98);
      const defaultY = 16 + row * 94;
      const saved = this.iconPositions[item.key];
      const posX = saved ? Math.max(8, Math.min(sz.w - 94, saved.x)) : defaultX;
      const posY = saved ? Math.max(8, Math.min(sz.h - 160, saved.y)) : defaultY;

      let dragged = false;
      const btn = h('button', {
        type: 'button',
        class: `desk-icon ${this.selectedDesktopKey === item.key ? 'selected' : ''} ${isDesktopCanvas ? 'free-pos' : ''}`,
        style: isDesktopCanvas ? { left: `${posX}px`, top: `${posY}px` } : null,
        onClick: (e) => {
          e.stopPropagation();
          if (dragged) { dragged = false; return; }
          this.closeFlyouts();
          // Single tap opens on touch devices when NOT using Trackpad mouse pointer
          if (e.pointerType === 'touch' && !this.trackpad.visible) {
            item.open();
            return;
          }
          this.selectedDesktopKey = item.key;
          this._renderDesktop();
        },
        onDblclick: (e) => { e.stopPropagation(); item.open(); },
        onContextmenu: (e) => {
          e.preventDefault(); e.stopPropagation();
          const menu = [{ label: 'Mở', icon: 'external', action: item.open }];
          if (item.vfsItem) {
            menu.push({
              label: 'Đổi tên', icon: 'edit',
              action: async () => {
                const next = await this.prompt('Đổi tên', `Tên mới cho "${item.vfsItem.name}":`, item.vfsItem.name);
                if (next) { try { this.vfs.rename(item.vfsItem.path, next); } catch (err) { this.toast(err.message, 'error'); } }
              }
            });
            menu.push({
              label: 'Chuyển vào Thùng rác', icon: 'trash', danger: true,
              action: () => { this.vfs.remove(item.vfsItem.path, false); this.toast(`Đã chuyển "${item.vfsItem.name}" vào Thùng rác`); }
            });
          }
          this.showContextMenu(e.clientX, e.clientY, menu);
        }
      },
        h('span', { class: 'desk-icon-visual' }, item.iconNode),
        h('span', { class: 'desk-icon-label' }, item.label)
      );

      // Free Drag-and-Drop repositioning for Desktop icons in PC canvas mode!
      if (isDesktopCanvas) {
        btn.addEventListener('pointerdown', (ev) => {
          if (ev.button !== 0 && ev.pointerType === 'mouse') return;
          const startPt = this.scaler.toStage(ev.clientX, ev.clientY);
          const origX = posX, origY = posY;
          let moved = false;

          const onMove = (e) => {
            const pt = this.scaler.toStage(e.clientX, e.clientY);
            const dx = pt.x - startPt.x, dy = pt.y - startPt.y;
            if (!moved && Math.hypot(dx, dy) < 7) return;
            moved = true;
            dragged = true;
            const nx = Math.max(8, Math.min(sz.w - 94, Math.round(origX + dx)));
            const ny = Math.max(8, Math.min(sz.h - 150, Math.round(origY + dy)));
            btn.style.left = `${nx}px`;
            btn.style.top = `${ny}px`;
            this.iconPositions[item.key] = { x: nx, y: ny };
          };
          const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            if (moved) this._saveIconPositions();
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
        });
      }

      container.appendChild(btn);
    });
  }

  _renderStartMenu(query) {
    const q = String(query || '').trim().toLowerCase();
    const catWrap = document.getElementById('start-cat-tabs');
    const grid = document.getElementById('start-apps-grid');
    const filesSec = document.getElementById('start-files-section');
    const filesList = document.getElementById('start-files-list');

    const cats = ['Tất cả', 'Văn phòng', 'Lập trình', 'Đa phương tiện', 'Tiện ích', 'Giải trí', 'Hệ thống'];
    catWrap.innerHTML = '';
    for (const c of cats) {
      catWrap.appendChild(h('button', {
        type: 'button',
        class: `start-cat-pill ${this.startCategory === c && !q ? 'active' : ''}`,
        onClick: () => { this.startCategory = c; document.getElementById('start-search').value = ''; this._renderStartMenu(''); }
      }, c));
    }

    grid.innerHTML = '';
    const matchedApps = this.getVisibleCatalog().filter((a) => {
      if (q) return a.name.toLowerCase().includes(q) || a.id.includes(q) || a.category.toLowerCase().includes(q);
      return this.startCategory === 'Tất cả' || a.category === this.startCategory;
    });
    document.getElementById('start-apps-heading').textContent = q
      ? `Ứng dụng phù hợp (${matchedApps.length})`
      : `${this.startCategory} (${matchedApps.length})`;

    for (const app of matchedApps) {
      grid.appendChild(h('button', {
        type: 'button', class: 'start-app-tile',
        onClick: () => this.openApp(app.id)
      }, appIconEl(app.id, 38), h('span', { class: 'start-app-name' }, app.name)));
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
    } else filesSec.classList.add('hidden');
  }

  openSpotlight() {
    this.closeFlyouts();
    const bd = document.getElementById('spotlight-backdrop');
    const inp = document.getElementById('spotlight-input');
    bd.classList.remove('hidden');
    inp.value = '';
    this._renderSpotlight('');
    setTimeout(() => inp.focus(), 20);
  }

  _renderSpotlight(raw) {
    const q = String(raw || '').trim();
    const resEl = document.getElementById('spotlight-results');
    resEl.innerHTML = '';

    if (q) {
      const mathExpr = q.startsWith('=') ? q.slice(1).trim() : q;
      if (/[0-9]/.test(mathExpr) && /[+\-*/^%()]/.test(mathExpr)) {
        try {
          const val = evalMath(mathExpr, true);
          resEl.appendChild(h('button', {
            type: 'button', class: 'spot-row spot-math',
            onClick: () => {
              navigator.clipboard?.writeText(String(val));
              document.getElementById('spotlight-backdrop').classList.add('hidden');
              this.toast(`Đã sao chép kết quả: ${val}`);
            }
          },
            appIconEl('calculator', 28),
            h('div', { class: 'spot-meta' }, h('strong', { class: 'mono' }, `= ${val.toLocaleString('vi-VN')}`), h('small', null, `Tính nhanh: ${mathExpr} (bấm để sao chép)`))
          ));
        } catch { /* not math */ }
      }
    }

    const ql = q.toLowerCase();
    const apps = this.getVisibleCatalog().filter((a) => !ql || a.name.toLowerCase().includes(ql) || a.id.includes(ql) || a.category.toLowerCase().includes(ql)).slice(0, 7);
    for (const app of apps) {
      resEl.appendChild(h('button', {
        type: 'button', class: 'spot-row',
        onClick: () => { document.getElementById('spotlight-backdrop').classList.add('hidden'); this.openApp(app.id); }
      }, appIconEl(app.id, 28), h('div', { class: 'spot-meta' }, h('strong', null, app.name), h('small', null, app.category))));
    }

    if (ql) {
      const skillMatches = routeSkillQuery(q).matches.slice(0, 5);
      for (const sk of skillMatches) {
        resEl.appendChild(h('button', {
          type: 'button', class: 'spot-row',
          onClick: () => {
            document.getElementById('spotlight-backdrop').classList.add('hidden');
            activateSkill(this, sk);
          }
        },
          appIconEl('skillhub', 26),
          h('div', { class: 'spot-meta' },
            h('strong', null, `${sk.name} (${sk.id})`),
            h('small', null, `${sk.liveUrl ? 'Chạm chạy Web App ngay' : 'Chạm chép lệnh kích hoạt'} • ${sk.group}`)
          )
        ));
      }

      for (const f of this.vfs.search(ql, '/').slice(0, 6)) {
        resEl.appendChild(h('button', {
          type: 'button', class: 'spot-row',
          onClick: () => { document.getElementById('spotlight-backdrop').classList.add('hidden'); this.openPath(f.path); }
        }, iconEl(f.type === 'dir' ? 'folder' : 'file', 20), h('div', { class: 'spot-meta' }, h('strong', null, f.name), h('small', null, f.path))));
      }
    }
    if (!resEl.childNodes.length) resEl.appendChild(h('div', { class: 'empty-state' }, h('p', null, 'Không tìm thấy kết quả nào khớp.')));
  }

  openSkillLauncher() {
    const bd = document.getElementById('skill-launcher');
    const wasHidden = bd.classList.contains('hidden');
    this.closeFlyouts();
    if (!wasHidden) return;
    bd.classList.remove('hidden');
    const inp = document.getElementById('sl-input');
    inp.value = '';
    this._renderSkillLauncher('');
    setTimeout(() => inp.focus(), 20);
  }

  _renderSkillLauncher(raw) {
    const q = String(raw || '').trim();
    const liveWrap = document.getElementById('sl-live-chips');
    const pinWrap = document.getElementById('sl-pinned-chips');
    const resEl = document.getElementById('sl-results');
    const pinnedIds = getPinnedSkills();
    const pinnedSet = new Set(pinnedIds);

    liveWrap.innerHTML = '';
    for (const app of LIVE_WEB_APPS) {
      liveWrap.appendChild(h('button', {
        type: 'button', class: 'sl-chip sl-chip-live',
        onClick: () => {
          document.getElementById('skill-launcher').classList.add('hidden');
          openLiveWebApp(this, app);
        }
      }, '● ', app.name.split(' (')[0]));
    }

    pinWrap.innerHTML = '';
    const pinnedItems = pinnedIds.map((id) => SKILLS_AGENTS_CATALOG.find((s) => s.id === id)).filter(Boolean);
    if (!pinnedItems.length) {
      pinWrap.appendChild(h('span', { class: 'sl-empty-hint' }, 'Chưa ghim skill nào — bấm ☆ ở danh sách dưới để ghim.'));
    } else {
      for (const sk of pinnedItems) {
        pinWrap.appendChild(h('button', {
          type: 'button', class: `sl-chip ${sk.liveUrl ? 'sl-chip-live' : ''}`,
          onClick: () => {
            document.getElementById('skill-launcher').classList.add('hidden');
            activateSkill(this, sk);
          }
        }, '★ ', sk.name.replace(/\s*\([^)]*\)/g, '')));
      }
    }

    resEl.innerHTML = '';
    const list = q ? routeSkillQuery(q).matches.slice(0, 14) : SKILLS_AGENTS_CATALOG;
    this._lastLauncherMatches = list;

    if (!list.length) {
      resEl.appendChild(h('div', { class: 'empty-state' }, h('p', null, `Không tìm thấy Skill nào khớp "${q}".`)));
      return;
    }

    for (const sk of list) {
      const isPin = pinnedSet.has(sk.id);
      const row = h('div', {
        class: 'spot-row sl-row',
        role: 'button',
        tabindex: '0',
        onClick: () => {
          document.getElementById('skill-launcher').classList.add('hidden');
          activateSkill(this, sk);
        }
      },
        h('div', { class: 'spot-meta sl-row-meta' },
          h('strong', null,
            sk.name,
            ' ',
            h('span', { class: `sh-badge ${sk.liveUrl ? 'live' : (sk.hasAgent ? 'agent' : '')}` }, sk.liveUrl ? 'Web App' : (sk.hasAgent ? 'Agent' : 'Skill'))
          ),
          h('small', null, `${sk.id} • ${sk.group}`)
        ),
        h('div', { class: 'sl-acts' },
          h('button', {
            type: 'button',
            class: 'btn btn-primary btn-sm',
            onClick: (e) => {
              e.stopPropagation();
              document.getElementById('skill-launcher').classList.add('hidden');
              activateSkill(this, sk);
            }
          }, sk.liveUrl ? 'Chạy' : 'Kích hoạt'),
          sk.localApp && sk.localApp !== 'skillhub' && !sk.liveUrl ? h('button', {
            type: 'button',
            class: 'btn btn-ghost btn-sm',
            title: 'Mở công cụ tích hợp trên Mac',
            onClick: (e) => {
              e.stopPropagation();
              document.getElementById('skill-launcher').classList.add('hidden');
              activateSkill(this, sk, { mode: 'local' });
            }
          }, 'Công cụ') : null,
          h('button', {
            type: 'button',
            class: `sl-pin-btn ${isPin ? 'pinned' : ''}`,
            title: isPin ? 'Bỏ ghim yêu thích' : 'Ghim lên đầu',
            onClick: (e) => {
              e.stopPropagation();
              const r = togglePinnedSkill(sk.id);
              this.onPinnedSkillsChanged();
              this.toast(r.pinned ? `★ Đã ghim "${sk.id}"` : `Đã bỏ ghim "${sk.id}"`);
            }
          }, isPin ? '★' : '☆')
        )
      );
      resEl.appendChild(row);
    }
  }

  _renderTaskbar() {
    const strip = document.getElementById('tb-apps');
    strip.innerHTML = '';
    const isMac = this.settings.layout !== 'win11';
    const openWins = this.wm.getAll();
    const pinnedIds = this.getVisibleCatalog().filter((a) => a.pinned).map((a) => a.id);
    const extraIds = [...new Set(openWins.map((w) => w.appId).filter((id) => !pinnedIds.includes(id)))];

    const makeAppBtn = (id) => {
      const app = APP_CATALOG.find((a) => a.id === id);
      if (!app) return null;
      const appWins = openWins.filter((w) => w.appId === id);
      const isRunning = appWins.length > 0;
      const isActive = appWins.some((w) => w.pid === this.wm.activePid && !w.minimized);
      return h('button', {
        type: 'button',
        class: `tb-app-btn ${isRunning ? 'running' : ''} ${isActive ? 'active' : ''}`,
        title: app.name,
        dataset: { tooltip: app.name },
        'aria-label': app.name,
        onClick: () => {
          this.closeFlyouts();
          if (!appWins.length) { this.openApp(id); return; }
          const top = appWins[appWins.length - 1];
          if (top.pid === this.wm.activePid && !top.minimized) this.wm.minimize(top.pid);
          else this.wm.focus(top.pid);
        }
      }, appIconEl(app.id, isMac ? 38 : 28), h('span', { class: 'tb-app-dot', 'aria-hidden': 'true' }));
    };

    if (isMac) {
      const finderBtn = makeAppBtn('explorer');
      if (finderBtn) strip.appendChild(finderBtn);
      strip.appendChild(h('button', {
        type: 'button', class: 'tb-app-btn', title: 'Launchpad (Tất cả ứng dụng)',
        dataset: { tooltip: 'Launchpad' }, 'aria-label': 'Mở Launchpad',
        onClick: () => this.openLaunchpad()
      }, appIconEl('launchpad', 38)));

      for (const id of pinnedIds.filter((x) => x !== 'explorer')) {
        const b = makeAppBtn(id);
        if (b) strip.appendChild(b);
      }
      strip.appendChild(h('span', { class: 'dock-divider', 'aria-hidden': 'true' }));
      for (const id of extraIds) {
        const b = makeAppBtn(id);
        if (b) strip.appendChild(b);
      }
      strip.appendChild(h('button', {
        type: 'button', class: 'tb-app-btn', title: 'Thùng rác',
        dataset: { tooltip: 'Thùng rác' }, 'aria-label': 'Mở Thùng rác',
        onClick: () => this.openApp('explorer', { path: '/Trash' })
      }, appIconEl('trash', 38)));
    } else {
      for (const id of [...pinnedIds, ...extraIds]) {
        const b = makeAppBtn(id);
        if (b) strip.appendChild(b);
      }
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
        onClick: () => { document.getElementById('task-view').classList.add('hidden'); this.wm.focus(w.pid); }
      },
        h('div', { class: 'tv-card-head' },
          appIconEl(w.appId, 24),
          h('strong', null, w.title),
          h('button', {
            type: 'button', class: 'icon-btn', 'aria-label': 'Đóng cửa sổ',
            onClick: (e) => { e.stopPropagation(); this.wm.close(w.pid); this._renderTaskView(); }
          }, iconEl('x', 14))
        ),
        h('div', { class: 'tv-card-meta' }, `PID ${w.pid} • ${w.minimized ? 'Thu nhỏ' : 'Đang mở'} • ${w.memMb} MB`)
      ));
    }
  }

  _renderCalendar() {
    const d = this.calViewDate;
    const year = d.getFullYear(), month = d.getMonth(), now = new Date();
    document.getElementById('cal-month-label').textContent = `Tháng ${month + 1}, ${year}`;
    const daysEl = document.getElementById('cal-days');
    daysEl.innerHTML = '';
    const firstDay = new Date(year, month, 1).getDay();
    const startOffset = firstDay === 0 ? 6 : firstDay - 1;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let i = 0; i < startOffset; i++) daysEl.appendChild(h('span', { class: 'cal-day muted' }, ''));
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
      const hr = now.getHours();
      const greet = hr < 11 ? 'Chào buổi sáng' : (hr < 14 ? 'Chào buổi trưa' : (hr < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'));

      document.getElementById('tb-time').textContent = hm;
      document.getElementById('tb-date').textContent = shortDate;
      document.getElementById('mb-clock-text').textContent = `${now.toLocaleDateString('vi-VN', { weekday: 'short', day: 'numeric', month: 'short' })}  ${hm}`;
      document.getElementById('cal-time').textContent = hms;
      document.getElementById('cal-full-date').textContent = longDate;
      document.getElementById('lock-time').textContent = hm;
      document.getElementById('lock-date').textContent = longDate;
      document.getElementById('w-clock-time').textContent = hm;
      document.getElementById('w-clock-date').textContent = longDate;
      document.getElementById('w-clock-greet').textContent = `${greet}, ${this.settings.username || 'Người dùng'}`;
    };
    tick();
    setInterval(tick, 1000);
    this._renderCalendar();

    if (navigator.getBattery) {
      navigator.getBattery().then((bat) => {
        const upd = () => {
          const pct = `${Math.round(bat.level * 100)}%`;
          document.getElementById('mb-battery-pct').textContent = pct;
          document.getElementById('qs-battery-info').textContent = `Pin thiết bị: ${pct}${bat.charging ? ' (Đang sạc)' : ''}`;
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
    for (const fid of flyouts) document.getElementById(fid).classList.add('hidden');
    document.getElementById('context-menu').classList.add('hidden');
    document.getElementById('spotlight-backdrop').classList.add('hidden');
    document.getElementById('skill-launcher').classList.add('hidden');
    document.getElementById('launchpad').classList.add('hidden');
    document.getElementById('btn-start').setAttribute('aria-expanded', String(id === 'start-menu' && wasHidden));
    if (wasHidden) {
      target.classList.remove('hidden');
      if (id === 'start-menu') {
        const s = document.getElementById('start-search');
        s.value = ''; this._renderStartMenu('');
        setTimeout(() => s.focus(), 30);
      } else if (id === 'calendar-popup') { this.calViewDate = new Date(); this._renderCalendar(); }
      else if (id === 'notif-center') this._renderNotifCenter();
    }
  }

  closeFlyouts() {
    for (const fid of ['start-menu', 'quick-settings', 'calendar-popup', 'notif-center', 'context-menu', 'spotlight-backdrop', 'skill-launcher', 'about-mac-backdrop']) {
      document.getElementById(fid).classList.add('hidden');
    }
    document.getElementById('btn-start').setAttribute('aria-expanded', 'false');
  }

  showContextMenu(clientX, clientY, items) {
    const menu = document.getElementById('context-menu');
    menu.innerHTML = '';
    for (const it of items) {
      if (it.divider) { menu.appendChild(h('div', { class: 'ctx-divider' })); continue; }
      menu.appendChild(h('button', {
        type: 'button', class: `ctx-item ${it.danger ? 'danger' : ''}`,
        onClick: () => { menu.classList.add('hidden'); it.action(); }
      }, it.icon ? iconEl(it.icon, 15) : null, h('span', null, it.label)));
    }
    menu.classList.remove('hidden');
    const pt = this.scaler.toStage(clientX, clientY);
    const sz = this.scaler.getSize();
    const px = Math.max(8, Math.min(sz.w - (menu.offsetWidth || 225) - 8, pt.x));
    const py = Math.max(8, Math.min(sz.h - (menu.offsetHeight || 220) - 68, pt.y));
    menu.style.left = `${Math.round(px)}px`;
    menu.style.top = `${Math.round(py)}px`;
  }

  openTopDropdown(btnEl, items) {
    const rect = btnEl.getBoundingClientRect();
    this.showContextMenu(rect.left, rect.bottom + 4, items);
  }

  toast(message, kind = 'info') {
    this.notifications.unshift({ id: Date.now() + Math.random(), message, kind, time: Date.now() });
    if (this.notifications.length > 30) this.notifications.pop();
    const badge = document.getElementById('notif-badge');
    badge.textContent = this.notifications.length > 9 ? '9+' : String(this.notifications.length);
    badge.classList.toggle('hidden', this.notifications.length === 0);

    if (kind === 'error') playTone('error', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
    const box = document.getElementById('toast-container');
    const item = h('div', { class: `toast toast-${kind}` }, String(message));
    box.appendChild(item);
    setTimeout(() => { item.classList.add('toast-out'); setTimeout(() => item.remove(), 220); }, 3200);
  }

  _renderNotifCenter() {
    const list = document.getElementById('notif-list');
    list.innerHTML = '';
    if (!this.notifications.length) { list.appendChild(h('div', { class: 'empty-state' }, h('p', null, 'Không có thông báo mới.'))); return; }
    for (const n of this.notifications) {
      list.appendChild(h('div', { class: `notif-item notif-${n.kind}` },
        h('div', { class: 'notif-msg' }, n.message),
        h('small', { class: 'notif-time' }, formatTime(n.time))
      ));
    }
  }

  _openDialog({ title, message, showInput = false, defaultValue = '', okText = 'Đồng ý', showCancel = true }) {
    return new Promise((resolve) => {
      const backdrop = document.getElementById('dialog-backdrop');
      const inputEl = document.getElementById('dialog-input');
      const btnOk = document.getElementById('dialog-ok');
      const btnCancel = document.getElementById('dialog-cancel');
      document.getElementById('dialog-title').textContent = title;
      document.getElementById('dialog-message').textContent = message;
      btnOk.textContent = okText;
      btnCancel.classList.toggle('hidden', !showCancel);
      inputEl.classList.toggle('hidden', !showInput);
      inputEl.value = defaultValue;
      backdrop.classList.remove('hidden');

      const cleanup = (val) => {
        backdrop.classList.add('hidden');
        btnOk.onclick = null; btnCancel.onclick = null; inputEl.onkeydown = null;
        resolve(val);
      };
      btnOk.onclick = () => cleanup(showInput ? inputEl.value.trim() : true);
      btnCancel.onclick = () => cleanup(showInput ? null : false);
      inputEl.onkeydown = (e) => { if (e.key === 'Enter') cleanup(inputEl.value.trim()); else if (e.key === 'Escape') cleanup(null); };
      setTimeout(() => (showInput ? (inputEl.focus(), inputEl.select()) : btnOk.focus()), 25);
    });
  }

  alert(title, message) { return this._openDialog({ title, message, showInput: false, okText: 'Đóng', showCancel: false }); }
  confirm(title, message) { return this._openDialog({ title, message, showInput: false, okText: 'Xác nhận', showCancel: true }); }
  prompt(title, message, defaultValue = '') { return this._openDialog({ title, message, showInput: true, defaultValue, okText: 'Lưu', showCancel: true }); }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => this.toast('Trình duyệt không hỗ trợ toàn màn hình ở ngữ cảnh này', 'error'));
    } else document.exitFullscreen?.();
  }

  lockScreen() {
    this.closeFlyouts();
    const lock = document.getElementById('lock-screen');
    const pinIn = document.getElementById('lock-pin-input');
    const hasPin = Boolean(this.settings.pinHash);
    pinIn.classList.toggle('hidden', !hasPin);
    pinIn.value = '';
    document.getElementById('lock-error').classList.add('hidden');
    lock.classList.remove('hidden');
    if (hasPin) setTimeout(() => pinIn.focus(), 40);
  }

  restartSystem() {
    this.closeFlyouts();
    const ps = document.getElementById('power-screen');
    document.getElementById('power-title').textContent = 'macOS Nova 3.0';
    document.getElementById('power-status').textContent = 'Đang khởi động lại máy Mac...';
    document.getElementById('power-spinner').classList.remove('hidden');
    document.getElementById('btn-power-on').classList.add('hidden');
    ps.classList.remove('hidden');
    this.wm.closeAll();
    setTimeout(() => {
      ps.classList.add('hidden');
      this.bootTime = Date.now();
      playTone('startup', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
      this.toast('Máy Mac đã khởi động lại thành công.');
    }, 1050);
  }

  shutdownSystem() {
    this.closeFlyouts();
    this.wm.closeAll();
    const ps = document.getElementById('power-screen');
    document.getElementById('power-title').textContent = 'Máy Mac đã tắt nguồn';
    document.getElementById('power-status').textContent = 'Mọi tệp trên ổ đĩa SSD ảo đã được lưu an toàn.';
    document.getElementById('power-spinner').classList.add('hidden');
    document.getElementById('btn-power-on').classList.remove('hidden');
    ps.classList.remove('hidden');
  }

  factoryReset() {
    this.wm.closeAll();
    this.vfs.reset();
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(STICKY_KEY);
    localStorage.removeItem(ICON_POS_KEY);
    localStorage.removeItem(INSTALLED_KEY);
    localStorage.removeItem(PINNED_SKILLS_KEY);
    this.settings = { ...DEFAULT_SETTINGS };
    this.iconPositions = {};
    this.installedStoreApps = [];
    document.getElementById('w-sticky-text').value = '';
    this.scaler.setMode('pc');
    this._applySettings();
    this._renderDesktop();
    this._renderTaskbar();
    this._renderLaunchpad('');
    this._renderPinnedSkillsWidget();
    this.toast('Đã khôi phục macOS Nova 3.0 về cài đặt gốc.');
  }

  _bindChrome() {
    // PC Hardware Helper Bar (on mobile/tablet)
    document.getElementById('pc-btn-skills').addEventListener('click', (e) => {
      e.stopPropagation();
      this.openSkillLauncher();
    });
    document.getElementById('pc-btn-trackpad').addEventListener('click', () => {
      this.trackpad.toggle();
      this._syncPcBar();
    });
    document.getElementById('pc-btn-mode').addEventListener('click', () => {
      this.setPcDisplayMode(this.scaler.mode === 'pc' ? 'native' : 'pc');
    });
    document.getElementById('pc-btn-zoom').addEventListener('click', () => {
      this.scaler.toggleZoom();
      this._syncPcBar();
    });
    document.getElementById('pc-btn-fs').addEventListener('click', () => this.toggleFullscreen());

    // macOS Top Menu Bar Dropdowns
    document.getElementById('mb-apple').addEventListener('click', (e) => {
      e.stopPropagation();
      this.openTopDropdown(e.currentTarget, [
        { label: 'Giới thiệu về máy Mac này', icon: 'info', action: () => this.openAboutMac() },
        { divider: true },
        { label: 'Cài đặt hệ thống...', icon: 'settings', action: () => this.openApp('settings') },
        { label: 'Mac App Store (Cài ứng dụng)', icon: 'store', action: () => this.openApp('appstore') },
        { label: 'Máy ảo Linux x86 (WASM)', icon: 'cpu', action: () => this.openApp('linuxvm') },
        { label: 'Launchpad (Tất cả ứng dụng)', icon: 'grid', action: () => this.openLaunchpad() },
        { label: 'Mission Control (Đa nhiệm)', icon: 'layers', action: () => { document.getElementById('task-view').classList.remove('hidden'); this._renderTaskView(); } },
        { divider: true },
        { label: 'Khóa màn hình', icon: 'lock', action: () => this.lockScreen() },
        { label: 'Khởi động lại...', icon: 'refresh', action: () => this.restartSystem() },
        { label: 'Tắt máy...', icon: 'power', danger: true, action: () => this.shutdownSystem() }
      ]);
    });

    document.getElementById('mb-menu-file').addEventListener('click', (e) => {
      e.stopPropagation();
      this.openTopDropdown(e.currentTarget, [
        { label: 'Cửa sổ Finder mới', icon: 'folder', action: () => this.openApp('explorer') },
        {
          label: 'Thư mục mới trên Desktop', icon: 'plus',
          action: async () => {
            const name = await this.prompt('Thư mục mới', 'Nhập tên thư mục:', 'Thu_muc_moi');
            if (name) { try { this.vfs.mkdir(normalizePath(name, '/Desktop')); } catch (err) { this.toast(err.message, 'error'); } }
          }
        },
        { label: 'Tài liệu Pages mới (.ndoc)', icon: 'doc', action: () => this.openApp('word', { path: '' }) },
        { label: 'Bảng tính Numbers mới (.csv)', icon: 'table', action: () => this.openApp('sheet', { path: '' }) },
        { label: 'Bài thuyết trình Keynote mới', icon: 'slide', action: () => this.openApp('keynote', { path: '' }) },
        { divider: true },
        { label: 'Đóng cửa sổ đang chọn', icon: 'x', action: () => { if (this.wm.activePid) this.wm.close(this.wm.activePid); } }
      ]);
    });

    document.getElementById('mb-menu-edit').addEventListener('click', (e) => {
      e.stopPropagation();
      this.openTopDropdown(e.currentTarget, [
        { label: 'Tìm kiếm Spotlight (Ctrl+K)', icon: 'search', action: () => this.openSpotlight() },
        { label: 'Bật / Tắt Chuột Trackpad ảo', icon: 'cursor', action: () => { this.trackpad.toggle(); this._syncPcBar(); } },
        { label: 'Mở Code Studio (Python & JS)', icon: 'fileCode', action: () => this.openApp('editor') },
        { label: 'Mở Terminal', icon: 'terminal', action: () => this.openApp('terminal') }
      ]);
    });

    document.getElementById('mb-menu-view').addEventListener('click', (e) => {
      e.stopPropagation();
      this.openTopDropdown(e.currentTarget, [
        { label: this.settings.theme === 'dark' ? 'Chuyển Giao diện sáng' : 'Chuyển Giao diện tối', icon: 'moon', action: () => this.updateSettings({ theme: this.settings.theme === 'dark' ? 'light' : 'dark' }) },
        { label: this.settings.showWidgets === false ? 'Hiện Widgets màn hình' : 'Ẩn Widgets màn hình', icon: 'widget', action: () => this.updateSettings({ showWidgets: this.settings.showWidgets === false }) },
        { label: 'Sắp xếp gọn biểu tượng Desktop', icon: 'grid', action: () => this.tidyDesktopIcons() },
        { label: 'Đổi hình nền macOS...', icon: 'image', action: () => this.openApp('settings') },
        { label: 'Bật / Tắt toàn màn hình', icon: 'maximize', action: () => this.toggleFullscreen() },
        { divider: true },
        { label: 'Đổi sang chế độ Windows 11', icon: 'layout', action: () => this.updateSettings({ layout: 'win11' }) }
      ]);
    });

    document.getElementById('mb-menu-window').addEventListener('click', (e) => {
      e.stopPropagation();
      const pid = this.wm.activePid;
      this.openTopDropdown(e.currentTarget, [
        { label: 'Thu nhỏ cửa sổ', icon: 'minus', action: () => { if (pid) this.wm.minimize(pid); } },
        { label: 'Phóng to / Khôi phục', icon: 'square', action: () => { if (pid) this.wm.toggleMaximize(pid); } },
        { label: 'Xếp nửa trái màn hình', icon: 'layout', action: () => { if (pid) this.wm.snap(pid, 'left'); } },
        { label: 'Xếp nửa phải màn hình', icon: 'layout', action: () => { if (pid) this.wm.snap(pid, 'right'); } },
        { divider: true },
        { label: 'Mission Control (Đa nhiệm)', icon: 'layers', action: () => { document.getElementById('task-view').classList.remove('hidden'); this._renderTaskView(); } },
        { label: 'Thu gọn tất cả về Desktop', icon: 'os', action: () => this.wm.minimizeAll() }
      ]);
    });

    document.getElementById('mb-skills').addEventListener('click', (e) => { e.stopPropagation(); this.openSkillLauncher(); });
    document.getElementById('mb-spotlight').addEventListener('click', (e) => { e.stopPropagation(); this.openSpotlight(); });
    document.getElementById('mb-quick').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('quick-settings'); });
    document.getElementById('mb-clock').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('calendar-popup'); });

    document.getElementById('btn-start').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('start-menu'); });
    document.getElementById('btn-search-tb').addEventListener('click', (e) => { e.stopPropagation(); this.openSpotlight(); });
    document.getElementById('btn-quick-settings').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('quick-settings'); });
    document.getElementById('btn-clock').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('calendar-popup'); });
    document.getElementById('btn-notif-center').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('notif-center'); });
    document.getElementById('btn-show-desktop').addEventListener('click', () => { this.closeFlyouts(); this.wm.minimizeAll(); });
    document.getElementById('btn-open-full-cal').addEventListener('click', () => this.openApp('calendar'));

    document.getElementById('lp-search').addEventListener('input', (e) => this._renderLaunchpad(e.target.value));
    document.getElementById('launchpad').addEventListener('click', (e) => {
      if (e.target.id === 'launchpad' || e.target.classList.contains('lp-inner') || e.target.classList.contains('lp-grid')) {
        document.getElementById('launchpad').classList.add('hidden');
      }
    });

    document.getElementById('btn-about-close').addEventListener('click', () => document.getElementById('about-mac-backdrop').classList.add('hidden'));
    document.getElementById('btn-about-settings').addEventListener('click', () => {
      document.getElementById('about-mac-backdrop').classList.add('hidden');
      this.openApp('settings');
    });
    document.getElementById('about-mac-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'about-mac-backdrop') e.target.classList.add('hidden');
    });

    document.getElementById('spotlight-input').addEventListener('input', (e) => this._renderSpotlight(e.target.value));
    document.getElementById('spotlight-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'spotlight-backdrop') e.target.classList.add('hidden');
    });

    const slInput = document.getElementById('sl-input');
    slInput.addEventListener('input', (e) => this._renderSkillLauncher(e.target.value));
    slInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && this._lastLauncherMatches?.length) {
        e.preventDefault();
        document.getElementById('skill-launcher').classList.add('hidden');
        activateSkill(this, this._lastLauncherMatches[0]);
      }
    });
    document.getElementById('sl-open-hub').addEventListener('click', () => {
      document.getElementById('skill-launcher').classList.add('hidden');
      this.openApp('skillhub', { query: slInput.value.trim() });
    });
    document.getElementById('skill-launcher').addEventListener('click', (e) => {
      if (e.target.id === 'skill-launcher') e.target.classList.add('hidden');
    });

    document.getElementById('btn-task-view').addEventListener('click', () => {
      this.closeFlyouts();
      const tv = document.getElementById('task-view');
      tv.classList.toggle('hidden');
      if (!tv.classList.contains('hidden')) this._renderTaskView();
    });
    document.getElementById('btn-close-task-view').addEventListener('click', () => document.getElementById('task-view').classList.add('hidden'));
    document.getElementById('btn-close-all-windows').addEventListener('click', () => { this.wm.closeAll(); this._renderTaskView(); });

    document.getElementById('start-search').addEventListener('input', (e) => this._renderStartMenu(e.target.value));
    document.getElementById('start-user-btn').addEventListener('click', () => this.openApp('settings'));
    document.getElementById('btn-start-lock').addEventListener('click', () => this.lockScreen());
    document.getElementById('btn-start-restart').addEventListener('click', () => this.restartSystem());
    document.getElementById('btn-start-shutdown').addEventListener('click', () => this.shutdownSystem());

    document.getElementById('btn-power-on').addEventListener('click', () => {
      document.getElementById('power-status').textContent = 'Đang khởi động macOS Nova 3.0...';
      document.getElementById('power-spinner').classList.remove('hidden');
      document.getElementById('btn-power-on').classList.add('hidden');
      setTimeout(() => {
        document.getElementById('power-screen').classList.add('hidden');
        this.bootTime = Date.now();
        playTone('startup', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
      }, 850);
    });

    document.getElementById('lock-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('lock-error');
      if (this.settings.pinHash) {
        const hash = await sha256Hex(document.getElementById('lock-pin-input').value);
        if (hash !== this.settings.pinHash) {
          errEl.textContent = 'Mật khẩu / PIN không đúng, vui lòng thử lại.';
          errEl.classList.remove('hidden');
          playTone('error', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
          return;
        }
      }
      document.getElementById('lock-screen').classList.add('hidden');
      playTone('startup', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
    });

    document.getElementById('qs-theme').addEventListener('click', () => this.updateSettings({ theme: this.settings.theme === 'dark' ? 'light' : 'dark' }));
    document.getElementById('qs-layout').addEventListener('click', () => this.updateSettings({ layout: this.settings.layout === 'win11' ? 'macos' : 'win11' }));
    document.getElementById('qs-widgets').addEventListener('click', () => this.updateSettings({ showWidgets: this.settings.showWidgets === false }));
    document.getElementById('qs-fullscreen').addEventListener('click', () => this.toggleFullscreen());
    document.getElementById('qs-sound').addEventListener('click', () => this.updateSettings({ soundEnabled: this.settings.soundEnabled === false }));
    document.getElementById('qs-brightness').addEventListener('input', (e) => this.updateSettings({ brightness: Number(e.target.value) }));
    document.getElementById('qs-volume').addEventListener('input', (e) => this.updateSettings({ volume: Number(e.target.value) }));
    document.getElementById('qs-open-settings').addEventListener('click', () => this.openApp('settings'));

    document.getElementById('cal-prev').addEventListener('click', () => { this.calViewDate.setMonth(this.calViewDate.getMonth() - 1); this._renderCalendar(); });
    document.getElementById('cal-next').addEventListener('click', () => { this.calViewDate.setMonth(this.calViewDate.getMonth() + 1); this._renderCalendar(); });
    document.getElementById('btn-clear-notifs').addEventListener('click', () => {
      this.notifications = [];
      document.getElementById('notif-badge').classList.add('hidden');
      this._renderNotifCenter();
    });

    const syncNet = () => {
      const online = navigator.onLine;
      document.getElementById('qs-wifi').classList.toggle('active', online);
      document.getElementById('qs-wifi-label').textContent = online ? 'Wi-Fi Đã kết nối' : 'Ngoại tuyến';
      const ico = online ? 'wifi' : 'wifiOff';
      for (const [id, sz] of [['tray-wifi-icon', 15], ['mb-wifi-icon', 14], ['qs-wifi-icon', 18]]) {
        const el = document.getElementById(id);
        if (el) { el.innerHTML = ''; el.appendChild(iconEl(ico, sz)); }
      }
    };
    window.addEventListener('online', syncNet);
    window.addEventListener('offline', syncNet);

    // Desktop interactions: Marquee selection, Drag-drop files, Context menu
    const desktop = document.getElementById('desktop');
    const marquee = document.getElementById('desktop-marquee');

    desktop.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.pointerType !== 'mouse') return;
      if (e.target.closest('.os-window, .desk-icon, .widget-card')) return;
      const startPt = this.scaler.toStage(e.clientX, e.clientY);
      const topOff = this.settings.layout !== 'win11' ? 28 : 0;
      const sx = startPt.x, sy = startPt.y - topOff;
      const onMove = (ev) => {
        const pt = this.scaler.toStage(ev.clientX, ev.clientY);
        const cx = pt.x, cy = pt.y - topOff;
        if (Math.hypot(cx - sx, cy - sy) < 6) return;
        marquee.classList.remove('hidden');
        marquee.style.left = `${Math.min(sx, cx)}px`;
        marquee.style.top = `${Math.min(sy, cy)}px`;
        marquee.style.width = `${Math.abs(cx - sx)}px`;
        marquee.style.height = `${Math.abs(cy - sy)}px`;
      };
      const onUp = () => {
        marquee.classList.add('hidden');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    desktop.addEventListener('dragover', (e) => { if (!e.target.closest('.os-window')) e.preventDefault(); });
    desktop.addEventListener('drop', async (e) => {
      if (e.target.closest('.os-window')) return;
      e.preventDefault();
      for (const file of Array.from(e.dataTransfer?.files || [])) {
        if (file.size > 1.8 * 1024 * 1024) { this.toast(`"${file.name}" vượt quá 1.8 MB`, 'error'); continue; }
        const isBin = file.type.startsWith('image/') || isImageFile(file.name);
        const content = await new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result); r.onerror = () => rej(new Error('Lỗi đọc tệp'));
          if (isBin) r.readAsDataURL(file); else r.readAsText(file);
        }).catch(() => null);
        if (content !== null) {
          this.vfs.writeFile(this.vfs.uniquePath('/Desktop', file.name), content, file.type || 'text/plain');
          this.toast(`Đã thả "${file.name}" lên Màn hình chính`);
        }
      }
    });

    desktop.addEventListener('click', () => {
      this.closeFlyouts();
      if (this.selectedDesktopKey) { this.selectedDesktopKey = null; this._renderDesktop(); }
    });

    desktop.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.os-window, .desk-icon, .widget-card')) return;
      e.preventDefault();
      this.showContextMenu(e.clientX, e.clientY, [
        {
          label: 'Thư mục mới', icon: 'folder',
          action: async () => {
            const name = await this.prompt('Thư mục mới', 'Nhập tên thư mục mới:', 'Thu_muc_moi');
            if (name) { try { this.vfs.mkdir(normalizePath(name, '/Desktop')); } catch (err) { this.toast(err.message, 'error'); } }
          }
        },
        { label: 'Sắp xếp gọn biểu tượng', icon: 'grid', action: () => this.tidyDesktopIcons() },
        { label: 'Lấy thông tin máy Mac này', icon: 'info', action: () => this.openAboutMac() },
        { divider: true },
        { label: 'Thay đổi Hình nền...', icon: 'image', action: () => this.openApp('settings') },
        { label: this.settings.showWidgets === false ? 'Hiện Widgets màn hình' : 'Ẩn Widgets màn hình', icon: 'widget', action: () => this.updateSettings({ showWidgets: this.settings.showWidgets === false }) },
        { label: 'Mở Launchpad (Tất cả ứng dụng)', icon: 'grid', action: () => this.openLaunchpad() },
        { divider: true },
        { label: 'Mở Terminal tại Desktop', icon: 'terminal', action: () => this.openApp('terminal', { cwd: '/Desktop' }) },
        { label: 'Mở Máy ảo Linux x86', icon: 'cpu', action: () => this.openApp('linuxvm') }
      ]);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.flyout, #taskbar, #macos-menubar, #context-menu, .spotlight-box, .about-mac-card, #virtual-trackpad, #pc-bar')) this.closeFlyouts();
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); this.openSkillLauncher(); }
      else if (e.altKey && e.key.toLowerCase() === 's') { e.preventDefault(); this.openSkillLauncher(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); this.openSpotlight(); }
      else if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        const tv = document.getElementById('task-view');
        tv.classList.toggle('hidden');
        if (!tv.classList.contains('hidden')) this._renderTaskView();
      } else if (e.key === 'Escape') {
        this.closeFlyouts();
        document.getElementById('launchpad').classList.add('hidden');
        document.getElementById('task-view').classList.add('hidden');
      }
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.novaOS = new NovaOS();
});
