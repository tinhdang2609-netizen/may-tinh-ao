// NovaOS 2.5 Kernel & Desktop Shell Orchestrator (18 Apps, Win11 + macOS Modes, Widgets, Spotlight)

import { VirtualFS, normalizePath } from './vfs.js';
import { WindowManager } from './wm.js';
import {
  h, iconEl, appIconEl, getExt, isImageFile, playTone, sha256Hex,
  formatTime, evalMath, WALLPAPERS
} from './utils.js';
import { APP_CATALOG, openExplorer, openTerminal, openEditor, openBrowser } from './apps-core.js';
import { openWord, openSheet, openCalendarApp, openToolbox } from './apps-office.js';
import { openMusic, openCamera, openWeather, openArcade, fetchLiveWeather, weatherCodeText } from './apps-media.js';
import { openCalculator, openPaint, openNotes, openTaskManager, openViewer, openSettings } from './apps-tools.js';

const SETTINGS_KEY = 'novaos_settings_v2';
const STICKY_KEY = 'novaos_sticky_v1';

const DEFAULT_SETTINGS = {
  theme: 'dark',
  accent: 'sky',
  layout: 'win11', // 'win11' | 'macos'
  wallpaper: 'bloom',
  customWallpaper: '',
  showWidgets: true,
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
    this.startCategory = 'Tất cả';

    this.wm = new WindowManager(
      document.getElementById('windows-layer'),
      document.getElementById('snap-preview'),
      () => this.settings
    );

    this.appOpeners = {
      explorer: (opts) => openExplorer(this, opts),
      browser: (opts) => openBrowser(this, opts),
      word: (opts) => openWord(this, opts),
      sheet: (opts) => openSheet(this, opts),
      editor: (opts) => openEditor(this, opts),
      terminal: (opts) => openTerminal(this, opts),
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
      settings: (opts) => openSettings(this, opts)
    };

    this._initStaticIcons();
    this._applySettings();
    this._bindChrome();
    this._initWidgets();
    this._renderDesktop();
    this._renderStartMenu('');
    this._renderTaskbar();
    this._startClocks();

    this.vfs.subscribe(() => {
      this._renderDesktop();
      this._updateSysWidget();
    });
    this.wm.subscribe(() => {
      this._renderTaskbar();
      this._updateSysWidget();
      this._syncActiveAppMenu();
      if (!document.getElementById('task-view').classList.contains('hidden')) {
        this._renderTaskView();
      }
    });

    this.toast('NovaOS 2.5 sẵn sàng — 18 ứng dụng đầy đủ, hỗ trợ Windows 11 & macOS Dock.');
  }

  getSettings() { return this.settings; }

  updateSettings(patch) {
    this.settings = { ...this.settings, ...patch };
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch { /* ignore */ }
    this._applySettings();
  }

  setCustomWallpaper(dataUrl) { this.updateSettings({ customWallpaper: dataUrl }); }

  _applySettings() {
    const cfg = this.settings;
    document.documentElement.dataset.theme = cfg.theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.accent = cfg.accent || 'sky';
    document.documentElement.dataset.layout = cfg.layout === 'macos' ? 'macos' : 'win11';

    const wpEl = document.getElementById('desktop-wallpaper');
    const lockBg = document.getElementById('lock-bg');
    let bgVal;
    if (cfg.customWallpaper) {
      bgVal = `url("${cfg.customWallpaper}")`;
    } else {
      const found = WALLPAPERS.find((w) => w.id === cfg.wallpaper) || WALLPAPERS[0];
      bgVal = found.bg;
    }
    wpEl.style.backgroundImage = bgVal;
    lockBg.style.backgroundImage = bgVal;

    // Widgets visibility
    document.getElementById('desktop-widgets').classList.toggle('hidden', cfg.showWidgets === false);
    document.getElementById('qs-widgets').classList.toggle('active', cfg.showWidgets !== false);

    // Layout quick setting sync
    const isMac = cfg.layout === 'macos';
    document.getElementById('qs-layout').classList.toggle('active', isMac);
    document.getElementById('qs-layout-label').textContent = isMac ? 'Kiểu macOS Dock' : 'Kiểu Windows 11';

    // Brightness & Volume
    const bright = Math.max(35, Math.min(100, Number(cfg.brightness) || 100));
    document.getElementById('brightness-overlay').style.opacity = String((((100 - bright) / 100) * 0.72).toFixed(2));
    document.getElementById('qs-brightness').value = String(bright);
    document.getElementById('qs-bright-val').textContent = `${bright}%`;

    const vol = Math.max(0, Math.min(100, Number(cfg.volume) ?? 65));
    document.getElementById('qs-volume').value = String(vol);
    document.getElementById('qs-vol-val').textContent = `${vol}%`;

    // User profile
    const uname = cfg.username || 'Người dùng';
    const initial = uname.trim().charAt(0).toUpperCase() || 'N';
    document.getElementById('start-user-name').textContent = uname;
    document.getElementById('start-host-name').textContent = cfg.hostname || 'novaos-pc';
    document.getElementById('start-user-avatar').textContent = initial;
    document.getElementById('lock-username').textContent = uname;
    document.getElementById('lock-avatar').textContent = initial;

    // Theme & Sound tiles
    document.getElementById('qs-theme').classList.toggle('active', cfg.theme === 'dark');
    document.getElementById('qs-theme-label').textContent = cfg.theme === 'dark' ? 'Giao diện tối' : 'Giao diện sáng';
    document.getElementById('qs-sound').classList.toggle('active', cfg.soundEnabled !== false && vol > 0);
    const volIconSlot = document.getElementById('tray-vol-icon');
    volIconSlot.innerHTML = '';
    volIconSlot.appendChild(iconEl(cfg.soundEnabled !== false && vol > 0 ? 'volume' : 'volumeMute', 15));

    // Re-clamp windows after top-bar height change
    setTimeout(() => this.wm._clampAll(), 30);
  }

  _initStaticIcons() {
    const put = (id, name, size = 18) => {
      const el = document.getElementById(id);
      if (el) { el.innerHTML = ''; el.appendChild(iconEl(name, size)); }
    };
    put('power-logo', 'os', 44);
    put('btn-start', 'grid', 20);
    put('btn-search-tb', 'search', 18);
    put('btn-task-view', 'layers', 18);
    put('start-search-icon', 'search', 16);
    put('spotlight-icon', 'search', 18);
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
    put('mb-spotlight', 'search', 14);
    put('mb-quick', 'settings', 14);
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
    if (!st) { this.toast(`Không tìm thấy ${norm}`, 'error'); return; }
    if (st.type === 'dir') { this.openApp('explorer', { path: norm }); return; }
    if (preferredApp) { this.openApp(preferredApp, { path: norm }); return; }
    const ext = getExt(st.name);
    if (ext === 'ndoc') this.openApp('word', { path: norm });
    else if (ext === 'csv') this.openApp('sheet', { path: norm });
    else if (isImageFile(st.name)) this.openApp('viewer', { path: norm });
    else this.openApp('editor', { path: norm });
  }

  _syncActiveAppMenu() {
    const win = this.wm.getByPid(this.wm.activePid);
    document.getElementById('mb-active-app').textContent = win ? win.title.split(' — ')[0] : 'Màn hình chính';
  }

  _initWidgets() {
    const sticky = document.getElementById('w-sticky-text');
    try { sticky.value = localStorage.getItem(STICKY_KEY) || ''; } catch { /* ignore */ }
    sticky.addEventListener('input', () => {
      try { localStorage.setItem(STICKY_KEY, sticky.value); } catch { /* ignore */ }
    });
    document.getElementById('widget-weather-card').addEventListener('click', () => this.openApp('weather'));
    document.getElementById('widget-sys-card').addEventListener('click', () => this.openApp('taskmgr'));

    // Fetch live Hanoi weather for widget gracefully
    fetchLiveWeather(21.0285, 105.8542).then((data) => {
      const cur = data?.current;
      if (!cur) return;
      document.getElementById('w-weather-temp').textContent = `${Math.round(cur.temperature_2m)}°C`;
      document.getElementById('w-weather-desc').textContent = `${weatherCodeText(cur.weather_code)} • Ẩm ${cur.relative_humidity_2m}%`;
    }).catch(() => {
      document.getElementById('w-weather-desc').textContent = 'Chạm để mở Thời tiết & Giờ';
    });

    this._updateSysWidget();
    setInterval(() => this._updateSysWidget(), 3500);
  }

  _updateSysWidget() {
    const wins = this.wm.getAll();
    const cpu = Math.min(88, Math.max(7, Math.round(9 + wins.length * 6 + Math.random() * 5)));
    const st = this.vfs.getUsageStats();
    const diskPct = Math.min(100, Math.max(1, Math.round((st.totalBytes / st.quotaBytes) * 100)));
    document.getElementById('w-sys-procs').textContent = `${wins.length} ứng dụng`;
    document.getElementById('w-cpu-bar').style.width = `${cpu}%`;
    document.getElementById('w-cpu-val').textContent = `${cpu}%`;
    document.getElementById('w-disk-bar').style.width = `${diskPct}%`;
    document.getElementById('w-disk-val').textContent = `${diskPct}%`;
  }

  _renderDesktop() {
    const container = document.getElementById('desktop-icons');
    container.innerHTML = '';

    const entries = [];
    for (const app of APP_CATALOG.filter((a) => a.desktop)) {
      entries.push({
        key: `app:${app.id}`,
        label: app.name,
        iconNode: appIconEl(app.id, 42),
        open: () => this.openApp(app.id)
      });
    }
    entries.push({
      key: 'folder:/Trash',
      label: 'Thùng rác',
      iconNode: appIconEl('trash', 42),
      open: () => this.openApp('explorer', { path: '/Trash' })
    });

    try {
      for (const f of this.vfs.ls('/Desktop')) {
        const ext = getExt(f.name);
        let iconNode;
        if (f.type === 'dir') iconNode = appIconEl('explorer', 42);
        else if (ext === 'ndoc') iconNode = appIconEl('word', 42);
        else if (ext === 'csv') iconNode = appIconEl('sheet', 42);
        else if (isImageFile(f.name)) iconNode = appIconEl('viewer', 42);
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

    for (const item of entries) {
      container.appendChild(h('button', {
        type: 'button',
        class: `desk-icon ${this.selectedDesktopKey === item.key ? 'selected' : ''}`,
        onClick: (e) => {
          e.stopPropagation();
          this.closeFlyouts();
          if (e.pointerType === 'touch' || window.matchMedia('(pointer: coarse)').matches) {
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
        h('span', { class: 'desk-icon-visual' }, item.iconNode),
        h('span', { class: 'desk-icon-label' }, item.label)
      ));
    }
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
    const matchedApps = APP_CATALOG.filter((a) => {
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
      },
        appIconEl(app.id, 38),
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

    // Inline live math evaluation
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
    const apps = APP_CATALOG.filter((a) => !ql || a.name.toLowerCase().includes(ql) || a.id.includes(ql) || a.category.toLowerCase().includes(ql)).slice(0, 7);
    for (const app of apps) {
      resEl.appendChild(h('button', {
        type: 'button', class: 'spot-row',
        onClick: () => {
          document.getElementById('spotlight-backdrop').classList.add('hidden');
          this.openApp(app.id);
        }
      },
        appIconEl(app.id, 28),
        h('div', { class: 'spot-meta' }, h('strong', null, app.name), h('small', null, app.category))
      ));
    }

    if (ql) {
      const files = this.vfs.search(ql, '/').slice(0, 6);
      for (const f of files) {
        resEl.appendChild(h('button', {
          type: 'button', class: 'spot-row',
          onClick: () => {
            document.getElementById('spotlight-backdrop').classList.add('hidden');
            this.openPath(f.path);
          }
        },
          iconEl(f.type === 'dir' ? 'folder' : 'file', 20),
          h('div', { class: 'spot-meta' }, h('strong', null, f.name), h('small', null, f.path))
        ));
      }
    }

    if (!resEl.childNodes.length) {
      resEl.appendChild(h('div', { class: 'empty-state' }, h('p', null, 'Không tìm thấy ứng dụng hay tệp nào khớp.')));
    }
  }

  _renderTaskbar() {
    const strip = document.getElementById('tb-apps');
    strip.innerHTML = '';
    const openWins = this.wm.getAll();
    const pinnedIds = APP_CATALOG.filter((a) => a.pinned).map((a) => a.id);
    const extraIds = [...new Set(openWins.map((w) => w.appId).filter((id) => !pinnedIds.includes(id)))];
    const displayIds = [...pinnedIds, ...extraIds];

    for (const id of displayIds) {
      const app = APP_CATALOG.find((a) => a.id === id);
      if (!app) continue;
      const appWins = openWins.filter((w) => w.appId === id);
      const isRunning = appWins.length > 0;
      const isActive = appWins.some((w) => w.pid === this.wm.activePid && !w.minimized);

      strip.appendChild(h('button', {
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
      },
        appIconEl(app.id, 28),
        h('span', { class: 'tb-app-dot', 'aria-hidden': 'true' })
      ));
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
          appIconEl(w.appId, 22),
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
      document.getElementById('mb-clock-text').textContent = `${now.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' })} ${hm}`;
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
          document.getElementById('qs-battery-info').textContent = `Pin thiết bị: ${Math.round(bat.level * 100)}%${bat.charging ? ' (Đang sạc)' : ''}`;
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
    document.getElementById('btn-start').setAttribute('aria-expanded', String(id === 'start-menu' && wasHidden));
    if (wasHidden) {
      target.classList.remove('hidden');
      if (id === 'start-menu') {
        const s = document.getElementById('start-search');
        s.value = ''; this._renderStartMenu('');
        setTimeout(() => s.focus(), 30);
      } else if (id === 'calendar-popup') {
        this.calViewDate = new Date(); this._renderCalendar();
      } else if (id === 'notif-center') {
        this._renderNotifCenter();
      }
    }
  }

  closeFlyouts() {
    for (const fid of ['start-menu', 'quick-settings', 'calendar-popup', 'notif-center', 'context-menu', 'spotlight-backdrop']) {
      document.getElementById(fid).classList.add('hidden');
    }
    document.getElementById('btn-start').setAttribute('aria-expanded', 'false');
  }

  showContextMenu(x, y, items) {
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
    const px = Math.max(8, Math.min(window.innerWidth - (menu.offsetWidth || 210) - 8, x));
    const py = Math.max(8, Math.min(window.innerHeight - (menu.offsetHeight || 220) - 62, y));
    menu.style.left = `${px}px`;
    menu.style.top = `${py}px`;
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
    document.getElementById('power-title').textContent = 'NovaOS 2.5';
    document.getElementById('power-status').textContent = 'Đang khởi động lại hệ điều hành...';
    document.getElementById('power-spinner').classList.remove('hidden');
    document.getElementById('btn-power-on').classList.add('hidden');
    ps.classList.remove('hidden');
    this.wm.closeAll();
    setTimeout(() => {
      ps.classList.add('hidden');
      this.bootTime = Date.now();
      playTone('startup', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
      this.toast('Hệ thống đã khởi động lại.');
    }, 1050);
  }

  shutdownSystem() {
    this.closeFlyouts();
    this.wm.closeAll();
    const ps = document.getElementById('power-screen');
    document.getElementById('power-title').textContent = 'Máy tính đã tắt';
    document.getElementById('power-status').textContent = 'Mọi tệp trên ổ đĩa ảo đã được lưu an toàn.';
    document.getElementById('power-spinner').classList.add('hidden');
    document.getElementById('btn-power-on').classList.remove('hidden');
    ps.classList.remove('hidden');
  }

  factoryReset() {
    this.wm.closeAll();
    this.vfs.reset();
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(STICKY_KEY);
    this.settings = { ...DEFAULT_SETTINGS };
    document.getElementById('w-sticky-text').value = '';
    this._applySettings();
    this._renderDesktop();
    this.toast('Đã đặt lại NovaOS về cài đặt mặc định.');
  }

  _bindChrome() {
    // Taskbar & macOS Menu Bar
    document.getElementById('btn-start').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('start-menu'); });
    document.getElementById('mb-start').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('start-menu'); });
    document.getElementById('btn-search-tb').addEventListener('click', (e) => { e.stopPropagation(); this.openSpotlight(); });
    document.getElementById('mb-spotlight').addEventListener('click', (e) => { e.stopPropagation(); this.openSpotlight(); });
    document.getElementById('btn-quick-settings').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('quick-settings'); });
    document.getElementById('mb-quick').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('quick-settings'); });
    document.getElementById('btn-clock').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('calendar-popup'); });
    document.getElementById('mb-clock').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('calendar-popup'); });
    document.getElementById('btn-notif-center').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('notif-center'); });
    document.getElementById('btn-show-desktop').addEventListener('click', () => { this.closeFlyouts(); this.wm.minimizeAll(); });
    document.getElementById('mb-new-explorer').addEventListener('click', () => this.openApp('explorer'));
    document.getElementById('mb-new-terminal').addEventListener('click', () => this.openApp('terminal'));
    document.getElementById('mb-switch-layout').addEventListener('click', () => this.updateSettings({ layout: 'win11' }));
    document.getElementById('btn-open-full-cal').addEventListener('click', () => this.openApp('calendar'));

    // Spotlight search
    document.getElementById('spotlight-input').addEventListener('input', (e) => this._renderSpotlight(e.target.value));
    document.getElementById('spotlight-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'spotlight-backdrop') e.target.classList.add('hidden');
    });

    // Task View
    document.getElementById('btn-task-view').addEventListener('click', () => {
      this.closeFlyouts();
      const tv = document.getElementById('task-view');
      tv.classList.toggle('hidden');
      if (!tv.classList.contains('hidden')) this._renderTaskView();
    });
    document.getElementById('btn-close-task-view').addEventListener('click', () => document.getElementById('task-view').classList.add('hidden'));
    document.getElementById('btn-close-all-windows').addEventListener('click', () => { this.wm.closeAll(); this._renderTaskView(); });

    // Start Menu & Power
    document.getElementById('start-search').addEventListener('input', (e) => this._renderStartMenu(e.target.value));
    document.getElementById('start-user-btn').addEventListener('click', () => this.openApp('settings'));
    document.getElementById('btn-start-lock').addEventListener('click', () => this.lockScreen());
    document.getElementById('btn-start-restart').addEventListener('click', () => this.restartSystem());
    document.getElementById('btn-start-shutdown').addEventListener('click', () => this.shutdownSystem());

    document.getElementById('btn-power-on').addEventListener('click', () => {
      document.getElementById('power-status').textContent = 'Đang khởi động NovaOS 2.5...';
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
          errEl.textContent = 'Mã PIN không đúng, vui lòng thử lại.';
          errEl.classList.remove('hidden');
          playTone('error', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
          return;
        }
      }
      document.getElementById('lock-screen').classList.add('hidden');
      playTone('startup', (this.settings.volume ?? 65) / 100, this.settings.soundEnabled !== false);
    });

    // Quick Settings
    document.getElementById('qs-theme').addEventListener('click', () => this.updateSettings({ theme: this.settings.theme === 'dark' ? 'light' : 'dark' }));
    document.getElementById('qs-layout').addEventListener('click', () => this.updateSettings({ layout: this.settings.layout === 'macos' ? 'win11' : 'macos' }));
    document.getElementById('qs-widgets').addEventListener('click', () => this.updateSettings({ showWidgets: this.settings.showWidgets === false }));
    document.getElementById('qs-fullscreen').addEventListener('click', () => this.toggleFullscreen());
    document.getElementById('qs-sound').addEventListener('click', () => this.updateSettings({ soundEnabled: this.settings.soundEnabled === false }));
    document.getElementById('qs-brightness').addEventListener('input', (e) => this.updateSettings({ brightness: Number(e.target.value) }));
    document.getElementById('qs-volume').addEventListener('input', (e) => this.updateSettings({ volume: Number(e.target.value) }));
    document.getElementById('qs-open-settings').addEventListener('click', () => this.openApp('settings'));

    // Calendar popup nav
    document.getElementById('cal-prev').addEventListener('click', () => { this.calViewDate.setMonth(this.calViewDate.getMonth() - 1); this._renderCalendar(); });
    document.getElementById('cal-next').addEventListener('click', () => { this.calViewDate.setMonth(this.calViewDate.getMonth() + 1); this._renderCalendar(); });
    document.getElementById('btn-clear-notifs').addEventListener('click', () => {
      this.notifications = [];
      document.getElementById('notif-badge').classList.add('hidden');
      this._renderNotifCenter();
    });

    // Online status
    const syncNet = () => {
      const online = navigator.onLine;
      document.getElementById('qs-wifi').classList.toggle('active', online);
      document.getElementById('qs-wifi-label').textContent = online ? 'Mạng trực tuyến' : 'Ngoại tuyến';
      const ico = online ? 'wifi' : 'wifiOff';
      const t = document.getElementById('tray-wifi-icon'), q = document.getElementById('qs-wifi-icon');
      t.innerHTML = ''; t.appendChild(iconEl(ico, 15));
      q.innerHTML = ''; q.appendChild(iconEl(ico, 18));
    };
    window.addEventListener('online', syncNet);
    window.addEventListener('offline', syncNet);

    // Desktop interactions: Marquee drag-selection, Drop real files onto Desktop, Context menu
    const desktop = document.getElementById('desktop');
    const marquee = document.getElementById('desktop-marquee');

    desktop.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.pointerType !== 'mouse') return;
      if (e.target.closest('.os-window, .desk-icon, .widget-card')) return;
      const rect = desktop.getBoundingClientRect();
      const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
      const onMove = (ev) => {
        const cx = ev.clientX - rect.left, cy = ev.clientY - rect.top;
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

    desktop.addEventListener('dragover', (e) => {
      if (!e.target.closest('.os-window')) e.preventDefault();
    });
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
          label: 'Tạo thư mục mới', icon: 'folder',
          action: async () => {
            const name = await this.prompt('Tạo thư mục', 'Nhập tên thư mục mới:', 'Thu_muc_moi');
            if (name) { try { this.vfs.mkdir(normalizePath(name, '/Desktop')); } catch (err) { this.toast(err.message, 'error'); } }
          }
        },
        {
          label: 'Tạo tài liệu Word (.ndoc)', icon: 'doc',
          action: () => this.openApp('word', { path: '' })
        },
        {
          label: 'Tạo bảng tính Excel (.csv)', icon: 'table',
          action: () => this.openApp('sheet', { path: '' })
        },
        { divider: true },
        {
          label: this.settings.layout === 'macos' ? 'Chuyển sang Windows 11 Glass' : 'Chuyển sang macOS Dock',
          icon: 'layout',
          action: () => this.updateSettings({ layout: this.settings.layout === 'macos' ? 'win11' : 'macos' })
        },
        {
          label: this.settings.showWidgets === false ? 'Hiện Desktop Widgets' : 'Ẩn Desktop Widgets',
          icon: 'widget',
          action: () => this.updateSettings({ showWidgets: this.settings.showWidgets === false })
        },
        { divider: true },
        { label: 'Mở Terminal tại Desktop', icon: 'terminal', action: () => this.openApp('terminal', { cwd: '/Desktop' }) },
        { label: 'Cài đặt hình nền & giao diện', icon: 'settings', action: () => this.openApp('settings') },
        { label: 'Bật / Tắt toàn màn hình', icon: 'maximize', action: () => this.toggleFullscreen() }
      ]);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.flyout, #taskbar, #macos-menubar, #context-menu, .spotlight-box')) this.closeFlyouts();
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); this.openSpotlight(); }
      else if (e.altKey && e.key === 'Tab') {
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
