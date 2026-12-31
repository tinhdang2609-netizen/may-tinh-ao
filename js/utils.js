// Core utilities: XSS-safe DOM helpers, safe math parser, spreadsheet formula engine,
// rich-HTML sanitizer, safe Markdown renderer, sandboxed JS runner, SHA-256, and Web Audio tones

import { strokeIconEl, svgStroke, appIconEl, WALLPAPERS } from './icons.js?v=6.7.1';
export { strokeIconEl as iconEl, svgStroke as svgIcon, appIconEl, WALLPAPERS };

export function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function h(tag, attrs = null, ...children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class' || k === 'className') node.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
      else if (k === 'dataset' && typeof v === 'object') Object.assign(node.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (v === true) node.setAttribute(k, '');
      else node.setAttribute(k, String(v));
    }
  }
  for (const ch of children.flat(Infinity)) {
    if (ch === null || ch === undefined || ch === false) continue;
    node.appendChild(typeof ch === 'string' || typeof ch === 'number'
      ? document.createTextNode(String(ch))
      : ch);
  }
  return node;
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let val = bytes / 1024;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(val < 10 ? 1 : 0)} ${units[idx]}`;
}

export function formatTime(ts) {
  return new Date(ts).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(ts) {
  return new Date(ts).toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

export function getExt(name = '') {
  const i = name.lastIndexOf('.');
  return i > 0 ? name.slice(i + 1).toLowerCase() : '';
}

export function isImageFile(name = '') {
  return ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'].includes(getExt(name));
}

export function isAudioFile(name = '') {
  return ['mp3', 'wav', 'ogg', 'm4a', 'webm', 'flac'].includes(getExt(name));
}

export function isCodeOrTextFile(name = '') {
  const ext = getExt(name);
  return !ext || [
    'txt', 'md', 'js', 'mjs', 'ts', 'json', 'html', 'htm', 'css',
    'csv', 'xml', 'py', 'sh', 'log', 'ini', 'yaml', 'yml', 'sql'
  ].includes(ext);
}

// ============================================================================
// SAFE RECURSIVE-DESCENT MATH EVALUATOR (STRICTLY NO eval / Function)
// ============================================================================
const MATH_FUNCS = {
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  asin: (x) => Math.asin(x),
  acos: (x) => Math.acos(x),
  atan: (x) => Math.atan(x),
  sqrt: (x) => { if (x < 0) throw new Error('Căn bậc hai số âm'); return Math.sqrt(x); },
  abs: (x) => Math.abs(x),
  log: (x) => { if (x <= 0) throw new Error('log10 yêu cầu số dương'); return Math.log10(x); },
  ln: (x) => { if (x <= 0) throw new Error('ln yêu cầu số dương'); return Math.log(x); },
  round: (x) => Math.round(x),
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  exp: (x) => Math.exp(x)
};

export function evalMath(rawExpr, degMode = false) {
  const src = String(rawExpr ?? '')
    .trim()
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi');
  if (!src) throw new Error('Biểu thức trống');
  if (src.length > 320) throw new Error('Biểu thức quá dài');

  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      let num = '';
      let dots = 0;
      while (i < src.length && /[0-9.]/.test(src[i])) {
        if (src[i] === '.') dots++;
        if (dots > 1) throw new Error('Số thập phân không hợp lệ');
        num += src[i++];
      }
      if (i < src.length && (src[i] === 'e' || src[i] === 'E')) {
        num += src[i++];
        if (src[i] === '+' || src[i] === '-') num += src[i++];
        let expDigits = '';
        while (i < src.length && /[0-9]/.test(src[i])) expDigits += src[i++];
        if (!expDigits) throw new Error('Số mũ không hợp lệ');
        num += expDigits;
      }
      const val = Number(num);
      if (!Number.isFinite(val)) throw new Error('Số không hợp lệ');
      tokens.push({ type: 'num', value: val });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) id += src[i++];
      tokens.push({ type: 'id', value: id.toLowerCase() });
      continue;
    }
    if ('+-*/^%(),'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    throw new Error(`Ký tự không hợp lệ: "${ch}"`);
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const take = () => tokens[pos++];

  function parseAddSub() {
    let left = parseMulDiv();
    while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = take().value;
      const right = parseMulDiv();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseMulDiv() {
    let left = parsePow();
    while (
      (peek()?.type === 'op' && ['*', '/', '%'].includes(peek().value)) ||
      (peek()?.type === 'op' && peek().value === '(') ||
      peek()?.type === 'id'
    ) {
      let op = '*';
      if (peek().type === 'op' && ['*', '/', '%'].includes(peek().value)) op = take().value;
      const right = parsePow();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Không thể chia cho 0');
        left /= right;
      } else {
        if (right === 0) throw new Error('Không thể chia lấy dư cho 0');
        left %= right;
      }
    }
    return left;
  }

  function parsePow() {
    const base = parseUnary();
    if (peek()?.type === 'op' && peek().value === '^') {
      take();
      return Math.pow(base, parsePow());
    }
    return base;
  }

  function parseUnary() {
    if (peek()?.type === 'op' && peek().value === '+') { take(); return parseUnary(); }
    if (peek()?.type === 'op' && peek().value === '-') { take(); return -parseUnary(); }
    return parsePrimary();
  }

  function parsePrimary() {
    const tok = peek();
    if (!tok) throw new Error('Biểu thức chưa hoàn chỉnh');
    if (tok.type === 'num') {
      take();
      if (peek()?.type === 'op' && peek().value === '%') {
        const nextAfter = tokens[pos + 1];
        if (!nextAfter || (nextAfter.type === 'op' && '+-*/^)'.includes(nextAfter.value))) {
          take();
          return tok.value / 100;
        }
      }
      return tok.value;
    }
    if (tok.type === 'id') {
      take();
      if (tok.value === 'pi') return Math.PI;
      if (tok.value === 'e') return Math.E;
      if (tok.value === 'pow') {
        if (take()?.value !== '(') throw new Error('Thiếu dấu ( sau pow');
        const a = parseAddSub();
        if (take()?.value !== ',') throw new Error('pow(a, b) cần dấu phẩy');
        const b = parseAddSub();
        if (take()?.value !== ')') throw new Error('Thiếu dấu )');
        return Math.pow(a, b);
      }
      const fn = MATH_FUNCS[tok.value];
      if (!fn) throw new Error(`Hàm không hỗ trợ: ${tok.value}`);
      if (take()?.value !== '(') throw new Error(`Thiếu dấu ( sau ${tok.value}`);
      let arg = parseAddSub();
      if (take()?.value !== ')') throw new Error('Thiếu dấu )');
      if (degMode && ['sin', 'cos', 'tan'].includes(tok.value)) arg = (arg * Math.PI) / 180;
      const res = fn(arg);
      if (degMode && ['asin', 'acos', 'atan'].includes(tok.value)) return (res * 180) / Math.PI;
      return res;
    }
    if (tok.type === 'op' && tok.value === '(') {
      take();
      const val = parseAddSub();
      if (take()?.value !== ')') throw new Error('Thiếu dấu ngoặc đóng )');
      return val;
    }
    throw new Error('Cú pháp phép tính không hợp lệ');
  }

  const result = parseAddSub();
  if (pos !== tokens.length) throw new Error('Cú pháp thừa ký tự');
  if (!Number.isFinite(result)) throw new Error('Kết quả vượt giới hạn số');
  return Number(result.toPrecision(12));
}

// ============================================================================
// SPREADSHEET FORMULA ENGINE (SUM, AVG, MIN, MAX, COUNT, IF, CELL REFS)
// ============================================================================
export function cellCoordToKey(colIdx, rowIdx) {
  return `${String.fromCharCode(65 + colIdx)}${rowIdx + 1}`;
}

export function parseCellKey(key) {
  const m = String(key || '').toUpperCase().match(/^([A-Z])(\d+)$/);
  if (!m) return null;
  return { col: m[1].charCodeAt(0) - 65, row: parseInt(m[2], 10) - 1 };
}

function expandRange(a, b) {
  const p1 = parseCellKey(a);
  const p2 = parseCellKey(b);
  if (!p1 || !p2) return [];
  const keys = [];
  const c0 = Math.min(p1.col, p2.col), c1 = Math.max(p1.col, p2.col);
  const r0 = Math.min(p1.row, p2.row), r1 = Math.max(p1.row, p2.row);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) keys.push(cellCoordToKey(c, r));
  }
  return keys;
}

export function evaluateSheetCell(cellKey, getRaw, visited = new Set()) {
  const key = String(cellKey).toUpperCase();
  if (visited.has(key)) return '#VÒNG!';
  const raw = String(getRaw(key) ?? '').trim();
  if (!raw.startsWith('=')) {
    if (raw === '') return '';
    const num = Number(raw);
    return Number.isFinite(num) && raw !== '' ? num : raw;
  }

  const nextVisited = new Set(visited);
  nextVisited.add(key);

  const numOf = (k) => {
    const v = evaluateSheetCell(k, getRaw, nextVisited);
    if (typeof v === 'number') return v;
    const n = Number(v);
    return Number.isFinite(n) && v !== '' ? n : 0;
  };

  let expr = raw.slice(1).trim();

  // Simple IF(cond, trueVal, falseVal)
  const ifMatch = expr.match(/^IF\(([^,]+),([^,]+),([^)]+)\)$/i);
  if (ifMatch) {
    const [, condRaw, tRaw, fRaw] = ifMatch;
    const cmp = condRaw.match(/^(.+?)(>=|<=|!=|=|>|<)(.+)$/);
    if (!cmp) return '#LỖI!';
    try {
      const resolveSide = (side) => {
        const replaced = side.trim().replace(/\b([A-Z]\d+)\b/gi, (_, ref) => String(numOf(ref)));
        return evalMath(replaced);
      };
      const L = resolveSide(cmp[1]);
      const R = resolveSide(cmp[3]);
      let ok = false;
      if (cmp[2] === '>') ok = L > R;
      else if (cmp[2] === '<') ok = L < R;
      else if (cmp[2] === '>=') ok = L >= R;
      else if (cmp[2] === '<=') ok = L <= R;
      else if (cmp[2] === '=') ok = L === R;
      else if (cmp[2] === '!=') ok = L !== R;
      const chosen = (ok ? tRaw : fRaw).trim();
      if ((chosen.startsWith('"') && chosen.endsWith('"')) || (chosen.startsWith("'") && chosen.endsWith("'"))) {
        return chosen.slice(1, -1);
      }
      return evaluateSheetCell('__TMP__', (k) => (k === '__TMP__' ? `=${chosen}` : getRaw(k)), nextVisited);
    } catch {
      return '#LỖI!';
    }
  }

  // Range aggregate functions: SUM, AVG, AVERAGE, MIN, MAX, COUNT
  expr = expr.replace(/\b(SUM|AVG|AVERAGE|MIN|MAX|COUNT)\(([^)]+)\)/gi, (_, fnName, argStr) => {
    const vals = [];
    for (const part of argStr.split(',')) {
      const trimmed = part.trim();
      if (trimmed.includes(':')) {
        const [a, b] = trimmed.split(':');
        for (const k of expandRange(a.trim(), b.trim())) {
          const val = evaluateSheetCell(k, getRaw, nextVisited);
          if (typeof val === 'number') vals.push(val);
        }
      } else if (/^[A-Z]\d+$/i.test(trimmed)) {
        const val = evaluateSheetCell(trimmed, getRaw, nextVisited);
        if (typeof val === 'number') vals.push(val);
      } else {
        const n = Number(trimmed);
        if (Number.isFinite(n)) vals.push(n);
      }
    }
    const fn = fnName.toUpperCase();
    if (fn === 'COUNT') return String(vals.length);
    if (!vals.length) return '0';
    if (fn === 'SUM') return String(vals.reduce((a, b) => a + b, 0));
    if (fn === 'AVG' || fn === 'AVERAGE') return String(vals.reduce((a, b) => a + b, 0) / vals.length);
    if (fn === 'MIN') return String(Math.min(...vals));
    if (fn === 'MAX') return String(Math.max(...vals));
    return '0';
  });

  // Replace remaining cell references (A1, B2...)
  let hasCycle = false;
  expr = expr.replace(/\b([A-Z]\d+)\b/gi, (_, ref) => {
    const val = evaluateSheetCell(ref, getRaw, nextVisited);
    if (val === '#VÒNG!') { hasCycle = true; return '0'; }
    return typeof val === 'number' ? String(val) : '0';
  });
  if (hasCycle) return '#VÒNG!';

  try {
    return evalMath(expr);
  } catch {
    return '#LỖI!';
  }
}

export function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const src = String(text ?? '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell); cell = '';
    } else if (ch === '\n') {
      row.push(cell); rows.push(row); row = []; cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

export function toCSV(rows) {
  return rows.map((r) => r.map((v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\n');
}

// ============================================================================
// STRICT ALLOWLIST RICH-HTML SANITIZER (FOR NOVA WORD DOCUMENTS)
// ============================================================================
const ALLOWED_TAGS = new Set([
  'P', 'BR', 'DIV', 'SPAN', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE',
  'H1', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'HR',
  'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'FONT'
]);

const SAFE_STYLE_PROPS = new Set([
  'text-align', 'color', 'background-color', 'font-weight', 'font-style',
  'text-decoration', 'font-size'
]);

export function sanitizeRichHtml(rawHtml) {
  const src = String(rawHtml ?? '');
  if (typeof DOMParser !== 'undefined' && typeof document !== 'undefined') {
    const doc = new DOMParser().parseFromString(src, 'text/html');
    const cleanNode = (node) => {
      if (node.nodeType === 3) return document.createTextNode(node.nodeValue);
      if (node.nodeType !== 1) return document.createTextNode('');
      const tag = node.tagName.toUpperCase();
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
        return document.createTextNode('');
      }
      if (!ALLOWED_TAGS.has(tag)) {
        const frag = document.createDocumentFragment();
        for (const ch of Array.from(node.childNodes)) frag.appendChild(cleanNode(ch));
        return frag;
      }
      const el = document.createElement(tag.toLowerCase());
      if (node.getAttribute('style')) {
        const safeRules = [];
        for (const rule of node.getAttribute('style').split(';')) {
          const idx = rule.indexOf(':');
          if (idx <= 0) continue;
          const prop = rule.slice(0, idx).trim().toLowerCase();
          const val = rule.slice(idx + 1).trim();
          if (SAFE_STYLE_PROPS.has(prop) && !/url\(|expression\(|javascript:/i.test(val)) {
            safeRules.push(`${prop}: ${val}`);
          }
        }
        if (safeRules.length) el.setAttribute('style', safeRules.join('; '));
      }
      for (const ch of Array.from(node.childNodes)) el.appendChild(cleanNode(ch));
      return el;
    };
    const container = document.createElement('div');
    for (const ch of Array.from(doc.body.childNodes)) container.appendChild(cleanNode(ch));
    return container.innerHTML;
  }
  // Headless Node.js fallback sanitizer
  return src
    .replace(/<(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}

// XSS-safe Markdown renderer
export function renderMarkdownSafe(md) {
  const lines = String(md ?? '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inCode = false;
  let codeBuf = [];
  let inList = false;

  const closeList = () => { if (inList) { out.push('</ul>'); inList = false; } };
  const inlineFormat = (raw) => {
    let s = escHtml(raw);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) => {
      const trimmed = url.trim();
      return /^https?:\/\//i.test(trimmed)
        ? `<img src="${trimmed}" alt="${alt || 'Ảnh'}" loading="lazy" referrerpolicy="no-referrer">`
        : '';
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
      const trimmed = url.trim();
      return /^https?:\/\//i.test(trimmed)
        ? `<a href="${trimmed}" target="_blank" rel="noopener noreferrer">${label}</a>`
        : label;
    });
    return s;
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeList();
      if (!inCode) { inCode = true; codeBuf = []; }
      else { out.push(`<pre><code>${escHtml(codeBuf.join('\n'))}</code></pre>`); inCode = false; }
      continue;
    }
    if (inCode) { codeBuf.push(line); continue; }
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) { closeList(); out.push(`<h${heading[1].length}>${inlineFormat(heading[2])}</h${heading[1].length}>`); continue; }
    if (/^---+$/.test(line.trim())) { closeList(); out.push('<hr>'); continue; }
    const quote = line.match(/^>\s?(.*)$/);
    if (quote) { closeList(); out.push(`<blockquote>${inlineFormat(quote[1])}</blockquote>`); continue; }
    const listItem = line.match(/^\s*[-*]\s+(.*)$/);
    if (listItem) {
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push(`<li>${inlineFormat(listItem[1])}</li>`);
      continue;
    }
    if (!line.trim()) { closeList(); continue; }
    closeList();
    out.push(`<p>${inlineFormat(line)}</p>`);
  }
  closeList();
  if (inCode) out.push(`<pre><code>${escHtml(codeBuf.join('\n'))}</code></pre>`);
  return out.join('\n');
}

// Isolated Web Worker JavaScript Runner with hard timeout
export function runSandboxedJS(code, timeoutMs = 3000) {
  return new Promise((resolve) => {
    if (typeof Worker === 'undefined' || typeof Blob === 'undefined') {
      resolve({ ok: false, logs: [], error: 'Trình duyệt không hỗ trợ Web Worker sandbox.', durationMs: 0 });
      return;
    }
    const workerSrc = `
      const logs = [];
      const fmt = (v) => { if (typeof v === 'string') return v; try { return JSON.stringify(v); } catch { return String(v); } };
      self.console = {
        log: (...a) => logs.push({ level: 'log', text: a.map(fmt).join(' ') }),
        warn: (...a) => logs.push({ level: 'warn', text: a.map(fmt).join(' ') }),
        error: (...a) => logs.push({ level: 'error', text: a.map(fmt).join(' ') }),
        info: (...a) => logs.push({ level: 'log', text: a.map(fmt).join(' ') })
      };
      self.onmessage = async (ev) => {
        const t0 = performance.now();
        try {
          const AsyncFn = Object.getPrototypeOf(async function(){}).constructor;
          const result = await new AsyncFn(ev.data)();
          self.postMessage({ ok: true, logs, result: result === undefined ? undefined : fmt(result), durationMs: Math.round(performance.now() - t0) });
        } catch (err) {
          self.postMessage({ ok: false, logs, error: err && err.message ? err.message : String(err), durationMs: Math.round(performance.now() - t0) });
        }
      };
    `;
    const url = URL.createObjectURL(new Blob([workerSrc], { type: 'application/javascript' }));
    let worker;
    try { worker = new Worker(url); } catch (err) {
      URL.revokeObjectURL(url);
      resolve({ ok: false, logs: [], error: `Không thể khởi tạo sandbox: ${err.message}`, durationMs: 0 });
      return;
    }
    let settled = false;
    const cleanup = () => { clearTimeout(timer); worker.terminate(); URL.revokeObjectURL(url); };
    const timer = setTimeout(() => {
      if (settled) return; settled = true; cleanup();
      resolve({ ok: false, logs: [], error: `Hết thời gian thực thi (${timeoutMs}ms) — đã tự động dừng để bảo vệ hệ thống.`, durationMs: timeoutMs });
    }, timeoutMs);
    worker.onmessage = (ev) => { if (settled) return; settled = true; cleanup(); resolve(ev.data); };
    worker.onerror = (ev) => { if (settled) return; settled = true; cleanup(); resolve({ ok: false, logs: [], error: ev.message || 'Lỗi thực thi JavaScript', durationMs: 0 }); };
    worker.postMessage(String(code ?? ''));
  });
}

export async function sha256Hex(text) {
  const input = String(text ?? '');
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) { h1 ^= input.charCodeAt(i); h1 = Math.imul(h1, 0x01000193); }
  return `fnv1a_${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

let audioCtx = null;
export function playTone(kind = 'click', volume = 0.65, enabled = true) {
  if (!enabled || volume <= 0 || typeof window === 'undefined') return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try {
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const gain = audioCtx.createGain();
    gain.connect(audioCtx.destination);
    const v = Math.max(0.01, Math.min(0.24, volume * 0.16));

    const playNote = (freq, start, dur, type = 'sine') => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      g.gain.setValueAtTime(0.001, now + start);
      g.gain.exponentialRampToValueAtTime(v, now + start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(g); g.connect(gain);
      osc.start(now + start); osc.stop(now + start + dur + 0.02);
    };

    if (kind === 'startup') {
      playNote(523.25, 0, 0.28); playNote(659.25, 0.12, 0.3); playNote(783.99, 0.24, 0.36); playNote(1046.5, 0.36, 0.45);
    } else if (kind === 'alarm') {
      playNote(880, 0, 0.2); playNote(1174.6, 0.22, 0.2); playNote(880, 0.44, 0.2); playNote(1174.6, 0.66, 0.35);
    } else if (kind === 'notify') {
      playNote(740, 0, 0.12); playNote(987.77, 0.08, 0.18);
    } else if (kind === 'error') {
      playNote(240, 0, 0.16, 'triangle'); playNote(180, 0.12, 0.2, 'triangle');
    } else {
      playNote(620, 0, 0.045);
    }
  } catch { /* ignore */ }
}
