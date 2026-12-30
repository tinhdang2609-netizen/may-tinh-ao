// Smooth Pro UI Shell Controller — Floating Glass Islands Bar, Dynamic Home Pill & Panel,
// AI Plan Limits (Antigravity/Claude/Codex/Custom), Bluetooth Battery Rings, Per-App CPU/RAM/GPU/Disk/Net,
// Smart Clipboard History + Scannable QR, Rich Weather Popover, Screenshot Fly-in, Color Picker & Quick Settings

import { h, iconEl, appIconEl, playTone, formatBytes, escHtml } from './utils.js';
import { fetchLiveWeather, weatherCodeText } from './apps-media.js';
import {
  ClipboardStore, AIQuotaStore, BluetoothStore, HomeTodoStore,
  OPENAI_COLORS, DEFAULT_ISLANDS,
  parseTimerDuration, formatCountdown, parseQuickEvent, extractOtpCode,
  hexToColorInfo, solarToLunarVN, qrToSvg, formatResetCountdown, toIsoDate
} from './smooth-core.js';

const CALENDAR_VFS_PATH = '/Documents/calendar_events.json';
const SCREEN_TIME_KEY = 'novaos_screentime_v1';

const BUILTIN_WEATHER_CITIES = [
  { name: 'Hà Nội', lat: 21.0285, lon: 105.8542 },
  { name: 'TP. Hồ Chí Minh', lat: 10.8231, lon: 106.6297 },
  { name: 'Đà Nẵng', lat: 16.0544, lon: 108.2022 },
  { name: 'Suwon', lat: 37.2636, lon: 127.0286 },
  { name: 'Seoul', lat: 37.5665, lon: 126.978 },
  { name: 'Tokyo', lat: 35.6762, lon: 139.6503 }
];

const HOME_TRACKS = [
  { id: 'northern', title: 'Northern Lights', artist: 'The Quiet Hours • Lo-Fi', duration: 214, tempo: 480, wave: 'triangle', grad: 'linear-gradient(135deg,#6366f1,#ec4899,#f59e0b)', notes: [261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66] },
  { id: 'hanoi', title: 'Đêm Hà Nội — Synthwave', artist: 'Nova Studio', duration: 196, tempo: 320, wave: 'sawtooth', grad: 'linear-gradient(135deg,#0ea5e9,#6366f1,#1e1b4b)', notes: [196.0, 246.94, 293.66, 392.0, 329.63, 293.66, 246.94, 220.0] },
  { id: 'aurora', title: 'Mưa Cực Quang — Piano', artist: 'Smooth Ambient', duration: 242, tempo: 580, wave: 'sine', grad: 'linear-gradient(135deg,#10b981,#06b6d4,#0f172a)', notes: [220.0, 261.63, 329.63, 392.0, 329.63, 293.66, 246.94, 220.0] },
  { id: 'dawn', title: 'Bình Minh Êm Dịu', artist: 'Electric Keys', duration: 185, tempo: 500, wave: 'sine', grad: 'linear-gradient(135deg,#f59e0b,#ef4444,#7c3aed)', notes: [349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0] }
];

function relativeAge(ts) {
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 45) return 'vừa xong';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} phút`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} giờ`;
  return `${Math.floor(hr / 24)} ngày`;
}

// Bespoke Provider Logo SVGs (inspired by LobeHub clean geometric marks)
function providerLogoSvg(provider, size = 18, openaiHex = '#10b981') {
  if (provider === 'antigravity') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><defs><linearGradient id="agG" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse"><stop stop-color="#38bdf8"/><stop offset=".5" stop-color="#8b5cf6"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs><path d="M12 2.8 19.6 19.5c.4.9-.5 1.7-1.4 1.2L12 17.2l-6.2 3.5c-.9.5-1.8-.3-1.4-1.2L12 2.8Z" fill="url(#agG)"/><circle cx="12" cy="11.5" r="2.2" fill="#fff"/></svg>`;
  }
  if (provider === 'claude') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><g stroke="#e07a5f" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/></g><circle cx="12" cy="12" r="2.4" fill="#f4a261"/></svg>`;
  }
  if (provider === 'codex') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" stroke="${openaiHex}" stroke-width="2"/><path d="M8.5 10.5 12 8.5l3.5 2v3L12 15.5l-3.5-2v-3Z" stroke="${openaiHex}" stroke-width="1.8"/><path d="M12 3.5v5M19.3 7.8l-3.8 2.7M19.3 16.2l-3.8-2.7M12 20.5v-5M4.7 16.2l3.8-2.7M4.7 7.8l3.8 2.7" stroke="${openaiHex}" stroke-width="1.4"/></svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" stroke="#38bdf8" stroke-width="2"/><path d="M9 12h6M12 9v6" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/></svg>`;
}

// Crisp Circular Progress Ring SVG (used for AI Quotas & Bluetooth Batteries)
function ringSvg(pct, { size = 24, stroke = 2.6, color = '#38bdf8', track = 'rgba(148,163,184,0.25)' } = {}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct));
  const dash = ((100 - p) / 100) * c;
  return `<svg class="sp-ring-svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
      stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${dash.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
  </svg>`;
}

function quotaColor(pct) {
  if (pct <= 20) return '#f43f5e';
  if (pct <= 45) return '#f59e0b';
  return '#10b981';
}

function miniSparklineSvg(values, color = '#8b5cf6', w = 44, ht = 16) {
  if (!values.length) return '';
  const pts = values.slice(-18).map((v, i, arr) => {
    const x = (i / Math.max(1, arr.length - 1)) * w;
    const y = ht - (Math.max(0, Math.min(100, v)) / 100) * (ht - 3) - 1.5;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `<svg width="${w}" height="${ht}" viewBox="0 0 ${w} ${ht}" class="sp-spark" aria-hidden="true"><polyline fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/></svg>`;
}

export class SmoothProController {
  constructor(os) {
    this.os = os;
    this.clipboard = new ClipboardStore();
    this.ai = new AIQuotaStore();
    this.bt = new BluetoothStore();
    this.todos = new HomeTodoStore();

    // Media player state (persistent across windows!)
    this.media = {
      idx: 0,
      playing: false,
      elapsed: 48,
      audioCtx: null,
      gain: null,
      synthTimer: null,
      stepIdx: 0,
      customAudio: null,
      tracks: [...HOME_TRACKS]
    };

    // Focus / Countdown Timer state
    this.timer = {
      active: false,
      paused: false,
      isFocus: false,
      totalSec: 0,
      remainSec: 0,
      label: 'Hẹn giờ'
    };

    // Screenshot fly-in state
    this.lastShot = null; // { dataUrl, vfsPath, ts, expiresAt }

    // Telemetry state
    this.telemetry = {
      cpu: 14,
      ramPct: 38,
      ramGb: 6.1,
      gpu: 11,
      gpuTemp: 44,
      gpuVram: 1.4,
      netDown: 2.4,
      netUp: 0.6,
      cpuHist: new Array(32).fill(12),
      ramHist: new Array(32).fill(36),
      gpuHist: new Array(32).fill(10),
      netHist: new Array(32).fill(15),
      perApp: []
    };

    // Weather state
    this.weatherCity = BUILTIN_WEATHER_CITIES[0];
    this.weatherData = null;

    // UI transient states
    this.homeTab = 'stash'; // 'stash' | 'todo' | 'notif'
    this.homeCalMode = 'week'; // 'week' | 'month'
    this.homeSelectedDate = toIsoDate(new Date());
    this.resTab = 'overview'; // 'overview' | 'cpu' | 'ram' | 'gpu' | 'disk' | 'net' | 'ai'
    this.clipCategory = 'all';
    this.clipQuery = '';
    this.clipSelectedId = this.clipboard.getAll()[0]?.id || null;
    this.clipShowQr = false;
    this.qsSubView = null; // null | 'wifi' | 'bt' | 'sound' | 'power'
    this.wifiSelected = 'Nova-5G-Studio';
    this.audioOutput = 'Loa MacBook Pro';
    this.appVolumes = { system: 70, music: 80 };
    this.screenTime = this._loadScreenTime();
    this._customAiOpen = false;
    this._prevQuietBeforeFocus = false;

    this._bindGlobalCapture();
    this._bindStaticButtons();
    this._refreshWeather();

    this.clipboard.subscribe(() => {
      this.renderBars();
      this.renderHomePanelIfOpen();
      this.renderClipboardModalIfOpen();
    });
    this.ai.subscribe(() => {
      this.renderBars();
      this.renderAIPanelIfOpen();
      this.renderResourcesIfOpen();
    });
    this.bt.subscribe(() => {
      this.renderBars();
      this.renderBluetoothPanelIfOpen();
      this.renderQuickSettingsEnhanced();
    });
    this.todos.subscribe(() => {
      this.renderHomePanelIfOpen();
    });

    // 1-second tick for timer, media progress, screen time & pill status
    setInterval(() => this._tick1s(), 1000);
    // 2-second telemetry sampling
    this._sampleTelemetry();
    setInterval(() => this._sampleTelemetry(), 2000);
  }

  _loadScreenTime() {
    const today = toIsoDate(new Date());
    try {
      const raw = JSON.parse(localStorage.getItem(SCREEN_TIME_KEY) || '{}');
      if (raw.date === today && raw.apps) return raw;
    } catch { /* ignore */ }
    return { date: today, apps: { 'Smooth Pro Shell': 180, 'Finder': 95 } };
  }

  _saveScreenTime() {
    try { localStorage.setItem(SCREEN_TIME_KEY, JSON.stringify(this.screenTime)); } catch { /* ignore */ }
  }

  _bindGlobalCapture() {
    // Capture copy events inside the Virtual PC into Clipboard History & OTP detector
    document.addEventListener('copy', () => {
      setTimeout(() => {
        const sel = window.getSelection?.()?.toString?.() || '';
        if (sel.trim()) {
          const added = this.clipboard.add({ content: sel.trim(), meta: 'Sao chép trong máy ảo' });
          if (added?.type === 'otp') {
            this.os.toast(`Phát hiện mã OTP: ${added.content} — bấm trên ô Home để sao chép!`);
          }
        }
      }, 20);
    });

    // Intercept OS toasts for OTP code auto-detection
    const origToast = this.os.toast.bind(this.os);
    this.os.toast = (message, kind = 'info') => {
      const cfg = this.os.getSettings();
      const otp = extractOtpCode(message);
      if (otp) {
        this.clipboard.add({ content: otp, type: 'otp', meta: 'Mã từ Thông báo' });
      }
      if (cfg.quietMode && kind !== 'error') {
        // Still record in notification center silently without popup banner!
        this.os.notifications.unshift({ id: Date.now() + Math.random(), message, kind, time: Date.now() });
        if (this.os.notifications.length > 30) this.os.notifications.pop();
        const badge = document.getElementById('notif-badge');
        if (badge) {
          badge.textContent = this.os.notifications.length > 9 ? '9+' : String(this.os.notifications.length);
          badge.classList.remove('hidden');
        }
        this.renderHomePanelIfOpen();
        return;
      }
      origToast(message, kind);
      this.renderHomePanelIfOpen();
    };
  }

  _bindStaticButtons() {
    // Top macOS Menu Bar Smooth Pro hooks
    document.getElementById('mb-smooth-pill')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.togglePanel('smooth-home-panel');
    });
    document.getElementById('mb-res-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openResourcesPanel('cpu');
    });
    document.getElementById('mb-ai-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.togglePanel('smooth-ai-panel');
    });
    document.getElementById('mb-bt-wrap')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.togglePanel('smooth-bt-panel');
    });
    document.getElementById('mb-clip-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openClipboardModal();
    });

    // Phone helper bar shortcuts
    document.getElementById('pc-btn-home')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.togglePanel('smooth-home-panel');
    });
    document.getElementById('pc-btn-clip')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openClipboardModal();
    });

    // Clipboard modal backdrop close & search/keyboard
    const clipBd = document.getElementById('smooth-clipboard-modal');
    clipBd?.addEventListener('click', (e) => {
      if (e.target === clipBd) clipBd.classList.add('hidden');
    });
    const colorBd = document.getElementById('smooth-colorpicker-modal');
    colorBd?.addEventListener('click', (e) => {
      if (e.target === colorBd) colorBd.classList.add('hidden');
    });

    // Mouse wheel over taskbar tray / status adjusts volume!
    const handleWheelVol = (e) => {
      e.preventDefault();
      const cur = Number(this.os.getSettings().volume ?? 65);
      const next = Math.max(0, Math.min(100, cur + (e.deltaY < 0 ? 5 : -5)));
      this.os.updateSettings({ volume: next, soundEnabled: next > 0 });
      this.os.toast(`Âm lượng: ${next}%`);
    };
    document.getElementById('btn-quick-settings')?.addEventListener('wheel', handleWheelVol, { passive: false });
    document.getElementById('btn-quick-settings')?.addEventListener('auxclick', (e) => {
      if (e.button === 1) {
        e.preventDefault();
        const on = this.os.getSettings().soundEnabled === false;
        this.os.updateSettings({ soundEnabled: on });
        this.os.toast(on ? 'Đã bật tiếng' : 'Đã tắt tiếng');
      }
    });
  }

  getAllPanelIds() {
    return [
      'smooth-home-panel', 'smooth-ai-panel', 'smooth-resources-panel',
      'smooth-bt-panel', 'smooth-weather-panel', 'smooth-clipboard-modal',
      'smooth-colorpicker-modal'
    ];
  }

  closeAllPanels() {
    for (const id of this.getAllPanelIds()) {
      document.getElementById(id)?.classList.add('hidden');
    }
  }

  togglePanel(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const wasHidden = el.classList.contains('hidden');
    this.os.closeFlyouts();
    this.closeAllPanels();
    if (wasHidden) {
      el.classList.remove('hidden');
      if (id === 'smooth-home-panel') this.renderHomePanel();
      else if (id === 'smooth-ai-panel') this.renderAIPanel();
      else if (id === 'smooth-resources-panel') this.renderResourcesPanel();
      else if (id === 'smooth-bt-panel') this.renderBluetoothPanel();
      else if (id === 'smooth-weather-panel') this.renderWeatherPanel();
    }
  }

  openResourcesPanel(tab = 'overview') {
    this.resTab = tab;
    const el = document.getElementById('smooth-resources-panel');
    if (!el) return;
    const wasOpenSame = !el.classList.contains('hidden');
    this.os.closeFlyouts();
    this.closeAllPanels();
    if (!wasOpenSame || tab !== 'overview') {
      el.classList.remove('hidden');
      this.renderResourcesPanel();
    }
  }

  // ============================================================================
  // TELEMETRY SAMPLING (CPU, RAM, GPU, DISK, NETWORK & PER-APP BREAKDOWN)
  // ============================================================================
  _sampleTelemetry() {
    const wins = this.os.wm.getAll();
    const powerMode = this.os.getSettings().powerMode || 'balanced';
    const mult = powerMode === 'performance' ? 1.15 : (powerMode === 'efficiency' ? 0.8 : 1.0);

    const perApp = [
      { pid: 0, appId: 'settings', name: 'Smooth Pro Shell', cpu: +(0.4 + Math.random() * 0.25).toFixed(1), memMb: 26 + wins.length, system: true },
      { pid: 1, appId: 'terminal', name: 'NovaOS Compositor', cpu: +(0.9 + Math.random() * 0.4).toFixed(1), memMb: 48, system: true }
    ];

    let totalCpu = perApp[0].cpu + perApp[1].cpu;
    let totalRam = perApp[0].memMb + perApp[1].memMb + 1850; // base OS memory in MB
    for (const w of wins) {
      const baseCpu = w.appId === 'linuxvm' ? 14 : (w.appId === 'browser' ? 6.5 : (w.appId === 'music' ? 3.2 : 2.1));
      const cpu = +Math.max(0.2, (baseCpu * mult + (Math.random() * 2.2 - 0.8))).toFixed(1);
      const mem = w.memMb || 95;
      totalCpu += cpu;
      totalRam += mem;
      perApp.push({ pid: w.pid, appId: w.appId, name: w.title, cpu, memMb: mem, system: false });
    }
    if (this.media.playing) totalCpu += 0.6;

    const cpuPct = Math.min(96, Math.max(1, Math.round(totalCpu)));
    const ramGb = +(totalRam / 1024).toFixed(1);
    const ramPct = Math.min(96, Math.max(12, Math.round((ramGb / 16) * 100)));
    const gpuPct = Math.min(92, Math.max(3, Math.round(5 + wins.length * 3.2 + (this.media.playing ? 4 : 0) + Math.random() * 4)));
    const gpuTemp = Math.min(82, Math.round(38 + gpuPct * 0.35));
    const gpuVram = +(0.8 + wins.length * 0.24).toFixed(1);
    const netDown = +(navigator.onLine ? (0.3 + Math.random() * (wins.some((w) => w.appId === 'browser') ? 14 : 2.8)) : 0).toFixed(1);
    const netUp = +(navigator.onLine ? (0.1 + Math.random() * 1.1) : 0).toFixed(1);

    this.telemetry.cpu = cpuPct;
    this.telemetry.ramPct = ramPct;
    this.telemetry.ramGb = ramGb;
    this.telemetry.gpu = gpuPct;
    this.telemetry.gpuTemp = gpuTemp;
    this.telemetry.gpuVram = gpuVram;
    this.telemetry.netDown = netDown;
    this.telemetry.netUp = netUp;
    this.telemetry.perApp = perApp.sort((a, b) => b.cpu - a.cpu);

    const pushShift = (arr, v) => { arr.push(v); if (arr.length > 32) arr.shift(); };
    pushShift(this.telemetry.cpuHist, cpuPct);
    pushShift(this.telemetry.ramHist, ramPct);
    pushShift(this.telemetry.gpuHist, gpuPct);
    pushShift(this.telemetry.netHist, Math.min(100, netDown * 6));

    this._patchTelemetryInBar();
    this.os.dynamicIsland?.patchLive();
    this.renderResourcesIfOpen();
  }

  _patchTelemetryInBar() {
    const t = this.telemetry;
    const mbRes = document.getElementById('mb-res-btn');
    if (mbRes) mbRes.textContent = `CPU ${t.cpu}% · RAM ${t.ramPct}%`;

    const cpuBtn = document.getElementById('sp-res-cpu');
    if (cpuBtn) cpuBtn.innerHTML = `<span class="sp-res-lbl">CPU</span><strong class="mono">${t.cpu}%</strong>${miniSparklineSvg(t.cpuHist, '#a78bfa', 36, 15)}`;

    const ramBtn = document.getElementById('sp-res-ram');
    if (ramBtn) ramBtn.innerHTML = `${ringSvg(t.ramPct, { size: 17, stroke: 2.3, color: t.ramPct > 80 ? '#f59e0b' : '#38bdf8' })}<strong class="mono">${t.ramPct}%</strong><span class="sp-res-sub">${t.ramGb}G</span>`;

    const gpuBtn = document.getElementById('sp-res-gpu');
    if (gpuBtn) {
      gpuBtn.title = `GPU ${t.gpu}% • ${t.gpuTemp}°C`;
      gpuBtn.innerHTML = `<span class="sp-res-lbl">GPU</span><strong class="mono">${t.gpu}%</strong>`;
    }

    const now = new Date();
    const hmEl = document.getElementById('sp-st-clock-hm');
    const dateEl = document.getElementById('sp-st-clock-date');
    if (hmEl) hmEl.textContent = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    if (dateEl) dateEl.textContent = now.toLocaleDateString('vi-VN', { weekday: 'short', day: 'numeric', month: 'numeric' });
  }

  _patchTimerInBar() {
    const formatted = formatCountdown(this.timer.remainSec);
    document.querySelectorAll('.sp-pill-timer-val').forEach((el) => {
      el.textContent = formatted;
    });
  }

  _tick1s() {
    // 1. Timer countdown
    if (this.timer.active && !this.timer.paused) {
      this.timer.remainSec = Math.max(0, this.timer.remainSec - 1);
      if (this.timer.remainSec <= 0) {
        const wasFocus = this.timer.isFocus;
        this.timer.active = false;
        this.timer.isFocus = false;
        if (wasFocus) {
          this.os.updateSettings({ quietMode: this._prevQuietBeforeFocus });
        }
        playTone('startup', (this.os.getSettings().volume ?? 65) / 100, this.os.getSettings().soundEnabled !== false);
        this.os.toast(wasFocus ? '🎯 Đã kết thúc phiên tập trung!' : '⏱ Hết giờ hẹn giờ!');
        this.renderQuickSettingsEnhanced();
        this.renderBars();
      } else {
        this._patchTimerInBar();
      }
      this.renderHomePanelIfOpen();
      this.os.dynamicIsland?.patchLive();
    }

    // 2. Media progress
    if (this.media.playing) {
      const tr = this.media.tracks[this.media.idx];
      if (this.media.customAudio && tr.blobUrl) {
        this.media.elapsed = Math.floor(this.media.customAudio.currentTime || 0);
      } else {
        this.media.elapsed += 1;
        if (this.media.elapsed >= tr.duration) this.nextTrack();
      }
      const prog = document.getElementById('sp-home-media-prog');
      const curT = document.getElementById('sp-home-media-cur');
      if (prog) prog.value = String(Math.min(tr.duration, this.media.elapsed));
      if (curT) curT.textContent = formatCountdown(this.media.elapsed);
    }

    // 3. Screenshot fly-in expiry
    if (this.lastShot && Date.now() > this.lastShot.expiresAt) {
      this.lastShot = null;
      this.renderBars();
    }

    // 4. Live Screen Time tracking
    const activeWin = this.os.wm.getByPid(this.os.wm.activePid);
    const appName = activeWin ? activeWin.title.split(' — ')[0] : 'Smooth Pro Shell';
    this.screenTime.apps[appName] = (this.screenTime.apps[appName] || 0) + 1;
    if (this.screenTime.apps[appName] % 15 === 0) this._saveScreenTime();

    // 5. Home panel live clock
    const homeClock = document.getElementById('sp-home-clock');
    if (homeClock && !document.getElementById('smooth-home-panel')?.classList.contains('hidden')) {
      homeClock.textContent = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    }
  }

  // ============================================================================
  // PERSISTENT GLOBAL MEDIA PLAYER ENGINE
  // ============================================================================
  _ensureAudio() {
    if (!this.media.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      this.media.audioCtx = new Ctx();
      this.media.gain = this.media.audioCtx.createGain();
      this._syncMediaVolume();
      this.media.gain.connect(this.media.audioCtx.destination);
    }
    if (this.media.audioCtx.state === 'suspended') this.media.audioCtx.resume();
    return true;
  }

  _syncMediaVolume() {
    if (!this.media.gain) return;
    const cfg = this.os.getSettings();
    const master = cfg.soundEnabled === false ? 0 : (Number(cfg.volume ?? 65) / 100);
    const appM = (this.appVolumes.music ?? 80) / 100;
    this.media.gain.gain.value = master * appM * 0.25;
    if (this.media.customAudio) this.media.customAudio.volume = Math.min(1, master * appM);
  }

  _playSynthNote(tr) {
    if (!this.media.audioCtx || !this.media.gain) return;
    const freq = tr.notes[this.media.stepIdx % tr.notes.length];
    this.media.stepIdx++;
    const now = this.media.audioCtx.currentTime;
    const osc = this.media.audioCtx.createOscillator();
    const env = this.media.audioCtx.createGain();
    const flt = this.media.audioCtx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = tr.wave === 'sawtooth' ? 950 : 1800;
    osc.type = tr.wave;
    osc.frequency.setValueAtTime(freq, now);
    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(0.28, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0008, now + (tr.tempo / 1000) * 1.4);
    osc.connect(flt); flt.connect(env); env.connect(this.media.gain);
    osc.start(now);
    osc.stop(now + (tr.tempo / 1000) * 1.45);
  }

  toggleMediaPlay() {
    if (this.media.playing) {
      this.pauseMedia();
    } else {
      this.startTrack(this.media.idx, false);
    }
  }

  pauseMedia() {
    if (this.media.synthTimer) { clearInterval(this.media.synthTimer); this.media.synthTimer = null; }
    if (this.media.customAudio) this.media.customAudio.pause();
    this.media.playing = false;
    this.renderBars();
    this.renderHomePanelIfOpen();
  }

  startTrack(idx, resetTime = true) {
    if (this.media.synthTimer) { clearInterval(this.media.synthTimer); this.media.synthTimer = null; }
    if (this.media.customAudio) this.media.customAudio.pause();
    this.media.idx = (idx + this.media.tracks.length) % this.media.tracks.length;
    if (resetTime) this.media.elapsed = 0;
    const tr = this.media.tracks[this.media.idx];
    this._ensureAudio();
    this._syncMediaVolume();
    if (tr.blobUrl) {
      if (!this.media.customAudio) {
        this.media.customAudio = new Audio();
        this.media.customAudio.addEventListener('ended', () => this.nextTrack());
      }
      this.media.customAudio.src = tr.blobUrl;
      this.media.customAudio.currentTime = this.media.elapsed;
      this.media.customAudio.play().catch(() => {});
    } else {
      this._playSynthNote(tr);
      this.media.synthTimer = setInterval(() => this._playSynthNote(tr), tr.tempo);
    }
    this.media.playing = true;
    this.renderBars();
    this.renderHomePanelIfOpen();
  }

  nextTrack() { this.startTrack(this.media.idx + 1, true); }
  prevTrack() { this.startTrack(this.media.idx - 1, true); }

  seekTrack(sec) {
    const tr = this.media.tracks[this.media.idx];
    this.media.elapsed = Math.max(0, Math.min(tr.duration, Number(sec) || 0));
    if (this.media.customAudio && tr.blobUrl) this.media.customAudio.currentTime = this.media.elapsed;
  }

  // ============================================================================
  // TIMER & FOCUS MODE CONTROLS
  // ============================================================================
  startTimer(seconds, isFocus = false) {
    const sec = Math.max(5, Math.min(86400, Math.round(seconds)));
    if (isFocus && !this.timer.isFocus) {
      this._prevQuietBeforeFocus = Boolean(this.os.getSettings().quietMode);
      this.os.updateSettings({ quietMode: true });
    }
    this.timer = {
      active: true,
      paused: false,
      isFocus: Boolean(isFocus),
      totalSec: sec,
      remainSec: sec,
      label: isFocus ? 'Tập trung' : 'Hẹn giờ'
    };
    this.os.toast(isFocus ? `🎯 Bắt đầu Tập trung ${Math.round(sec / 60)} phút (đã bật Im lặng)` : `⏱ Đã đặt hẹn giờ ${formatCountdown(sec)}`);
    this.renderBars();
    this.renderHomePanelIfOpen();
    this.renderQuickSettingsEnhanced();
  }

  toggleTimerPause() {
    if (!this.timer.active) return;
    this.timer.paused = !this.timer.paused;
    this.renderBars();
    this.renderHomePanelIfOpen();
  }

  stopTimer() {
    const wasFocus = this.timer.isFocus;
    this.timer.active = false;
    this.timer.paused = false;
    this.timer.isFocus = false;
    if (wasFocus) this.os.updateSettings({ quietMode: this._prevQuietBeforeFocus });
    this.renderBars();
    this.renderHomePanelIfOpen();
    this.renderQuickSettingsEnhanced();
  }

  // ============================================================================
  // WEATHER FETCHER (OPEN-METEO WITH HOURLY + 5-DAY FORECAST)
  // ============================================================================
  async _refreshWeather() {
    try {
      const { lat, lon } = this.weatherCity;
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=6`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Weather error');
      this.weatherData = await res.json();
    } catch {
      try {
        this.weatherData = await fetchLiveWeather(this.weatherCity.lat, this.weatherCity.lon);
      } catch { /* offline fallback */ }
    }
    this.renderBars();
    if (!document.getElementById('smooth-weather-panel')?.classList.contains('hidden')) {
      this.renderWeatherPanel();
    }
  }

  // ============================================================================
  // DYNAMIC HOME PILL CONTENT BUILDER (SHARED BY SMOOTH BAR & MAC MENU BAR)
  // ============================================================================
  _buildPillContent(compact = false) {
    const cfg = this.os.getSettings();
    const mode = cfg.homePillMode || 'greeting';

    // Priority 1: Recent screenshot fly-in!
    if (this.lastShot) {
      return h('span', { class: 'sp-pill-inner sp-pill-shot' },
        h('img', { src: this.lastShot.dataUrl, alt: 'Ảnh chụp', class: 'sp-pill-shot-thumb' }),
        h('span', { class: 'sp-pill-text' }, compact ? 'Ảnh chụp' : 'Ảnh chụp • Bấm chỉnh sửa')
      );
    }

    // Priority 2: Fresh OTP code (within 10 mins)
    const otp = this.clipboard.latestOtp(10 * 60_000);
    if (otp && mode !== 'hidden') {
      return h('span', { class: 'sp-pill-inner sp-pill-otp' },
        iconEl('shield', 13),
        h('strong', { class: 'mono' }, otp.content),
        h('span', {
          class: 'sp-pill-copy-chip',
          title: 'Sao chép mã ngay',
          onClick: (e) => {
            e.stopPropagation();
            navigator.clipboard?.writeText(otp.content.replace(/\s+/g, '')).catch(() => {});
            this.os.toast(`Đã sao chép mã ${otp.content}`);
          }
        }, iconEl('copy', 12))
      );
    }

    // Priority 3: Active Focus / Timer
    if (this.timer.active) {
      return h('span', { class: `sp-pill-inner ${this.timer.isFocus ? 'sp-pill-focus' : 'sp-pill-timer'}` },
        iconEl(this.timer.isFocus ? 'target' : 'timer', 13),
        h('strong', { class: 'mono sp-pill-timer-val' }, formatCountdown(this.timer.remainSec)),
        !compact ? h('span', { class: 'sp-pill-sub' }, this.timer.paused ? 'Tạm dừng' : this.timer.label) : null
      );
    }

    // Priority 4: Playing Music + Live Animated Sound Wave
    if (this.media.playing) {
      const tr = this.media.tracks[this.media.idx];
      return h('span', { class: 'sp-pill-inner sp-pill-music' },
        h('span', { class: 'sp-wave', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')),
        h('span', { class: 'sp-pill-text' }, compact ? tr.title.slice(0, 14) : tr.title.slice(0, 22))
      );
    }

    // Idle mode
    if (mode === 'icon') {
      return h('span', { class: 'sp-pill-inner' }, iconEl('home', 14));
    }
    const hr = new Date().getHours();
    const greet = hr < 11 ? 'Chào buổi sáng' : (hr < 14 ? 'Chào buổi trưa' : (hr < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'));
    const showName = cfg.showNameOnBar !== false;
    const label = showName ? `${greet}, ${cfg.username || 'Người dùng'}` : greet;
    return h('span', { class: 'sp-pill-inner' },
      iconEl('sparkles', 13),
      h('span', { class: 'sp-pill-text' }, compact ? (showName ? (cfg.username || 'Home') : 'Home') : label)
    );
  }

  // ============================================================================
  // RENDER FLOATING GLASS ISLANDS BAR (SMOOTH PRO) + MAC/WIN COMPACT WIDGETS
  // ============================================================================
  renderBars() {
    this._syncMediaVolume();
    const cfg = this.os.getSettings();
    const aiEnabled = this.ai.getEnabled();
    const btConn = this.bt.getConnected();

    // 1. Update macOS Top Menu Bar compact widgets (always live when in macOS mode!)
    const mbPill = document.getElementById('mb-smooth-pill');
    if (mbPill) {
      mbPill.innerHTML = '';
      mbPill.appendChild(this._buildPillContent(true));
      mbPill.classList.toggle('hidden', cfg.homePillMode === 'hidden');
    }
    const mbRes = document.getElementById('mb-res-btn');
    if (mbRes) {
      mbRes.textContent = `CPU ${this.telemetry.cpu}% · RAM ${this.telemetry.ramPct}%`;
    }
    const mbAi = document.getElementById('mb-ai-btn');
    if (mbAi && aiEnabled.length) {
      const agy = aiEnabled.find((s) => s.provider === 'antigravity') || aiEnabled[0];
      const prim = this.ai.getPrimaryWindow(agy, cfg.aiAgyGroup || 'auto');
      mbAi.innerHTML = `${ringSvg(prim.remainingPct, { size: 15, stroke: 2.2, color: quotaColor(prim.remainingPct) })}<span>AI ${prim.remainingPct}%</span>`;
    }
    const mbBt = document.getElementById('mb-bt-wrap');
    if (mbBt) {
      mbBt.innerHTML = '';
      if (btConn.length) {
        const first = btConn[0];
        const col = first.battery <= 20 ? '#f43f5e' : '#38bdf8';
        const wrap = h('span', { class: 'sp-mb-bt', title: `${first.name}: ${first.battery}%` });
        wrap.innerHTML = `${ringSvg(first.battery, { size: 16, stroke: 2.2, color: col })}<span>${first.battery}%</span>`;
        mbBt.appendChild(wrap);
      } else {
        mbBt.appendChild(iconEl('bluetooth', 14));
      }
    }

    // 2. Render Full Smooth Pro Floating Glass Islands Bar (#smooth-bar)
    const bar = document.getElementById('smooth-bar');
    if (!bar) return;
    if (cfg.layout !== 'smoothpro') return;

    const islandsCfg = Array.isArray(cfg.islands) && cfg.islands.length ? cfg.islands : DEFAULT_ISLANDS;
    bar.innerHTML = '';

    for (const isl of islandsCfg) {
      if (!isl.visible) continue;
      if (isl.id === 'apps') {
        bar.appendChild(this._buildAppsIsland());
      } else if (isl.id === 'home') {
        if (cfg.homePillMode === 'hidden') continue;
        if (cfg.homePillMode === 'hideEmpty' && !this.media.playing && !this.timer.active && !this.lastShot && !this.clipboard.latestOtp()) continue;
        bar.appendChild(this._buildHomeIsland());
      } else if (isl.id === 'resources') {
        bar.appendChild(this._buildResourcesIsland(cfg));
      } else if (isl.id === 'ai') {
        if (aiEnabled.length) bar.appendChild(this._buildAIIsland(cfg, aiEnabled));
      } else if (isl.id === 'bluetooth') {
        bar.appendChild(this._buildBluetoothIsland(btConn));
      } else if (isl.id === 'status') {
        bar.appendChild(this._buildStatusIsland());
      }
    }
  }

  _buildAppsIsland() {
    const openWins = this.os.wm.getAll();
    const pinnedIds = ['antigravity', 'explorer', 'filereader', 'keynote', 'editor', 'exerunner', 'settings'];
    const extraIds = [...new Set(openWins.map((w) => w.appId).filter((id) => !pinnedIds.includes(id)))];

    const island = h('div', { class: 'sp-island sp-island-apps' });

    // Start Button (left-click Start menu, right-click Win+X Power Tools)
    island.appendChild(h('button', {
      type: 'button',
      class: 'sp-app-btn sp-start-btn',
      title: 'Start & Tìm kiếm (Chuột phải: Công cụ Win+X)',
      onClick: (e) => { e.stopPropagation(); this.os.toggleFlyout('start-menu'); },
      onContextmenu: (e) => { e.preventDefault(); e.stopPropagation(); this.openWinXMenu(e.clientX, e.clientY); }
    }, iconEl('grid', 17)));

    // 1-Tap Quick Skill Launcher button
    island.appendChild(h('button', {
      type: 'button',
      class: 'sp-app-btn sp-skill-btn',
      title: 'Kích hoạt nhanh 40 Skill (Alt+S)',
      onClick: (e) => { e.stopPropagation(); this.os.openSkillLauncher(); }
    }, iconEl('sparkles', 16)));

    for (const id of [...pinnedIds, ...extraIds]) {
      const appWins = openWins.filter((w) => w.appId === id);
      const isRun = appWins.length > 0;
      const isAct = appWins.some((w) => w.pid === this.os.wm.activePid && !w.minimized);
      const btn = h('button', {
        type: 'button',
        class: `sp-app-btn ${isRun ? 'running' : ''} ${isAct ? 'active' : ''}`,
        title: id,
        onClick: (e) => {
          e.stopPropagation();
          this.os.closeFlyouts();
          this.closeAllPanels();
          if (!appWins.length) {
            btn.classList.add('hop');
            setTimeout(() => btn.classList.remove('hop'), 450);
            this.os.openApp(id);
            return;
          }
          const top = appWins[appWins.length - 1];
          if (top.pid === this.os.wm.activePid && !top.minimized) this.os.wm.minimize(top.pid);
          else this.os.wm.focus(top.pid);
        },
        onAuxclick: (e) => {
          if (e.button === 1) {
            e.preventDefault();
            if (this.os.getSettings().middleClickClose && appWins.length) {
              appWins.forEach((w) => this.os.wm.close(w.pid));
            } else {
              this.os.openApp(id);
            }
          }
        },
        onContextmenu: (e) => {
          e.preventDefault(); e.stopPropagation();
          const menu = [{ label: 'Mở cửa sổ mới', icon: 'plus', action: () => this.os.openApp(id) }];
          if (appWins.length) {
            menu.push({ label: `Đóng mọi cửa sổ (${appWins.length})`, icon: 'x', danger: true, action: () => appWins.forEach((w) => this.os.wm.close(w.pid)) });
          }
          menu.push({ divider: true }, { label: 'Bố cục Taskbar...', icon: 'sliders', action: () => this.os.openApp('settings', { tab: 'taskbar' }) });
          this.os.showContextMenu(e.clientX, e.clientY, menu);
        }
      }, appIconEl(id, 24), h('span', { class: 'sp-app-dot' }));
      island.appendChild(btn);
    }

    // Recycle Bin right on the Glass Dock (PixelPerch v1.4.1 inspired!)
    const trashCount = (() => { try { return this.os.vfs.ls('/Trash').length; } catch { return 0; } })();
    island.appendChild(h('button', {
      type: 'button',
      class: 'sp-app-btn sp-trash-btn',
      title: `Thùng rác (${trashCount} mục)`,
      onClick: (e) => { e.stopPropagation(); this.os.openApp('explorer', { path: '/Trash' }); }
    }, appIconEl('trash', 22)));

    return island;
  }

  _buildHomeIsland() {
    const pill = h('button', {
      type: 'button',
      class: `sp-island sp-island-home ${this.timer.isFocus ? 'is-focus' : ''} ${this.media.playing ? 'is-music' : ''}`,
      title: 'Mở Bảng Home tiếng Việt (Nhạc, Hẹn giờ, Khay tạm, Việc cần làm, Lịch) — Kéo thả tệp vào đây!',
      onClick: (e) => { e.stopPropagation(); this.togglePanel('smooth-home-panel'); },
      onContextmenu: (e) => {
        e.preventDefault(); e.stopPropagation();
        this.os.showContextMenu(e.clientX, e.clientY, [
          { label: 'Mở bảng Home', icon: 'home', action: () => this.togglePanel('smooth-home-panel') },
          { label: 'Lịch sử Clipboard (Alt+V)', icon: 'clipboard', action: () => this.openClipboardModal() },
          { label: 'Tập trung 25 phút', icon: 'target', action: () => this.startTimer(25 * 60, true) },
          { label: 'Chụp màn hình nhanh', icon: 'screenshot', action: () => this.captureDesktopScreenshot() },
          { divider: true },
          { label: 'Cài đặt Ô Home...', icon: 'settings', action: () => this.os.openApp('settings', { tab: 'taskbar' }) }
        ]);
      }
    }, this._buildPillContent(false));

    // Allow dropping files directly onto the Home Pill!
    pill.addEventListener('dragover', (e) => { e.preventDefault(); pill.classList.add('drag-over'); });
    pill.addEventListener('dragleave', () => pill.classList.remove('drag-over'));
    pill.addEventListener('drop', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      pill.classList.remove('drag-over');
      for (const file of Array.from(e.dataTransfer?.files || [])) {
        if (file.size > 1.8 * 1024 * 1024) { this.os.toast(`"${file.name}" vượt 1.8 MB`, 'error'); continue; }
        const isImg = file.type.startsWith('image/');
        const data = await new Promise((res) => {
          const r = new FileReader();
          r.onload = () => res(r.result);
          r.onerror = () => res(null);
          if (isImg) r.readAsDataURL(file); else r.readAsText(file);
        });
        if (data !== null) {
          const dest = this.os.vfs.uniquePath('/Desktop', file.name);
          this.os.vfs.writeFile(dest, data, file.type || 'text/plain');
          this.clipboard.add({
            type: isImg ? 'image' : 'file',
            content: isImg ? data : file.name,
            meta: `${dest} • ${formatBytes(file.size)}`,
            vfsPath: dest
          });
          this.os.toast(`Đã thả "${file.name}" vào Khay tạm & /Desktop`);
        }
      }
    });
    return pill;
  }

  _buildResourcesIsland(cfg) {
    const t = this.telemetry;
    const island = h('div', {
      class: 'sp-island sp-island-res',
      onContextmenu: (e) => {
        e.preventDefault(); e.stopPropagation();
        this.os.showContextMenu(e.clientX, e.clientY, [
          { label: 'Chi tiết CPU & Ứng dụng', icon: 'cpu', action: () => this.openResourcesPanel('cpu') },
          { label: 'Chi tiết RAM', icon: 'activity', action: () => this.openResourcesPanel('ram') },
          { label: 'Chi tiết GPU', icon: 'gpu', action: () => this.openResourcesPanel('gpu') },
          { label: 'Mở Giám sát hoạt động', icon: 'sliders', action: () => this.os.openApp('taskmgr') },
          { divider: true },
          { label: 'Bố cục Taskbar...', icon: 'layout', action: () => this.os.openApp('settings', { tab: 'taskbar' }) }
        ]);
      }
    });

    // CPU with mini sparkline
    const cpuBtn = h('button', {
      type: 'button', id: 'sp-res-cpu', class: 'sp-res-chip', title: 'Xem biểu đồ CPU chi tiết từng ứng dụng',
      onClick: (e) => { e.stopPropagation(); this.openResourcesPanel('cpu'); }
    });
    cpuBtn.innerHTML = `<span class="sp-res-lbl">CPU</span><strong class="mono">${t.cpu}%</strong>${miniSparklineSvg(t.cpuHist, '#a78bfa', 36, 15)}`;
    island.appendChild(cpuBtn);

    // RAM with mini ring + GB
    const ramBtn = h('button', {
      type: 'button', id: 'sp-res-ram', class: 'sp-res-chip', title: 'Xem biểu đồ RAM chi tiết từng ứng dụng',
      onClick: (e) => { e.stopPropagation(); this.openResourcesPanel('ram'); }
    });
    ramBtn.innerHTML = `${ringSvg(t.ramPct, { size: 17, stroke: 2.3, color: t.ramPct > 80 ? '#f59e0b' : '#38bdf8' })}<strong class="mono">${t.ramPct}%</strong><span class="sp-res-sub">${t.ramGb}G</span>`;
    island.appendChild(ramBtn);

    // Optional GPU chip (Smooth Pro 1.2.0!)
    if (cfg.showGpuWidget !== false) {
      const gpuBtn = h('button', {
        type: 'button', id: 'sp-res-gpu', class: 'sp-res-chip sp-hide-compact', title: `GPU ${t.gpu}% • ${t.gpuTemp}°C`,
        onClick: (e) => { e.stopPropagation(); this.openResourcesPanel('gpu'); }
      });
      gpuBtn.innerHTML = `<span class="sp-res-lbl">GPU</span><strong class="mono">${t.gpu}%</strong>`;
      island.appendChild(gpuBtn);
    }

    return island;
  }

  _buildAIIsland(cfg, enabledSources) {
    const barStyle = cfg.aiBarStyle || 'rings'; // 'rings' | 'logos' | 'logo_pct' | 'name_pct'
    const openaiHex = (OPENAI_COLORS.find((c) => c.id === cfg.aiOpenAIColor) || OPENAI_COLORS[0]).hex;
    const agyGroup = cfg.aiAgyGroup || 'auto';

    const btn = h('button', {
      type: 'button',
      class: 'sp-island sp-island-ai',
      title: 'Bảng hạn mức AI còn lại (Antigravity, Claude Code, Codex, Nguồn tùy chỉnh)',
      onClick: (e) => { e.stopPropagation(); this.togglePanel('smooth-ai-panel'); }
    });

    for (const src of enabledSources.slice(0, 3)) {
      const win = this.ai.getPrimaryWindow(src, agyGroup);
      const col = quotaColor(win.remainingPct);
      const item = h('span', { class: `sp-ai-chip ${cfg.aiLogoShape === 'square' ? 'sq' : ''}` });
      if (barStyle === 'rings') {
        item.innerHTML = `<span class="sp-ai-ring-wrap">${ringSvg(win.remainingPct, { size: 22, stroke: 2.4, color: col })}<span class="sp-ai-ring-ico">${providerLogoSvg(src.provider, 11, openaiHex)}</span></span><span class="mono sp-ai-pct">${win.remainingPct}%</span>`;
      } else if (barStyle === 'logos') {
        item.innerHTML = `<span class="sp-ai-logo-badge" style="border-color:${col}">${providerLogoSvg(src.provider, 14, openaiHex)}</span>`;
      } else if (barStyle === 'logo_pct') {
        item.innerHTML = `${providerLogoSvg(src.provider, 14, openaiHex)}<strong class="mono" style="color:${col}">${win.remainingPct}%</strong>`;
      } else {
        item.innerHTML = `<span class="sp-ai-short">${escHtml(src.name.split(' ')[0])}</span><strong class="mono" style="color:${col}">${win.remainingPct}%</strong>`;
      }
      btn.appendChild(item);
    }
    return btn;
  }

  _buildBluetoothIsland(connected) {
    const btn = h('button', {
      type: 'button',
      class: 'sp-island sp-island-bt',
      title: 'Pin thiết bị Bluetooth (Bấm để mở danh sách đang kết nối & đã ghép nối)',
      onClick: (e) => { e.stopPropagation(); this.togglePanel('smooth-bt-panel'); }
    });

    if (!this.bt.isEnabled() || !connected.length) {
      btn.append(iconEl('bluetooth', 14), h('span', { class: 'sp-bt-off' }, this.bt.isEnabled() ? 'BT' : 'Tắt'));
      return btn;
    }

    const visible = connected.slice(0, 2);
    for (const dev of visible) {
      const low = dev.battery <= 20;
      const col = low ? '#f43f5e' : '#38bdf8';
      const wrap = h('span', { class: `sp-bt-ring-chip ${low ? 'is-low' : ''}`, title: `${dev.name}: ${dev.battery}%` });
      wrap.innerHTML = `${ringSvg(dev.battery, { size: 22, stroke: 2.4, color: col })}<span class="sp-bt-ring-val">${dev.battery}</span>`;
      btn.appendChild(wrap);
    }
    if (connected.length > 2) {
      btn.appendChild(h('span', { class: 'sp-bt-more' }, `+${connected.length - 2}`));
    }
    return btn;
  }

  _buildStatusIsland() {
    const now = new Date();
    const hm = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const shortD = now.toLocaleDateString('vi-VN', { weekday: 'short', day: 'numeric', month: 'numeric' });
    const temp = this.weatherData?.current?.temperature_2m;
    const tempText = Number.isFinite(temp) ? `${Math.round(temp)}°` : '--°';
    const cfg = this.os.getSettings();

    const island = h('div', { class: 'sp-island sp-island-status' });

    // Weather chip
    island.appendChild(h('button', {
      type: 'button', class: 'sp-st-btn', title: `Thời tiết ${this.weatherCity.name}`,
      onClick: (e) => { e.stopPropagation(); this.togglePanel('smooth-weather-panel'); }
    }, iconEl('cloud', 14), h('strong', { class: 'mono' }, tempText)));

    // Clipboard shortcut
    island.appendChild(h('button', {
      type: 'button', class: 'sp-st-btn', title: 'Lịch sử Clipboard (Alt+V)',
      onClick: (e) => { e.stopPropagation(); this.openClipboardModal(); }
    }, iconEl('clipboard', 14)));

    // Quick settings (Wi-Fi + Sound)
    const qsBtn = h('button', {
      type: 'button', class: 'sp-st-btn', title: 'Cài đặt nhanh tiếng Việt (Cuộn chuột để chỉnh âm lượng)',
      onClick: (e) => { e.stopPropagation(); this.qsSubView = null; this.os.toggleFlyout('quick-settings'); this.renderQuickSettingsEnhanced(); }
    },
      iconEl(navigator.onLine ? 'wifi' : 'wifiOff', 14),
      iconEl(cfg.soundEnabled === false || (cfg.volume ?? 65) === 0 ? 'volumeMute' : 'volume', 14),
      cfg.quietMode ? iconEl('bellOff', 13) : null
    );
    qsBtn.addEventListener('wheel', (e) => {
      e.preventDefault();
      const next = Math.max(0, Math.min(100, (cfg.volume ?? 65) + (e.deltaY < 0 ? 5 : -5)));
      this.os.updateSettings({ volume: next, soundEnabled: next > 0 });
    }, { passive: false });
    island.appendChild(qsBtn);

    // Clock & Calendar
    island.appendChild(h('button', {
      type: 'button', class: 'sp-st-btn sp-st-clock', title: 'Mở Lịch & Thông báo',
      onClick: (e) => { e.stopPropagation(); this.togglePanel('smooth-home-panel'); }
    }, h('span', { id: 'sp-st-clock-date', class: 'sp-st-date' }, shortD), h('strong', { id: 'sp-st-clock-hm', class: 'mono' }, hm)));

    return island;
  }

  // ============================================================================
  // VIETNAMESE HOME PANEL (MUSIC + TIMER/FOCUS + STASH/TODO/NOTIF + CALENDAR)
  // ============================================================================
  renderHomePanelIfOpen() {
    const el = document.getElementById('smooth-home-panel');
    if (el && !el.classList.contains('hidden')) this.renderHomePanel();
  }

  _loadCalendarEvents() {
    try {
      const parsed = JSON.parse(this.os.vfs.readFile(CALENDAR_VFS_PATH));
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }

  _saveCalendarEvents(list) {
    try { this.os.vfs.writeFile(CALENDAR_VFS_PATH, JSON.stringify(list, null, 2), 'application/json'); } catch { /* ignore */ }
  }

  renderHomePanel() {
    const panel = document.getElementById('smooth-home-panel');
    if (!panel) return;
    panel.innerHTML = '';

    const cfg = this.os.getSettings();
    const now = new Date();
    const hr = now.getHours();
    const greet = hr < 11 ? 'Chào buổi sáng' : (hr < 14 ? 'Chào buổi trưa' : (hr < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'));
    const titleStr = cfg.showNameInHome !== false ? `${greet}, ${cfg.username || 'Người dùng'}` : greet;
    const lunar = solarToLunarVN(now.getDate(), now.getMonth() + 1, now.getFullYear());
    const dateLine = `${now.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })} • ${lunar.label}`;

    // 1. Header
    panel.appendChild(h('div', { class: 'sph-head' },
      h('div', null,
        h('h3', { class: 'sph-greet' }, titleStr),
        h('small', { class: 'sph-date' }, dateLine)
      ),
      h('div', { class: 'sph-head-right' },
        h('span', { class: 'sph-clock mono', id: 'sp-home-clock' }, now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })),
        h('button', {
          type: 'button', class: 'icon-btn', title: 'Cài đặt Ô Home & Taskbar',
          onClick: () => { this.closeAllPanels(); this.os.openApp('settings', { tab: 'taskbar' }); }
        }, iconEl('settings', 15))
      )
    ));

    // 2. Mini Music Player Card
    const tr = this.media.tracks[this.media.idx];
    const audioUpload = h('input', {
      type: 'file', accept: 'audio/*', class: 'hidden',
      onChange: () => {
        const f = audioUpload.files?.[0];
        if (!f) return;
        this.media.tracks.push({
          id: `u-${Date.now()}`, title: f.name.replace(/\.[^.]+$/, ''), artist: 'Nhạc từ thiết bị',
          duration: 180, blobUrl: URL.createObjectURL(f),
          grad: 'linear-gradient(135deg,#0ea5e9,#10b981)'
        });
        this.startTrack(this.media.tracks.length - 1, true);
        audioUpload.value = '';
      }
    });
    const seekSlider = h('input', {
      type: 'range', id: 'sp-home-media-prog', class: 'sph-seek',
      min: '0', max: String(tr.duration), value: String(Math.min(tr.duration, this.media.elapsed)),
      onInput: (e) => this.seekTrack(e.target.value)
    });
    panel.appendChild(h('div', { class: 'sph-media-card' },
      h('div', { class: 'sph-cover', style: { background: tr.grad } },
        iconEl('music', 22),
        this.media.playing ? h('span', { class: 'sp-wave sph-cover-wave' }, h('i'), h('i'), h('i')) : null
      ),
      h('div', { class: 'sph-media-body' },
        h('div', { class: 'sph-media-top' },
          h('div', { class: 'sph-media-meta' },
            h('strong', null, tr.title),
            h('small', null, tr.artist)
          ),
          h('button', {
            type: 'button', class: 'icon-btn', title: 'Thêm tệp MP3/WAV',
            onClick: () => audioUpload.click()
          }, iconEl('upload', 13)),
          audioUpload
        ),
        seekSlider,
        h('div', { class: 'sph-media-ctrl' },
          h('span', { class: 'mono sph-time', id: 'sp-home-media-cur' }, formatCountdown(this.media.elapsed)),
          h('div', { class: 'sph-media-btns' },
            h('button', { type: 'button', class: 'icon-btn', title: 'Bài trước', onClick: () => this.prevTrack() }, iconEl('skipBack', 15)),
            h('button', {
              type: 'button', class: 'sph-play-btn', title: this.media.playing ? 'Tạm dừng' : 'Phát',
              onClick: () => this.toggleMediaPlay()
            }, iconEl(this.media.playing ? 'pause' : 'play', 16)),
            h('button', { type: 'button', class: 'icon-btn', title: 'Bài tiếp', onClick: () => this.nextTrack() }, iconEl('skipFwd', 15))
          ),
          h('span', { class: 'mono sph-time' }, formatCountdown(tr.duration))
        )
      )
    ));

    // 3. Focus & Quick Timer Bar
    if (this.timer.active) {
      panel.appendChild(h('div', { class: 'sph-timer-active' },
        h('div', { class: 'sph-timer-info' },
          iconEl(this.timer.isFocus ? 'target' : 'timer', 16),
          h('div', null,
            h('strong', { class: 'mono' }, formatCountdown(this.timer.remainSec)),
            h('small', null, this.timer.isFocus ? 'Đang tập trung • đã tắt tiếng thông báo' : 'Đang đếm ngược')
          )
        ),
        h('div', { class: 'sph-timer-acts' },
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => this.toggleTimerPause() }, this.timer.paused ? 'Tiếp tục' : 'Tạm dừng'),
          h('button', { type: 'button', class: 'btn btn-danger btn-sm', onClick: () => this.stopTimer() }, 'Kết thúc')
        )
      ));
    } else {
      const timerIn = h('input', {
        type: 'text', class: 'sph-timer-in', placeholder: 'Hẹn giờ: 10p, 1h 30...',
        onKeydown: (e) => {
          if (e.key === 'Enter') {
            const sec = parseTimerDuration(timerIn.value);
            if (sec) this.startTimer(sec, false);
            else this.os.toast('Nhập thời gian hợp lệ (vd: 10p, 1h 30, 45s)', 'error');
          }
        }
      });
      panel.appendChild(h('div', { class: 'sph-timer-bar' },
        iconEl('timer', 15),
        timerIn,
        h('button', { type: 'button', class: 'sph-chip', onClick: () => this.startTimer(5 * 60, false) }, '5 phút'),
        h('button', { type: 'button', class: 'sph-chip', onClick: () => this.startTimer(15 * 60, false) }, '15 phút'),
        h('button', { type: 'button', class: 'sph-chip sph-chip-accent', onClick: () => this.startTimer(25 * 60, true) }, iconEl('target', 12), 'Tập trung 25')
      ));
    }

    // 4. Segmented Tabs: Khay tạm | Việc cần làm | Thông báo
    const todoCount = this.todos.pendingCount();
    const notifCount = this.os.notifications.length;
    const tabsRow = h('div', { class: 'sph-tabs' },
      h('button', { type: 'button', class: `sph-tab ${this.homeTab === 'stash' ? 'active' : ''}`, onClick: () => { this.homeTab = 'stash'; this.renderHomePanel(); } }, 'Khay tạm'),
      h('button', { type: 'button', class: `sph-tab ${this.homeTab === 'todo' ? 'active' : ''}`, onClick: () => { this.homeTab = 'todo'; this.renderHomePanel(); } }, `Việc cần làm${todoCount ? ` (${todoCount})` : ''}`),
      h('button', { type: 'button', class: `sph-tab ${this.homeTab === 'notif' ? 'active' : ''}`, onClick: () => { this.homeTab = 'notif'; this.renderHomePanel(); } }, `Thông báo${notifCount ? ` (${notifCount})` : ''}`)
    );
    panel.appendChild(tabsRow);

    const tabBody = h('div', { class: 'sph-tab-body' });
    if (this.homeTab === 'stash') {
      const items = this.clipboard.getAll().slice(0, 5);
      if (!items.length) {
        tabBody.appendChild(h('div', { class: 'sph-empty' }, 'Chưa có nội dung — sao chép hoặc thả tệp lên Ô Home.'));
      } else {
        for (const it of items) {
          const iconNode = it.type === 'color'
            ? h('span', { class: 'sph-color-dot', style: { background: it.content } })
            : it.type === 'image'
              ? h('img', { src: it.content, alt: 'Ảnh', class: 'sph-stash-img' })
              : iconEl(it.type === 'otp' ? 'shield' : (it.type === 'link' ? 'external' : (it.type === 'file' ? 'file' : 'clipboard')), 14);
          tabBody.appendChild(h('div', {
            class: 'sph-stash-row',
            onClick: () => {
              if (it.type === 'image') {
                this.closeAllPanels();
                this.os.openApp('paint', { imageDataUrl: it.content });
                return;
              }
              navigator.clipboard?.writeText(it.type === 'otp' ? it.content.replace(/\s+/g, '') : it.content).catch(() => {});
              this.os.toast(`Đã sao chép: ${it.content.slice(0, 40)}`);
            }
          },
            h('span', { class: 'sph-stash-ico' }, iconNode),
            h('div', { class: 'sph-stash-meta' },
              h('strong', { class: it.type === 'otp' ? 'mono' : '' }, it.type === 'image' ? (it.meta || 'Ảnh chụp màn hình') : it.content.slice(0, 48)),
              h('small', null, `${it.meta || it.type} • ${relativeAge(it.time)}`)
            ),
            it.pinned ? h('span', { class: 'sph-pin-mark', title: 'Đã ghim' }, iconEl('pin', 12)) : null,
            h('button', {
              type: 'button', class: 'icon-btn sph-row-x', 'aria-label': 'Xóa',
              onClick: (e) => { e.stopPropagation(); this.clipboard.remove(it.id); }
            }, iconEl('x', 12))
          ));
        }
      }
      tabBody.appendChild(h('div', { class: 'sph-stash-foot' },
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => this.openClipboardModal() }, iconEl('clipboard', 13), 'Mở toàn bộ Clipboard (Alt+V)'),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => this.captureDesktopScreenshot() }, iconEl('screenshot', 13), 'Chụp màn hình')
      ));
    } else if (this.homeTab === 'todo') {
      const addIn = h('input', {
        type: 'text', class: 'input sph-todo-in', placeholder: 'Thêm việc cần làm rồi nhấn Enter...',
        onKeydown: (e) => {
          if (e.key === 'Enter' && addIn.value.trim()) {
            this.todos.add(addIn.value);
            addIn.value = '';
          }
        }
      });
      tabBody.appendChild(h('div', { class: 'sph-todo-add' },
        addIn,
        h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { if (addIn.value.trim()) { this.todos.add(addIn.value); addIn.value = ''; } } }, iconEl('plus', 13))
      ));
      const list = this.todos.getAll();
      if (!list.length) {
        tabBody.appendChild(h('div', { class: 'sph-empty' }, 'Đã hoàn thành tất cả!'));
      } else {
        for (const td of list) {
          tabBody.appendChild(h('div', { class: `sph-todo-row ${td.done ? 'done' : ''}` },
            h('label', { class: 'sph-todo-lbl' },
              h('input', { type: 'checkbox', checked: td.done, onChange: () => this.todos.toggle(td.id) }),
              h('span', null, td.text)
            ),
            h('button', { type: 'button', class: 'icon-btn sph-row-x', onClick: () => this.todos.remove(td.id) }, iconEl('x', 12))
          ));
        }
      }
    } else {
      const notifs = this.os.notifications;
      if (!notifs.length) {
        tabBody.appendChild(h('div', { class: 'sph-empty' }, 'Chưa có thông báo mới. Tận hưởng sự yên tĩnh!'));
      } else {
        for (const n of notifs.slice(0, 8)) {
          const otp = extractOtpCode(n.message);
          tabBody.appendChild(h('div', { class: 'sph-notif-row' },
            h('div', { class: 'sph-stash-meta' },
              h('strong', null, n.message),
              h('small', null, relativeAge(n.time))
            ),
            otp ? h('button', {
              type: 'button', class: 'btn btn-primary btn-sm',
              onClick: () => { navigator.clipboard?.writeText(otp.replace(/\s+/g, '')).catch(() => {}); this.os.toast(`Đã sao chép ${otp}`); }
            }, `Chép ${otp}`) : null
          ));
        }
        tabBody.appendChild(h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm', style: { alignSelf: 'flex-end' },
          onClick: () => {
            this.os.notifications = [];
            document.getElementById('notif-badge')?.classList.add('hidden');
            this.renderHomePanel();
          }
        }, 'Xóa tất cả'));
      }
    }
    panel.appendChild(tabBody);

    // 5. Inline Calendar + Lunar Date + Natural-Language Quick Event Add
    const events = this._loadCalendarEvents();
    const selParts = this.homeSelectedDate.split('-').map(Number);
    const selDateObj = new Date(selParts[0], selParts[1] - 1, selParts[2]);
    const todayIso = toIsoDate(now);

    const calBox = h('div', { class: 'sph-cal-box' });
    calBox.appendChild(h('div', { class: 'sph-cal-head' },
      h('strong', null, `Tháng ${selDateObj.getMonth() + 1}, ${selDateObj.getFullYear()}`),
      h('div', { class: 'sph-cal-ctrls' },
        h('button', {
          type: 'button', class: 'sph-chip',
          onClick: () => { this.homeCalMode = this.homeCalMode === 'week' ? 'month' : 'week'; this.renderHomePanel(); }
        }, this.homeCalMode === 'week' ? 'Cả tháng' : 'Theo tuần'),
        h('button', {
          type: 'button', class: 'sph-chip',
          onClick: () => { this.homeSelectedDate = todayIso; this.renderHomePanel(); }
        }, 'Hôm nay')
      )
    ));

    const wds = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    const grid = h('div', { class: 'sph-cal-grid' }, ...wds.map((w) => h('span', { class: 'sph-cal-wd' }, w)));

    if (this.homeCalMode === 'week') {
      const dow = selDateObj.getDay();
      const monOffset = dow === 0 ? -6 : 1 - dow;
      const mon = new Date(selDateObj.getFullYear(), selDateObj.getMonth(), selDateObj.getDate() + monOffset);
      for (let i = 0; i < 7; i++) {
        const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
        const iso = toIsoDate(d);
        const hasEv = events.some((ev) => ev.date === iso);
        const ln = solarToLunarVN(d.getDate(), d.getMonth() + 1, d.getFullYear());
        grid.appendChild(h('button', {
          type: 'button',
          class: `sph-cal-day ${iso === todayIso ? 'today' : ''} ${iso === this.homeSelectedDate ? 'selected' : ''}`,
          onClick: () => { this.homeSelectedDate = iso; this.renderHomePanel(); }
        },
          h('strong', null, String(d.getDate())),
          h('small', { class: 'sph-lunar-sub' }, `${ln.day}/${ln.month}`),
          hasEv ? h('span', { class: 'sph-ev-dot' }) : null
        ));
      }
    } else {
      const y = selDateObj.getFullYear(), m = selDateObj.getMonth();
      const first = new Date(y, m, 1).getDay();
      const off = first === 0 ? 6 : first - 1;
      const days = new Date(y, m + 1, 0).getDate();
      for (let i = 0; i < off; i++) grid.appendChild(h('span', { class: 'sph-cal-empty' }));
      for (let day = 1; day <= days; day++) {
        const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const hasEv = events.some((ev) => ev.date === iso);
        grid.appendChild(h('button', {
          type: 'button',
          class: `sph-cal-day compact ${iso === todayIso ? 'today' : ''} ${iso === this.homeSelectedDate ? 'selected' : ''}`,
          onClick: () => { this.homeSelectedDate = iso; this.renderHomePanel(); }
        }, String(day), hasEv ? h('span', { class: 'sph-ev-dot' }) : null));
      }
    }
    calBox.appendChild(grid);

    // Day events list
    const dayEvs = events.filter((ev) => ev.date === this.homeSelectedDate).sort((a, b) => a.time.localeCompare(b.time));
    const evList = h('div', { class: 'sph-ev-list' });
    if (!dayEvs.length) {
      evList.appendChild(h('div', { class: 'sph-ev-empty' }, 'Chưa có lịch hẹn cho ngày này.'));
    } else {
      for (const ev of dayEvs) {
        evList.appendChild(h('div', { class: `sph-ev-row cat-${ev.category || 'personal'}` },
          h('span', { class: 'mono sph-ev-time' }, ev.time),
          h('span', { class: 'sph-ev-title' }, ev.title),
          h('button', {
            type: 'button', class: 'icon-btn sph-row-x',
            onClick: () => {
              this._saveCalendarEvents(events.filter((x) => x.id !== ev.id));
              this.renderHomePanel();
            }
          }, iconEl('x', 12))
        ));
      }
    }
    calBox.appendChild(evList);

    // Natural-language quick event input
    const evIn = h('input', {
      type: 'text', class: 'sph-ev-input',
      placeholder: '+ Thêm nhanh: ăn trưa 13:00 hoặc khám răng 15:00 ngày mai...',
      onKeydown: (e) => {
        if (e.key === 'Enter' && evIn.value.trim()) {
          const parsed = parseQuickEvent(evIn.value, selDateObj);
          if (!parsed) { this.os.toast('Hãy nhập tên sự kiện (vd: Họp team 14:30)', 'error'); return; }
          events.push({ id: `ev-${Date.now()}`, ...parsed });
          this._saveCalendarEvents(events);
          this.homeSelectedDate = parsed.date;
          evIn.value = '';
          this.os.toast(`Đã thêm lịch: ${parsed.title} (${parsed.time} ${parsed.date})`);
          this.renderHomePanel();
        }
      }
    });
    calBox.appendChild(evIn);
    panel.appendChild(calBox);
  }

  // ============================================================================
  // AI PLAN LIMITS PANEL (4 LAYOUTS: BARS, RINGS, TILES, COMPACT + CUSTOM JSON)
  // ============================================================================
  renderAIPanelIfOpen() {
    const el = document.getElementById('smooth-ai-panel');
    if (el && !el.classList.contains('hidden')) this.renderAIPanel();
  }

  renderAIPanel() {
    const panel = document.getElementById('smooth-ai-panel');
    if (!panel) return;
    panel.innerHTML = '';

    const cfg = this.os.getSettings();
    const layout = cfg.aiPanelLayout || 'bars'; // 'bars' | 'rings' | 'tiles' | 'compact'
    const openaiHex = (OPENAI_COLORS.find((c) => c.id === cfg.aiOpenAIColor) || OPENAI_COLORS[0]).hex;
    const sources = this.ai.getEnabled();

    panel.appendChild(h('div', { class: 'sp-pop-head' },
      h('div', null,
        h('strong', null, 'Hạn mức AI còn lại'),
        h('small', null, 'Antigravity • Claude Code • Codex • Nguồn tùy chỉnh')
      ),
      h('div', { class: 'sp-pop-acts' },
        h('button', {
          type: 'button', class: 'icon-btn', title: 'Làm mới tất cả',
          onClick: () => { this.ai.refreshAll(); this.os.toast('Đã làm mới toàn bộ hạn mức AI'); }
        }, iconEl('refresh', 14)),
        h('button', {
          type: 'button', class: 'icon-btn', title: 'Thêm nguồn JSON / HTTPS',
          onClick: () => { this._customAiOpen = !this._customAiOpen; this.renderAIPanel(); }
        }, iconEl('plus', 15)),
        h('button', {
          type: 'button', class: 'icon-btn', title: 'Cài đặt Hạn mức AI',
          onClick: () => { this.closeAllPanels(); this.os.openApp('settings', { tab: 'ai' }); }
        }, iconEl('settings', 14))
      )
    ));

    // Layout switcher pills (Bars / Rings / Tiles / Compact)
    const layouts = [
      { id: 'bars', label: 'Thanh ngang' },
      { id: 'rings', label: 'Vòng tròn' },
      { id: 'tiles', label: 'Thẻ' },
      { id: 'compact', label: 'Thu gọn' }
    ];
    panel.appendChild(h('div', { class: 'sp-seg-row' },
      ...layouts.map((l) => h('button', {
        type: 'button',
        class: `sph-chip ${layout === l.id ? 'sph-chip-accent' : ''}`,
        onClick: () => { this.os.updateSettings({ aiPanelLayout: l.id }); this.renderAIPanel(); }
      }, l.label))
    ));

    // Optional inline Custom JSON / HTTPS source drawer
    if (this._customAiOpen) {
      const sampleJson = JSON.stringify({
        name: 'Ngân sách API',
        windows: [{ label: 'Tokens tháng', used: 40, of: 200, resets_at: '2027-02-01' }]
      }, null, 2);
      const urlIn = h('input', { type: 'url', class: 'input', placeholder: 'Hoặc dán địa chỉ https://... trả về JSON' });
      const jsonArea = h('textarea', { class: 'input sp-ai-json-in mono', rows: '4' }, sampleJson);
      panel.appendChild(h('div', { class: 'sp-ai-custom-box' },
        h('small', null, 'Thêm nguồn hạn mức tùy chỉnh (định dạng JSON chuẩn Smooth Pro):'),
        urlIn,
        jsonArea,
        h('div', { class: 'sp-pop-acts' },
          h('button', {
            type: 'button', class: 'btn btn-primary btn-sm',
            onClick: async () => {
              const url = urlIn.value.trim();
              if (url) {
                if (!url.startsWith('https://')) { this.os.toast('Chỉ hỗ trợ địa chỉ bắt đầu bằng https://', 'error'); return; }
                try {
                  const res = await fetch(url);
                  const txt = await res.text();
                  this.ai.addCustomJson(txt, url);
                  this._customAiOpen = false;
                  this.os.toast('Đã nạp nguồn hạn mức từ HTTPS!');
                  this.renderAIPanel();
                } catch (err) { this.os.toast(`Kết nối thất bại: ${err.message}`, 'error'); }
                return;
              }
              try {
                this.ai.addCustomJson(jsonArea.value);
                this._customAiOpen = false;
                this.os.toast('Đã thêm nguồn hạn mức AI tùy chỉnh!');
                this.renderAIPanel();
              } catch (err) { this.os.toast(err.message, 'error'); }
            }
          }, 'Thêm nguồn'),
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { this._customAiOpen = false; this.renderAIPanel(); } }, 'Đóng')
        )
      ));
    }

    // Cards Container
    const body = h('div', { class: `sp-ai-grid layout-${layout}` });
    for (const src of sources) {
      const card = h('div', { class: 'sp-ai-card' });
      const logoBox = h('span', { class: `sp-ai-avatar ${cfg.aiLogoShape === 'square' ? 'sq' : ''}` });
      logoBox.innerHTML = providerLogoSvg(src.provider, 18, openaiHex);

      card.appendChild(h('div', { class: 'sp-ai-card-head' },
        logoBox,
        h('div', { class: 'sp-ai-card-meta' },
          h('strong', null, src.name),
          h('small', null, `Cập nhật ${relativeAge(src.updatedAt)}`)
        ),
        h('button', {
          type: 'button', class: 'icon-btn', title: 'Làm mới nguồn này',
          onClick: () => { this.ai.refreshSource(src.id); this.os.toast(`Đã làm mới ${src.name}`); }
        }, iconEl('refresh', 13)),
        src.provider === 'custom' ? h('button', {
          type: 'button', class: 'icon-btn danger', title: 'Xóa nguồn tùy chỉnh',
          onClick: () => this.ai.removeCustom(src.id)
        }, iconEl('trash', 13)) : null
      ));

      const winsWrap = h('div', { class: `sp-ai-wins layout-${layout}` });
      src.windows.forEach((w, idx) => {
        const col = quotaColor(w.remainingPct);
        const resetTxt = formatResetCountdown(w.resetsAt);
        const editPct = async () => {
          const val = await this.os.prompt(`Cập nhật ${src.name}`, `Nhập % hạn mức còn lại cho "${w.label}" (0–100):`, String(w.remainingPct));
          if (val !== null && val !== '') this.ai.updateWindowPct(src.id, idx, Number(val));
        };

        if (layout === 'rings') {
          const ringBox = h('button', { type: 'button', class: 'sp-ai-ring-item', title: 'Bấm để chỉnh % thủ công', onClick: editPct });
          ringBox.innerHTML = `<div class="sp-ai-ring-big">${ringSvg(w.remainingPct, { size: 52, stroke: 5, color: col })}<strong class="mono">${w.remainingPct}%</strong></div><span>${escHtml(w.label)}</span><small>${escHtml(resetTxt)}</small>`;
          winsWrap.appendChild(ringBox);
        } else if (layout === 'tiles') {
          winsWrap.appendChild(h('button', { type: 'button', class: 'sp-ai-tile-item', title: 'Bấm để chỉnh %', onClick: editPct },
            h('span', { class: 'sp-ai-tile-lbl' }, w.label),
            h('strong', { class: 'mono', style: { color: col, fontSize: '20px' } }, `${w.remainingPct}%`),
            h('small', null, w.detail ? `${w.detail} • ${resetTxt}` : resetTxt)
          ));
        } else if (layout === 'compact') {
          winsWrap.appendChild(h('button', { type: 'button', class: 'sp-ai-compact-row', title: 'Bấm để chỉnh %', onClick: editPct },
            h('span', null, w.label),
            h('strong', { class: 'mono', style: { color: col } }, `${w.remainingPct}%`),
            h('small', null, resetTxt)
          ));
        } else {
          // Bars layout
          winsWrap.appendChild(h('button', { type: 'button', class: 'sp-ai-bar-item', title: 'Bấm để cập nhật % còn lại', onClick: editPct },
            h('div', { class: 'sp-ai-bar-top' },
              h('span', null, w.label),
              h('span', { class: 'sp-ai-bar-right' },
                h('small', null, resetTxt),
                h('strong', { class: 'mono', style: { color: col } }, `${w.remainingPct}%`)
              )
            ),
            h('div', { class: 'progress-track' }, h('div', { class: 'progress-fill', style: { width: `${w.remainingPct}%`, background: col } }))
          ));
        }
      });
      card.appendChild(winsWrap);
      body.appendChild(card);
    }
    panel.appendChild(body);
  }

  // ============================================================================
  // BLUETOOTH DEVICES PANEL (CONNECTED + PAIRED + BATTERY RINGS + PIN TO BAR)
  // ============================================================================
  renderBluetoothPanelIfOpen() {
    const el = document.getElementById('smooth-bt-panel');
    if (el && !el.classList.contains('hidden')) this.renderBluetoothPanel();
  }

  renderBluetoothPanel() {
    const panel = document.getElementById('smooth-bt-panel');
    if (!panel) return;
    panel.innerHTML = '';

    const enabled = this.bt.isEnabled();
    const all = this.bt.getAll();
    const connected = all.filter((d) => d.connected);
    const paired = all.filter((d) => !d.connected);

    panel.appendChild(h('div', { class: 'sp-pop-head' },
      h('div', null,
        h('strong', null, 'Thiết bị Bluetooth'),
        h('small', null, enabled ? `${connected.length} đang kết nối • ${paired.length} đã ghép nối` : 'Bluetooth đang tắt')
      ),
      h('button', {
        type: 'button',
        class: `btn btn-sm ${enabled ? 'btn-primary' : 'btn-ghost'}`,
        onClick: () => { this.bt.setEnabled(!enabled); }
      }, enabled ? 'Đang bật' : 'Đã tắt')
    ));

    const renderList = (title, list) => {
      if (!list.length) return;
      panel.appendChild(h('div', { class: 'sp-sec-lbl' }, title));
      for (const dev of list) {
        const low = dev.battery <= 20;
        const col = low ? '#f43f5e' : (dev.connected ? '#10b981' : '#64748b');
        const ringEl = h('span', { class: 'sp-bt-dev-ring' });
        ringEl.innerHTML = `${ringSvg(dev.battery, { size: 32, stroke: 2.8, color: col })}<span class="sp-bt-dev-ico"></span>`;
        ringEl.querySelector('.sp-bt-dev-ico').appendChild(iconEl(dev.kind || 'bluetooth', 13));

        panel.appendChild(h('div', { class: 'sp-bt-row' },
          ringEl,
          h('div', { class: 'sp-bt-meta' },
            h('strong', null, dev.name),
            h('small', { style: low ? { color: '#f43f5e' } : null }, `${dev.battery}% pin${low ? ' • Pin yếu!' : ''}${dev.connected ? ' • Đã kết nối' : ' • Đã ghép nối'}`)
          ),
          dev.connected ? h('button', {
            type: 'button', class: `icon-btn ${dev.showFirst ? 'is-pinned' : ''}`,
            title: dev.showFirst ? 'Đang ghim lên thanh tác vụ' : 'Ưu tiên hiển thị trên thanh',
            onClick: () => this.bt.toggleShowFirst(dev.id)
          }, iconEl('pin', 13)) : null,
          h('button', {
            type: 'button', class: `btn btn-sm ${dev.connected ? 'btn-ghost' : 'btn-primary'}`,
            onClick: () => {
              const nowConn = this.bt.toggleConnect(dev.id);
              this.os.toast(nowConn ? `Đã kết nối ${dev.name}` : `Đã ngắt kết nối ${dev.name}`);
            }
          }, dev.connected ? 'Ngắt' : 'Kết nối')
        ));
      }
    };

    if (enabled) {
      renderList('Đang kết nối', connected);
      renderList('Đã ghép nối', paired);
    } else {
      panel.appendChild(h('div', { class: 'sph-empty' }, 'Bật Bluetooth để xem phần trăm pin chuột, tai nghe và bàn phím.'));
    }

    panel.appendChild(h('div', { class: 'sp-pop-foot' },
      h('button', {
        type: 'button', class: 'btn btn-ghost btn-sm',
        onClick: async () => {
          if (navigator.bluetooth?.requestDevice) {
            try {
              const d = await navigator.bluetooth.requestDevice({ acceptAllDevices: true });
              if (d?.name) {
                this.bt.addDevice({ name: d.name, kind: 'bluetooth', battery: 100, connected: true });
                this.os.toast(`Đã thêm thiết bị thật: ${d.name}`);
                return;
              }
            } catch { /* fallback to manual add */ }
          }
          const name = await this.os.prompt('Ghép nối thiết bị Bluetooth', 'Nhập tên thiết bị (vd: AirPods Max, Chuột Razer):', '');
          if (name) {
            this.bt.addDevice({ name, kind: /chuột|mouse/i.test(name) ? 'mouse' : (/phím|key/i.test(name) ? 'keyboard' : 'headphones'), battery: 95, connected: true });
            this.os.toast(`Đã ghép nối ${name}`);
          }
        }
      }, iconEl('plus', 13), 'Quét / Thêm thiết bị')
    ));
  }

  // ============================================================================
  // DETAILED RESOURCES POPOVER (PER-APP CPU & RAM CHARTS, GPU, DISK, NET, AI)
  // ============================================================================
  renderResourcesIfOpen() {
    const el = document.getElementById('smooth-resources-panel');
    if (el && !el.classList.contains('hidden')) this.renderResourcesPanel();
  }

  renderResourcesPanel() {
    const panel = document.getElementById('smooth-resources-panel');
    if (!panel) return;
    panel.innerHTML = '';

    const t = this.telemetry;
    const st = this.os.vfs.getUsageStats();
    const diskPct = Math.min(100, Math.max(1, Math.round((st.totalBytes / st.quotaBytes) * 100)));

    panel.appendChild(h('div', { class: 'sp-pop-head' },
      h('div', null,
        h('strong', null, 'Tài nguyên hệ thống'),
        h('small', null, `Smooth Pro Shell: ${t.perApp.find((p) => p.pid === 0)?.cpu ?? 0.5}% CPU • ${this.os.wm.getAll().length} ứng dụng`)
      ),
      h('button', {
        type: 'button', class: 'btn btn-ghost btn-sm',
        onClick: () => { this.closeAllPanels(); this.os.openApp('taskmgr'); }
      }, 'Mở Giám sát HĐ')
    ));

    const tabs = [
      { id: 'overview', label: 'Tổng quan' },
      { id: 'cpu', label: 'CPU' },
      { id: 'ram', label: 'RAM' },
      { id: 'gpu', label: 'GPU' },
      { id: 'disk', label: 'Ổ đĩa' },
      { id: 'net', label: 'Mạng' }
    ];
    panel.appendChild(h('div', { class: 'sp-seg-row' },
      ...tabs.map((tb) => h('button', {
        type: 'button',
        class: `sph-chip ${this.resTab === tb.id ? 'sph-chip-accent' : ''}`,
        onClick: () => { this.resTab = tb.id; this.renderResourcesPanel(); }
      }, tb.label))
    ));

    if (this.resTab === 'overview') {
      const grid = h('div', { class: 'sp-res-cards' });
      const mkCard = (tabId, title, val, sub, hist, color) => {
        const c = h('button', { type: 'button', class: 'sp-res-card', onClick: () => { this.resTab = tabId; this.renderResourcesPanel(); } });
        c.innerHTML = `<div class="sp-res-card-top"><span>${escHtml(title)}</span><strong class="mono" style="color:${color}">${escHtml(val)}</strong></div><div class="sp-res-card-sub">${escHtml(sub)}</div>${hist ? miniSparklineSvg(hist, color, 130, 26) : ''}`;
        return c;
      };
      grid.append(
        mkCard('cpu', 'CPU', `${t.cpu}%`, 'Nova Silicon M4', t.cpuHist, '#a78bfa'),
        mkCard('ram', 'RAM', `${t.ramPct}%`, `${t.ramGb} / 16 GB`, t.ramHist, '#38bdf8'),
        mkCard('gpu', 'GPU', `${t.gpu}%`, `${t.gpuVram} GB VRAM • ${t.gpuTemp}°C`, t.gpuHist, '#10b981'),
        mkCard('net', 'Mạng', `↓ ${t.netDown} MB/s`, `↑ ${t.netUp} MB/s`, t.netHist, '#f59e0b'),
        mkCard('disk', 'Ổ đĩa SSD', `${diskPct}%`, `${formatBytes(st.totalBytes)} / ${formatBytes(st.quotaBytes)}`, null, '#ec4899')
      );
      // AI quick card inside Resources
      const agy = this.ai.getEnabled()[0];
      if (agy) {
        const prim = this.ai.getPrimaryWindow(agy, this.os.getSettings().aiAgyGroup || 'auto');
        const aiCard = h('button', { type: 'button', class: 'sp-res-card', onClick: () => this.togglePanel('smooth-ai-panel') });
        aiCard.innerHTML = `<div class="sp-res-card-top"><span>Hạn mức AI</span><strong class="mono" style="color:${quotaColor(prim.remainingPct)}">${prim.remainingPct}%</strong></div><div class="sp-res-card-sub">${escHtml(agy.name)} • Bấm xem đầy đủ</div>`;
        grid.append(aiCard);
      }
      panel.appendChild(grid);

      // Screen Time mini bar
      const topApps = Object.entries(this.screenTime.apps).sort((a, b) => b[1] - a[1]).slice(0, 3);
      if (topApps.length) {
        panel.appendChild(h('div', { class: 'sp-sec-lbl' }, 'Thời gian sử dụng hôm nay'));
        const stRow = h('div', { class: 'sp-st-time-row' });
        for (const [name, secs] of topApps) {
          const mins = Math.max(1, Math.round(secs / 60));
          stRow.appendChild(h('span', { class: 'sp-st-pill' }, `${name}: `, h('strong', { class: 'mono' }, `${mins}p`)));
        }
        panel.appendChild(stRow);
      }
      return;
    }

    // Detail View for CPU / RAM / GPU / Disk / Net
    const chartHist = this.resTab === 'ram' ? t.ramHist : (this.resTab === 'gpu' ? t.gpuHist : (this.resTab === 'net' ? t.netHist : t.cpuHist));
    const chartColor = this.resTab === 'ram' ? '#38bdf8' : (this.resTab === 'gpu' ? '#10b981' : (this.resTab === 'net' ? '#f59e0b' : '#a78bfa'));
    const heroVal = this.resTab === 'ram' ? `${t.ramPct}% (${t.ramGb} / 16 GB)` : (this.resTab === 'gpu' ? `${t.gpu}% • ${t.gpuTemp}°C` : (this.resTab === 'net' ? `↓ ${t.netDown} MB/s • ↑ ${t.netUp} MB/s` : (this.resTab === 'disk' ? `${formatBytes(st.totalBytes)} đã dùng (${diskPct}%)` : `${t.cpu}% tổng CPU`)));

    const hero = h('div', { class: 'sp-res-hero' });
    hero.innerHTML = `<div class="sp-res-hero-top"><span>${this.resTab.toUpperCase()}</span><strong class="mono" style="color:${chartColor}">${escHtml(heroVal)}</strong></div>${this.resTab !== 'disk' ? miniSparklineSvg(chartHist, chartColor, 310, 46) : ''}`;
    panel.appendChild(hero);

    if (this.resTab === 'disk') {
      const trashCount = (() => { try { return this.os.vfs.ls('/Trash').length; } catch { return 0; } })();
      panel.appendChild(h('div', { class: 'sp-disk-info' },
        h('div', { class: 'progress-track' }, h('div', { class: 'progress-fill', style: { width: `${diskPct}%`, background: '#ec4899' } })),
        h('div', { class: 'sp-disk-meta' },
          h('span', null, `${st.files} tệp • ${st.dirs} thư mục • Thùng rác: ${trashCount} mục`),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => { this.os.vfs.emptyTrash(); this.os.toast('Đã giải phóng Thùng rác!'); this.renderResourcesPanel(); }
          }, 'Giải phóng dung lượng')
        )
      ));
      return;
    }

    // Per-app breakdown sorted by CPU or RAM
    const sorted = [...t.perApp].sort((a, b) => this.resTab === 'ram' ? b.memMb - a.memMb : b.cpu - a.cpu);
    panel.appendChild(h('div', { class: 'sp-sec-lbl' }, this.resTab === 'ram' ? 'Ứng dụng dùng nhiều RAM nhất' : 'Ứng dụng dùng nhiều CPU nhất'));
    const list = h('div', { class: 'sp-proc-list' });
    for (const p of sorted.slice(0, 8)) {
      const pctBar = this.resTab === 'ram' ? Math.min(100, Math.round((p.memMb / 512) * 100)) : Math.min(100, Math.round(p.cpu * 4));
      list.appendChild(h('div', { class: 'sp-proc-row' },
        appIconEl(p.appId, 20),
        h('div', { class: 'sp-proc-main' },
          h('div', { class: 'sp-proc-top' },
            h('strong', null, p.name),
            h('span', { class: 'mono' }, this.resTab === 'ram' ? `${p.memMb} MB` : `${p.cpu}%`)
          ),
          h('div', { class: 'progress-track', style: { height: '4px' } },
            h('div', { class: 'progress-fill', style: { width: `${Math.max(4, pctBar)}%`, background: chartColor } })
          )
        ),
        !p.system ? h('button', {
          type: 'button', class: 'icon-btn danger', title: 'Kết thúc tác vụ',
          onClick: () => { this.os.wm.close(p.pid); this._sampleTelemetry(); }
        }, iconEl('x', 13)) : h('span', { class: 'sp-sys-tag' }, 'Hệ thống')
      ));
    }
    panel.appendChild(list);
  }

  // ============================================================================
  // WEATHER FORECAST POPOVER (SMOOTH PRO LIGHT/DARK CARD STYLE)
  // ============================================================================
  renderWeatherPanel() {
    const panel = document.getElementById('smooth-weather-panel');
    if (!panel) return;
    panel.innerHTML = '';

    const cur = this.weatherData?.current;
    const temp = cur ? `${Math.round(cur.temperature_2m)}°` : '--°';
    const feels = cur?.apparent_temperature !== undefined ? `${Math.round(cur.apparent_temperature)}°` : temp;
    const wind = cur?.wind_speed_10m !== undefined ? `${Math.round(cur.wind_speed_10m)} km/h` : '--';
    const hum = cur?.relative_humidity_2m !== undefined ? `${cur.relative_humidity_2m}%` : '--';
    const desc = cur ? weatherCodeText(cur.weather_code) : 'Đang cập nhật...';

    panel.appendChild(h('div', { class: 'spw-hero' },
      h('div', { class: 'spw-hero-left' },
        iconEl('cloud', 34),
        h('span', { class: 'spw-temp mono' }, temp)
      ),
      h('div', { class: 'spw-hero-right' },
        h('strong', null, this.weatherCity.name),
        h('small', null, desc)
      )
    ));

    panel.appendChild(h('div', { class: 'spw-metrics' },
      h('span', null, `Cảm giác như `, h('strong', null, feels)),
      h('span', null, `Gió `, h('strong', null, wind)),
      h('span', null, `Độ ẩm `, h('strong', null, hum))
    ));

    // Hourly strip
    const hourly = this.weatherData?.hourly;
    if (hourly?.time?.length) {
      const nowHr = new Date().getHours();
      const strip = h('div', { class: 'spw-hourly' });
      for (let i = 0; i < 6; i++) {
        const idx = Math.min(hourly.time.length - 1, nowHr + i * 2);
        const hh = hourly.time[idx]?.slice(11, 16) || `${(nowHr + i * 2) % 24}:00`;
        const t2 = Math.round(hourly.temperature_2m[idx] ?? 22);
        const rain = hourly.precipitation_probability?.[idx] ?? 0;
        strip.appendChild(h('div', { class: 'spw-hr-item' },
          h('small', null, hh),
          h('strong', { class: 'mono' }, `${t2}°`),
          h('span', { class: 'spw-rain' }, `${rain}%`)
        ));
      }
      panel.appendChild(strip);
    }

    // 5-day forecast bars
    const daily = this.weatherData?.daily;
    if (daily?.time?.length) {
      const allMin = Math.min(...daily.temperature_2m_min.slice(0, 5));
      const allMax = Math.max(...daily.temperature_2m_max.slice(0, 5), allMin + 1);
      const list = h('div', { class: 'spw-daily' });
      for (let i = 0; i < Math.min(5, daily.time.length); i++) {
        const d = new Date(daily.time[i] + 'T00:00:00');
        const label = i === 0 ? 'Hôm nay' : d.toLocaleDateString('vi-VN', { weekday: 'short' });
        const lo = Math.round(daily.temperature_2m_min[i]);
        const hi = Math.round(daily.temperature_2m_max[i]);
        const leftPct = ((lo - allMin) / (allMax - allMin)) * 100;
        const widthPct = Math.max(12, ((hi - lo) / (allMax - allMin)) * 100);
        list.appendChild(h('div', { class: 'spw-day-row' },
          h('span', { class: 'spw-day-lbl' }, label),
          h('span', { class: 'mono spw-lo' }, `${lo}°`),
          h('div', { class: 'spw-bar-track' }, h('div', { class: 'spw-bar-fill', style: { left: `${leftPct}%`, width: `${widthPct}%` } })),
          h('span', { class: 'mono spw-hi' }, `${hi}°`)
        ));
      }
      panel.appendChild(list);
    }

    // City selector chips
    panel.appendChild(h('div', { class: 'spw-cities' },
      ...BUILTIN_WEATHER_CITIES.map((c) => h('button', {
        type: 'button',
        class: `sph-chip ${c.name === this.weatherCity.name ? 'sph-chip-accent' : ''}`,
        onClick: () => { this.weatherCity = c; this._refreshWeather(); }
      }, c.name))
    ));
  }

  // ============================================================================
  // SMART CLIPBOARD HISTORY MODAL (ALT+V / CTRL+SHIFT+V — SMOOTH PRO 2-PANE UI)
  // ============================================================================
  openClipboardModal() {
    this.os.closeFlyouts();
    this.closeAllPanels();
    this.clipQuery = '';
    this.clipShowQr = false;
    const modal = document.getElementById('smooth-clipboard-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    this.renderClipboardModal();
    setTimeout(() => document.getElementById('sp-clip-search')?.focus(), 20);
  }

  renderClipboardModalIfOpen() {
    const el = document.getElementById('smooth-clipboard-modal');
    if (el && !el.classList.contains('hidden')) this.renderClipboardModal();
  }

  renderClipboardModal() {
    const modal = document.getElementById('smooth-clipboard-modal');
    if (!modal) return;
    const box = modal.querySelector('.sp-clip-box');
    if (!box) return;
    box.innerHTML = '';

    const items = this.clipboard.filter(this.clipQuery, this.clipCategory);
    if (!items.some((x) => x.id === this.clipSelectedId)) {
      this.clipSelectedId = items[0]?.id || null;
      this.clipShowQr = false;
    }
    const selected = items.find((x) => x.id === this.clipSelectedId) || null;

    const searchIn = h('input', {
      type: 'search', id: 'sp-clip-search', class: 'sp-clip-search',
      placeholder: 'Tìm nội dung đã sao chép (chữ, link, #màu, OTP, ảnh)...',
      value: this.clipQuery,
      onInput: (e) => { this.clipQuery = e.target.value; this.renderClipboardModal(); }
    });
    const cats = [
      { id: 'all', label: 'Tất cả' },
      { id: 'image', label: 'Hình ảnh' },
      { id: 'text', label: 'Văn bản' },
      { id: 'link', label: 'Liên kết' },
      { id: 'color', label: 'Màu sắc' },
      { id: 'file', label: 'Tệp' }
    ];

    // Header
    box.appendChild(h('div', { class: 'sp-clip-head' },
      h('div', { class: 'sp-clip-search-wrap' }, iconEl('search', 16), searchIn),
      h('div', { class: 'sp-clip-cats' },
        ...cats.map((c) => h('button', {
          type: 'button',
          class: `sph-chip ${this.clipCategory === c.id ? 'sph-chip-accent' : ''}`,
          onClick: () => { this.clipCategory = c.id; this.renderClipboardModal(); }
        }, c.label)),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm', title: 'Thêm văn bản / link / mã màu thủ công',
          onClick: async () => {
            const val = await this.os.prompt('Thêm vào Lịch sử Clipboard', 'Dán văn bản, liên kết https://, mã #HEX hoặc mã OTP:', '');
            if (val) {
              const added = this.clipboard.add({ content: val, meta: 'Thêm thủ công' });
              if (added) this.clipSelectedId = added.id;
            }
          }
        }, iconEl('plus', 13), 'Thêm')
      )
    ));

    // Body: 2 panes (List + Preview)
    const listPane = h('div', { class: 'sp-clip-list' });
    const pinned = items.filter((x) => x.pinned);
    const recent = items.filter((x) => !x.pinned);

    const renderGroup = (heading, arr) => {
      if (!arr.length) return;
      listPane.appendChild(h('div', { class: 'sp-sec-lbl' }, heading));
      for (const it of arr) {
        const thumb = it.type === 'color'
          ? h('span', { class: 'sp-clip-swatch', style: { background: it.content } })
          : it.type === 'image'
            ? h('img', { src: it.content, alt: 'Ảnh', class: 'sp-clip-thumb' })
            : h('span', { class: 'sp-clip-ico' }, iconEl(it.type === 'otp' ? 'shield' : (it.type === 'link' ? 'external' : (it.type === 'file' ? 'file' : 'clipboard')), 16));
        listPane.appendChild(h('button', {
          type: 'button',
          class: `sp-clip-row ${it.id === this.clipSelectedId ? 'active' : ''}`,
          onClick: () => { this.clipSelectedId = it.id; this.clipShowQr = false; this.renderClipboardModal(); },
          onDblclick: () => this._copyClipItem(it, true)
        },
          thumb,
          h('div', { class: 'sp-clip-row-meta' },
            h('strong', { class: it.type === 'otp' || it.type === 'color' ? 'mono' : '' }, it.type === 'image' ? (it.meta || 'Ảnh chụp màn hình') : it.content.slice(0, 56)),
            h('small', null, `${relativeAge(it.time)}${it.meta ? ` • ${it.meta}` : ''}`)
          ),
          it.pinned ? h('span', { class: 'sph-pin-mark' }, iconEl('pin', 12)) : null
        ));
      }
    };

    if (!items.length) {
      listPane.appendChild(h('div', { class: 'sph-empty' }, 'Không có mục nào khớp tìm kiếm.'));
    } else {
      renderGroup('Đã giữ lại', pinned);
      renderGroup('Gần đây', recent);
    }

    // Right Preview Pane
    const prevPane = h('div', { class: 'sp-clip-preview' });
    if (!selected) {
      prevPane.appendChild(h('div', { class: 'sph-empty' }, 'Chọn một mục bên trái để xem trước.'));
    } else {
      const stage = h('div', { class: 'sp-clip-prev-stage' });
      if (this.clipShowQr && selected.type !== 'image') {
        const qrWrap = h('div', { class: 'sp-qr-box' });
        qrWrap.innerHTML = qrToSvg(selected.content, 176);
        stage.append(qrWrap, h('small', { class: 'mono sp-qr-cap' }, selected.content.slice(0, 64)));
      } else if (selected.type === 'image') {
        stage.append(h('img', { src: selected.content, alt: 'Xem trước ảnh', class: 'sp-clip-prev-img' }));
      } else if (selected.type === 'color') {
        const info = hexToColorInfo(selected.content);
        stage.append(
          h('div', { class: 'sp-color-hero', style: { background: selected.content } }),
          h('strong', { class: 'mono', style: { fontSize: '18px' } }, info?.hex || selected.content),
          info ? h('div', { class: 'sp-color-codes' },
            h('button', { type: 'button', class: 'sph-chip mono', onClick: () => { navigator.clipboard?.writeText(info.rgb).catch(() => {}); this.os.toast(`Đã chép ${info.rgb}`); } }, info.rgb),
            h('button', { type: 'button', class: 'sph-chip mono', onClick: () => { navigator.clipboard?.writeText(info.hsl).catch(() => {}); this.os.toast(`Đã chép ${info.hsl}`); } }, info.hsl)
          ) : null
        );
      } else if (selected.type === 'otp') {
        stage.append(
          h('div', { class: 'sp-otp-hero-ico' }, iconEl('shield', 28)),
          h('div', { class: 'sp-otp-digits mono' }, selected.content),
          h('small', null, selected.meta || 'Mã đăng nhập / OTP')
        );
      } else if (selected.type === 'link') {
        const safeUrl = /^https?:\/\//i.test(selected.content) ? selected.content : '#';
        let host = selected.content;
        try { host = new URL(safeUrl).hostname; } catch { /* ignore */ }
        stage.append(
          h('div', { class: 'sp-otp-hero-ico' }, iconEl('globe', 26)),
          h('strong', { style: { fontSize: '16px' } }, host),
          h('a', { href: safeUrl, target: '_blank', rel: 'noopener noreferrer', class: 'sp-clip-link-url' }, selected.content)
        );
      } else {
        stage.append(
          h('pre', { class: 'sp-clip-text-prev' }, selected.content),
          h('small', { style: { color: 'var(--text-muted)' } }, `${selected.content.length} ký tự • ${selected.content.trim().split(/\s+/).length} từ`)
        );
      }

      const acts = h('div', { class: 'sp-clip-prev-acts' },
        h('button', {
          type: 'button', class: 'btn btn-primary',
          onClick: () => this._copyClipItem(selected, true)
        }, iconEl('copy', 14), 'Sao chép'),
        selected.type !== 'image' ? h('button', {
          type: 'button', class: `icon-btn ${this.clipShowQr ? 'is-pinned' : ''}`, title: 'Hiện mã QR quét bằng điện thoại',
          onClick: () => { this.clipShowQr = !this.clipShowQr; this.renderClipboardModal(); }
        }, iconEl('qrcode', 16)) : null,
        selected.type === 'link' ? h('button', {
          type: 'button', class: 'icon-btn', title: 'Mở trong Safari',
          onClick: () => { this.closeAllPanels(); this.os.openApp('browser', { url: selected.content }); }
        }, iconEl('external', 16)) : null,
        selected.type === 'image' ? h('button', {
          type: 'button', class: 'icon-btn', title: 'Vẽ chú thích trong Paint',
          onClick: () => { this.closeAllPanels(); this.os.openApp('paint', { imageDataUrl: selected.content }); }
        }, iconEl('edit', 16)) : null,
        h('button', {
          type: 'button', class: `icon-btn ${selected.pinned ? 'is-pinned' : ''}`, title: selected.pinned ? 'Bỏ ghim (Ctrl+P)' : 'Giữ lại lâu dài (Ctrl+P)',
          onClick: () => this.clipboard.togglePin(selected.id)
        }, iconEl('pin', 16)),
        h('button', {
          type: 'button', class: 'icon-btn danger', title: 'Xóa (Del)',
          onClick: () => this.clipboard.remove(selected.id)
        }, iconEl('trash', 16))
      );

      prevPane.append(stage, h('small', { class: 'sp-clip-age' }, relativeAge(selected.time)), acts);
    }

    box.appendChild(h('div', { class: 'sp-clip-body' }, listPane, prevPane));

    // Keyboard shortcuts footer
    box.appendChild(h('div', { class: 'sp-clip-foot' },
      h('div', { class: 'sp-clip-keys' },
        h('span', null, h('kbd', null, 'Enter'), ' Sao chép'),
        h('span', null, h('kbd', null, 'Ctrl+P'), ' Ghim'),
        h('span', null, h('kbd', null, 'Del'), ' Xóa'),
        h('span', null, h('kbd', null, 'Esc'), ' Đóng')
      ),
      h('span', { class: 'sp-clip-count' }, `${items.length} mục`)
    ));

    // Preserve focus & cursor position in search input
    if (document.activeElement?.id !== 'sp-clip-search' && this.clipQuery) {
      searchIn.focus();
      searchIn.setSelectionRange(this.clipQuery.length, this.clipQuery.length);
    }
  }

  _copyClipItem(item, closeModal = false) {
    if (!item) return;
    if (item.type === 'image') {
      this.os.toast('Đã sẵn sàng ảnh — bấm biểu tượng bút để mở Paint hoặc lưu về máy.');
    } else {
      const txt = item.type === 'otp' ? item.content.replace(/\s+/g, '') : item.content;
      navigator.clipboard?.writeText(txt).catch(() => {});
      this.os.toast(`Đã sao chép: ${item.content.slice(0, 42)}`);
    }
    if (closeModal) this.closeAllPanels();
  }

  handleClipboardKeydown(e) {
    const modal = document.getElementById('smooth-clipboard-modal');
    if (!modal || modal.classList.contains('hidden')) return false;
    const items = this.clipboard.filter(this.clipQuery, this.clipCategory);
    const idx = items.findIndex((x) => x.id === this.clipSelectedId);
    const sel = items[idx] || null;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length) { this.clipSelectedId = items[(idx + 1) % items.length].id; this.clipShowQr = false; this.renderClipboardModal(); }
      return true;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length) { this.clipSelectedId = items[(idx - 1 + items.length) % items.length].id; this.clipShowQr = false; this.renderClipboardModal(); }
      return true;
    }
    if (e.key === 'Enter' && sel) {
      e.preventDefault();
      this._copyClipItem(sel, !e.ctrlKey);
      return true;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p' && sel) {
      e.preventDefault();
      this.clipboard.togglePin(sel.id);
      return true;
    }
    if (e.key === 'Delete' && sel && document.activeElement?.id !== 'sp-clip-search') {
      e.preventDefault();
      this.clipboard.remove(sel.id);
      return true;
    }
    return false;
  }

  // ============================================================================
  // SCREENSHOT ENGINE (CAPTURES VIRTUAL DESKTOP -> FLIES INTO PILL + CLIPBOARD + /Pictures)
  // ============================================================================
  captureDesktopScreenshot() {
    this.os.closeFlyouts();
    this.closeAllPanels();

    const W = 1280, H = 800;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Background gradient matching active theme
    const isLight = this.os.getSettings().theme === 'light';
    const grad = ctx.createLinearGradient(0, 0, W, H);
    if (isLight) {
      grad.addColorStop(0, '#f8fafc'); grad.addColorStop(0.5, '#dbeafe'); grad.addColorStop(1, '#fde68a');
    } else {
      grad.addColorStop(0, '#0b1332'); grad.addColorStop(0.45, '#3b1d5a'); grad.addColorStop(0.78, '#9d3d56'); grad.addColorStop(1, '#f59e0b');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Draw open windows cleanly onto canvas
    const wins = [...this.os.wm.getAll()].filter((w) => !w.minimized).sort((a, b) => a.z - b.z);
    for (const w of wins) {
      const x = w.maximized ? 0 : w.x;
      const y = w.maximized ? 30 : w.y + 30;
      const ww = w.maximized ? W : w.width;
      const wh = w.maximized ? H - 104 : w.height;
      ctx.save();
      ctx.fillStyle = isLight ? 'rgba(255,255,255,0.92)' : 'rgba(15,23,42,0.92)';
      ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, ww, wh, 14);
      ctx.fill(); ctx.stroke();
      // Title bar
      ctx.fillStyle = isLight ? '#e2e8f0' : '#1e293b';
      ctx.beginPath();
      ctx.roundRect(x, y, ww, 36, [14, 14, 0, 0]);
      ctx.fill();
      // Traffic lights
      ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 20 + i * 20, y + 18, 6, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc';
      ctx.font = '600 14px sans-serif';
      ctx.fillText(w.title, x + 82, y + 23);
      ctx.fillStyle = isLight ? '#475569' : '#94a3b8';
      ctx.font = '13px monospace';
      ctx.fillText(`PID ${w.pid} • ${w.memMb} MB • macOS Nova Smooth Pro`, x + 22, y + 72);
      ctx.restore();
    }

    // Watermark timestamp + live telemetry badge
    ctx.fillStyle = 'rgba(15,23,42,0.72)';
    ctx.beginPath(); ctx.roundRect(24, H - 72, 460, 44, 14); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 14px sans-serif';
    ctx.fillText(`macOS Nova 4.0 Smooth Pro • ${new Date().toLocaleString('vi-VN')} • CPU ${this.telemetry.cpu}%`, 40, H - 45);

    const dataUrl = canvas.toDataURL('image/png');
    const fname = `screenshot_${new Date().toISOString().replace(/[:.]/g, '-').slice(11, 19)}.png`;
    const vfsPath = `/Pictures/${fname}`;
    try { this.os.vfs.writeFile(vfsPath, dataUrl, 'image/png'); } catch { /* ignore */ }

    this.clipboard.add({ type: 'image', content: dataUrl, meta: `Ảnh chụp màn hình • ${W}×${H}`, vfsPath });
    this.lastShot = { dataUrl, vfsPath, ts: Date.now(), expiresAt: Date.now() + 10_000 };
    playTone('click', (this.os.getSettings().volume ?? 65) / 100, this.os.getSettings().soundEnabled !== false);
    this.renderBars();
    this.os.toast(`📸 Đã chụp màn hình → ${vfsPath} (đã đưa vào Ô Home & Clipboard)`);
  }

  // ============================================================================
  // COLOR PICKER TOOL (NATIVE EYEDROPPER OR INTERACTIVE COLOR WHEEL MODAL)
  // ============================================================================
  async openColorPicker() {
    this.os.closeFlyouts();
    this.closeAllPanels();

    if (typeof window.EyeDropper === 'function') {
      try {
        const res = await new window.EyeDropper().open();
        if (res?.sRGBHex) {
          this._commitPickedColor(res.sRGBHex);
          return;
        }
      } catch { /* user cancelled or unsupported context -> open built-in wheel */ }
    }

    const modal = document.getElementById('smooth-colorpicker-modal');
    if (!modal) return;
    const box = modal.querySelector('.sp-cp-box');
    box.innerHTML = '';

    let picked = '#38bdf8';
    const swatch = h('div', { class: 'sp-cp-preview', style: { background: picked } });
    const hexOut = h('strong', { class: 'mono' }, picked);
    const rgbOut = h('small', { class: 'mono' }, 'rgb(56, 189, 248)');
    const hslOut = h('small', { class: 'mono' }, 'hsl(198, 93%, 60%)');

    const update = (hex) => {
      const info = hexToColorInfo(hex);
      if (!info) return;
      picked = info.hex;
      swatch.style.background = info.hex;
      hexOut.textContent = info.hex;
      rgbOut.textContent = info.rgb;
      hslOut.textContent = info.hsl;
    };

    const nativeIn = h('input', { type: 'color', value: picked, class: 'sp-cp-native', onInput: (e) => update(e.target.value) });
    const palette = ['#38bdf8', '#8b5cf6', '#f59e0b', '#10b981', '#f43f5e', '#ec4899', '#06b6d4', '#eab308', '#0f172a', '#f8fafc', '#1e293b', '#6366f1'];

    box.append(
      h('div', { class: 'sp-pop-head' },
        h('strong', null, 'Bộ chọn màu Smooth Pro'),
        h('button', { type: 'button', class: 'icon-btn', onClick: () => modal.classList.add('hidden') }, iconEl('x', 15))
      ),
      h('div', { class: 'sp-cp-hero' },
        swatch,
        h('div', { class: 'sp-cp-vals' }, hexOut, rgbOut, hslOut)
      ),
      h('label', { class: 'sp-cp-row' }, h('span', null, 'Bánh xe màu tự do:'), nativeIn),
      h('div', { class: 'sp-cp-grid' },
        ...palette.map((c) => h('button', {
          type: 'button', class: 'sp-cp-dot', style: { background: c }, title: c,
          onClick: () => { nativeIn.value = c; update(c); }
        }))
      ),
      h('div', { class: 'sp-pop-foot' },
        h('button', { type: 'button', class: 'btn btn-primary', onClick: () => { modal.classList.add('hidden'); this._commitPickedColor(picked); } }, iconEl('copy', 14), 'Sao chép & Lưu vào Clipboard')
      )
    );
    modal.classList.remove('hidden');
  }

  _commitPickedColor(hex) {
    const info = hexToColorInfo(hex);
    if (!info) return;
    navigator.clipboard?.writeText(info.hex).catch(() => {});
    this.clipboard.add({ type: 'color', content: info.hex, meta: `${info.rgb} • Chọn màu` });
    this.os.toast(`🎨 Đã chọn màu ${info.hex} (đã lưu vào Clipboard)`);
  }

  // ============================================================================
  // ENHANCED VIETNAMESE QUICK SETTINGS (SMOOTH PRO 2x2 CARDS + SUBVIEWS + 8 TILES)
  // ============================================================================
  renderQuickSettingsEnhanced() {
    const host = document.getElementById('qs-smooth-root');
    if (!host) return;
    host.innerHTML = '';

    const cfg = this.os.getSettings();
    const isMac = cfg.layout === 'macos';
    const isSmooth = cfg.layout === 'smoothpro';
    const layoutName = isSmooth ? 'Smooth Pro' : (isMac ? 'macOS Nova' : 'Windows 11');
    const btConn = this.bt.getConnected();
    const powerLabels = { efficiency: 'Tiết kiệm', balanced: 'Cân bằng', performance: 'Hiệu năng' };

    // Drill-down sub-views (Wi-Fi / Bluetooth / Volume Mixer / Power)
    if (this.qsSubView) {
      host.appendChild(h('div', { class: 'qs-sub-head' },
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { this.qsSubView = null; this.renderQuickSettingsEnhanced(); } }, iconEl('chevLeft', 14), 'Quay lại'),
        h('strong', null, this.qsSubView === 'wifi' ? 'Mạng Wi-Fi' : (this.qsSubView === 'bt' ? 'Bluetooth' : (this.qsSubView === 'sound' ? 'Âm thanh & Volume Mixer' : 'Chế độ Nguồn')))
      ));

      if (this.qsSubView === 'wifi') {
        const nets = ['Nova-5G-Studio', 'SmoothPro_WiFi6', 'Coffee_Workspace', 'iPhone_Hotspot'];
        for (const n of nets) {
          host.appendChild(h('button', {
            type: 'button', class: `qs-sub-item ${this.wifiSelected === n ? 'active' : ''}`,
            onClick: () => { this.wifiSelected = n; this.os.toast(`Đã kết nối Wi-Fi "${n}"`); this.renderQuickSettingsEnhanced(); }
          }, iconEl('wifi', 15), h('span', null, n), this.wifiSelected === n ? h('small', null, 'Đã kết nối') : null));
        }
      } else if (this.qsSubView === 'bt') {
        for (const d of this.bt.getAll()) {
          host.appendChild(h('button', {
            type: 'button', class: `qs-sub-item ${d.connected ? 'active' : ''}`,
            onClick: () => { this.bt.toggleConnect(d.id); this.renderQuickSettingsEnhanced(); }
          }, iconEl(d.kind || 'bluetooth', 15), h('span', null, d.name), h('small', { class: 'mono' }, `${d.battery}%`)));
        }
      } else if (this.qsSubView === 'sound') {
        const outputs = ['Loa MacBook Pro', 'AirPods Pro 2', 'HDMI Display Audio'];
        host.appendChild(h('div', { class: 'sp-sec-lbl' }, 'Phát qua'));
        for (const o of outputs) {
          host.appendChild(h('button', {
            type: 'button', class: `qs-sub-item ${this.audioOutput === o ? 'active' : ''}`,
            onClick: () => { this.audioOutput = o; this.renderQuickSettingsEnhanced(); }
          }, iconEl('volume', 14), h('span', null, o), this.audioOutput === o ? iconEl('check', 14) : null));
        }
        host.appendChild(h('div', { class: 'sp-sec-lbl' }, 'Volume mixer theo ứng dụng'));
        const mkMixer = (label, key) => h('label', { class: 'qs-slider-row' },
          h('span', { class: 'qs-mix-lbl' }, label),
          h('input', {
            type: 'range', min: '0', max: '100', value: String(this.appVolumes[key] ?? 80),
            onInput: (e) => { this.appVolumes[key] = Number(e.target.value); this._syncMediaVolume(); }
          }),
          h('span', { class: 'qs-slider-val mono' }, `${this.appVolumes[key] ?? 80}%`)
        );
        host.append(mkMixer('Hệ thống', 'system'), mkMixer('Trình phát nhạc', 'music'));
        for (const w of this.os.wm.getAll().slice(0, 3)) {
          if (this.appVolumes[w.appId] === undefined) this.appVolumes[w.appId] = 85;
          host.append(mkMixer(w.title.slice(0, 14), w.appId));
        }
      } else if (this.qsSubView === 'power') {
        for (const [id, lbl, desc] of [
          ['efficiency', 'Tiết kiệm pin', 'Giảm nhịp làm mới, tối ưu pin tối đa'],
          ['balanced', 'Cân bằng', 'Hiệu năng mượt mà và tiết kiệm điện'],
          ['performance', 'Hiệu năng cao', 'Ưu tiên tốc độ phản hồi tối đa']
        ]) {
          host.appendChild(h('button', {
            type: 'button', class: `qs-sub-item ${(cfg.powerMode || 'balanced') === id ? 'active' : ''}`,
            onClick: () => { this.os.updateSettings({ powerMode: id }); this.os.toast(`Chế độ nguồn: ${lbl}`); this.renderQuickSettingsEnhanced(); }
          }, iconEl('zap', 15), h('div', { class: 'sp-bt-meta' }, h('strong', null, lbl), h('small', null, desc))));
        }
      }
      return;
    }

    // Main Smooth Pro Quick Settings Layout
    // Top 2x2 Cards (Mạng, Bluetooth, Âm thanh, Nguồn)
    const mkBigCard = (iconName, title, sub, active, onMain, onMore) => h('div', { class: `qs-big-card ${active ? 'active' : ''}` },
      h('button', { type: 'button', class: 'qs-big-main', onClick: onMain },
        h('span', { class: 'qs-big-ico' }, iconEl(iconName, 17)),
        h('div', { class: 'qs-big-meta' }, h('strong', null, title), h('small', null, sub))
      ),
      h('button', { type: 'button', class: 'qs-big-arrow', 'aria-label': `Chi tiết ${title}`, onClick: onMore }, iconEl('chevRight', 14))
    );

    host.appendChild(h('div', { class: 'qs-big-grid' },
      mkBigCard(navigator.onLine ? 'wifi' : 'wifiOff', 'Mạng', navigator.onLine ? this.wifiSelected : 'Ngoại tuyến', navigator.onLine,
        () => { this.qsSubView = 'wifi'; this.renderQuickSettingsEnhanced(); },
        () => { this.qsSubView = 'wifi'; this.renderQuickSettingsEnhanced(); }),
      mkBigCard('bluetooth', 'Bluetooth', this.bt.isEnabled() ? (btConn[0]?.name || 'Đang bật') : 'Đã tắt', this.bt.isEnabled(),
        () => { this.bt.setEnabled(!this.bt.isEnabled()); this.renderQuickSettingsEnhanced(); },
        () => { this.qsSubView = 'bt'; this.renderQuickSettingsEnhanced(); }),
      mkBigCard(cfg.soundEnabled === false ? 'volumeMute' : 'volume', 'Âm thanh', this.audioOutput, cfg.soundEnabled !== false,
        () => { this.os.updateSettings({ soundEnabled: cfg.soundEnabled === false }); this.renderQuickSettingsEnhanced(); },
        () => { this.qsSubView = 'sound'; this.renderQuickSettingsEnhanced(); }),
      mkBigCard('zap', 'Nguồn', powerLabels[cfg.powerMode || 'balanced'], (cfg.powerMode || 'balanced') === 'performance',
        () => {
          const order = ['efficiency', 'balanced', 'performance'];
          const next = order[(order.indexOf(cfg.powerMode || 'balanced') + 1) % order.length];
          this.os.updateSettings({ powerMode: next });
          this.renderQuickSettingsEnhanced();
        },
        () => { this.qsSubView = 'power'; this.renderQuickSettingsEnhanced(); })
    ));

    // Wide Pill Sliders: Brightness & Volume
    const bright = Math.max(35, Math.min(100, Number(cfg.brightness) || 100));
    const vol = Math.max(0, Math.min(100, Number(cfg.volume) ?? 65));
    host.appendChild(h('div', { class: 'qs-sliders' },
      h('label', { class: 'qs-slider-row' },
        iconEl('sun', 16),
        h('input', {
          type: 'range', min: '35', max: '100', value: String(bright), 'aria-label': 'Độ sáng',
          onInput: (e) => {
            const v = Number(e.target.value);
            this.os.updateSettings({ brightness: v });
            const lbl = host.querySelector('#qs-sp-bval');
            if (lbl) lbl.textContent = `${v}%`;
          }
        }),
        h('span', { class: 'qs-slider-val mono', id: 'qs-sp-bval' }, `${bright}%`)
      ),
      h('label', { class: 'qs-slider-row' },
        iconEl(vol === 0 || cfg.soundEnabled === false ? 'volumeMute' : 'volume', 16),
        h('input', {
          type: 'range', min: '0', max: '100', value: String(vol), 'aria-label': 'Âm lượng',
          onInput: (e) => {
            const v = Number(e.target.value);
            this.os.updateSettings({ volume: v, soundEnabled: v > 0 });
            const lbl = host.querySelector('#qs-sp-vval');
            if (lbl) lbl.textContent = `${v}%`;
          }
        }),
        h('span', { class: 'qs-slider-val mono', id: 'qs-sp-vval' }, `${vol}%`)
      )
    ));

    // 4x2 Quick Action Tiles (exact Smooth Pro set!)
    const miniTiles = [
      {
        ico: 'bellOff', label: 'Im lặng', active: Boolean(cfg.quietMode),
        fn: () => { this.os.updateSettings({ quietMode: !cfg.quietMode }); this.renderQuickSettingsEnhanced(); }
      },
      {
        ico: 'target', label: 'Tập trung', active: this.timer.active && this.timer.isFocus,
        fn: () => {
          if (this.timer.active && this.timer.isFocus) this.stopTimer();
          else this.startTimer(25 * 60, true);
        }
      },
      {
        ico: cfg.theme === 'dark' ? 'moon' : 'sun', label: cfg.theme === 'dark' ? 'Tối' : 'Sáng', active: cfg.theme === 'dark',
        fn: () => { this.os.updateSettings({ theme: cfg.theme === 'dark' ? 'light' : 'dark' }); this.renderQuickSettingsEnhanced(); }
      },
      {
        ico: 'screenshot', label: 'Chụp màn hình', active: false,
        fn: () => this.captureDesktopScreenshot()
      },
      {
        ico: 'eyedropper', label: 'Chọn màu', active: false,
        fn: () => this.openColorPicker()
      },
      {
        ico: 'sun', label: 'Ánh sáng đêm', active: Boolean(cfg.nightLight),
        fn: () => { this.os.updateSettings({ nightLight: !cfg.nightLight }); this.renderQuickSettingsEnhanced(); }
      },
      {
        ico: 'layout', label: layoutName, active: isSmooth,
        fn: () => {
          const order = ['smoothpro', 'macos', 'win11'];
          const next = order[(order.indexOf(cfg.layout || 'smoothpro') + 1) % order.length];
          this.os.updateSettings({ layout: next });
          this.renderQuickSettingsEnhanced();
        }
      },
      {
        ico: 'accessibility', label: cfg.motionStyle === 'reduced' ? 'Ít chuyển động' : 'Trợ năng', active: cfg.motionStyle === 'reduced',
        fn: () => {
          const next = cfg.motionStyle === 'reduced' ? 'spring' : 'reduced';
          this.os.updateSettings({ motionStyle: next });
          this.os.toast(next === 'reduced' ? 'Đã bật giảm chuyển động' : 'Đã bật chuyển động lò xo mượt');
          this.renderQuickSettingsEnhanced();
        }
      }
    ];

    host.appendChild(h('div', { class: 'qs-mini-grid' },
      ...miniTiles.map((t) => h('button', {
        type: 'button',
        class: `qs-mini-tile ${t.active ? 'active' : ''}`,
        onClick: t.fn
      }, iconEl(t.ico, 16), h('span', null, t.label)))
    ));

    // Footer with quick power actions
    host.appendChild(h('div', { class: 'qs-footer' },
      h('span', { class: 'qs-meta' }, document.getElementById('qs-battery-info')?.textContent || 'Pin: 100%'),
      h('div', { class: 'qs-foot-btns' },
        h('button', { type: 'button', class: 'icon-btn', title: 'Khóa màn hình', onClick: () => this.os.lockScreen() }, iconEl('lock', 15)),
        h('button', { type: 'button', class: 'icon-btn', title: 'Cài đặt hệ thống', onClick: () => this.os.openApp('settings') }, iconEl('settings', 15)),
        h('button', { type: 'button', class: 'icon-btn danger', title: 'Tắt máy', onClick: () => this.os.shutdownSystem() }, iconEl('power', 15))
      )
    ));
  }

  // ============================================================================
  // WIN+X / POWER USER TOOLS MENU (Alt+X or Right-Click Start)
  // ============================================================================
  openWinXMenu(clientX = 80, clientY = 500) {
    this.os.showContextMenu(clientX, clientY, [
      { label: 'Bảng Home Smooth Pro', icon: 'home', action: () => this.togglePanel('smooth-home-panel') },
      { label: 'Hạn mức AI (Antigravity / Claude / Codex)', icon: 'bot', action: () => this.togglePanel('smooth-ai-panel') },
      { label: 'Lịch sử Clipboard (Alt+V)', icon: 'clipboard', action: () => this.openClipboardModal() },
      { label: 'Giám sát hoạt động (CPU / RAM / GPU)', icon: 'activity', action: () => this.os.openApp('taskmgr') },
      { divider: true },
      { label: 'Terminal', icon: 'terminal', action: () => this.os.openApp('terminal') },
      { label: 'Máy ảo Linux x86 (WASM)', icon: 'cpu', action: () => this.os.openApp('linuxvm') },
      { label: 'Finder / Quản lý tệp', icon: 'folder', action: () => this.os.openApp('explorer') },
      { label: 'Chẩn đoán hệ thống', icon: 'info', action: () => this.os.openApp('settings', { tab: 'diagnostics' }) },
      { divider: true },
      { label: 'Khóa màn hình', icon: 'lock', action: () => this.os.lockScreen() },
      { label: 'Khởi động lại', icon: 'refresh', action: () => this.os.restartSystem() },
      { label: 'Tắt máy', icon: 'power', danger: true, action: () => this.os.shutdownSystem() }
    ]);
  }
}
