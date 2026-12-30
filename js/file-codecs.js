// Universal File Codecs & Binary Analyzers (Zero-Dependency ES Module)
// Supports: Real ZIP (Store + Deflate), PPTX (read/write), DOCX (read/write), XLSX (read/write),
// Windows PE/EXE/DOS Header Analyzer, 1.44MB FAT12 Disk Packer (for v86 VM), Demo x86 .COM,
// and XSS-Safe Syntax Highlighter for Code Studio Pro.

import { escHtml, sanitizeRichHtml } from './utils.js';

const tdUtf8 = new TextDecoder('utf-8', { fatal: false });
const teUtf8 = new TextEncoder();

// ============================================================================
// 1. BINARY / DATA-URL & MIME HELPERS
// ============================================================================
const BINARY_EXTS = new Set([
  'pdf', 'pptx', 'ppt', 'docx', 'doc', 'xlsx', 'xls', 'odt', 'ods', 'odp',
  'zip', 'rar', '7z', 'gz', 'tar', 'exe', 'com', 'msi', 'dll', 'bin', 'iso', 'img',
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'ico', 'avif',
  'mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac',
  'mp4', 'webm', 'mov', 'mkv', 'avi',
  'wasm', 'ttf', 'otf', 'woff', 'woff2', 'apk'
]);

const MIME_BY_EXT = {
  pdf: 'application/pdf',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  zip: 'application/zip',
  exe: 'application/vnd.microsoft.portable-executable',
  com: 'application/x-msdos-program',
  msi: 'application/x-msi',
  napp: 'application/json',
  json: 'application/json',
  html: 'text/html',
  htm: 'text/html',
  css: 'text/css',
  js: 'application/javascript',
  mjs: 'application/javascript',
  ts: 'text/typescript',
  py: 'text/x-python',
  md: 'text/markdown',
  csv: 'text/csv',
  xml: 'application/xml',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  mp4: 'video/mp4',
  webm: 'video/webm',
  txt: 'text/plain'
};

export function isBinaryFileName(name = '', mime = '') {
  const dot = String(name).lastIndexOf('.');
  const ext = dot > 0 ? String(name).slice(dot + 1).toLowerCase() : '';
  if (BINARY_EXTS.has(ext)) return true;
  if (mime && /^(image|audio|video|application\/(pdf|zip|octet-stream|vnd\.openxmlformats|x-msdownload|vnd\.microsoft))/.test(mime)) {
    return mime !== 'image/svg+xml';
  }
  return false;
}

export function guessMime(name = '') {
  const dot = String(name).lastIndexOf('.');
  const ext = dot > 0 ? String(name).slice(dot + 1).toLowerCase() : '';
  return MIME_BY_EXT[ext] || 'application/octet-stream';
}

export function uint8ToBase64(u8) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < u8.length; i += chunk) {
    bin += String.fromCharCode(...u8.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function base64ToUint8(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function uint8ToDataUrl(u8, mime = 'application/octet-stream') {
  return `data:${mime};base64,${uint8ToBase64(u8)}`;
}

export function dataUrlToUint8(content) {
  if (content instanceof Uint8Array) return content;
  if (content instanceof ArrayBuffer) return new Uint8Array(content);
  const str = String(content ?? '');
  if (str.startsWith('data:')) {
    const comma = str.indexOf(',');
    if (comma < 0) return new Uint8Array(0);
    const meta = str.slice(5, comma);
    const payload = str.slice(comma + 1);
    if (meta.includes(';base64')) return base64ToUint8(payload);
    return teUtf8.encode(decodeURIComponent(payload));
  }
  return teUtf8.encode(str);
}

export function hexDump(u8, maxBytes = 2048) {
  const len = Math.min(u8.length, maxBytes);
  const lines = [];
  for (let off = 0; off < len; off += 16) {
    const hexParts = [];
    let ascii = '';
    for (let i = 0; i < 16; i++) {
      if (off + i < len) {
        const b = u8[off + i];
        hexParts.push(b.toString(16).padStart(2, '0'));
        ascii += b >= 32 && b <= 126 ? String.fromCharCode(b) : '.';
      } else {
        hexParts.push('  ');
        ascii += ' ';
      }
      if (i === 7) hexParts.push('');
    }
    lines.push(`${off.toString(16).padStart(8, '0')}  ${hexParts.join(' ')}  |${ascii}|`);
  }
  if (u8.length > maxBytes) lines.push(`... (${u8.length - maxBytes} byte còn lại)`);
  return lines.join('\n');
}

// ============================================================================
// 2. REAL ZIP CODEC (CRC32 + STORE + NATIVE DEFLATE-RAW)
// ============================================================================
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(u8) {
  let c = 0xffffffff;
  for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

async function streamTransform(u8, StreamCtor, format) {
  const stream = new StreamCtor(format);
  const writer = stream.writable.getWriter();
  const writePromise = writer.write(u8).then(() => writer.close());
  const reader = stream.readable.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.byteLength;
  }
  await writePromise;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const ch of chunks) { out.set(ch, pos); pos += ch.byteLength; }
  return out;
}

async function inflateRawBytes(u8) {
  if (typeof DecompressionStream === 'function') {
    return streamTransform(u8, DecompressionStream, 'deflate-raw');
  }
  throw new Error('Trình duyệt không hỗ trợ DecompressionStream(deflate-raw)');
}

async function deflateRawBytes(u8) {
  if (typeof CompressionStream === 'function') {
    return streamTransform(u8, CompressionStream, 'deflate-raw');
  }
  return null;
}

function readU16(u8, o) { return u8[o] | (u8[o + 1] << 8); }
function readU32(u8, o) { return (u8[o] | (u8[o + 1] << 8) | (u8[o + 2] << 16) | (u8[o + 3] << 24)) >>> 0; }
function writeU16(dv, o, v) { dv.setUint16(o, v & 0xffff, true); }
function writeU32(dv, o, v) { dv.setUint32(o, v >>> 0, true); }

export async function readZip(rawInput) {
  const u8 = dataUrlToUint8(rawInput);
  if (u8.length < 22) throw new Error('Tệp ZIP không hợp lệ (quá ngắn)');

  // Locate End of Central Directory (PK\x05\x06), scanning backwards up to 65KB
  const minPos = Math.max(0, u8.length - 65557);
  let eocd = -1;
  for (let i = u8.length - 22; i >= minPos; i--) {
    if (u8[i] === 0x50 && u8[i + 1] === 0x4b && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('Không tìm thấy cấu trúc ZIP (EOCD)');

  const cdCount = readU16(u8, eocd + 10);
  const cdSize = readU32(u8, eocd + 12);
  const cdOffsetReported = readU32(u8, eocd + 16);
  // Adjust for self-extracting (.exe SFX) prefix bytes if present
  const sfxDelta = Math.max(0, (eocd - cdSize) - cdOffsetReported);
  let ptr = cdOffsetReported + sfxDelta;

  const entries = new Map();
  const list = [];

  for (let i = 0; i < cdCount && ptr + 46 <= eocd; i++) {
    if (readU32(u8, ptr) !== 0x02014b50) break;
    const method = readU16(u8, ptr + 10);
    const compSize = readU32(u8, ptr + 20);
    const uncompSize = readU32(u8, ptr + 24);
    const nameLen = readU16(u8, ptr + 28);
    const extraLen = readU16(u8, ptr + 30);
    const commentLen = readU16(u8, ptr + 32);
    const localRel = readU32(u8, ptr + 42) + sfxDelta;
    const name = tdUtf8.decode(u8.subarray(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;

    const isDir = name.endsWith('/');
    if (isDir) {
      list.push({ name, isDir: true, method, compSize: 0, size: 0, bytes: new Uint8Array(0) });
      continue;
    }

    if (localRel + 30 > u8.length || readU32(u8, localRel) !== 0x04034b50) continue;
    const lNameLen = readU16(u8, localRel + 26);
    const lExtraLen = readU16(u8, localRel + 28);
    const dataStart = localRel + 30 + lNameLen + lExtraLen;
    const compSlice = u8.subarray(dataStart, Math.min(u8.length, dataStart + compSize));

    let bytes;
    if (method === 0) bytes = new Uint8Array(compSlice);
    else if (method === 8) bytes = await inflateRawBytes(compSlice);
    else throw new Error(`Phương thức nén ZIP không hỗ trợ (${method}) tại ${name}`);

    const rec = { name, isDir: false, method, compSize, size: uncompSize || bytes.length, bytes };
    entries.set(name, rec);
    list.push(rec);
  }

  return {
    list,
    entries,
    sfxOffset: sfxDelta,
    getText: (name) => {
      const e = entries.get(name);
      return e ? tdUtf8.decode(e.bytes) : null;
    },
    getBytes: (name) => entries.get(name)?.bytes || null
  };
}

export async function createZip(fileList, { compress = true } = {}) {
  const localParts = [];
  const cdParts = [];
  let offset = 0;

  const now = new Date();
  const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

  for (const item of fileList) {
    const cleanName = String(item.name).replace(/^\/+/, '');
    const nameBytes = teUtf8.encode(cleanName);
    const rawBytes = item.bytes instanceof Uint8Array
      ? item.bytes
      : teUtf8.encode(String(item.text ?? item.content ?? ''));
    const crc = crc32(rawBytes);

    let method = 0;
    let payload = rawBytes;
    if (compress && rawBytes.length > 64) {
      const deflated = await deflateRawBytes(rawBytes).catch(() => null);
      if (deflated && deflated.length < rawBytes.length) {
        method = 8;
        payload = deflated;
      }
    }

    const lfh = new Uint8Array(30 + nameBytes.length);
    const ldv = new DataView(lfh.buffer);
    writeU32(ldv, 0, 0x04034b50);
    writeU16(ldv, 4, 20);
    writeU16(ldv, 6, 0x0800); // UTF-8 filename flag
    writeU16(ldv, 8, method);
    writeU16(ldv, 10, dosTime);
    writeU16(ldv, 12, dosDate);
    writeU32(ldv, 14, crc);
    writeU32(ldv, 18, payload.length);
    writeU32(ldv, 22, rawBytes.length);
    writeU16(ldv, 26, nameBytes.length);
    writeU16(ldv, 28, 0);
    lfh.set(nameBytes, 30);

    const cdh = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(cdh.buffer);
    writeU32(cdv, 0, 0x02014b50);
    writeU16(cdv, 4, 20);
    writeU16(cdv, 6, 20);
    writeU16(cdv, 8, 0x0800);
    writeU16(cdv, 10, method);
    writeU16(cdv, 12, dosTime);
    writeU16(cdv, 14, dosDate);
    writeU32(cdv, 16, crc);
    writeU32(cdv, 20, payload.length);
    writeU32(cdv, 24, rawBytes.length);
    writeU16(cdv, 28, nameBytes.length);
    writeU16(cdv, 30, 0);
    writeU16(cdv, 32, 0);
    writeU16(cdv, 34, 0);
    writeU16(cdv, 36, 0);
    writeU32(cdv, 38, 0);
    writeU32(cdv, 42, offset);
    cdh.set(nameBytes, 46);

    localParts.push(lfh, payload);
    cdParts.push(cdh);
    offset += lfh.length + payload.length;
  }

  let cdSize = 0;
  for (const p of cdParts) cdSize += p.length;

  const eocd = new Uint8Array(22);
  const edv = new DataView(eocd.buffer);
  writeU32(edv, 0, 0x06054b50);
  writeU16(edv, 4, 0);
  writeU16(edv, 6, 0);
  writeU16(edv, 8, fileList.length);
  writeU16(edv, 10, fileList.length);
  writeU32(edv, 12, cdSize);
  writeU32(edv, 16, offset);
  writeU16(edv, 20, 0);

  const totalLen = offset + cdSize + 22;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of localParts) { out.set(p, pos); pos += p.length; }
  for (const p of cdParts) { out.set(p, pos); pos += p.length; }
  out.set(eocd, pos);
  return out;
}

// ============================================================================
// 3. XML LIGHTWEIGHT HELPERS (WORKS IN BOTH BROWSER & NODE.JS TESTS)
// ============================================================================
function xmlEsc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function xmlUnesc(str) {
  return String(str ?? '')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

// ============================================================================
// 4. REAL POWERPOINT (.PPTX) PARSER & GENERATOR (OOXML 16:9 WIDESCREEN)
// ============================================================================
export async function parsePptx(rawInput) {
  const zip = await readZip(rawInput);
  const slideNames = zip.list
    .filter((e) => !e.isDir && /^ppt\/slides\/slide\d+\.xml$/i.test(e.name))
    .map((e) => e.name)
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)/i)?.[1] || '0', 10);
      const nb = parseInt(b.match(/slide(\d+)/i)?.[1] || '0', 10);
      return na - nb;
    });

  if (!slideNames.length) throw new Error('Tệp .pptx không chứa trang chiếu (ppt/slides/slide*.xml)');

  const slides = [];
  for (let i = 0; i < slideNames.length; i++) {
    const sName = slideNames[i];
    const sNum = sName.match(/slide(\d+)/i)?.[1] || String(i + 1);
    const xml = zip.getText(sName) || '';

    // Extract text paragraphs from <a:p> blocks
    const paragraphs = [];
    for (const pMatch of xml.matchAll(/<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g)) {
      const pXml = pMatch[1];
      const runs = [];
      for (const tMatch of pXml.matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g)) {
        runs.push(xmlUnesc(tMatch[1]));
      }
      const line = runs.join('').replace(/\s+/g, ' ').trim();
      if (line) paragraphs.push(line);
    }

    // Extract embedded images via slide rels
    const images = [];
    const relsXml = zip.getText(`ppt/slides/_rels/slide${sNum}.xml.rels`) || '';
    for (const rm of relsXml.matchAll(/<Relationship\b[^>]*Target="([^"]+)"[^>]*>/g)) {
      const target = rm[1];
      if (!/media\//i.test(target)) continue;
      const resolved = target.replace(/^(\.\.\/)+/, 'ppt/').replace(/^\/+/, '');
      const imgBytes = zip.getBytes(resolved);
      if (imgBytes && imgBytes.length < 3_500_000) {
        images.push({ name: resolved.split('/').pop(), dataUrl: uint8ToDataUrl(imgBytes, guessMime(resolved)) });
      }
    }

    // Speaker notes if present
    let notes = '';
    const notesXml = zip.getText(`ppt/notesSlides/notesSlide${sNum}.xml`);
    if (notesXml) {
      const nLines = [];
      for (const tm of notesXml.matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g)) {
        const t = xmlUnesc(tm[1]).trim();
        if (t && t !== sNum) nLines.push(t);
      }
      notes = nLines.join(' ').trim();
    }

    const title = paragraphs[0] || `Trang ${i + 1}`;
    const subtitle = paragraphs.length >= 3 && paragraphs[1].length < 110 ? paragraphs[1] : '';
    const bulletLines = subtitle ? paragraphs.slice(2) : paragraphs.slice(1);
    slides.push({
      title,
      subtitle,
      bullets: bulletLines.join('\n'),
      notes,
      images
    });
  }

  return { theme: 'sequoia', slides };
}

const PPTX_THEME_HEX = {
  sequoia: { bg: '0F172A', fg: 'F8FAFC', accent: 'F59E0B', sub: 'CBD5E1' },
  midnight: { bg: '090D16', fg: 'F8FAFC', accent: '38BDF8', sub: '94A3B8' },
  ocean: { bg: '0C4A6E', fg: 'FFFFFF', accent: '7DD3FC', sub: 'E0F2FE' },
  emerald: { bg: '064E3B', fg: 'FFFFFF', accent: '6EE7B7', sub: 'D1FAE5' },
  clean: { bg: 'FFFFFF', fg: '0F172A', accent: '0284C7', sub: '475569' }
};

export async function buildPptx(deck) {
  const slides = Array.isArray(deck?.slides) && deck.slides.length
    ? deck.slides
    : [{ title: 'Bài thuyết trình mới', subtitle: 'Tạo từ macOS Nova', bullets: 'Nội dung chính' }];
  const pal = PPTX_THEME_HEX[deck?.theme] || PPTX_THEME_HEX.sequoia;

  const files = [];

  const slideOverrides = slides.map((_, i) =>
    `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
  ).join('');

  files.push({
    name: '[Content_Types].xml',
    text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  ${slideOverrides}
</Types>`
  });

  files.push({
    name: '_rels/.rels',
    text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`
  });

  const sldIdLst = slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('');
  files.push({
    name: 'ppt/presentation.xml',
    text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${sldIdLst}</p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000" type="screen16x9"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`
  });

  const presRels = [
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>`,
    ...slides.map((_, i) => `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`)
  ].join('');
  files.push({
    name: 'ppt/_rels/presentation.xml.rels',
    text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${presRels}</Relationships>`
  });

  files.push({
    name: 'ppt/slideMasters/slideMaster1.xml',
    text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`
  });

  files.push({
    name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels',
    text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`
  });

  files.push({
    name: 'ppt/slideLayouts/slideLayout1.xml',
    text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
</p:sldLayout>`
  });

  files.push({
    name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
    text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`
  });

  files.push({
    name: 'ppt/theme/theme1.xml',
    text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="NovaTheme">
  <a:themeElements>
    <a:clrScheme name="Nova">
      <a:dk1><a:srgbClr val="0F172A"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="1E293B"/></a:dk2><a:lt2><a:srgbClr val="F1F5F9"/></a:lt2>
      <a:accent1><a:srgbClr val="38BDF8"/></a:accent1><a:accent2><a:srgbClr val="8B5CF6"/></a:accent2>
      <a:accent3><a:srgbClr val="F59E0B"/></a:accent3><a:accent4><a:srgbClr val="10B981"/></a:accent4>
      <a:accent5><a:srgbClr val="F43F5E"/></a:accent5><a:accent6><a:srgbClr val="06B6D4"/></a:accent6>
      <a:hlink><a:srgbClr val="38BDF8"/></a:hlink><a:folHlink><a:srgbClr val="A78BFA"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Nova"><a:majorFont><a:latin typeface="Calibri"/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/></a:minorFont></a:fontScheme>
    <a:fmtScheme name="Nova"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
  </a:themeElements>
</a:theme>`
  });

  slides.forEach((sl, idx) => {
    const bulletParas = String(sl.bullets || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => `<a:p><a:pPr marL="285750" indent="-285750"><a:buChar char="•"/></a:pPr><a:r><a:rPr lang="vi-VN" sz="2200"><a:solidFill><a:srgbClr val="${pal.fg}"/></a:solidFill></a:rPr><a:t>${xmlEsc(l)}</a:t></a:r></a:p>`)
      .join('');

    const subBlock = sl.subtitle
      ? `<p:sp>
          <p:nvSpPr><p:cNvPr id="3" name="Subtitle"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
          <p:spPr><a:xfrm><a:off x="762000" y="1600000"/><a:ext cx="10668000" cy="680000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
          <p:txBody><a:bodyPr wrap="square"/><a:lstStyle/><a:p><a:r><a:rPr lang="vi-VN" sz="2000" i="1"><a:solidFill><a:srgbClr val="${pal.accent}"/></a:solidFill></a:rPr><a:t>${xmlEsc(sl.subtitle)}</a:t></a:r></a:p></p:txBody>
        </p:sp>`
      : '';

    files.push({
      name: `ppt/slides/slide${idx + 1}.xml`,
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="${pal.bg}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr/>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="762000" y="580000"/><a:ext cx="10668000" cy="960000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr wrap="square"/><a:lstStyle/><a:p><a:r><a:rPr lang="vi-VN" sz="3600" b="1"><a:solidFill><a:srgbClr val="${pal.fg}"/></a:solidFill></a:rPr><a:t>${xmlEsc(sl.title || `Trang ${idx + 1}`)}</a:t></a:r></a:p></p:txBody>
      </p:sp>
      ${subBlock}
      <p:sp>
        <p:nvSpPr><p:cNvPr id="4" name="Content"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="762000" y="2360000"/><a:ext cx="10668000" cy="3900000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${bulletParas || '<a:p/>'}</p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`
    });

    files.push({
      name: `ppt/slides/_rels/slide${idx + 1}.xml.rels`,
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`
    });
  });

  return createZip(files);
}

// ============================================================================
// 5. REAL WORD (.DOCX) PARSER & GENERATOR
// ============================================================================
export async function parseDocx(rawInput) {
  const zip = await readZip(rawInput);
  const docXml = zip.getText('word/document.xml');
  if (!docXml) throw new Error('Tệp .docx không chứa word/document.xml');

  const blocks = [];
  // Extract tables and paragraphs in document order (simplified sequential scan)
  const bodyMatch = docXml.match(/<w:body\b[^>]*>([\s\S]*?)<\/w:body>/);
  const bodyXml = bodyMatch ? bodyMatch[1] : docXml;

  // Tokenize top-level <w:p> and <w:tbl>
  const tokenRe = /<w:tbl\b[^>]*>[\s\S]*?<\/w:tbl>|<w:p\b[^>]*>[\s\S]*?<\/w:p>/g;
  for (const m of bodyXml.matchAll(tokenRe)) {
    const chunk = m[0];
    if (chunk.startsWith('<w:tbl')) {
      const rows = [];
      for (const tr of chunk.matchAll(/<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g)) {
        const cells = [];
        for (const tc of tr[1].matchAll(/<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/g)) {
          const texts = [...tc[1].matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)].map((t) => xmlUnesc(t[1]));
          cells.push(`<td>${escHtml(texts.join(' ').trim())}</td>`);
        }
        if (cells.length) rows.push(`<tr>${cells.join('')}</tr>`);
      }
      if (rows.length) blocks.push(`<table><tbody>${rows.join('')}</tbody></table>`);
      continue;
    }

    const styleM = chunk.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/);
    const styleVal = (styleM?.[1] || '').toLowerCase();
    const isList = /<w:numPr\b/.test(chunk);

    const runHtml = [];
    for (const r of chunk.matchAll(/<w:r\b[^>]*>([\s\S]*?)<\/w:r>/g)) {
      const rXml = r[1];
      const textParts = [...rXml.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)].map((t) => xmlUnesc(t[1]));
      if (!textParts.length) continue;
      let txt = escHtml(textParts.join(''));
      if (/<w:b\b(?![^>]*w:val="0")/.test(rXml)) txt = `<strong>${txt}</strong>`;
      if (/<w:i\b(?![^>]*w:val="0")/.test(rXml)) txt = `<em>${txt}</em>`;
      if (/<w:u\b(?![^>]*w:val="none")/.test(rXml)) txt = `<u>${txt}</u>`;
      runHtml.push(txt);
    }

    const joined = runHtml.join('').trim();
    if (!joined) continue;
    if (/heading1|title|^1$/.test(styleVal)) blocks.push(`<h1>${joined}</h1>`);
    else if (/heading2|subtitle|^2$/.test(styleVal)) blocks.push(`<h2>${joined}</h2>`);
    else if (/heading3|^3$/.test(styleVal)) blocks.push(`<h3>${joined}</h3>`);
    else if (isList) blocks.push(`<p>• ${joined}</p>`);
    else blocks.push(`<p>${joined}</p>`);
  }

  return sanitizeRichHtml(blocks.join('\n') || '<p>(Tài liệu trống)</p>');
}

export async function buildDocx(htmlContent, title = 'Tài liệu Nova Word') {
  const clean = sanitizeRichHtml(htmlContent);
  // Extract blocks (headings, paragraphs, list items) safely via regex
  const blockMatches = [...clean.matchAll(/<(h1|h2|h3|p|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi)];
  const parasXml = [];

  const toText = (frag) => xmlUnesc(String(frag).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')).trim();

  if (blockMatches.length) {
    for (const m of blockMatches) {
      const tag = m[1].toLowerCase();
      const txt = toText(m[2]);
      if (!txt) continue;
      const prefix = tag === 'li' ? '• ' : '';
      const sz = tag === 'h1' ? 40 : tag === 'h2' ? 32 : tag === 'h3' ? 26 : 22;
      const bold = (tag === 'h1' || tag === 'h2' || tag === 'h3') ? '<w:b/>' : '';
      const italic = tag === 'blockquote' ? '<w:i/>' : '';
      parasXml.push(
        `<w:p><w:r><w:rPr>${bold}${italic}<w:sz w:val="${sz}"/><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/></w:rPr><w:t xml:space="preserve">${xmlEsc(prefix + txt)}</w:t></w:r></w:p>`
      );
    }
  } else {
    const plain = toText(clean) || title;
    for (const line of plain.split('\n')) {
      parasXml.push(`<w:p><w:r><w:t xml:space="preserve">${xmlEsc(line)}</w:t></w:r></w:p>`);
    }
  }

  return createZip([
    {
      name: '[Content_Types].xml',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
    },
    {
      name: '_rels/.rels',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
    },
    {
      name: 'word/document.xml',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${parasXml.join('')}<w:sectPr/></w:body>
</w:document>`
    }
  ]);
}

// ============================================================================
// 6. REAL EXCEL (.XLSX) PARSER & GENERATOR
// ============================================================================
function colLettersToIndex(letters) {
  let idx = 0;
  const s = letters.toUpperCase();
  for (let i = 0; i < s.length; i++) idx = idx * 26 + (s.charCodeAt(i) - 64);
  return idx - 1;
}

function indexToColLetters(index) {
  let n = index + 1;
  let res = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    res = String.fromCharCode(65 + rem) + res;
    n = Math.floor((n - 1) / 26);
  }
  return res;
}

export async function parseXlsx(rawInput) {
  const zip = await readZip(rawInput);

  // Shared strings table
  const sharedStrings = [];
  const ssXml = zip.getText('xl/sharedStrings.xml');
  if (ssXml) {
    for (const si of ssXml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)) {
      const texts = [...si[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((t) => xmlUnesc(t[1]));
      sharedStrings.push(texts.join(''));
    }
  }

  // Sheet names from workbook.xml
  const wbXml = zip.getText('xl/workbook.xml') || '';
  const sheetLabels = [...wbXml.matchAll(/<sheet\b[^>]*name="([^"]+)"/g)].map((m) => xmlUnesc(m[1]));

  const sheetFiles = zip.list
    .filter((e) => !e.isDir && /^xl\/worksheets\/sheet\d+\.xml$/i.test(e.name))
    .map((e) => e.name)
    .sort((a, b) => {
      const na = parseInt(a.match(/sheet(\d+)/i)?.[1] || '0', 10);
      const nb = parseInt(b.match(/sheet(\d+)/i)?.[1] || '0', 10);
      return na - nb;
    });

  if (!sheetFiles.length) throw new Error('Tệp .xlsx không chứa trang tính (xl/worksheets/sheet*.xml)');

  const sheets = [];
  sheetFiles.forEach((sFile, idx) => {
    const xml = zip.getText(sFile) || '';
    const rowsMap = new Map();
    let maxRow = 0;
    let maxCol = 0;

    for (const cMatch of xml.matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
      const attrs = cMatch[1];
      const inner = cMatch[2];
      const refM = attrs.match(/r="([A-Z]+)(\d+)"/i);
      if (!refM) continue;
      const col = colLettersToIndex(refM[1]);
      const row = parseInt(refM[2], 10) - 1;
      const typeM = attrs.match(/t="([^"]+)"/);
      const type = typeM ? typeM[1] : '';

      const fM = inner.match(/<f\b[^>]*>([\s\S]*?)<\/f>/);
      const vM = inner.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
      const isM = inner.match(/<is\b[^>]*>([\s\S]*?)<\/is>/);

      let val = '';
      if (fM && fM[1].trim()) {
        val = '=' + xmlUnesc(fM[1].trim());
      } else if (type === 's' && vM) {
        val = sharedStrings[parseInt(vM[1], 10)] ?? '';
      } else if (type === 'inlineStr' && isM) {
        val = [...isM[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((t) => xmlUnesc(t[1])).join('');
      } else if (vM) {
        val = xmlUnesc(vM[1]);
      }

      if (!rowsMap.has(row)) rowsMap.set(row, new Map());
      rowsMap.get(row).set(col, val);
      if (row > maxRow) maxRow = row;
      if (col > maxCol) maxCol = col;
    }

    const rows = [];
    for (let r = 0; r <= Math.min(maxRow, 500); r++) {
      const line = [];
      const rm = rowsMap.get(r);
      for (let c = 0; c <= Math.min(maxCol, 40); c++) {
        line.push(rm?.get(c) ?? '');
      }
      rows.push(line);
    }

    sheets.push({ name: sheetLabels[idx] || `Sheet${idx + 1}`, rows });
  });

  return sheets;
}

export async function buildXlsx(rows, sheetName = 'Sheet1') {
  const rowXmls = [];
  rows.forEach((row, rIdx) => {
    const cells = [];
    row.forEach((raw, cIdx) => {
      if (raw === '' || raw === null || raw === undefined) return;
      const ref = `${indexToColLetters(cIdx)}${rIdx + 1}`;
      const str = String(raw);
      if (str.startsWith('=')) {
        cells.push(`<c r="${ref}"><f>${xmlEsc(str.slice(1))}</f></c>`);
      } else if (/^-?\d+(\.\d+)?$/.test(str.trim())) {
        cells.push(`<c r="${ref}"><v>${str.trim()}</v></c>`);
      } else {
        cells.push(`<c r="${ref}" t="inlineStr"><is><t>${xmlEsc(str)}</t></is></c>`);
      }
    });
    if (cells.length) rowXmls.push(`<row r="${rIdx + 1}">${cells.join('')}</row>`);
  });

  return createZip([
    {
      name: '[Content_Types].xml',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.worksheet+xml"/>
</Types>`
    },
    {
      name: '_rels/.rels',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
    },
    {
      name: 'xl/workbook.xml',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="${xmlEsc(sheetName)}" sheetId="1" r:id="rId1"/></sheets>
</workbook>`
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`
    },
    {
      name: 'xl/worksheets/sheet1.xml',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${rowXmls.join('')}</sheetData>
</worksheet>`
    }
  ]);
}

// ============================================================================
// 7. WINDOWS .EXE / .COM BINARY PE/MZ ANALYZER + FAT12 FLOPPY PACKER
// ============================================================================
const MACHINE_NAMES = {
  0x014c: 'x86 (32-bit Intel 386)',
  0x8664: 'x64 (64-bit AMD64)',
  0xaa64: 'ARM64',
  0x01c4: 'ARM Thumb-2'
};

const SUBSYSTEM_NAMES = {
  1: 'Native / Driver',
  2: 'Windows GUI (Cửa sổ đồ họa)',
  3: 'Windows Console (Dòng lệnh CUI)',
  9: 'Windows CE GUI',
  10: 'EFI Application'
};

export function parsePEHeader(rawInput, fileName = 'app.exe') {
  const u8 = dataUrlToUint8(rawInput);
  const lower = String(fileName || '').toLowerCase();
  const res = {
    fileName,
    size: u8.length,
    kind: 'unknown', // 'dos-com' | 'dos-mz' | 'pe32' | 'pe64' | 'msi' | 'unknown'
    canRunDosBox: false,
    arch: 'Không rõ',
    subsystem: 'Không rõ',
    compiledAt: null,
    sections: [],
    packers: [],
    hasEmbeddedZip: false,
    mappedApp: null
  };

  // Detect common PC software names for Nova Compatibility Layer suggestion
  const mapHints = [
    { re: /code|vscode|cursor|sublime|notepad/i, appId: 'editor', label: 'Code Studio Pro (IDE Đa tab + Python + JS)' },
    { re: /powerpoint|pptx|keynote|impress|slide/i, appId: 'keynote', label: 'Keynote / PowerPoint (.pptx)' },
    { re: /word|winword|docx|writer/i, appId: 'word', label: 'Pages / Word (.docx)' },
    { re: /excel|xlsx|calc|sheet/i, appId: 'sheet', label: 'Numbers / Excel (.xlsx)' },
    { re: /acrobat|foxit|sumatra|pdf|reader|7z|winrar/i, appId: 'filereader', label: 'Đọc Tệp Pro (PDF • Office • ZIP)' },
    { re: /python|py3|anaconda/i, appId: 'editor', label: 'Python 3.12 WebAssembly trong Code Studio' },
    { re: /chrome|firefox|edge|brave|opera/i, appId: 'browser', label: 'Safari / Trình duyệt đa tab' },
    { re: /paint|photoshop|gimp|krita/i, appId: 'paint', label: 'Paint Studio' },
    { re: /vlc|foobar|winamp|spotify/i, appId: 'music', label: 'Trình phát Nhạc & Media' }
  ];
  for (const h of mapHints) {
    if (h.re.test(lower)) { res.mappedApp = h; break; }
  }

  // Scan for embedded ZIP EOCD (SFX installer)
  const scanStart = Math.max(0, u8.length - 65557);
  for (let i = u8.length - 22; i >= scanStart; i--) {
    if (u8[i] === 0x50 && u8[i + 1] === 0x4b && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) {
      res.hasEmbeddedZip = true;
      res.packers.push('ZIP Self-Extracting (SFX — có thể giải nén thật)');
      break;
    }
  }

  // Quick ASCII signature scan (first 256 KB + last 64 KB)
  const headText = tdUtf8.decode(u8.subarray(0, Math.min(u8.length, 262144)));
  const tailText = u8.length > 262144 ? tdUtf8.decode(u8.subarray(Math.max(0, u8.length - 65536))) : '';
  const probe = headText + '\n' + tailText;
  if (/NullsoftInst|NSIS/i.test(probe)) res.packers.push('NSIS Installer');
  if (/Inno Setup/i.test(probe)) res.packers.push('Inno Setup');
  if (/7z\xbc\xaf|7-Zip/i.test(probe)) res.packers.push('7-Zip SFX');
  if (/PyInstaller|MEI\x0c/i.test(probe)) res.packers.push('PyInstaller (Python)');
  if (/UPX0|UPX1/i.test(probe)) res.packers.push('UPX Packed');
  if (/electron\.asar|Chrome_WidgetWin/i.test(probe)) res.packers.push('Electron / Chromium App');
  if (/mscoree\.dll|_CorExeMain/i.test(probe)) res.packers.push('.NET / CLR');

  // Check MSI compound file magic (D0 CF 11 E0)
  if (u8.length >= 8 && u8[0] === 0xd0 && u8[1] === 0xcf && u8[2] === 0x11 && u8[3] === 0xe0) {
    res.kind = 'msi';
    res.arch = 'Windows Installer (MSI)';
    res.subsystem = 'Microsoft Installer Package';
    return res;
  }

  // Check DOS .COM (flat 16-bit x86 binary without MZ header)
  if (lower.endsWith('.com') && u8.length > 0 && u8.length <= 65280 && !(u8[0] === 0x4d && u8[1] === 0x5a)) {
    res.kind = 'dos-com';
    res.arch = '16-bit x86 Real Mode (MS-DOS .COM)';
    res.subsystem = 'MS-DOS (Chạy trực tiếp trên DOSBox WASM!)';
    res.canRunDosBox = true;
    return res;
  }

  // Check MZ Header ('MZ')
  if (u8.length >= 64 && u8[0] === 0x4d && u8[1] === 0x5a) {
    const peOff = readU32(u8, 0x3c);
    if (peOff >= 64 && peOff + 24 < u8.length &&
        u8[peOff] === 0x50 && u8[peOff + 1] === 0x45 && u8[peOff + 2] === 0 && u8[peOff + 3] === 0) {
      const machine = readU16(u8, peOff + 4);
      const numSections = readU16(u8, peOff + 6);
      const timestamp = readU32(u8, peOff + 8);
      const optSize = readU16(u8, peOff + 20);
      const optOff = peOff + 24;
      const optMagic = optOff + 2 <= u8.length ? readU16(u8, optOff) : 0;

      res.kind = optMagic === 0x020b ? 'pe64' : 'pe32';
      res.arch = MACHINE_NAMES[machine] || `Unknown (0x${machine.toString(16)})`;
      if (timestamp > 631152000 && timestamp < 2147483647) {
        res.compiledAt = new Date(timestamp * 1000).toISOString().slice(0, 10);
      }
      if (optOff + 70 <= u8.length) {
        const sub = readU16(u8, optOff + 68);
        res.subsystem = SUBSYSTEM_NAMES[sub] || `Subsystem #${sub}`;
      }

      const secStart = optOff + optSize;
      for (let s = 0; s < Math.min(numSections, 16); s++) {
        const so = secStart + s * 40;
        if (so + 40 > u8.length) break;
        const nameRaw = tdUtf8.decode(u8.subarray(so, so + 8)).replace(/\0+$/, '');
        const vsize = readU32(u8, so + 8);
        const rawSize = readU32(u8, so + 16);
        res.sections.push({ name: nameRaw || `.sec${s}`, vsize, rawSize });
      }
      return res;
    }

    // Pure 16-bit MS-DOS MZ Executable!
    res.kind = 'dos-mz';
    res.arch = '16-bit x86 (MS-DOS MZ .EXE)';
    res.subsystem = 'MS-DOS (Chạy trực tiếp trên DOSBox WASM!)';
    res.canRunDosBox = true;
    return res;
  }

  return res;
}

// Generate a tiny REAL 16-bit Intel x86 MS-DOS .COM binary (~68 bytes)
// Executes INT 21h AH=09h (print string) then AH=00h (exit cleanly)
export function buildDemoDosComBytes() {
  const msg = '=== macOS Nova 5.0 x86 DOSBox WASM ===\r\nXin chao! Chuong trinh 16-bit x86 HELLO.COM da chay thanh cong!\r\nGo "dir" hoac "ver" de dung MS-DOS that.\r\n$';
  const msgBytes = teUtf8.encode(msg);
  // 0100: BA 0E 01 (MOV DX, 010Eh)
  // 0103: B4 09    (MOV AH, 09h)
  // 0105: CD 21    (INT 21h)
  // 0107: B4 00    (MOV AH, 00h)
  // 0109: CD 21    (INT 21h)
  // 010B: 90 90 90 (padding -> 010Eh)
  const code = new Uint8Array([0xba, 0x0e, 0x01, 0xb4, 0x09, 0xcd, 0x21, 0xb4, 0x00, 0xcd, 0x21, 0x90, 0x90, 0x90]);
  const out = new Uint8Array(code.length + msgBytes.length);
  out.set(code, 0);
  out.set(msgBytes, code.length);
  return out;
}

// Build a real 1.44 MB FAT12 floppy disk image containing user files (for mounting into v86 x86 VM!)
export function buildFat12Floppy(fileEntries) {
  const SECTOR = 512;
  const TOTAL_SECTORS = 2880;
  const img = new Uint8Array(TOTAL_SECTORS * SECTOR);
  const dv = new DataView(img.buffer);

  // Boot Sector BPB (Standard 1.44MB 3.5" FAT12)
  img[0] = 0xeb; img[1] = 0x3c; img[2] = 0x90;
  img.set(teUtf8.encode('NOVAOS50'), 3);
  writeU16(dv, 11, SECTOR);   // bytes/sector
  img[13] = 1;                // sectors/cluster
  writeU16(dv, 14, 1);        // reserved sectors
  img[16] = 2;                // number of FATs
  writeU16(dv, 17, 224);      // max root entries
  writeU16(dv, 19, TOTAL_SECTORS);
  img[21] = 0xf0;             // media descriptor
  writeU16(dv, 22, 9);        // sectors per FAT
  writeU16(dv, 24, 18);       // sectors per track
  writeU16(dv, 26, 2);        // heads
  img[38] = 0x29;
  writeU32(dv, 39, 0x20261230);
  img.set(teUtf8.encode('NOVA_EXE   '), 43);
  img.set(teUtf8.encode('FAT12   '), 54);
  img[510] = 0x55; img[511] = 0xaa;

  // FAT12 writer (FAT1 @ sector 1, FAT2 @ sector 10)
  const setFat12 = (cluster, val) => {
    for (const fatStart of [SECTOR, 10 * SECTOR]) {
      const byteOff = fatStart + Math.floor((cluster * 3) / 2);
      if (cluster & 1) {
        img[byteOff] = (img[byteOff] & 0x0f) | ((val & 0x0f) << 4);
        img[byteOff + 1] = (val >> 4) & 0xff;
      } else {
        img[byteOff] = val & 0xff;
        img[byteOff + 1] = (img[byteOff + 1] & 0xf0) | ((val >> 8) & 0x0f);
      }
    }
  };
  setFat12(0, 0xff0);
  setFat12(1, 0xfff);

  const rootDirStart = 19 * SECTOR; // sectors 19..32 (14 sectors = 224 entries)
  const dataStart = 33 * SECTOR;    // cluster 2 starts at sector 33
  let nextCluster = 2;
  let dirSlot = 0;

  const to83Name = (name) => {
    const clean = String(name || 'APP.EXE').toUpperCase().replace(/[^A-Z0-9._-]/g, '');
    const dot = clean.lastIndexOf('.');
    const base = (dot > 0 ? clean.slice(0, dot) : clean).replace(/\./g, '').slice(0, 8) || 'APP';
    const ext = (dot > 0 ? clean.slice(dot + 1) : 'EXE').slice(0, 3);
    return base.padEnd(8, ' ') + ext.padEnd(3, ' ');
  };

  for (const f of fileEntries) {
    if (dirSlot >= 200) break;
    const bytes = f.bytes instanceof Uint8Array ? f.bytes : dataUrlToUint8(f.content);
    const clustersNeeded = Math.max(1, Math.ceil(bytes.length / SECTOR));
    if (nextCluster + clustersNeeded > 2840) break;

    const firstCluster = nextCluster;
    for (let c = 0; c < clustersNeeded; c++) {
      const cur = nextCluster++;
      const slice = bytes.subarray(c * SECTOR, (c + 1) * SECTOR);
      img.set(slice, dataStart + (cur - 2) * SECTOR);
      setFat12(cur, c === clustersNeeded - 1 ? 0xfff : cur + 1);
    }

    const entryOff = rootDirStart + dirSlot * 32;
    img.set(teUtf8.encode(to83Name(f.name)), entryOff);
    img[entryOff + 11] = 0x20; // Archive attribute
    writeU16(dv, entryOff + 26, firstCluster);
    writeU32(dv, entryOff + 28, bytes.length);
    dirSlot++;
  }

  return img;
}

// ============================================================================
// 8. ZERO-XSS LIGHTWEIGHT SYNTAX HIGHLIGHTER FOR CODE STUDIO PRO
// ============================================================================
const KW_JS = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break',
  'continue', 'class', 'extends', 'new', 'this', 'super', 'import', 'export', 'from', 'default', 'async', 'await',
  'try', 'catch', 'finally', 'throw', 'typeof', 'instanceof', 'in', 'of', 'true', 'false', 'null', 'undefined'
]);
const KW_PY = new Set([
  'def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or', 'import', 'from', 'as',
  'try', 'except', 'finally', 'raise', 'with', 'pass', 'break', 'continue', 'lambda', 'yield', 'async', 'await',
  'True', 'False', 'None', 'print', 'range', 'len', 'dict', 'list', 'set', 'str', 'int', 'float'
]);
const KW_SQL = new Set([
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE', 'TABLE', 'DROP',
  'JOIN', 'LEFT', 'RIGHT', 'INNER', 'ON', 'GROUP', 'BY', 'ORDER', 'ASC', 'DESC', 'LIMIT', 'AS', 'AND', 'OR', 'NOT'
]);

export function highlightCodeHtml(source, ext = 'js') {
  const code = String(source ?? '');
  const lang = String(ext || '').toLowerCase();

  if (lang === 'html' || lang === 'htm' || lang === 'xml' || lang === 'svg') {
    return escHtml(code)
      .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="tok-com">$1</span>')
      .replace(/(&lt;\/?)([a-zA-Z0-9:-]+)/g, '$1<span class="tok-kw">$2</span>')
      .replace(/(&quot;[^&]*?&quot;)/g, '<span class="tok-str">$1</span>');
  }

  if (lang === 'css') {
    return escHtml(code)
      .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="tok-com">$1</span>')
      .replace(/([a-z-]+)(\s*:)/g, '<span class="tok-fn">$1</span>$2')
      .replace(/(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|ms|s)?\b)/g, '<span class="tok-num">$1</span>');
  }

  if (lang === 'json') {
    return escHtml(code)
      .replace(/(&quot;[^&]*?&quot;)(\s*:)/g, '<span class="tok-fn">$1</span>$2')
      .replace(/(:\s*)(&quot;[^&]*?&quot;)/g, '$1<span class="tok-str">$2</span>')
      .replace(/\b(true|false|null)\b/g, '<span class="tok-kw">$1</span>')
      .replace(/\b(-?\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
  }

  const kwSet = lang === 'py' ? KW_PY : (lang === 'sql' ? KW_SQL : KW_JS);
  const tokenRe = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/g;

  let out = '';
  let last = 0;
  for (const m of code.matchAll(tokenRe)) {
    out += escHtml(code.slice(last, m.index));
    const tok = m[0];
    const safe = escHtml(tok);
    if (tok.startsWith('//') || tok.startsWith('/*') || (tok.startsWith('#') && ['py', 'sh', 'bash', 'yml', 'yaml'].includes(lang))) {
      out += `<span class="tok-com">${safe}</span>`;
    } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('`')) {
      out += `<span class="tok-str">${safe}</span>`;
    } else if (/^\d/.test(tok)) {
      out += `<span class="tok-num">${safe}</span>`;
    } else if (kwSet.has(lang === 'sql' ? tok.toUpperCase() : tok)) {
      out += `<span class="tok-kw">${safe}</span>`;
    } else if (code[m.index + tok.length] === '(') {
      out += `<span class="tok-fn">${safe}</span>`;
    } else {
      out += safe;
    }
    last = m.index + tok.length;
  }
  out += escHtml(code.slice(last));
  return out;
}
