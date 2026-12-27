// Core utilities, SVG icons, safe math evaluator, safe markdown renderer, and sandboxed JS runner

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
  const d = new Date(ts);
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(ts) {
  const d = new Date(ts);
  return d.toLocaleString('vi-VN', {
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

export function isCodeOrTextFile(name = '') {
  const ext = getExt(name);
  return !ext || [
    'txt', 'md', 'js', 'mjs', 'ts', 'json', 'html', 'htm', 'css',
    'csv', 'xml', 'py', 'sh', 'log', 'ini', 'yaml', 'yml', 'sql'
  ].includes(ext);
}

// Crisp stroke SVG icons (no emoji icons in chrome)
const ICON_PATHS = {
  os: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><circle cx="12" cy="10" r="2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  layers: '<path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M14 3v6h6"/>',
  fileCode: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M14 3v6h6"/><path d="m10 13-2 2 2 2M14 13l2 2-2 2"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/>',
  calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h4M8 15h2M12 15h2M16 15v3M8 18h2M12 18h2"/>',
  palette: '<path d="M12 3a9 9 0 0 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4.5A4.5 4.5 0 0 0 12 3Z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/>',
  note: '<path d="M15 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8l6-6V5a2 2 0 0 0-2-2h-3Z"/><path d="M14 21v-6h6M8 9h8M8 13h5"/>',
  activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5-6 6-2-2-5 5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
  power: '<path d="M12 3v9"/><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="19.5" r="1"/>',
  wifiOff: '<path d="M2 2l20 20M8.53 16.11a6 6 0 0 1 6.95 0M5 12.55a11 11 0 0 1 5.17-2.39M14.2 10.2A11 11 0 0 1 19 12.55"/><circle cx="12" cy="19.5" r="1"/>',
  volume: '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  volumeMute: '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m22 9-6 6M16 9l6 6"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/>',
  maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  minus: '<path d="M5 12h14"/>',
  square: '<rect x="5" y="5" width="14" height="14" rx="1.5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  chevLeft: '<path d="m15 18-6-6 6-6"/>',
  chevRight: '<path d="m9 18 6-6-6-6"/>',
  arrowUp: '<path d="m12 19V5M5 12l7-7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2V10Z"/>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
  redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/>',
  rotateCw: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  zoomIn: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z"/>',
  restore: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>'
};

export function svgIcon(name, size = 18, extraClass = '') {
  const path = ICON_PATHS[name] || ICON_PATHS.file;
  const cls = extraClass ? ` class="icon ${escHtml(extraClass)}"` : ' class="icon"';
  return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

export function iconEl(name, size = 18, extraClass = '') {
  const wrap = document.createElement('span');
  wrap.className = 'icon-wrap';
  wrap.innerHTML = svgIcon(name, size, extraClass);
  return wrap.firstElementChild;
}

// Safe recursive-descent math expression evaluator (strictly no eval / Function)
const MATH_FUNCS = {
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  asin: (x) => Math.asin(x),
  acos: (x) => Math.acos(x),
  atan: (x) => Math.atan(x),
  sqrt: (x) => {
    if (x < 0) throw new Error('Căn bậc hai số âm');
    return Math.sqrt(x);
  },
  abs: (x) => Math.abs(x),
  log: (x) => {
    if (x <= 0) throw new Error('log10 yêu cầu số dương');
    return Math.log10(x);
  },
  ln: (x) => {
    if (x <= 0) throw new Error('ln yêu cầu số dương');
    return Math.log(x);
  },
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
  if (src.length > 300) throw new Error('Biểu thức quá dài');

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
      if (peek().type === 'op' && ['*', '/', '%'].includes(peek().value)) {
        op = take().value;
      }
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
      const exp = parsePow();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary() {
    if (peek()?.type === 'op' && peek().value === '+') {
      take();
      return parseUnary();
    }
    if (peek()?.type === 'op' && peek().value === '-') {
      take();
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary() {
    const tok = peek();
    if (!tok) throw new Error('Biểu thức chưa hoàn chỉnh');
    if (tok.type === 'num') {
      take();
      if (peek()?.type === 'op' && peek().value === '%') {
        // Postfix percent when followed by operator or end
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
      if (degMode && ['sin', 'cos', 'tan'].includes(tok.value)) {
        arg = (arg * Math.PI) / 180;
      }
      const res = fn(arg);
      if (degMode && ['asin', 'acos', 'atan'].includes(tok.value)) {
        return (res * 180) / Math.PI;
      }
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
  // Fix floating point noise like 0.1 + 0.2 = 0.30000000000000004
  return Number(result.toPrecision(12));
}

// XSS-safe Markdown renderer (escapes all HTML before formatting)
export function renderMarkdownSafe(md) {
  const lines = String(md ?? '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inCode = false;
  let codeBuf = [];
  let inList = false;

  const closeList = () => {
    if (inList) { out.push('</ul>'); inList = false; }
  };

  const inlineFormat = (raw) => {
    let s = escHtml(raw);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
      const trimmed = url.trim();
      if (/^https?:\/\//i.test(trimmed)) {
        return `<a href="${trimmed}" target="_blank" rel="noopener noreferrer">${label}</a>`;
      }
      return label;
    });
    return s;
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeList();
      if (!inCode) {
        inCode = true;
        codeBuf = [];
      } else {
        out.push(`<pre><code>${escHtml(codeBuf.join('\n'))}</code></pre>`);
        inCode = false;
      }
      continue;
    }
    if (inCode) {
      codeBuf.push(line);
      continue;
    }
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      closeList();
      const lvl = heading[1].length;
      out.push(`<h${lvl}>${inlineFormat(heading[2])}</h${lvl}>`);
      continue;
    }
    if (/^---+$/.test(line.trim())) {
      closeList();
      out.push('<hr>');
      continue;
    }
    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      closeList();
      out.push(`<blockquote>${inlineFormat(quote[1])}</blockquote>`);
      continue;
    }
    const listItem = line.match(/^\s*[-*]\s+(.*)$/);
    if (listItem) {
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push(`<li>${inlineFormat(listItem[1])}</li>`);
      continue;
    }
    if (!line.trim()) {
      closeList();
      continue;
    }
    closeList();
    out.push(`<p>${inlineFormat(line)}</p>`);
  }
  closeList();
  if (inCode) {
    out.push(`<pre><code>${escHtml(codeBuf.join('\n'))}</code></pre>`);
  }
  return out.join('\n');
}

// Run user JS safely inside an isolated Web Worker with a strict timeout
export function runSandboxedJS(code, timeoutMs = 3000) {
  return new Promise((resolve) => {
    if (typeof Worker === 'undefined' || typeof Blob === 'undefined') {
      resolve({ ok: false, logs: [], error: 'Trình duyệt không hỗ trợ Web Worker sandbox.', durationMs: 0 });
      return;
    }
    const workerSrc = `
      const logs = [];
      const fmt = (v) => {
        if (typeof v === 'string') return v;
        try { return JSON.stringify(v); } catch { return String(v); }
      };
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
          const fn = new AsyncFn(ev.data);
          const result = await fn();
          self.postMessage({
            ok: true,
            logs,
            result: result === undefined ? undefined : fmt(result),
            durationMs: Math.round(performance.now() - t0)
          });
        } catch (err) {
          self.postMessage({
            ok: false,
            logs,
            error: err && err.message ? err.message : String(err),
            durationMs: Math.round(performance.now() - t0)
          });
        }
      };
    `;
    const blob = new Blob([workerSrc], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    let worker;
    try {
      worker = new Worker(url);
    } catch (err) {
      URL.revokeObjectURL(url);
      resolve({ ok: false, logs: [], error: `Không thể khởi tạo sandbox: ${err.message}`, durationMs: 0 });
      return;
    }

    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        ok: false,
        logs: [],
        error: `Hết thời gian thực thi (${timeoutMs}ms) — đã tự động dừng để tránh treo máy ảo.`,
        durationMs: timeoutMs
      });
    }, timeoutMs);

    worker.onmessage = (ev) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(ev.data);
    };
    worker.onerror = (ev) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({ ok: false, logs: [], error: ev.message || 'Lỗi thực thi JavaScript', durationMs: 0 });
    };
    worker.postMessage(String(code ?? ''));
  });
}

// SHA-256 helper for optional lock screen PIN (never stores raw PIN)
export async function sha256Hex(text) {
  const input = String(text ?? '');
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic hash when Web Crypto subtle is unavailable (e.g. non-secure context)
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fnv1a_${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

// Subtle Web Audio feedback tones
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
    const v = Math.max(0.01, Math.min(0.22, volume * 0.16));

    const playNote = (freq, start, dur, type = 'sine') => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      g.gain.setValueAtTime(0.001, now + start);
      g.gain.exponentialRampToValueAtTime(v, now + start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(g);
      g.connect(gain);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    };

    if (kind === 'startup') {
      playNote(523.25, 0, 0.25);
      playNote(659.25, 0.11, 0.28);
      playNote(783.99, 0.22, 0.35);
    } else if (kind === 'notify') {
      playNote(740, 0, 0.12);
      playNote(987.77, 0.08, 0.18);
    } else if (kind === 'error') {
      playNote(240, 0, 0.16, 'triangle');
      playNote(180, 0.12, 0.2, 'triangle');
    } else {
      playNote(600, 0, 0.05);
    }
  } catch {
    // Ignore audio context autoplay restrictions cleanly
  }
}
