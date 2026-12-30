// Smooth Pro Core Engine — Pure, Zero-Dependency Logic (AI Limits, Bluetooth Rings,
// Clipboard/Stash, OTP Detection, Natural Calendar Parser, Timer Parser, Lunar Date, Scannable QR)

export const CLIPBOARD_KEY = 'novaos_clipboard_v1';
export const AI_QUOTA_KEY = 'novaos_ai_quota_v1';
export const BT_DEVICES_KEY = 'novaos_bt_devices_v1';
export const HOME_TODOS_KEY = 'novaos_home_todos_v1';
export const START_FOLDERS_KEY = 'novaos_start_folders_v1';

export const WALLPAPER_ACCENT_MAP = {
  sequoia: 'amber',
  monterey: 'violet',
  ventura: 'sky',
  aurora: 'emerald',
  bloom: 'sky',
  minimal: 'violet'
};

export const OPENAI_COLORS = [
  { id: 'emerald', label: 'Xanh ngọc', hex: '#10b981' },
  { id: 'sky', label: 'Xanh dương', hex: '#38bdf8' },
  { id: 'violet', label: 'Tím lam', hex: '#8b5cf6' },
  { id: 'amber', label: 'Vàng hổ phách', hex: '#f59e0b' },
  { id: 'rose', label: 'Đỏ hồng', hex: '#f43f5e' },
  { id: 'slate', label: 'Xám bạc', hex: '#94a3b8' },
  { id: 'white', label: 'Trắng sáng', hex: '#f8fafc' }
];

export const DEFAULT_ISLANDS = [
  { id: 'apps', label: 'Ứng dụng & Start', visible: true },
  { id: 'home', label: 'Ô Home đa năng', visible: true },
  { id: 'resources', label: 'Cụm Tài nguyên (CPU/RAM/GPU)', visible: true },
  { id: 'ai', label: 'Hạn mức AI', visible: true },
  { id: 'bluetooth', label: 'Pin Bluetooth', visible: true },
  { id: 'status', label: 'Thời tiết, Trạng thái & Đồng hồ', visible: true }
];

export const SMOOTH_PRESETS = [
  {
    id: 'smooth-night',
    name: 'Smooth Pro Xanh Đêm',
    desc: 'Đảo kính nổi đậm, màu tím lam hiện đại',
    patch: {
      layout: 'smoothpro', theme: 'dark', accent: 'violet', wallpaper: 'monterey',
      customWallpaper: '', glassOpacity: 62, glassBlur: 26, barRadius: 20,
      homePillMode: 'greeting', motionStyle: 'spring', barPosition: 'bottom'
    }
  },
  {
    id: 'smooth-glass',
    name: 'Kính Nhẹ Hiện Đại',
    desc: 'Trong suốt khoe hình nền, viền kính sắc',
    patch: {
      layout: 'smoothpro', theme: 'dark', accent: 'sky', wallpaper: 'sequoia',
      customWallpaper: '', glassOpacity: 44, glassBlur: 32, barRadius: 24,
      homePillMode: 'greeting', motionStyle: 'spring', barPosition: 'bottom'
    }
  },
  {
    id: 'smooth-light',
    name: 'Smooth Pro Sáng',
    desc: 'Kính mờ sáng thanh lịch kiểu Studio',
    patch: {
      layout: 'smoothpro', theme: 'light', accent: 'violet', wallpaper: 'minimal',
      customWallpaper: '', glassOpacity: 74, glassBlur: 28, barRadius: 22,
      homePillMode: 'greeting', motionStyle: 'calm', barPosition: 'bottom'
    }
  },
  {
    id: 'macos-classic',
    name: 'macOS Nova Chuẩn',
    desc: 'Thanh Menu trên + Dock kính nổi cổ điển',
    patch: {
      layout: 'macos', theme: 'dark', accent: 'sky', wallpaper: 'sequoia',
      customWallpaper: '', glassOpacity: 56, glassBlur: 28, barRadius: 20,
      homePillMode: 'greeting', motionStyle: 'spring', barPosition: 'bottom'
    }
  }
];

function safeGetStorage(storage) {
  if (storage) return storage;
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

function readJSON(storage, key, fallback) {
  const st = safeGetStorage(storage);
  if (!st) return fallback;
  try {
    const raw = st.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

function writeJSON(storage, key, val) {
  const st = safeGetStorage(storage);
  if (!st) return;
  try { st.setItem(key, JSON.stringify(val)); } catch { /* ignore quota */ }
}

// ============================================================================
// 1. TIMER DURATION PARSER ("10", "15p", "1h 30", "45s", "timer 25")
// ============================================================================
export function parseTimerDuration(input) {
  const raw = String(input || '').trim().toLowerCase()
    .replace(/^(timer|hen\s*gio|hẹn\s*giờ|focus|tap\s*trung|tập\s*trung)\s+/i, '');
  if (!raw) return null;

  // MM:SS or HH:MM:SS
  const colon = raw.match(/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/);
  if (colon) {
    const secs = colon[3] !== undefined
      ? Number(colon[1]) * 3600 + Number(colon[2]) * 60 + Number(colon[3])
      : Number(colon[1]) * 60 + Number(colon[2]);
    return secs >= 5 ? Math.min(86400, secs) : null;
  }

  let total = 0;
  let matched = false;
  const hMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|giờ|gio)/);
  const mMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|p|ph|phút|phut)/);
  const sMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:s|sec|secs|giây|giay)/);
  if (hMatch) { total += parseFloat(hMatch[1]) * 3600; matched = true; }
  if (mMatch) { total += parseFloat(mMatch[1]) * 60; matched = true; }
  if (sMatch) { total += parseFloat(sMatch[1]); matched = true; }

  // "1h 30" without trailing m
  if (hMatch && !mMatch && !sMatch) {
    const tail = raw.slice(hMatch.index + hMatch[0].length).trim();
    const extraM = tail.match(/^(\d{1,2})$/);
    if (extraM) total += Number(extraM[1]) * 60;
  }

  if (!matched) {
    const plain = raw.match(/^(\d+(?:\.\d+)?)$/);
    if (!plain) return null;
    total = parseFloat(plain[1]) * 60;
  }
  const rounded = Math.round(total);
  if (rounded < 5) return null;
  return Math.min(86400, rounded);
}

export function formatCountdown(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// ============================================================================
// 2. NATURAL-LANGUAGE CALENDAR QUICK-ADD PARSER (Vietnamese & English)
// ============================================================================
export function toIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseQuickEvent(rawText, baseDate = new Date()) {
  let text = String(rawText || '').trim();
  if (!text) return null;

  const target = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  let time = '09:00';

  // Relative dates
  if (/\b(ngày mai|ngay mai|tomorrow|\bmai\b)\b/i.test(text)) {
    target.setDate(target.getDate() + 1);
    text = text.replace(/\b(ngày mai|ngay mai|tomorrow|mai)\b/gi, '');
  } else if (/\b(ngày kia|ngay kia|mốt|mot)\b/i.test(text)) {
    target.setDate(target.getDate() + 2);
    text = text.replace(/\b(ngày kia|ngay kia|mốt|mot)\b/gi, '');
  } else if (/\b(hôm nay|hom nay|today)\b/i.test(text)) {
    text = text.replace(/\b(hôm nay|hom nay|today)\b/gi, '');
  } else {
    const dm = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
    if (dm) {
      const dd = Number(dm[1]), mm = Number(dm[2]);
      const yy = dm[3] ? (dm[3].length === 2 ? 2000 + Number(dm[3]) : Number(dm[3])) : target.getFullYear();
      if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) {
        target.setFullYear(yy, mm - 1, dd);
        text = text.replace(dm[0], '');
      }
    }
  }

  // Time: "15:30", "15h30", "15h", "3 pm", "9:15 am"
  const ampm = text.match(/\b(?:at\s+|lúc\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  const hhmm = text.match(/\b(?:at\s+|lúc\s+)?(\d{1,2})\s*[:h]\s*(\d{2})?\b/i);
  if (ampm) {
    let hr = Number(ampm[1]);
    const min = Number(ampm[2] || 0);
    const mer = ampm[3].toLowerCase();
    if (mer === 'pm' && hr < 12) hr += 12;
    if (mer === 'am' && hr === 12) hr = 0;
    if (hr >= 0 && hr <= 23 && min >= 0 && min <= 59) {
      time = `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      text = text.replace(ampm[0], '');
    }
  } else if (hhmm && (hhmm[0].includes(':') || hhmm[0].toLowerCase().includes('h'))) {
    const hr = Number(hhmm[1]);
    const min = Number(hhmm[2] || 0);
    if (hr >= 0 && hr <= 23 && min >= 0 && min <= 59) {
      time = `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      text = text.replace(hhmm[0], '');
    }
  }

  const title = text.replace(/^[,\-:\s]+|[,\-:\s]+$/g, '').replace(/\s{2,}/g, ' ').trim();
  if (!title) return null;

  const lower = title.toLowerCase();
  const category = /(họp|hop|review|deadline|báo cáo|bao cao|meeting|giao hàng|shipper)/i.test(lower)
    ? 'work'
    : /(khẩn|quan trọng|bác sĩ|khám|dentist|ngân hàng|bank|nộp)/i.test(lower)
      ? 'important'
      : 'personal';

  return { title, date: toIsoDate(target), time, category };
}

// ============================================================================
// 3. OTP / LOGIN CODE DETECTOR & COLOR UTILITIES
// ============================================================================
export function extractOtpCode(text) {
  const s = String(text || '').trim();
  if (!s || s.length > 320 || /^https?:\/\//i.test(s)) return null;

  // Standalone 6-digit code ("482 913" or "482913")
  const bare = s.match(/^(\d{3})[\s-]?(\d{3})$/);
  if (bare) return `${bare[1]} ${bare[2]}`;

  // Context-prefixed OTP / verification code
  const ctx = s.match(/(?:otp|mã|code|xác\s*thực|xác\s*minh|verify|verification|passcode|pin|đăng\s*nhập)[^\d]{0,24}(\d{3}[\s-]?\d{3}|\d{4,8})\b/i);
  if (ctx) {
    const digits = ctx[1].replace(/\D/g, '');
    if (digits.length === 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    if (digits.length >= 4 && digits.length <= 8) return digits;
  }
  return null;
}

export function hexToColorInfo(hexRaw) {
  const m = String(hexRaw || '').trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  let hex = m[1].toLowerCase();
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / d + 2) * 60;
    else h = ((rn - gn) / d + 4) * 60;
  }
  return {
    hex: `#${hex}`,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
    r, g, b
  };
}

// ============================================================================
// 4. VIETNAMESE LUNAR CALENDAR (Astronomical Ho Ngoc Duc Algorithm, UTC+7)
// ============================================================================
function jdFromDate(dd, mm, yy) {
  const a = Math.floor((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
  if (jd < 2299161) jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
  return jd;
}

function newMoonDay(k, tz = 7) {
  const T = k / 1236.85;
  const T2 = T * T, T3 = T2 * T, dr = Math.PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M)
    - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr)
    - 0.0004 * Math.sin(dr * 3 * Mpr) + 0.0104 * Math.sin(dr * 2 * F)
    - 0.0051 * Math.sin(dr * (M + Mpr)) - 0.0074 * Math.sin(dr * (M - Mpr))
    + 0.0004 * Math.sin(dr * (2 * F + M)) - 0.0004 * Math.sin(dr * (2 * F - M))
    - 0.0006 * Math.sin(dr * (2 * F + Mpr)) + 0.0010 * Math.sin(dr * (2 * F - Mpr))
    + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat = T < -11
    ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
    : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Math.floor(Jd1 + C1 - deltat + 0.5 + tz / 24);
}

function sunLongitudeSector(jdn, tz = 7) {
  const T = (jdn - 2451545.5 - tz / 24) / 36525;
  const T2 = T * T, dr = Math.PI / 180;
  const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M)
    + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L -= Math.PI * 2 * Math.floor(L / (Math.PI * 2));
  return Math.floor(L / Math.PI * 6);
}

function lunarMonth11(yy, tz = 7) {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = Math.floor(off / 29.530588853);
  let nm = newMoonDay(k, tz);
  if (sunLongitudeSector(nm, tz) >= 9) nm = newMoonDay(k - 1, tz);
  return nm;
}

function leapMonthOffset(a11, tz = 7) {
  const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0, i = 1;
  let arc = sunLongitudeSector(newMoonDay(k + i, tz), tz);
  do {
    last = arc;
    i++;
    arc = sunLongitudeSector(newMoonDay(k + i, tz), tz);
  } while (arc !== last && i < 14);
  return i - 1;
}

export function solarToLunarVN(dd, mm, yy, tz = 7) {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = newMoonDay(k + 1, tz);
  if (monthStart > dayNumber) monthStart = newMoonDay(k, tz);
  let a11 = lunarMonth11(yy, tz);
  let b11 = a11;
  let lunarYear;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = lunarMonth11(yy - 1, tz);
  } else {
    lunarYear = yy + 1;
    b11 = lunarMonth11(yy + 1, tz);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = Math.floor((monthStart - a11) / 29);
  let lunarLeap = false;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapOff = leapMonthOffset(a11, tz);
    if (diff >= leapOff) {
      lunarMonth = diff + 10;
      if (diff === leapOff) lunarLeap = true;
    }
  }
  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
  return {
    day: lunarDay,
    month: lunarMonth,
    year: lunarYear,
    leap: lunarLeap,
    label: `${lunarDay}/${lunarMonth}${lunarLeap ? 'N' : ''} ÂL`
  };
}

// ============================================================================
// 5. PURE-JS SCANNABLE QR CODE GENERATOR (ISO/IEC 18004, Versions 1-6, ECC-L)
// ============================================================================
const QR_SPEC_L = [
  null,
  { ver: 1, size: 21, total: 26, data: 19, ec: 7, blocks: 1, align: [] },
  { ver: 2, size: 25, total: 44, data: 34, ec: 10, blocks: 1, align: [6, 18] },
  { ver: 3, size: 29, total: 70, data: 55, ec: 15, blocks: 1, align: [6, 22] },
  { ver: 4, size: 33, total: 100, data: 80, ec: 20, blocks: 1, align: [6, 26] },
  { ver: 5, size: 37, total: 134, data: 108, ec: 26, blocks: 1, align: [6, 30] },
  { ver: 6, size: 41, total: 172, data: 136, ec: 18, blocks: 2, align: [6, 34] }
];
const QR_FMT_L = [0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsComputeEc(data, ecCount) {
  let gen = [1];
  for (let i = 0; i < ecCount; i++) {
    const next = new Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], GF_EXP[i]);
    }
    gen = next;
  }
  const rem = new Uint8Array(ecCount);
  for (const byte of data) {
    const factor = byte ^ rem[0];
    for (let j = 0; j < ecCount - 1; j++) rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
    rem[ecCount - 1] = gfMul(gen[ecCount], factor);
  }
  return rem;
}

export function generateQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text || '').slice(0, 134));
  let spec = null;
  for (let v = 1; v <= 6; v++) {
    if (bytes.length + 2 <= QR_SPEC_L[v].data) { spec = QR_SPEC_L[v]; break; }
  }
  if (!spec) spec = QR_SPEC_L[6];
  const payload = bytes.slice(0, spec.data - 2);

  // Bit buffer: 0100 (byte mode) + 8-bit len + bytes + terminator + pad
  const bits = [];
  const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  pushBits(0b0100, 4);
  pushBits(payload.length, 8);
  for (const b of payload) pushBits(b, 8);
  const capBits = spec.data * 8;
  for (let i = 0; i < 4 && bits.length < capBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const pads = [0xec, 0x11];
  let pi = 0;
  while (bits.length < capBits) { pushBits(pads[pi++ & 1], 8); }

  const dataBytes = new Uint8Array(spec.data);
  for (let i = 0; i < spec.data; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
    dataBytes[i] = b;
  }

  // Split into blocks & interleave (V1-V5: 1 block, V6: 2 blocks of 68)
  const bSize = spec.data / spec.blocks;
  const dBlocks = [], eBlocks = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = dataBytes.subarray(b * bSize, (b + 1) * bSize);
    dBlocks.push(slice);
    eBlocks.push(rsComputeEc(slice, spec.ec));
  }
  const codewords = [];
  for (let i = 0; i < bSize; i++) for (let b = 0; b < spec.blocks; b++) codewords.push(dBlocks[b][i]);
  for (let i = 0; i < spec.ec; i++) for (let b = 0; b < spec.blocks; b++) codewords.push(eBlocks[b][i]);

  const N = spec.size;
  const mod = Array.from({ length: N }, () => new Uint8Array(N));
  const func = Array.from({ length: N }, () => new Uint8Array(N));
  const setFunc = (r, c, v) => { if (r >= 0 && r < N && c >= 0 && c < N) { mod[r][c] = v ? 1 : 0; func[r][c] = 1; } };

  // Finder patterns + separators
  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr, c = c0 + dc;
        if (r < 0 || r >= N || c < 0 || c >= N) continue;
        const on = (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(r, c, on ? 1 : 0);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, N - 7);
  drawFinder(N - 7, 0);

  // Timing patterns
  for (let i = 8; i < N - 8; i++) {
    setFunc(6, i, (i & 1) === 0);
    setFunc(i, 6, (i & 1) === 0);
  }

  // Alignment patterns
  for (const ar of spec.align) {
    for (const ac of spec.align) {
      if ((ar < 9 && ac < 9) || (ar < 9 && ac > N - 10) || (ar > N - 10 && ac < 9)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const on = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(ar + dr, ac + dc, on);
        }
      }
    }
  }

  // Reserve format info + dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) { func[8][i] = 1; func[i][8] = 1; }
  }
  for (let i = N - 8; i < N; i++) { func[8][i] = 1; func[i][8] = 1; }
  setFunc(N - 8, 8, 1);

  // Place data bits in upward/downward zigzag
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  for (let col = N - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    const upward = ((N - 1 - col) >> 1) % 2 === 0;
    for (let step = 0; step < N; step++) {
      const r = upward ? (N - 1 - step) : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx;
        if (func[r][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        mod[r][c] = bit;
      }
    }
  }

  // Mask 0: (r + c) % 2 === 0 (clean & universally scannable)
  const maskId = 0;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (!func[r][c] && ((r + c) & 1) === 0) mod[r][c] ^= 1;
    }
  }

  // Write format bits
  const fmt = QR_FMT_L[maskId];
  for (let i = 0; i <= 5; i++) mod[8][i] = (fmt >> (14 - i)) & 1;
  mod[8][7] = (fmt >> 8) & 1;
  mod[8][8] = (fmt >> 7) & 1;
  mod[7][8] = (fmt >> 6) & 1;
  for (let i = 9; i < 15; i++) mod[14 - i][8] = (fmt >> (14 - i)) & 1;
  for (let i = 0; i < 8; i++) mod[8][N - 1 - i] = (fmt >> i) & 1;
  for (let i = 8; i < 15; i++) mod[N - 15 + i][8] = (fmt >> i) & 1;

  return { version: spec.ver, size: N, modules: mod };
}

export function qrToSvg(text, px = 160) {
  const { size, modules } = generateQrMatrix(text);
  const q = 2; // quiet zone
  const total = size + q * 2;
  let paths = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) paths += `M${c + q},${r + q}h1v1h-1z`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff" rx="2"/><path d="${paths}" fill="#0f172a"/></svg>`;
}

// ============================================================================
// 6. CLIPBOARD & STASH STORE
// ============================================================================
export function detectClipboardType(content, explicitType) {
  if (explicitType) return explicitType;
  const s = String(content || '').trim();
  if (s.startsWith('data:image/')) return 'image';
  if (hexToColorInfo(s)) return 'color';
  if (/^https?:\/\/\S+$/i.test(s)) return 'link';
  if (extractOtpCode(s)) return 'otp';
  return 'text';
}

export class ClipboardStore {
  constructor(storage = null) {
    this.storage = storage;
    this.listeners = new Set();
    const saved = readJSON(storage, CLIPBOARD_KEY, null);
    if (Array.isArray(saved) && saved.length) {
      this.items = saved;
    } else {
      const now = Date.now();
      this.items = [
        { id: 'c-otp', type: 'otp', content: '482 913', meta: 'Mã từ Tin nhắn', pinned: false, time: now - 35_000 },
        { id: 'c-link', type: 'link', content: 'https://tinhdang2609-netizen.github.io/may-tinh-ao/', meta: 'macOS Nova • Smooth Pro', pinned: true, time: now - 180_000 },
        { id: 'c-color', type: 'color', content: '#38bdf8', meta: 'Màu nhấn Xanh dương', pinned: false, time: now - 420_000 },
        { id: 'c-text', type: 'text', content: 'Gõ Ctrl+K mở Spotlight, Alt+V mở Lịch sử Clipboard, Alt+S chạy nhanh 40 Skill!', meta: 'Mẹo nhanh Smooth Pro', pinned: false, time: now - 900_000 }
      ];
      this._save();
    }
  }

  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  _emit() { this.listeners.forEach((fn) => fn(this.items)); }
  _save() { writeJSON(this.storage, CLIPBOARD_KEY, this.items); this._emit(); }

  getAll() { return this.items; }

  add({ content, type = null, meta = '', pinned = false, vfsPath = '' }) {
    const clean = String(content || '');
    if (!clean.trim()) return null;
    const detected = detectClipboardType(clean, type);
    const otpVal = detected === 'otp' ? (extractOtpCode(clean) || clean.trim()) : null;
    const finalContent = otpVal || (detected === 'color' ? hexToColorInfo(clean).hex : clean);

    // Deduplicate identical recent unpinned content
    const existIdx = this.items.findIndex((x) => x.content === finalContent && x.type === detected);
    if (existIdx >= 0) {
      const existing = this.items.splice(existIdx, 1)[0];
      existing.time = Date.now();
      if (meta) existing.meta = meta;
      if (vfsPath) existing.vfsPath = vfsPath;
      this.items.unshift(existing);
      this._save();
      return existing;
    }

    const item = {
      id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: detected,
      content: finalContent,
      meta: meta || (detected === 'otp' ? 'Mã xác thực vừa phát hiện' : ''),
      vfsPath,
      pinned: Boolean(pinned),
      time: Date.now()
    };
    this.items.unshift(item);
    // Keep all pinned + up to 60 unpinned items
    const pinnedList = this.items.filter((x) => x.pinned);
    const recentList = this.items.filter((x) => !x.pinned).slice(0, 60);
    this.items = [...pinnedList, ...recentList].sort((a, b) => b.time - a.time);
    this._save();
    return item;
  }

  togglePin(id) {
    const it = this.items.find((x) => x.id === id);
    if (!it) return false;
    it.pinned = !it.pinned;
    this._save();
    return it.pinned;
  }

  remove(id) {
    const before = this.items.length;
    this.items = this.items.filter((x) => x.id !== id);
    if (this.items.length !== before) this._save();
  }

  clearUnpinned() {
    this.items = this.items.filter((x) => x.pinned);
    this._save();
  }

  filter(query = '', category = 'all') {
    const q = String(query || '').trim().toLowerCase();
    return this.items.filter((it) => {
      if (category === 'image' && it.type !== 'image') return false;
      if (category === 'text' && !['text', 'otp', 'color', 'link'].includes(it.type)) return false;
      if (category === 'link' && it.type !== 'link') return false;
      if (category === 'color' && it.type !== 'color') return false;
      if (category === 'file' && it.type !== 'file') return false;
      if (!q) return true;
      return (it.content + ' ' + (it.meta || '') + ' ' + (it.vfsPath || '')).toLowerCase().includes(q);
    });
  }

  latestOtp(maxAgeMs = 10 * 60_000) {
    const now = Date.now();
    return this.items.find((x) => x.type === 'otp' && (now - x.time) <= maxAgeMs) || null;
  }
}

// ============================================================================
// 7. AI PLAN LIMITS STORE (Antigravity, Claude Code, Codex, T3 Code, Custom JSON)
// ============================================================================
export function formatResetCountdown(resetIsoOrUnix, nowMs = Date.now()) {
  if (!resetIsoOrUnix) return 'Tự động';
  const ts = typeof resetIsoOrUnix === 'number'
    ? (resetIsoOrUnix < 1e12 ? resetIsoOrUnix * 1000 : resetIsoOrUnix)
    : Date.parse(resetIsoOrUnix);
  if (!Number.isFinite(ts)) return String(resetIsoOrUnix);
  const diffMin = Math.max(0, Math.round((ts - nowMs) / 60_000));
  if (diffMin < 1) return 'Sắp đặt lại';
  if (diffMin < 60) return `còn ${diffMin}p`;
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  if (hrs < 24) return mins ? `còn ${hrs}g ${mins}p` : `còn ${hrs}g`;
  const days = Math.floor(hrs / 24);
  const remH = hrs % 24;
  return remH ? `còn ${days} ngày ${remH}g` : `còn ${days} ngày`;
}

export function normalizeCustomQuota(jsonObj, fallbackName = 'Nguồn tùy chỉnh') {
  if (!jsonObj || typeof jsonObj !== 'object') throw new Error('JSON không hợp lệ');
  const list = Array.isArray(jsonObj)
    ? jsonObj
    : (Array.isArray(jsonObj.accounts) ? jsonObj.accounts : [jsonObj]);
  const out = [];
  for (const entry of list) {
    if (!entry || !Array.isArray(entry.windows)) continue;
    const windows = entry.windows.map((w) => {
      const hasOf = Number.isFinite(Number(w.of)) && Number(w.of) > 0;
      const usedPct = hasOf
        ? Math.min(100, Math.max(0, Math.round((Number(w.used) / Number(w.of)) * 100)))
        : Math.min(100, Math.max(0, Math.round(Number(w.used) || 0)));
      return {
        label: String(w.label || 'Hạn mức').slice(0, 32),
        remainingPct: 100 - usedPct,
        usedPct,
        detail: hasOf ? `${w.used}/${w.of}` : '',
        resetsAt: w.resets_at || null
      };
    });
    if (!windows.length) continue;
    out.push({
      id: `custom-${String(entry.name || fallbackName).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`,
      provider: 'custom',
      name: String(entry.name || fallbackName).slice(0, 36),
      enabled: true,
      updatedAt: Date.now(),
      windows
    });
  }
  if (!out.length) throw new Error('Không tìm thấy mảng "windows" hợp lệ trong JSON');
  return out;
}

export function defaultAIQuotaSources(now = Date.now()) {
  return [
    {
      id: 'antigravity',
      provider: 'antigravity',
      name: 'Antigravity',
      subtitle: 'Gemini & Claude/GPT qua agy CLI',
      enabled: true,
      updatedAt: now,
      windows: [
        { id: 'agy-gem-5h', group: 'gemini', label: 'Gemini • 5 giờ', remainingPct: 82, resetsAt: now + 3.4 * 3600_000 },
        { id: 'agy-gem-7d', group: 'gemini', label: 'Gemini • 7 ngày', remainingPct: 88, resetsAt: now + 4.2 * 86400_000 },
        { id: 'agy-cg-5h', group: 'claude_gpt', label: 'Claude & GPT • 5 giờ', remainingPct: 64, resetsAt: now + 2.8 * 3600_000 },
        { id: 'agy-cg-7d', group: 'claude_gpt', label: 'Claude & GPT • 7 ngày', remainingPct: 73, resetsAt: now + 5.1 * 86400_000 }
      ]
    },
    {
      id: 'claude',
      provider: 'claude',
      name: 'Claude Code',
      subtitle: 'Status line & /usage',
      enabled: true,
      updatedAt: now,
      windows: [
        { id: 'cl-5h', label: 'Phiên 5 giờ', remainingPct: 71, resetsAt: now + 3.1 * 3600_000 },
        { id: 'cl-7d', label: 'Tuần 7 ngày', remainingPct: 79, resetsAt: now + 3.8 * 86400_000 }
      ]
    },
    {
      id: 'codex',
      provider: 'codex',
      name: 'Codex (OpenAI)',
      subtitle: 'Phiên & Tuần cục bộ',
      enabled: true,
      updatedAt: now,
      windows: [
        { id: 'cx-5h', label: 'Phiên 5 giờ', remainingPct: 86, resetsAt: now + 4.0 * 3600_000 },
        { id: 'cx-7d', label: 'Tuần 7 ngày', remainingPct: 92, resetsAt: now + 5.5 * 86400_000 }
      ]
    }
  ];
}

export class AIQuotaStore {
  constructor(storage = null) {
    this.storage = storage;
    this.listeners = new Set();
    const saved = readJSON(storage, AI_QUOTA_KEY, null);
    this.sources = (Array.isArray(saved) && saved.length) ? saved : defaultAIQuotaSources();
  }

  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  _save() { writeJSON(this.storage, AI_QUOTA_KEY, this.sources); this.listeners.forEach((f) => f(this.sources)); }

  getAll() { return this.sources; }
  getEnabled() { return this.sources.filter((s) => s.enabled !== false); }

  toggleSource(id, enabled) {
    const src = this.sources.find((s) => s.id === id);
    if (!src) return;
    src.enabled = enabled;
    this._save();
  }

  updateWindowPct(sourceId, winIdx, remainingPct) {
    const src = this.sources.find((s) => s.id === sourceId);
    if (!src || !src.windows[winIdx]) return;
    src.windows[winIdx].remainingPct = Math.max(0, Math.min(100, Math.round(Number(remainingPct) || 0)));
    src.updatedAt = Date.now();
    this._save();
  }

  refreshSource(id) {
    const src = this.sources.find((s) => s.id === id);
    if (!src) return null;
    src.updatedAt = Date.now();
    this._save();
    return src;
  }

  refreshAll() {
    const now = Date.now();
    for (const src of this.sources) src.updatedAt = now;
    this._save();
  }

  addCustomJson(rawJsonText, urlSource = '') {
    const parsed = JSON.parse(rawJsonText);
    const items = normalizeCustomQuota(parsed);
    for (const it of items) {
      if (urlSource) it.subtitle = urlSource;
      this.sources.push(it);
    }
    this._save();
    return items;
  }

  removeCustom(id) {
    this.sources = this.sources.filter((s) => s.id !== id || s.provider !== 'custom');
    this._save();
  }

  // Pick the primary bar percentage for a source (respects Antigravity group filter!)
  getPrimaryWindow(source, agyGroup = 'auto') {
    if (!source?.windows?.length) return { label: '—', remainingPct: 0, resetsAt: null };
    let pool = source.windows;
    if (source.provider === 'antigravity' && agyGroup !== 'auto') {
      const filtered = pool.filter((w) => w.group === agyGroup);
      if (filtered.length) pool = filtered;
    }
    // Tightest remaining window first
    return [...pool].sort((a, b) => a.remainingPct - b.remainingPct)[0];
  }
}

// ============================================================================
// 8. BLUETOOTH PERIPHERALS STORE (With Circular Battery Rings & Low-Battery Alert)
// ============================================================================
export function defaultBluetoothDevices() {
  return [
    { id: 'bt-airpods', name: 'AirPods Pro 2', kind: 'headphones', battery: 86, connected: true, showFirst: true },
    { id: 'bt-mouse', name: 'Logitech MX Master 3S', kind: 'mouse', battery: 18, connected: true, showFirst: true },
    { id: 'bt-kb', name: 'Keychron K2 Pro', kind: 'keyboard', battery: 64, connected: true, showFirst: false },
    { id: 'bt-sony', name: 'Sony WH-1000XM5', kind: 'headphones', battery: 94, connected: false, showFirst: false },
    { id: 'bt-pad', name: 'DualSense Controller', kind: 'gamepad', battery: 52, connected: false, showFirst: false }
  ];
}

export class BluetoothStore {
  constructor(storage = null) {
    this.storage = storage;
    this.listeners = new Set();
    const saved = readJSON(storage, BT_DEVICES_KEY, null);
    this.state = (saved && Array.isArray(saved.devices))
      ? saved
      : { enabled: true, devices: defaultBluetoothDevices() };
  }

  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  _save() { writeJSON(this.storage, BT_DEVICES_KEY, this.state); this.listeners.forEach((f) => f(this.state)); }

  isEnabled() { return this.state.enabled !== false; }
  setEnabled(on) { this.state.enabled = Boolean(on); this._save(); }
  getAll() { return this.state.devices; }

  getConnected() {
    if (!this.isEnabled()) return [];
    return this.state.devices.filter((d) => d.connected)
      .sort((a, b) => (b.showFirst ? 1 : 0) - (a.showFirst ? 1 : 0) || a.battery - b.battery);
  }

  toggleConnect(id) {
    const dev = this.state.devices.find((d) => d.id === id);
    if (!dev) return false;
    if (!this.state.enabled) this.state.enabled = true;
    dev.connected = !dev.connected;
    this._save();
    return dev.connected;
  }

  toggleShowFirst(id) {
    const dev = this.state.devices.find((d) => d.id === id);
    if (!dev) return false;
    dev.showFirst = !dev.showFirst;
    this._save();
    return dev.showFirst;
  }

  addDevice({ name, kind = 'bluetooth', battery = 100, connected = true }) {
    const clean = String(name || '').trim();
    if (!clean) return null;
    const exist = this.state.devices.find((d) => d.name.toLowerCase() === clean.toLowerCase());
    if (exist) {
      exist.connected = connected;
      exist.battery = Math.max(1, Math.min(100, Math.round(battery)));
      this._save();
      return exist;
    }
    const dev = {
      id: `bt-${Date.now().toString(36)}`,
      name: clean.slice(0, 36),
      kind,
      battery: Math.max(1, Math.min(100, Math.round(battery))),
      connected: Boolean(connected),
      showFirst: true
    };
    this.state.devices.unshift(dev);
    this._save();
    return dev;
  }
}

// ============================================================================
// 9. HOME QUICK TO-DO STORE
// ============================================================================
export class HomeTodoStore {
  constructor(storage = null) {
    this.storage = storage;
    this.listeners = new Set();
    const saved = readJSON(storage, HOME_TODOS_KEY, null);
    this.todos = Array.isArray(saved) ? saved : [
      { id: 'td-1', text: 'Kiểm tra hạn mức AI Antigravity & Claude', done: false },
      { id: 'td-2', text: 'Thử chụp màn hình & lịch sử Clipboard (Alt+V)', done: false }
    ];
  }

  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  _save() { writeJSON(this.storage, HOME_TODOS_KEY, this.todos); this.listeners.forEach((f) => f(this.todos)); }

  getAll() { return this.todos; }
  pendingCount() { return this.todos.filter((t) => !t.done).length; }

  add(text) {
    const clean = String(text || '').trim();
    if (!clean) return null;
    const it = { id: `td-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, text: clean.slice(0, 140), done: false };
    this.todos.unshift(it);
    this._save();
    return it;
  }

  toggle(id) {
    const it = this.todos.find((t) => t.id === id);
    if (!it) return;
    it.done = !it.done;
    this._save();
  }

  remove(id) {
    this.todos = this.todos.filter((t) => t.id !== id);
    this._save();
  }
}
