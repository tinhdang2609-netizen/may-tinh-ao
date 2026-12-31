// Windows 11 Pro × All-in-One AI Hub × Dynamic Island Virtual PC Kernel
// IndexedDB 256MB Persistence, Session Auto-Restore, Google Chrome Live Search,
// Universal File Reader, Code Studio Pro, Antigravity All-in-One AI, EXE/DOSBox x86, 29 Apps & 40 Skills

import { VirtualFS, normalizePath } from './vfs.js?v=6.7.1';
import { WindowManager } from './wm.js?v=6.7.1';
import { StageScaler, VirtualTrackpad } from './trackpad.js?v=6.7.1';
import {
  h, iconEl, appIconEl, getExt, isImageFile, isAudioFile, playTone, sha256Hex,
  formatTime, formatBytes, evalMath, WALLPAPERS
} from './utils.js?v=6.7.1';
import { APP_CATALOG, openExplorer, openTerminal, openEditor, openBrowser } from './apps-core.js?v=6.7.1';
import { openWord, openSheet, openCalendarApp, openToolbox } from './apps-office.js?v=6.7.1';
import { openMusic, openCamera, openWeather, openArcade, fetchLiveWeather, weatherCodeText } from './apps-media.js?v=6.7.1';
import { openCalculator, openPaint, openNotes, openTaskManager, openViewer, openSettings } from './apps-tools.js?v=6.7.1';
import { openLinuxVM, openKeynote, openPomodoro, openKanban, openTyping, openDiff } from './apps-pro.js?v=6.7.1';
import { openFileReader, openExeRunner, loadCustomApps, saveCustomApps, launchCustomApp, makeCustomAppIcon, CUSTOM_APPS_KEY } from './apps-essential.js?v=6.7.1';
import { openAntigravity, openAiApp, AGY_CHAT_KEY, AGY_CFG_KEY } from './apps-antigravity.js?v=6.7.1';
import { openYouTube, openGoogleTranslate, openGoogleMaps, openGoogleDriveHub } from './apps-google.js?v=6.7.1';
import {
  openGoogleDocs, openGoogleSheets, openGoogleSlides, openGooglePhotos,
  openGoogleCalendar, openGoogleKeep, openGoogleMeet, openGoogleForms, openGoogleNotebookLM
} from './apps-google-more.js?v=6.7.1';
import {
  openChPlay, openAppleAppStore,
  PLAY_ACCOUNT_KEY, APPLE_ACCOUNT_KEY, STORE_REVIEWS_KEY, STORE_WISHLIST_KEY, STORE_HISTORY_KEY
} from './apps-stores.js?v=6.7.1';
import { DynamicIslandController, ISLAND_SHELF_KEY } from './dynamic-island.js?v=6.7.1';
import { isBinaryFileName, guessMime } from './file-codecs.js?v=6.7.1';
import {
  openSkillHub, openLiveWebApp, routeSkillQuery,
  SKILLS_AGENTS_CATALOG, LIVE_WEB_APPS, PINNED_SKILLS_KEY,
  getPinnedSkills, togglePinnedSkill, activateSkill
} from './skills-hub.js?v=6.7.1';
import { SmoothProController } from './smooth-ui.js?v=6.7.1';
import {
  DEFAULT_ISLANDS, WALLPAPER_ACCENT_MAP, START_FOLDERS_KEY,
  CLIPBOARD_KEY, AI_QUOTA_KEY, BT_DEVICES_KEY, HOME_TODOS_KEY,
  parseTimerDuration
} from './smooth-core.js?v=6.7.1';

const SETTINGS_KEY = 'novaos_settings_v3';
const STICKY_KEY = 'novaos_sticky_v1';
const ICON_POS_KEY = 'novaos_icon_pos_v1';
const INSTALLED_KEY = 'novaos_installed_v1';
const SESSION_KEY = 'novaos_session_v2';

const DEFAULT_SETTINGS = {
  theme: 'dark',
  accent: 'sky',
  autoAccent: false,
  layout: 'win11', // 'win11' | 'smoothpro' | 'macos'
  v4SmoothProMigrated: true,
  v6Win11Migrated: true,
  pcMode: 'pc', // 'pc' (true 1280x800 PC display) | 'native'
  wallpaper: 'win11bloom',
  customWallpaper: '',
  showWidgets: true,
  showDynamicIsland: true,
  restoreSession: true,
  username: 'Người dùng',
  hostname: 'windows11-pro',
  brightness: 100,
  volume: 65,
  soundEnabled: true,
  autoMaxMobile: true,
  pinHash: '',
  // Smooth Pro Appearance, Bar, Home & AI Limits Settings
  glassOpacity: 60,
  glassBlur: 26,
  barRadius: 20,
  barPosition: 'bottom', // 'bottom' | 'top'
  barAlign: 'center', // 'center' | 'left'
  motionStyle: 'spring', // 'spring' | 'calm' | 'reduced'
  nightLight: false,
  nightLightWarmth: 32,
  quietMode: false,
  powerMode: 'balanced', // 'efficiency' | 'balanced' | 'performance'
  homePillMode: 'greeting', // 'greeting' | 'icon' | 'hideEmpty' | 'hidden'
  showNameOnBar: true,
  showNameInHome: true,
  showGpuWidget: true,
  middleClickClose: false,
  aiPanelLayout: 'bars', // 'bars' | 'rings' | 'tiles' | 'compact'
  aiBarStyle: 'rings', // 'rings' | 'logos' | 'logo_pct' | 'name_pct'
  aiLogoShape: 'circle', // 'circle' | 'square'
  aiOpenAIColor: 'emerald',
  aiAgyGroup: 'auto', // 'auto' | 'gemini' | 'claude_gpt'
  islands: DEFAULT_ISLANDS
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
    this._sessionSaveTimer = null;
    this._restoringSession = false;
    const savedCfg = loadJSON(SETTINGS_KEY, {});
    this.settings = { ...DEFAULT_SETTINGS, ...savedCfg };
    // Upgrade returning users once into Windows 11 Pro while keeping all files & features
    if (!savedCfg.v6Win11Migrated) {
      this.settings.layout = 'win11';
      this.settings.wallpaper = 'win11bloom';
      this.settings.accent = 'sky';
      this.settings.hostname = 'windows11-pro';
      this.settings.v6Win11Migrated = true;
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch { /* ignore */ }
    }
    this.iconPositions = loadJSON(ICON_POS_KEY, {});
    this.installedStoreApps = loadJSON(INSTALLED_KEY, []);
    this.startFolders = loadJSON(START_FOLDERS_KEY, [
      { id: 'fld-office', name: 'Văn phòng & Đọc tệp', apps: ['filereader', 'word', 'sheet', 'keynote', 'notes', 'calendar'] },
      { id: 'fld-dev', name: 'Lập trình & AI', apps: ['antigravity', 'editor', 'exerunner', 'terminal', 'linuxvm', 'skillhub'] }
    ]);
    this.activeStartFolderId = null;
    this.vfs = new VirtualFS();
    this.fileClipboard = null;
    this.notifications = [];
    this.calViewDate = new Date();
    this.selectedDesktopKey = null;
    this.startCategory = 'Tất cả';
    this.tvSelectedIdx = 0;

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
      antigravity: (opts) => openAntigravity(this, opts),
      chatgpt: (opts) => openAiApp(this, 'chatgpt', opts),
      deepseek: (opts) => openAiApp(this, 'deepseek', opts),
      claude: (opts) => openAiApp(this, 'claude', opts),
      gemini: (opts) => openAiApp(this, 'gemini', opts),
      grok: (opts) => openAiApp(this, 'grok', opts),
      youtube: (opts) => openYouTube(this, opts),
      chplay: (opts) => openChPlay(this, opts),
      gdrive: () => openGoogleDriveHub(this, 'drive'),
      gtranslate: (opts) => openGoogleTranslate(this, opts),
      gmaps: (opts) => openGoogleMaps(this, opts),
      gmail: () => openGoogleDriveHub(this, 'gmail'),
      gdocs: () => openGoogleDocs(this),
      gsheets: () => openGoogleSheets(this),
      gslides: () => openGoogleSlides(this),
      gphotos: () => openGooglePhotos(this),
      gcalendar: () => openGoogleCalendar(this),
      gkeep: () => openGoogleKeep(this),
      gmeet: () => openGoogleMeet(this),
      gforms: () => openGoogleForms(this),
      gnotebook: () => openGoogleNotebookLM(this),
      explorer: (opts) => openExplorer(this, opts),
      filereader: (opts) => openFileReader(this, opts),
      exerunner: (opts) => openExeRunner(this, opts),
      browser: (opts) => openBrowser(this, opts),
      word: (opts) => openWord(this, opts),
      sheet: (opts) => openSheet(this, opts),
      keynote: (opts) => openKeynote(this, opts),
      editor: (opts) => openEditor(this, opts),
      terminal: (opts) => openTerminal(this, opts),
      linuxvm: (opts) => openLinuxVM(this, opts),
      skillhub: (opts) => openSkillHub(this, opts),
      appstore: (opts) => openAppleAppStore(this, opts),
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
    this.smooth = new SmoothProController(this);
    this.dynamicIsland = new DynamicIslandController(this);
    this._applySettings();
    this._bindChrome();
    this._initWidgets();
    this._renderDesktop();
    this._renderStartMenu('');
    this._renderLaunchpad('');
    this._renderTaskbar();
    this.smooth.renderBars();
    this.smooth.renderQuickSettingsEnhanced();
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
      this.dynamicIsland?.render();
    });
    this.wm.subscribe(() => {
      this._renderTaskbar();
      this.smooth.renderBars();
      this._updateSysWidget();
      this._syncActiveAppMenu();
      this.scheduleSessionSave();
      if (!document.getElementById('task-view').classList.contains('hidden')) this._renderTaskView();
    });

    // Hydrate IndexedDB (256MB) then auto-restore previous workspace session!
    this.vfs.hydrateFromIDB().then((loadedIdb) => {
      if (loadedIdb) {
        this._renderDesktop();
        this._updateSysWidget();
      }
      if (this.settings.restoreSession !== false) {
        this._restoreWorkspaceSession();
      }
      this.dynamicIsland?.render();
    });

    // Persist workspace reliably on mobile/desktop tab switch or close
    const flushOnLeave = () => {
      this._saveSessionSync();
      this.vfs.saveNow?.();
    };
    window.addEventListener('pagehide', flushOnLeave);
    window.addEventListener('beforeunload', flushOnLeave);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushOnLeave();
    });
  }

  _saveSessionSync() {
    if (this._restoringSession) return;
    try {
      const wins = this.wm.getAll().slice(-10).map((w) => ({
        appId: w.appId,
        x: Math.round(w.x),
        y: Math.round(w.y),
        w: Math.round(w.w),
        h: Math.round(w.h),
        maximized: Boolean(w.maximized),
        minimized: Boolean(w.minimized),
        state: typeof w.getSessionState === 'function' ? w.getSessionState() : null
      }));
      localStorage.setItem(SESSION_KEY, JSON.stringify({ savedAt: Date.now(), windows: wins }));
    } catch { /* ignore */ }
  }

  scheduleSessionSave() {
    if (this._restoringSession) return;
    if (this._sessionSaveTimer) clearTimeout(this._sessionSaveTimer);
    this._sessionSaveTimer = setTimeout(() => {
      this._sessionSaveTimer = null;
      this._saveSessionSync();
    }, 650);
  }

  async saveWorkspaceNow(showFeedback = true) {
    this._saveSessionSync();
    await this.vfs.saveNow();
    if (showFeedback) {
      this.dynamicIsland?.notify('save', 'Đã lưu toàn bộ phiên', `${this.vfs.getUsageStats().files} tệp • ${this.wm.getAll().length} cửa sổ`, '#10b981');
      this.toast('Đã lưu toàn bộ tệp (IndexedDB) & phiên làm việc — lần sau mở lại dùng tiếp nguyên vẹn!');
    }
  }

  _restoreWorkspaceSession() {
    const saved = loadJSON(SESSION_KEY, null);
    if (!saved || !Array.isArray(saved.windows) || !saved.windows.length) return;
    this._restoringSession = true;
    let restored = 0;
    try {
      for (const item of saved.windows) {
        if (!this.appOpeners[item.appId] || item.appId === 'linuxvm') continue;
        const win = this.openApp(item.appId, item.state || {});
        if (win) {
          if (Number.isFinite(item.x) && Number.isFinite(item.y) && !item.maximized) {
            win.x = item.x; win.y = item.y;
            if (Number.isFinite(item.w)) win.w = item.w;
            if (Number.isFinite(item.h)) win.h = item.h;
            this.wm._applyRect(win);
          }
          if (item.maximized) this.wm.toggleMaximize(win.pid, true);
          if (item.minimized) this.wm.minimize(win.pid);
          restored++;
        }
      }
      this.wm._clampAll();
    } finally {
      this._restoringSession = false;
    }
    if (restored > 0) {
      this.dynamicIsland?.notify('restore', `Đã khôi phục ${restored} cửa sổ`, 'Tiếp tục phiên làm việc trước', '#38bdf8');
    }
  }

  exportFullBackup() {
    this._saveSessionSync();
    return JSON.stringify({
      format: 'novaos-full-backup',
      version: 5,
      exportedAt: Date.now(),
      vfs: JSON.parse(this.vfs.exportJSON()),
      settings: this.settings,
      installedStoreApps: this.installedStoreApps,
      customApps: loadCustomApps(),
      session: loadJSON(SESSION_KEY, null)
    }, null, 2);
  }

  async importFullBackup(rawText) {
    const parsed = JSON.parse(rawText);
    if (parsed?.format === 'novaos-full-backup') {
      if (parsed.vfs) this.vfs.importJSON(JSON.stringify(parsed.vfs));
      if (parsed.settings) this.updateSettings(parsed.settings);
      if (Array.isArray(parsed.installedStoreApps)) {
        this.installedStoreApps = parsed.installedStoreApps;
        try { localStorage.setItem(INSTALLED_KEY, JSON.stringify(this.installedStoreApps)); } catch { /* ignore */ }
      }
      if (Array.isArray(parsed.customApps)) saveCustomApps(parsed.customApps);
      if (parsed.session) {
        try { localStorage.setItem(SESSION_KEY, JSON.stringify(parsed.session)); } catch { /* ignore */ }
      }
      await this.vfs.saveNow();
      this._renderDesktop();
      this._renderLaunchpad('');
      this._renderStartMenu('');
      return;
    }
    // Backwards-compatible VFS-only JSON backup
    this.vfs.importJSON(rawText);
    await this.vfs.saveNow();
  }

  _runBootSplash() {
    const splash = document.getElementById('boot-splash');
    const bar = document.getElementById('boot-bar-fill');
    if (!splash || !bar) return;
    requestAnimationFrame(() => { bar.style.width = '100%'; });
    setTimeout(() => {
      splash.classList.add('fade-out');
      setTimeout(() => splash.remove(), 340);
      this.dynamicIsland?.notify('sparkles', 'macOS Nova 5.0 sẵn sàng', 'Dynamic Island • IndexedDB 256 MB', '#a78bfa', 3200);
    }, 780);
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
    this.smooth?.renderBars();
    this.smooth?.renderQuickSettingsEnhanced();
    this.dynamicIsland?.render();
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
    const layout = ['smoothpro', 'macos', 'win11'].includes(cfg.layout) ? cfg.layout : 'smoothpro';
    const resolvedAccent = cfg.autoAccent && !cfg.customWallpaper
      ? (WALLPAPER_ACCENT_MAP[cfg.wallpaper] || cfg.accent || 'violet')
      : (cfg.accent || 'violet');

    const root = document.documentElement;
    root.dataset.theme = cfg.theme === 'light' ? 'light' : 'dark';
    root.dataset.accent = resolvedAccent;
    root.dataset.layout = layout;
    root.dataset.motion = cfg.motionStyle || 'spring';
    root.dataset.barPos = cfg.barPosition === 'top' ? 'top' : 'bottom';
    root.dataset.barAlign = cfg.barAlign === 'left' ? 'left' : 'center';

    // Smooth Pro Glass Material CSS Variables
    const opacity = Math.max(20, Math.min(96, Number(cfg.glassOpacity ?? 60))) / 100;
    const blur = Math.max(0, Math.min(40, Number(cfg.glassBlur ?? 26)));
    const radius = Math.max(8, Math.min(28, Number(cfg.barRadius ?? 20)));
    root.style.setProperty('--sp-glass-alpha', opacity.toFixed(2));
    root.style.setProperty('--sp-glass-blur', `${blur}px`);
    root.style.setProperty('--sp-bar-radius', `${radius}px`);

    const wpEl = document.getElementById('desktop-wallpaper');
    const lockBg = document.getElementById('lock-bg');
    const bgVal = cfg.customWallpaper
      ? `url("${cfg.customWallpaper}")`
      : (WALLPAPERS.find((w) => w.id === cfg.wallpaper) || WALLPAPERS[0]).bg;
    wpEl.style.backgroundImage = bgVal;
    lockBg.style.backgroundImage = bgVal;

    document.getElementById('desktop-widgets').classList.toggle('hidden', cfg.showWidgets === false);

    const bright = Math.max(35, Math.min(100, Number(cfg.brightness) || 100));
    document.getElementById('brightness-overlay').style.opacity = String((((100 - bright) / 100) * 0.72).toFixed(2));

    // Smooth Pro Night Light warm screen filter
    const nlEl = document.getElementById('night-light-overlay');
    const nlWarmth = Math.max(10, Math.min(55, Number(cfg.nightLightWarmth ?? 32))) / 100;
    nlEl.style.opacity = cfg.nightLight ? nlWarmth.toFixed(2) : '0';

    const vol = Math.max(0, Math.min(100, Number(cfg.volume) ?? 65));
    const uname = cfg.username || 'Người dùng';
    const initial = uname.trim().charAt(0).toUpperCase() || 'N';
    document.getElementById('start-user-name').textContent = uname;
    document.getElementById('start-host-name').textContent = cfg.hostname || 'macbook-nova';
    document.getElementById('start-user-avatar').textContent = initial;
    document.getElementById('lock-username').textContent = uname;
    document.getElementById('lock-avatar').textContent = initial;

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
    const isWin11 = this.settings.layout === 'win11';
    put('boot-emblem', isWin11 ? 'winMark' : 'macMark', 64);
    put('power-logo', isWin11 ? 'winMark' : 'macMark', 48);
    put('about-mac-emblem', isWin11 ? 'winMark' : 'macMark', 44);
    put('mb-apple', 'macMark', 16);
    put('mb-clip-btn', 'clipboard', 14);
    put('mb-skills-icon', 'sparkles', 13);
    put('mb-battery-icon', 'battery', 16);
    put('mb-wifi-icon', navigator.onLine ? 'wifi' : 'wifiOff', 14);
    put('mb-spotlight', 'search', 14);
    put('mb-quick', 'controlCenter', 15);
    put('pc-ico-home', 'home', 13);
    put('pc-ico-clip', 'clipboard', 13);
    put('pc-ico-skills', 'sparkles', 13);
    put('pc-ico-cursor', 'cursor', 14);
    put('btn-start', 'winMark', 21);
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
    if (st.name.endsWith('.keynote.json') || ext === 'pptx') this.openApp('keynote', { path: norm });
    else if (ext === 'ndoc' || ext === 'docx') this.openApp('word', { path: norm });
    else if (ext === 'csv' || ext === 'xlsx') this.openApp('sheet', { path: norm });
    else if (['pdf', 'zip', 'mp4', 'webm', 'mov'].includes(ext) || isAudioFile(st.name)) this.openApp('filereader', { path: norm });
    else if (['exe', 'com', 'msi', 'napp'].includes(ext)) this.openApp('exerunner', { path: norm });
    else if (isImageFile(st.name)) this.openApp('viewer', { path: norm });
    else this.openApp('editor', { path: norm });
  }

  _syncActiveAppMenu() {
    const win = this.wm.getByPid(this.wm.activePid);
    const app = win ? APP_CATALOG.find((a) => a.id === win.appId) : null;
    document.getElementById('mb-active-app').textContent = app ? app.name : 'File Explorer';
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
    // Also render user-installed custom apps from /Applications
    const customApps = loadCustomApps().filter((a) => !q || a.name.toLowerCase().includes(q));
    for (const ca of customApps) {
      grid.appendChild(h('button', {
        type: 'button', class: 'lp-tile',
        onClick: () => { document.getElementById('launchpad').classList.add('hidden'); launchCustomApp(this, ca); }
      }, makeCustomAppIcon(ca, 60), h('span', { class: 'lp-name' }, ca.name)));
    }
  }

  openAboutMac() {
    this.closeFlyouts();
    const st = this.vfs.getUsageStats();
    const sz = this.scaler.getSize();
    const specs = document.getElementById('about-mac-specs');
    specs.innerHTML = '';
    const rows = [
      ['Hệ điều hành', 'Windows 11 Pro 24H2 × Dynamic Island (Đổi được sang macOS / Smooth Pro)'],
      ['AI Tích hợp', 'ChatGPT • DeepSeek • Claude • Gemini • Grok • Llama • Qwen • Mistral'],
      ['Trình duyệt', 'Google Chrome (Tìm kiếm Toàn Web + Wikipedia + GitHub + StackOverflow)'],
      ['Màn hình', `${sz.w} × ${sz.h} Full PC Display`],
      ['Runtime', 'Python 3.12 + DOSBox x86 (.EXE) + Linux x86 (v86) + 40 Skills'],
      ['Ổ đĩa bền vững', `${formatBytes(st.totalBytes)} / ${formatBytes(st.quotaBytes)} (${st.backend})`]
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
    document.getElementById('widget-weather-card').addEventListener('click', (e) => { e.stopPropagation(); this.smooth.togglePanel('smooth-weather-panel'); });
    document.getElementById('widget-sys-card').addEventListener('click', (e) => { e.stopPropagation(); this.smooth.openResourcesPanel('cpu'); });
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
    for (const app of this.getVisibleCatalog().filter((a) => (a.desktop || a.storeOnly) && a.id !== 'explorer')) {
      entries.push({
        key: `app:${app.id}`,
        label: app.name,
        iconNode: appIconEl(app.id, 44),
        open: () => this.openApp(app.id)
      });
    }

    for (const ca of loadCustomApps().filter((a) => a.desktop !== false)) {
      entries.push({
        key: `custom:${ca.id}`,
        label: ca.name,
        iconNode: makeCustomAppIcon(ca, 44),
        open: () => launchCustomApp(this, ca)
      });
    }

    try {
      for (const f of this.vfs.ls('/Desktop')) {
        const ext = getExt(f.name);
        let iconNode;
        if (f.type === 'dir') iconNode = appIconEl('explorer', 44);
        else if (f.name.endsWith('.keynote.json') || ext === 'pptx') iconNode = appIconEl('keynote', 44);
        else if (ext === 'ndoc' || ext === 'docx') iconNode = appIconEl('word', 44);
        else if (ext === 'csv' || ext === 'xlsx') iconNode = appIconEl('sheet', 44);
        else if (['pdf', 'zip'].includes(ext)) iconNode = appIconEl('filereader', 44);
        else if (['exe', 'com', 'msi', 'napp'].includes(ext)) iconNode = appIconEl('exerunner', 44);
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
      let lastPtrType = 'mouse';
      const selectOnly = () => {
        this.selectedDesktopKey = item.key;
        container.querySelectorAll('.desk-icon.selected').forEach((el) => el.classList.remove('selected'));
        btn.classList.add('selected');
      };

      const btn = h('button', {
        type: 'button',
        class: `desk-icon ${this.selectedDesktopKey === item.key ? 'selected' : ''} ${isDesktopCanvas ? 'free-pos' : ''}`,
        style: isDesktopCanvas ? { left: `${posX}px`, top: `${posY}px` } : null,
        onPointerdown: (ev) => {
          lastPtrType = ev.pointerType || 'mouse';
        },
        onClick: (e) => {
          e.stopPropagation();
          if (dragged) { dragged = false; return; }
          this.closeFlyouts();
          const now = Date.now();
          const isTouch = lastPtrType === 'touch' || lastPtrType === 'pen';
          const isQuickSecondTap = this._lastDeskTap && this._lastDeskTap.key === item.key && (now - this._lastDeskTap.at) < 650;
          this._lastDeskTap = { key: item.key, at: now };

          // 1-tap open on touch screens (when Virtual Trackpad isn't active) OR 2nd tap within 650ms
          if ((isTouch && !this.trackpad.visible) || isQuickSecondTap) {
            this._lastDeskTap = null;
            selectOnly();
            item.open();
            return;
          }
          selectOnly();
        },
        onDblclick: (e) => {
          e.stopPropagation();
          this._lastDeskTap = null;
          selectOnly();
          item.open();
        },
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
            if (!moved && Math.hypot(dx, dy) < 8) return;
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

  _saveStartFolders() {
    try { localStorage.setItem(START_FOLDERS_KEY, JSON.stringify(this.startFolders)); } catch { /* ignore */ }
  }

  _renderStartMenu(query) {
    const q = String(query || '').trim().toLowerCase();
    const catWrap = document.getElementById('start-cat-tabs');
    const grid = document.getElementById('start-apps-grid');
    const filesSec = document.getElementById('start-files-section');
    const filesList = document.getElementById('start-files-list');
    const heading = document.getElementById('start-apps-heading');

    const cats = ['Tất cả', 'Trí tuệ AI', 'Google', 'Thư mục', 'Văn phòng', 'Lập trình', 'Đa phương tiện', 'Tiện ích', 'Giải trí', 'Hệ thống'];
    catWrap.innerHTML = '';
    for (const c of cats) {
      catWrap.appendChild(h('button', {
        type: 'button',
        class: `start-cat-pill ${this.startCategory === c && !q ? 'active' : ''}`,
        onClick: () => {
          this.startCategory = c;
          this.activeStartFolderId = null;
          document.getElementById('start-search').value = '';
          this._renderStartMenu('');
        }
      }, c));
    }

    grid.innerHTML = '';
    const catalog = this.getVisibleCatalog();

    // Inside an open Start App Folder (Smooth Pro 1.1.0!)
    if (!q && this.activeStartFolderId) {
      const fld = this.startFolders.find((f) => f.id === this.activeStartFolderId);
      if (fld) {
        heading.innerHTML = '';
        heading.append(
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm', style: { marginRight: '8px' },
            onClick: () => { this.activeStartFolderId = null; this._renderStartMenu(''); }
          }, iconEl('chevLeft', 13), 'Quay lại'),
          h('strong', null, `📁 ${fld.name} (${fld.apps.length})`),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm', style: { marginLeft: 'auto' },
            onClick: async () => {
              const nm = await this.prompt('Đổi tên thư mục Start', 'Nhập tên thư mục mới:', fld.name);
              if (nm) { fld.name = nm; this._saveStartFolders(); this._renderStartMenu(''); }
            }
          }, 'Đổi tên')
        );
        for (const aid of fld.apps) {
          const app = catalog.find((a) => a.id === aid);
          if (!app) continue;
          grid.appendChild(h('button', {
            type: 'button', class: 'start-app-tile',
            onClick: () => this.openApp(app.id),
            onContextmenu: (e) => {
              e.preventDefault(); e.stopPropagation();
              this.showContextMenu(e.clientX, e.clientY, [
                { label: 'Mở', icon: 'external', action: () => this.openApp(app.id) },
                {
                  label: 'Đưa ra khỏi thư mục', icon: 'x',
                  action: () => { fld.apps = fld.apps.filter((x) => x !== app.id); this._saveStartFolders(); this._renderStartMenu(''); }
                }
              ]);
            }
          }, appIconEl(app.id, 38), h('span', { class: 'start-app-name' }, app.name)));
        }
        filesSec.classList.add('hidden');
        return;
      }
      this.activeStartFolderId = null;
    }

    // Show Start Folders when on "Tất cả" or "Thư mục" tab
    if (!q && (this.startCategory === 'Tất cả' || this.startCategory === 'Thư mục')) {
      for (const fld of this.startFolders) {
        const previewApps = fld.apps.map((id) => catalog.find((a) => a.id === id)).filter(Boolean).slice(0, 4);
        grid.appendChild(h('button', {
          type: 'button', class: 'start-app-tile start-folder-tile',
          onClick: () => { this.activeStartFolderId = fld.id; this._renderStartMenu(''); },
          onContextmenu: (e) => {
            e.preventDefault(); e.stopPropagation();
            this.showContextMenu(e.clientX, e.clientY, [
              { label: 'Mở thư mục', icon: 'folder', action: () => { this.activeStartFolderId = fld.id; this._renderStartMenu(''); } },
              {
                label: 'Đổi tên thư mục', icon: 'edit',
                action: async () => {
                  const nm = await this.prompt('Đổi tên thư mục', 'Tên mới:', fld.name);
                  if (nm) { fld.name = nm; this._saveStartFolders(); this._renderStartMenu(''); }
                }
              },
              {
                label: 'Giải tán thư mục', icon: 'trash', danger: true,
                action: () => { this.startFolders = this.startFolders.filter((x) => x.id !== fld.id); this._saveStartFolders(); this._renderStartMenu(''); }
              }
            ]);
          }
        },
          h('span', { class: 'start-folder-preview' }, ...previewApps.map((a) => appIconEl(a.id, 16))),
          h('span', { class: 'start-app-name' }, fld.name)
        ));
      }
    }

    const matchedApps = this.startCategory === 'Thư mục' && !q
      ? []
      : catalog.filter((a) => {
        if (q) return a.name.toLowerCase().includes(q) || a.id.includes(q) || a.category.toLowerCase().includes(q);
        return this.startCategory === 'Tất cả' || a.category === this.startCategory;
      });
    heading.textContent = q
      ? `Ứng dụng phù hợp (${matchedApps.length})`
      : `${this.startCategory} (${matchedApps.length}${this.startCategory === 'Tất cả' ? ` • ${this.startFolders.length} thư mục` : ''})`;

    for (const app of matchedApps) {
      grid.appendChild(h('button', {
        type: 'button', class: 'start-app-tile',
        onClick: () => this.openApp(app.id),
        onContextmenu: (e) => {
          e.preventDefault(); e.stopPropagation();
          const menu = [{ label: 'Mở', icon: 'external', action: () => this.openApp(app.id) }];
          for (const fld of this.startFolders) {
            if (!fld.apps.includes(app.id)) {
              menu.push({
                label: `Thêm vào thư mục "${fld.name}"`, icon: 'folderPlus',
                action: () => { fld.apps.push(app.id); this._saveStartFolders(); this.toast(`Đã thêm ${app.name} vào "${fld.name}"`); this._renderStartMenu(''); }
              });
            }
          }
          menu.push({
            label: 'Tạo thư mục Start mới...', icon: 'plus',
            action: async () => {
              const nm = await this.prompt('Tạo thư mục trong Start', 'Nhập tên thư mục mới:', 'Nhóm của tôi');
              if (nm) {
                this.startFolders.push({ id: `fld-${Date.now().toString(36)}`, name: nm, apps: [app.id] });
                this._saveStartFolders();
                this._renderStartMenu('');
              }
            }
          });
          this.showContextMenu(e.clientX, e.clientY, menu);
        }
      }, appIconEl(app.id, 38), h('span', { class: 'start-app-name' }, app.name)));
    }

    if (this.startCategory === 'Tất cả' || q) {
      const customStart = loadCustomApps().filter((ca) => !q || ca.name.toLowerCase().includes(q));
      for (const ca of customStart) {
        grid.appendChild(h('button', {
          type: 'button', class: 'start-app-tile',
          onClick: () => { this.closeFlyouts(); launchCustomApp(this, ca); }
        }, makeCustomAppIcon(ca, 38), h('span', { class: 'start-app-name' }, ca.name)));
      }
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

  _buildSpotlightSmartCommands(q) {
    const ql = q.toLowerCase();
    const cmds = [];
    const closeSpot = () => document.getElementById('spotlight-backdrop').classList.add('hidden');

    if (/^(timer|hẹn\s*giờ|hen\s*gio)\b/.test(ql)) {
      const sec = parseTimerDuration(q) || 600;
      cmds.push({
        icon: 'timer', title: `Đặt hẹn giờ ${Math.round(sec / 60)} phút`, sub: 'Chạy trực tiếp trên Ô Home Smooth Pro',
        run: () => { closeSpot(); this.smooth.startTimer(sec, false); }
      });
    }
    if (/^(focus|tập\s*trung|tap\s*trung)\b/.test(ql)) {
      const sec = parseTimerDuration(q) || 1500;
      cmds.push({
        icon: 'target', title: `Bắt đầu Tập trung ${Math.round(sec / 60)} phút`, sub: 'Tự động bật Im lặng & đếm ngược trên Ô Home',
        run: () => { closeSpot(); this.smooth.startTimer(sec, true); }
      });
    }
    if (/^yt\s+(.+)/i.test(q)) {
      const term = q.replace(/^yt\s+/i, '').trim();
      cmds.push({
        icon: 'globe', title: `Tìm YouTube: "${term}"`, sub: 'Mở tìm kiếm YouTube ngay',
        run: () => { closeSpot(); window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(term)}`, '_blank', 'noopener'); }
      });
    }
    if (/^gh\s+(.+)/i.test(q)) {
      const term = q.replace(/^gh\s+/i, '').trim();
      cmds.push({
        icon: 'globe', title: `Tìm GitHub: "${term}"`, sub: 'Mở tìm kiếm kho mã GitHub',
        run: () => { closeSpot(); window.open(`https://github.com/search?q=${encodeURIComponent(term)}`, '_blank', 'noopener'); }
      });
    }
    if (/^(clip|clipboard|khay|dán)/.test(ql)) {
      cmds.push({ icon: 'clipboard', title: 'Mở Lịch sử Clipboard (Alt+V)', sub: 'Tìm chữ, ảnh, mã QR, mã màu & OTP đã sao chép', run: () => { closeSpot(); this.smooth.openClipboardModal(); } });
    }
    if (/^(ai|quota|hạn\s*mức|han\s*muc|claude|codex|antigravity)/.test(ql)) {
      cmds.push({ icon: 'bot', title: 'Mở Bảng Hạn mức AI còn lại', sub: 'Xem Antigravity, Claude Code, Codex & nguồn JSON', run: () => { closeSpot(); this.smooth.togglePanel('smooth-ai-panel'); } });
    }
    if (/^(bt|bluetooth|pin\s*tai|chuột)/.test(ql)) {
      cmds.push({ icon: 'bluetooth', title: 'Mở Thiết bị Bluetooth & Pin', sub: 'Xem vòng tròn pin chuột, tai nghe, bàn phím', run: () => { closeSpot(); this.smooth.togglePanel('smooth-bt-panel'); } });
    }
    if (/^(shot|chụp|chup|screenshot)/.test(ql)) {
      cmds.push({ icon: 'screenshot', title: 'Chụp màn hình ngay', sub: 'Bay vào Ô Home & lưu vào /Pictures + Clipboard', run: () => { closeSpot(); this.smooth.captureDesktopScreenshot(); } });
    }
    if (/^(color|màu|mau|pick)/.test(ql)) {
      cmds.push({ icon: 'eyedropper', title: 'Mở Bộ chọn màu Smooth Pro', sub: 'Lấy mã HEX / RGB / HSL và lưu Clipboard', run: () => { closeSpot(); this.smooth.openColorPicker(); } });
    }
    if (/^(night|đêm|dem|lọc\s*xanh)/.test(ql)) {
      cmds.push({ icon: 'sun', title: 'Bật / Tắt Ánh sáng đêm (Night Light)', sub: 'Lọc ánh sáng xanh dịu mắt ban đêm', run: () => { closeSpot(); this.updateSettings({ nightLight: !this.settings.nightLight }); } });
    }
    if (/^(taskbar|đảo|home|smooth)/.test(ql)) {
      cmds.push({ icon: 'sliders', title: 'Cài đặt Taskbar, Ô Home & Đảo kính', sub: 'Tùy chỉnh bố cục, độ đục kính, preset Smooth Pro', run: () => { closeSpot(); this.openApp('settings', { tab: 'taskbar' }); } });
    }
    return cmds;
  }

  _renderSpotlight(raw) {
    const q = String(raw || '').trim();
    const resEl = document.getElementById('spotlight-results');
    resEl.innerHTML = '';
    this._spotlightFirstAction = null;

    const addRow = (el, action) => {
      if (!this._spotlightFirstAction) this._spotlightFirstAction = action;
      resEl.appendChild(el);
    };

    if (q) {
      // Smooth Pro Smart Commands first!
      for (const cmd of this._buildSpotlightSmartCommands(q)) {
        addRow(h('button', {
          type: 'button', class: 'spot-row spot-math',
          onClick: cmd.run
        }, iconEl(cmd.icon, 22), h('div', { class: 'spot-meta' }, h('strong', null, cmd.title), h('small', null, cmd.sub))), cmd.run);
      }

      const mathExpr = q.startsWith('=') ? q.slice(1).trim() : q;
      if (/[0-9]/.test(mathExpr) && /[+\-*/^%()]/.test(mathExpr)) {
        try {
          const val = evalMath(mathExpr, true);
          const act = () => {
            navigator.clipboard?.writeText(String(val));
            this.smooth?.clipboard.add({ content: String(val), meta: `Tính nhanh: ${mathExpr}` });
            document.getElementById('spotlight-backdrop').classList.add('hidden');
            this.toast(`Đã sao chép kết quả: ${val}`);
          };
          addRow(h('button', { type: 'button', class: 'spot-row spot-math', onClick: act },
            appIconEl('calculator', 28),
            h('div', { class: 'spot-meta' }, h('strong', { class: 'mono' }, `= ${val.toLocaleString('vi-VN')}`), h('small', null, `Tính nhanh: ${mathExpr} (bấm để sao chép)`))
          ), act);
        } catch { /* not math */ }
      }
    }

    const ql = q.toLowerCase();
    const apps = this.getVisibleCatalog().filter((a) => !ql || a.name.toLowerCase().includes(ql) || a.id.includes(ql) || a.category.toLowerCase().includes(ql)).slice(0, 7);
    for (const app of apps) {
      const act = () => { document.getElementById('spotlight-backdrop').classList.add('hidden'); this.openApp(app.id); };
      addRow(h('button', { type: 'button', class: 'spot-row', onClick: act },
        appIconEl(app.id, 28), h('div', { class: 'spot-meta' }, h('strong', null, app.name), h('small', null, app.category))
      ), act);
    }

    if (ql) {
      const skillMatches = routeSkillQuery(q).matches.slice(0, 5);
      for (const sk of skillMatches) {
        const act = () => { document.getElementById('spotlight-backdrop').classList.add('hidden'); activateSkill(this, sk); };
        addRow(h('button', { type: 'button', class: 'spot-row', onClick: act },
          appIconEl('skillhub', 26),
          h('div', { class: 'spot-meta' },
            h('strong', null, `${sk.name} (${sk.id})`),
            h('small', null, `${sk.liveUrl ? 'Chạm chạy Web App ngay' : 'Chạm chép lệnh kích hoạt'} • ${sk.group}`)
          )
        ), act);
      }

      for (const f of this.vfs.search(ql, '/').slice(0, 6)) {
        const act = () => { document.getElementById('spotlight-backdrop').classList.add('hidden'); this.openPath(f.path); };
        addRow(h('button', { type: 'button', class: 'spot-row', onClick: act },
          iconEl(f.type === 'dir' ? 'folder' : 'file', 20), h('div', { class: 'spot-meta' }, h('strong', null, f.name), h('small', null, f.path))
        ), act);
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
      strip.appendChild(h('button', {
        type: 'button', class: 'tb-app-btn', title: 'Recycle Bin (Thùng rác)',
        dataset: { tooltip: 'Recycle Bin' }, 'aria-label': 'Mở Thùng rác',
        onClick: () => this.openApp('explorer', { path: '/Trash' })
      }, appIconEl('trash', 26)));
    }
  }

  openTaskView() {
    this.closeFlyouts();
    const tv = document.getElementById('task-view');
    const wasHidden = tv.classList.contains('hidden');
    tv.classList.toggle('hidden');
    if (wasHidden) {
      const inp = document.getElementById('tv-filter-input');
      if (inp) { inp.value = ''; setTimeout(() => inp.focus(), 20); }
      this.tvSelectedIdx = 0;
      this._renderTaskView('');
    }
  }

  _renderTaskView(filterRaw = null) {
    const inp = document.getElementById('tv-filter-input');
    const q = String(filterRaw !== null ? filterRaw : (inp?.value || '')).trim().toLowerCase();
    const grid = document.getElementById('task-view-grid');
    grid.innerHTML = '';
    const allWins = this.wm.getAll();
    const wins = q ? allWins.filter((w) => w.title.toLowerCase().includes(q) || w.appId.toLowerCase().includes(q)) : allWins;
    this._tvVisibleWins = wins;

    if (!wins.length) {
      grid.appendChild(h('div', { class: 'empty-state' }, iconEl('layers', 38), h('p', null, q ? `Không có cửa sổ nào khớp "${q}".` : 'Chưa có cửa sổ ứng dụng nào đang mở.')));
      return;
    }
    if (this.tvSelectedIdx >= wins.length) this.tvSelectedIdx = Math.max(0, wins.length - 1);

    wins.forEach((w, i) => {
      grid.appendChild(h('div', {
        class: `tv-card ${w.pid === this.wm.activePid ? 'active' : ''} ${i === this.tvSelectedIdx ? 'selected' : ''}`,
        onMouseenter: () => { this.tvSelectedIdx = i; },
        onClick: () => { document.getElementById('task-view').classList.add('hidden'); this.wm.focus(w.pid); }
      },
        h('div', { class: 'tv-card-head' },
          i < 9 ? h('kbd', { class: 'tv-num-kbd' }, String(i + 1)) : null,
          appIconEl(w.appId, 24),
          h('strong', null, w.title),
          h('button', {
            type: 'button', class: 'icon-btn danger', 'aria-label': 'Đóng cửa sổ',
            onClick: (e) => { e.stopPropagation(); this.wm.close(w.pid); this._renderTaskView(); }
          }, iconEl('x', 14))
        ),
        h('div', { class: 'tv-card-meta' }, `PID ${w.pid} • ${w.minimized ? 'Thu nhỏ' : 'Đang mở'} • ${w.memMb} MB`)
      ));
    });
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
          this.smooth?.renderQuickSettingsEnhanced();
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
    this.smooth?.closeAllPanels();
    document.getElementById('context-menu').classList.add('hidden');
    document.getElementById('spotlight-backdrop').classList.add('hidden');
    document.getElementById('skill-launcher').classList.add('hidden');
    document.getElementById('launchpad').classList.add('hidden');
    document.getElementById('btn-start').setAttribute('aria-expanded', String(id === 'start-menu' && wasHidden));
    if (wasHidden) {
      target.classList.remove('hidden');
      if (id === 'start-menu') {
        const s = document.getElementById('start-search');
        s.value = ''; this.activeStartFolderId = null; this._renderStartMenu('');
        setTimeout(() => s.focus(), 30);
      } else if (id === 'quick-settings') {
        if (this.smooth) { this.smooth.qsSubView = null; this.smooth.renderQuickSettingsEnhanced(); }
      } else if (id === 'calendar-popup') { this.calViewDate = new Date(); this._renderCalendar(); }
      else if (id === 'notif-center') this._renderNotifCenter();
    }
  }

  closeFlyouts() {
    for (const fid of ['start-menu', 'quick-settings', 'calendar-popup', 'notif-center', 'context-menu', 'spotlight-backdrop', 'skill-launcher', 'about-mac-backdrop']) {
      document.getElementById(fid).classList.add('hidden');
    }
    this.smooth?.closeAllPanels();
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
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(CUSTOM_APPS_KEY);
    localStorage.removeItem(ISLAND_SHELF_KEY);
    localStorage.removeItem(AGY_CHAT_KEY);
    localStorage.removeItem(AGY_CFG_KEY);
    localStorage.removeItem(PINNED_SKILLS_KEY);
    localStorage.removeItem(START_FOLDERS_KEY);
    localStorage.removeItem(CLIPBOARD_KEY);
    localStorage.removeItem(AI_QUOTA_KEY);
    localStorage.removeItem(BT_DEVICES_KEY);
    localStorage.removeItem(HOME_TODOS_KEY);
    localStorage.removeItem(PLAY_ACCOUNT_KEY);
    localStorage.removeItem(APPLE_ACCOUNT_KEY);
    localStorage.removeItem(STORE_REVIEWS_KEY);
    localStorage.removeItem(STORE_WISHLIST_KEY);
    localStorage.removeItem(STORE_HISTORY_KEY);
    this.settings = { ...DEFAULT_SETTINGS };
    this.iconPositions = {};
    this.installedStoreApps = [];
    this.startFolders = [
      { id: 'fld-office', name: 'Văn phòng & Đọc tệp', apps: ['filereader', 'word', 'sheet', 'keynote', 'notes', 'calendar'] },
      { id: 'fld-dev', name: 'Lập trình & AI', apps: ['antigravity', 'editor', 'exerunner', 'terminal', 'linuxvm', 'skillhub'] }
    ];
    document.getElementById('w-sticky-text').value = '';
    this.scaler.setMode('pc');
    this._applySettings();
    this._renderDesktop();
    this._renderTaskbar();
    this._renderLaunchpad('');
    this._renderPinnedSkillsWidget();
    this.smooth?.renderBars();
    this.smooth?.renderQuickSettingsEnhanced();
    this.dynamicIsland?.render();
    this.toast('Đã khôi phục macOS Nova 5.0 về cài đặt gốc.');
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
    const mbApple = document.getElementById('mb-apple');
    mbApple.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openTopDropdown(e.currentTarget, [
        { label: 'Giới thiệu về máy Mac này', icon: 'info', action: () => this.openAboutMac() },
        { divider: true },
        { label: 'Bảng Home Smooth Pro (Alt+H)', icon: 'home', action: () => this.smooth.togglePanel('smooth-home-panel') },
        { label: 'Hạn mức AI còn lại (Alt+I)', icon: 'bot', action: () => this.smooth.togglePanel('smooth-ai-panel') },
        { label: 'Lịch sử Clipboard (Alt+V)', icon: 'clipboard', action: () => this.smooth.openClipboardModal() },
        { label: 'Cài đặt hệ thống...', icon: 'settings', action: () => this.openApp('settings') },
        { label: 'Mac App Store (Cài ứng dụng)', icon: 'store', action: () => this.openApp('appstore') },
        { label: 'Máy ảo Linux x86 (WASM)', icon: 'cpu', action: () => this.openApp('linuxvm') },
        { label: 'Launchpad (Tất cả ứng dụng)', icon: 'grid', action: () => this.openLaunchpad() },
        { label: 'Chuyển cửa sổ (Alt+Tab)', icon: 'layers', action: () => this.openTaskView() },
        { divider: true },
        { label: 'Khóa màn hình', icon: 'lock', action: () => this.lockScreen() },
        { label: 'Khởi động lại...', icon: 'refresh', action: () => this.restartSystem() },
        { label: 'Tắt máy...', icon: 'power', danger: true, action: () => this.shutdownSystem() }
      ]);
    });
    mbApple.addEventListener('contextmenu', (e) => {
      e.preventDefault(); e.stopPropagation();
      this.smooth.openWinXMenu(e.clientX, e.clientY);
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
        { label: 'Chụp màn hình nhanh', icon: 'screenshot', action: () => this.smooth.captureDesktopScreenshot() },
        { label: 'Đóng cửa sổ đang chọn', icon: 'x', action: () => { if (this.wm.activePid) this.wm.close(this.wm.activePid); } }
      ]);
    });

    document.getElementById('mb-menu-edit').addEventListener('click', (e) => {
      e.stopPropagation();
      this.openTopDropdown(e.currentTarget, [
        { label: 'Lịch sử Clipboard & Mã QR (Alt+V)', icon: 'clipboard', action: () => this.smooth.openClipboardModal() },
        { label: 'Chọn màu màn hình (Color Picker)', icon: 'eyedropper', action: () => this.smooth.openColorPicker() },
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
        { label: this.settings.nightLight ? 'Tắt Ánh sáng đêm' : 'Bật Ánh sáng đêm (Night Light)', icon: 'sun', action: () => this.updateSettings({ nightLight: !this.settings.nightLight }) },
        { label: this.settings.showWidgets === false ? 'Hiện Widgets màn hình' : 'Ẩn Widgets màn hình', icon: 'widget', action: () => this.updateSettings({ showWidgets: this.settings.showWidgets === false }) },
        { label: 'Sắp xếp gọn biểu tượng Desktop', icon: 'grid', action: () => this.tidyDesktopIcons() },
        { label: 'Bật / Tắt toàn màn hình', icon: 'maximize', action: () => this.toggleFullscreen() },
        { divider: true },
        { label: 'Chế độ Smooth Pro (Đảo kính nổi)', icon: 'sparkles', action: () => this.updateSettings({ layout: 'smoothpro' }) },
        { label: 'Chế độ macOS Nova (Dock + Menu)', icon: 'os', action: () => this.updateSettings({ layout: 'macos' }) },
        { label: 'Chế độ Windows 11 Glass', icon: 'layout', action: () => this.updateSettings({ layout: 'win11' }) }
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
        { label: 'Đa nhiệm & Lọc cửa sổ (Alt+Tab)', icon: 'layers', action: () => this.openTaskView() },
        { label: 'Thu gọn tất cả về Desktop', icon: 'os', action: () => this.wm.minimizeAll() }
      ]);
    });

    document.getElementById('mb-skills').addEventListener('click', (e) => { e.stopPropagation(); this.openSkillLauncher(); });
    document.getElementById('mb-spotlight').addEventListener('click', (e) => { e.stopPropagation(); this.openSpotlight(); });
    document.getElementById('mb-quick').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('quick-settings'); });
    document.getElementById('mb-clock').addEventListener('click', (e) => { e.stopPropagation(); this.smooth.togglePanel('smooth-home-panel'); });

    const btnStart = document.getElementById('btn-start');
    btnStart.addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('start-menu'); });
    btnStart.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); this.smooth.openWinXMenu(e.clientX, e.clientY); });
    document.getElementById('btn-search-tb').addEventListener('click', (e) => { e.stopPropagation(); this.openSpotlight(); });
    document.getElementById('btn-quick-settings').addEventListener('click', (e) => { e.stopPropagation(); this.toggleFlyout('quick-settings'); });
    document.getElementById('btn-clock').addEventListener('click', (e) => { e.stopPropagation(); this.smooth.togglePanel('smooth-home-panel'); });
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

    const spotIn = document.getElementById('spotlight-input');
    spotIn.addEventListener('input', (e) => this._renderSpotlight(e.target.value));
    spotIn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && this._spotlightFirstAction) {
        e.preventDefault();
        this._spotlightFirstAction();
      }
    });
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

    // Enhanced Alt+Tab Task View (filter + 1-9 jump + Del close)
    document.getElementById('btn-task-view').addEventListener('click', () => this.openTaskView());
    document.getElementById('btn-close-task-view').addEventListener('click', () => document.getElementById('task-view').classList.add('hidden'));
    document.getElementById('btn-close-all-windows').addEventListener('click', () => { this.wm.closeAll(); this._renderTaskView(); });
    const tvFilter = document.getElementById('tv-filter-input');
    tvFilter.addEventListener('input', (e) => { this.tvSelectedIdx = 0; this._renderTaskView(e.target.value); });
    tvFilter.addEventListener('keydown', (e) => {
      const wins = this._tvVisibleWins || [];
      if (!wins.length) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        const pick = wins[this.tvSelectedIdx] || wins[0];
        document.getElementById('task-view').classList.add('hidden');
        this.wm.focus(pick.pid);
      } else if (e.key === 'Delete' && !tvFilter.value) {
        e.preventDefault();
        const pick = wins[this.tvSelectedIdx];
        if (pick) { this.wm.close(pick.pid); this._renderTaskView(); }
      } else if (/^[1-9]$/.test(e.key) && !tvFilter.value) {
        const pick = wins[Number(e.key) - 1];
        if (pick) {
          e.preventDefault();
          document.getElementById('task-view').classList.add('hidden');
          this.wm.focus(pick.pid);
        }
      }
    });

    const startIn = document.getElementById('start-search');
    startIn.addEventListener('input', (e) => this._renderStartMenu(e.target.value));
    startIn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && startIn.value.trim()) {
        const cmds = this._buildSpotlightSmartCommands(startIn.value.trim());
        if (cmds.length) { e.preventDefault(); this.closeFlyouts(); cmds[0].run(); }
      }
    });
    document.getElementById('start-user-btn').addEventListener('click', () => this.openApp('settings'));
    document.getElementById('btn-start-lock').addEventListener('click', () => this.lockScreen());
    document.getElementById('btn-start-restart').addEventListener('click', () => this.restartSystem());
    document.getElementById('btn-start-shutdown').addEventListener('click', () => this.shutdownSystem());

    document.getElementById('btn-power-on').addEventListener('click', () => {
      document.getElementById('power-status').textContent = 'Đang khởi động macOS Nova 4.0 Smooth Pro...';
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

    document.getElementById('cal-prev').addEventListener('click', () => { this.calViewDate.setMonth(this.calViewDate.getMonth() - 1); this._renderCalendar(); });
    document.getElementById('cal-next').addEventListener('click', () => { this.calViewDate.setMonth(this.calViewDate.getMonth() + 1); this._renderCalendar(); });
    document.getElementById('btn-clear-notifs').addEventListener('click', () => {
      this.notifications = [];
      document.getElementById('notif-badge').classList.add('hidden');
      this._renderNotifCenter();
    });

    const syncNet = () => {
      const online = navigator.onLine;
      const ico = online ? 'wifi' : 'wifiOff';
      for (const [id, sz] of [['tray-wifi-icon', 15], ['mb-wifi-icon', 14]]) {
        const el = document.getElementById(id);
        if (el) { el.innerHTML = ''; el.appendChild(iconEl(ico, sz)); }
      }
      this.smooth?.renderBars();
      this.smooth?.renderQuickSettingsEnhanced();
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
      const topOff = this.settings.layout === 'macos' ? 28 : 0;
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
      if (e.target.closest('.os-window, #iphone-dynamic-island')) return;
      e.preventDefault();
      for (const file of Array.from(e.dataTransfer?.files || [])) {
        if (file.size > 50 * 1024 * 1024) { this.toast(`"${file.name}" vượt quá 50 MB`, 'error'); continue; }
        const isBin = isBinaryFileName(file.name, file.type);
        const content = await new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result); r.onerror = () => rej(new Error('Lỗi đọc tệp'));
          if (isBin) r.readAsDataURL(file); else r.readAsText(file);
        }).catch(() => null);
        if (content !== null) {
          this.vfs.writeFile(this.vfs.uniquePath('/Desktop', file.name), content, file.type || guessMime(file.name));
          this.toast(`Đã lưu "${file.name}" lên Màn hình chính (IndexedDB)`);
        }
      }
    });

    desktop.addEventListener('click', (e) => {
      if (e.target.closest('#iphone-dynamic-island')) return;
      this.closeFlyouts();
      this.dynamicIsland?.collapse();
      if (this.selectedDesktopKey && !e.target.closest('.desk-icon')) {
        this.selectedDesktopKey = null;
        document.querySelectorAll('#desktop-icons .desk-icon.selected').forEach((el) => el.classList.remove('selected'));
      }
    });

    desktop.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.os-window, .desk-icon, .widget-card, #iphone-dynamic-island')) return;
      e.preventDefault();
      this.showContextMenu(e.clientX, e.clientY, [
        { label: 'Mở Antigravity Studio', icon: 'sparkles', action: () => this.openApp('antigravity') },
        { label: 'Mở Đọc Tệp Pro (PDF/PPTX/ZIP)', icon: 'bookOpen', action: () => this.openApp('filereader') },
        { label: 'Cài đặt EXE & x86/DOS', icon: 'package', action: () => this.openApp('exerunner') },
        { label: 'Lưu phiên ngay (IndexedDB)', icon: 'save', action: () => this.saveWorkspaceNow(true) },
        { divider: true },
        {
          label: 'Thư mục mới', icon: 'folder',
          action: async () => {
            const name = await this.prompt('Thư mục mới', 'Nhập tên thư mục mới:', 'Thu_muc_moi');
            if (name) { try { this.vfs.mkdir(normalizePath(name, '/Desktop')); } catch (err) { this.toast(err.message, 'error'); } }
          }
        },
        { label: 'Sắp xếp gọn biểu tượng', icon: 'grid', action: () => this.tidyDesktopIcons() },
        { label: 'Chụp màn hình (bay vào Dynamic Island)', icon: 'screenshot', action: () => this.smooth.captureDesktopScreenshot() },
        { label: 'Chọn màu màn hình', icon: 'eyedropper', action: () => this.smooth.openColorPicker() },
        { divider: true },
        { label: 'Bảng Home Smooth Pro', icon: 'home', action: () => this.smooth.togglePanel('smooth-home-panel') },
        { label: 'Bảng Hạn mức AI', icon: 'bot', action: () => this.smooth.togglePanel('smooth-ai-panel') },
        { label: 'Lịch sử Clipboard (Alt+V)', icon: 'clipboard', action: () => this.smooth.openClipboardModal() },
        { label: 'Cài đặt Giao diện & Lưu trữ...', icon: 'sliders', action: () => this.openApp('settings') },
        { divider: true },
        { label: this.settings.showWidgets === false ? 'Hiện Widgets màn hình' : 'Ẩn Widgets màn hình', icon: 'widget', action: () => this.updateSettings({ showWidgets: this.settings.showWidgets === false }) },
        { label: 'Mở Terminal tại Desktop', icon: 'terminal', action: () => this.openApp('terminal', { cwd: '/Desktop' }) },
        { label: 'Lấy thông tin máy tính này', icon: 'info', action: () => this.openAboutMac() }
      ]);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.flyout, #taskbar, #smooth-bar, #macos-menubar, #context-menu, .spotlight-box, .sp-clip-box, .sp-cp-box, .about-mac-card, #virtual-trackpad, #pc-bar, #iphone-dynamic-island')) {
        this.closeFlyouts();
        this.dynamicIsland?.collapse();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (this.smooth?.handleClipboardKeydown(e)) return;
      const k = e.key.toLowerCase();
      if (e.altKey && e.code === 'Space') { e.preventDefault(); this.dynamicIsland?.toggleExpand(); }
      else if ((e.ctrlKey || e.metaKey) && e.shiftKey && k === 'k') { e.preventDefault(); this.openSkillLauncher(); }
      else if ((e.ctrlKey || e.metaKey) && e.shiftKey && k === 'v') { e.preventDefault(); this.smooth.openClipboardModal(); }
      else if (e.altKey && k === 'v') { e.preventDefault(); this.smooth.openClipboardModal(); }
      else if (e.altKey && k === 's') { e.preventDefault(); this.openSkillLauncher(); }
      else if (e.altKey && k === 'h') { e.preventDefault(); this.smooth.togglePanel('smooth-home-panel'); }
      else if (e.altKey && k === 'a') { e.preventDefault(); this.toggleFlyout('quick-settings'); }
      else if (e.altKey && k === 'i') { e.preventDefault(); this.smooth.togglePanel('smooth-ai-panel'); }
      else if (e.altKey && k === 'x') { e.preventDefault(); this.smooth.openWinXMenu(90, 520); }
      else if ((e.ctrlKey || e.metaKey) && k === 'k') { e.preventDefault(); this.openSpotlight(); }
      else if (e.altKey && e.key === 'Tab') { e.preventDefault(); this.openTaskView(); }
      else if (e.key === 'Escape') {
        this.closeFlyouts();
        this.dynamicIsland?.collapse();
        document.getElementById('launchpad').classList.add('hidden');
        document.getElementById('task-view').classList.add('hidden');
      }
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.novaOS = new NovaOS();
});
