// Complete Desktop-PC Google Workspace Apps (9 Additional Full Google Services):
// - Google Tài liệu (Docs PC): Rich-text A4 paper editor + formatting toolbar + real .DOCX save/export
// - Google Trang tính (Sheets PC): Live formula bar (fx) + A–J × 20 grid + real .XLSX & .CSV export
// - Google Trang trình bày (Slides PC): Filmstrip + 16:9 canvas + 5 themes + Present mode + real .PPTX export
// - Google Photos PC: Real IndexedDB /Pictures gallery + upload + Lightbox (Zoom/Rotate/Favorite/Download)
// - Google Lịch (Calendar PC): Interactive monthly calendar grid + colored events + sidebar
// - Google Keep PC: Masonry note cards + Checklist mode + 8 Google Keep colors + Pin/Archive/Trash
// - Google Meet PC: Landing + Room code generator + Live Camera/Mic preview + Raise hand + In-call Chat
// - Google Biểu mẫu (Forms PC): Builder + Live Preview/Fill + Response analytics + .XLSX export
// - Google NotebookLM PC: 3-pane Source-Grounded AI Research (Sources + AI Chat + Studio Summary/FAQ/Audio)

import {
  h, iconEl, appIconEl, evaluateSheetCell, cellCoordToKey,
  isImageFile, renderMarkdownSafe, sanitizeRichHtml
} from './utils.js?v=6.7.1';
import { buildDocx, buildXlsx, buildPptx, uint8ToDataUrl, guessMime } from './file-codecs.js?v=6.7.1';
import { callPuterAI, isPuterSignedIn, signInPuter, loadPuterAI } from './web-search.js?v=6.7.1';
import { createGoogleWaffle } from './apps-google.js?v=6.7.1';

const GDOCS_KEY = 'novaos_gdocs_v1';
const GSHEETS_KEY = 'novaos_gsheets_v1';
const GSLIDES_KEY = 'novaos_gslides_v1';
const GPHOTOS_FAV_KEY = 'novaos_gphotos_fav_v1';
const GCAL_KEY = 'novaos_gcal_events_v1';
const GKEEP_KEY = 'novaos_gkeep_notes_v1';
const GFORMS_KEY = 'novaos_gforms_v1';
const GNB_KEY = 'novaos_gnotebook_v1';

function loadLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return fallback;
}

function saveLS(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* ignore */ }
}

function triggerDownloadU8(u8, filename, mime) {
  const url = URL.createObjectURL(new Blob([u8], { type: mime }));
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function reuseSingleton(os, appId) {
  const existing = os.wm.findByApp(appId);
  if (existing) {
    if (existing.minimized) os.wm.restore(existing.pid);
    os.wm.focus(existing.pid);
    return existing;
  }
  return null;
}

// ============================================================================
// 1. GOOGLE TÀI LIỆU (DOCS PC — A4 EDITOR + REAL .DOCX EXPORT)
// ============================================================================
export function openGoogleDocs(os) {
  const ex = reuseSingleton(os, 'gdocs');
  if (ex) return ex;

  const saved = loadLS(GDOCS_KEY, {
    title: 'Tài liệu chưa có tiêu đề',
    html: '<h1>Kế hoạch công việc</h1><p>Chào mừng bạn đến với <b>Google Tài liệu</b> trên Windows 11 Pro. Mọi nội dung tự động lưu và có thể xuất thẳng ra tệp <b>.DOCX</b> chuẩn Word!</p><ul><li>Hỗ trợ định dạng đậm, nghiêng, gạch chân, tiêu đề và danh sách.</li><li>Bấm <b>Lưu Drive (.DOCX)</b> để lưu trực tiếp vào Google Drive 256MB.</li></ul>'
  });

  const waffle = createGoogleWaffle(os);
  const titleIn = h('input', { type: 'text', class: 'gsuite-title-in', value: saved.title, 'aria-label': 'Tiêu đề tài liệu' });
  const editorEl = h('div', { class: 'gdocs-page', contenteditable: 'true', spellcheck: 'false' });
  editorEl.innerHTML = sanitizeRichHtml(saved.html);
  const countEl = h('span', { class: 'settings-hint' });

  function updateCountAndSave() {
    const text = (editorEl.innerText || '').trim();
    const words = text ? text.split(/\s+/).length : 0;
    countEl.textContent = `${words} từ • ${text.length} ký tự • Đã lưu tự động`;
    saveLS(GDOCS_KEY, { title: titleIn.value.trim() || 'Tài liệu chưa có tiêu đề', html: editorEl.innerHTML });
  }

  const exec = (cmd, val = null) => {
    editorEl.focus();
    try { document.execCommand(cmd, false, val); } catch { /* ignore */ }
    updateCountAndSave();
  };

  async function saveDocxToDrive(downloadToo = false) {
    const name = (titleIn.value.trim() || 'tai_lieu_google').replace(/[^\p{L}\p{N}_ -]+/gu, '_');
    const u8 = await buildDocx(editorEl.innerHTML, name);
    const dest = os.vfs.uniquePath('/Documents', `${name}.docx`);
    os.vfs.writeFile(dest, uint8ToDataUrl(u8, guessMime(dest)), guessMime(dest));
    if (downloadToo) triggerDownloadU8(u8, `${name}.docx`, guessMime(dest));
    os.toast(`✅ Đã lưu Google Tài liệu vào Drive (${dest})!`);
  }

  titleIn.addEventListener('input', updateCountAndSave);
  editorEl.addEventListener('input', updateCountAndSave);
  updateCountAndSave();

  const header = h('div', { class: 'gp-header gdocs-header' },
    appIconEl('gdocs', 26),
    titleIn,
    h('div', { class: 'toolbar-spacer' }),
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => saveDocxToDrive(false) }, iconEl('save', 13), 'Lưu Drive (.DOCX)'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => saveDocxToDrive(true) }, iconEl('download', 13), 'Tải .DOCX'),
    waffle.el,
    h('a', { class: 'btn btn-ghost btn-sm', href: 'https://docs.google.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Docs Web ↗')
  );

  const fmtBar = h('div', { class: 'gsuite-fmtbar' },
    h('button', { type: 'button', class: 'gfmt-btn', title: 'Hoàn tác', onClick: () => exec('undo') }, iconEl('undo', 14)),
    h('button', { type: 'button', class: 'gfmt-btn', title: 'Làm lại', onClick: () => exec('redo') }, iconEl('redo', 14)),
    h('span', { class: 'gfmt-sep' }),
    h('button', { type: 'button', class: 'gfmt-btn', title: 'Đậm', onClick: () => exec('bold') }, h('b', null, 'B')),
    h('button', { type: 'button', class: 'gfmt-btn', title: 'Nghiêng', onClick: () => exec('italic') }, h('i', null, 'I')),
    h('button', { type: 'button', class: 'gfmt-btn', title: 'Gạch chân', onClick: () => exec('underline') }, h('u', null, 'U')),
    h('span', { class: 'gfmt-sep' }),
    h('button', { type: 'button', class: 'gfmt-btn', onClick: () => exec('formatBlock', 'H1') }, 'H1'),
    h('button', { type: 'button', class: 'gfmt-btn', onClick: () => exec('formatBlock', 'H2') }, 'H2'),
    h('button', { type: 'button', class: 'gfmt-btn', onClick: () => exec('formatBlock', 'P') }, 'Thường'),
    h('span', { class: 'gfmt-sep' }),
    h('button', { type: 'button', class: 'gfmt-btn', onClick: () => exec('insertUnorderedList') }, iconEl('list', 14)),
    h('button', { type: 'button', class: 'gfmt-btn', onClick: () => exec('justifyLeft') }, 'Trái'),
    h('button', { type: 'button', class: 'gfmt-btn', onClick: () => exec('justifyCenter') }, 'Giữa'),
    h('button', { type: 'button', class: 'gfmt-btn', onClick: () => exec('justifyRight') }, 'Phải'),
    h('div', { class: 'toolbar-spacer' }),
    countEl
  );

  return os.wm.open({
    appId: 'gdocs',
    title: 'Google Tài liệu (Docs)',
    icon: 'doc',
    width: 960,
    height: 630,
    singleton: true,
    content: h('div', { class: 'gp-app' }, header, fmtBar, h('div', { class: 'gdocs-canvas' }, editorEl)),
    onClose: () => waffle.destroy()
  });
}

// ============================================================================
// 2. GOOGLE TRANG TÍNH (SHEETS PC — LIVE FORMULA ENGINE + .XLSX/.CSV)
// ============================================================================
export function openGoogleSheets(os) {
  const ex = reuseSingleton(os, 'gsheets');
  if (ex) return ex;

  const COLS = 10;
  const saved = loadLS(GSHEETS_KEY, {
    title: 'Bảng tính Google chưa có tiêu đề',
    rows: 20,
    cells: {
      A1: 'Hạng mục', B1: 'Số lượng', C1: 'Đơn giá', D1: 'Thành tiền',
      A2: 'Ăn uống', B2: '30', C2: '45000', D2: '=B2*C2',
      A3: 'Xăng xe', B3: '8', C3: '70000', D3: '=B3*C3',
      A4: 'Phòng tập Gym', B4: '1', C4: '500000', D4: '=B4*C4',
      A5: 'TỔNG CỘNG', D5: '=SUM(D2:D4)'
    }
  });

  let rowCount = saved.rows || 20;
  const cells = { ...(saved.cells || {}) };
  let activeKey = 'A1';

  const waffle = createGoogleWaffle(os);
  const titleIn = h('input', { type: 'text', class: 'gsuite-title-in', value: saved.title });
  const cellBadge = h('span', { class: 'gsheets-cell-ref mono' }, activeKey);
  const fxIn = h('input', { type: 'text', class: 'gsheets-fx-in mono', placeholder: 'Nhập giá trị hoặc công thức (=SUM(D2:D4), =AVG(...), =IF(...))' });
  const tableWrap = h('div', { class: 'gsheets-wrap' });
  const tdMap = new Map();

  const getRaw = (k) => cells[String(k).toUpperCase()] ?? '';
  const persist = () => saveLS(GSHEETS_KEY, { title: titleIn.value.trim() || 'Bảng tính Google', rows: rowCount, cells });

  function recalcAll() {
    for (const [k, td] of tdMap.entries()) {
      const val = evaluateSheetCell(k, getRaw);
      td.textContent = typeof val === 'number' ? val.toLocaleString('vi-VN') : String(val ?? '');
      td.classList.toggle('is-active', k === activeKey);
      td.classList.toggle('is-num', typeof val === 'number');
    }
    cellBadge.textContent = activeKey;
    fxIn.value = getRaw(activeKey);
  }

  function buildGrid() {
    tdMap.clear();
    tableWrap.innerHTML = '';
    const theadRow = h('tr', null, h('th', { class: 'gs-row-hdr' }, ''), ...Array.from({ length: COLS }, (_, c) => h('th', null, String.fromCharCode(65 + c))));
    const tbody = h('tbody');
    for (let r = 0; r < rowCount; r++) {
      const tr = h('tr', null, h('td', { class: 'gs-row-hdr' }, String(r + 1)));
      for (let c = 0; c < COLS; c++) {
        const key = cellCoordToKey(c, r);
        const td = h('td', {
          class: 'gs-cell',
          tabindex: '0',
          onClick: () => { activeKey = key; recalcAll(); fxIn.focus(); },
          onDblclick: () => { activeKey = key; recalcAll(); fxIn.focus(); fxIn.select(); }
        });
        tdMap.set(key, td);
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    tableWrap.appendChild(h('table', { class: 'gs-table' }, h('thead', null, theadRow), tbody));
    recalcAll();
  }

  function commitFx() {
    const v = fxIn.value;
    if (v === '') delete cells[activeKey];
    else cells[activeKey] = v;
    persist();
    recalcAll();
  }

  fxIn.addEventListener('input', commitFx);
  fxIn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const col = activeKey.charCodeAt(0) - 65;
      const row = Math.min(rowCount - 1, parseInt(activeKey.slice(1), 10));
      activeKey = cellCoordToKey(col, row);
      recalcAll();
    }
  });
  titleIn.addEventListener('input', persist);

  function toMatrix() {
    const rows = [];
    for (let r = 0; r < rowCount; r++) {
      const line = [];
      let nonEmpty = false;
      for (let c = 0; c < COLS; c++) {
        const v = evaluateSheetCell(cellCoordToKey(c, r), getRaw);
        if (v !== '' && v !== null && v !== undefined) nonEmpty = true;
        line.push(v);
      }
      if (nonEmpty) rows.push(line);
    }
    return rows.length ? rows : [['Trống']];
  }

  async function saveXlsx(downloadToo = false) {
    const name = (titleIn.value.trim() || 'bang_tinh_google').replace(/[^\p{L}\p{N}_ -]+/gu, '_');
    const u8 = await buildXlsx(toMatrix(), 'Trang1');
    const dest = os.vfs.uniquePath('/Documents', `${name}.xlsx`);
    os.vfs.writeFile(dest, uint8ToDataUrl(u8, guessMime(dest)), guessMime(dest));
    if (downloadToo) triggerDownloadU8(u8, `${name}.xlsx`, guessMime(dest));
    os.toast(`✅ Đã lưu Google Trang tính vào Drive (${dest})!`);
  }

  const header = h('div', { class: 'gp-header gsheets-header' },
    appIconEl('gsheets', 26),
    titleIn,
    h('div', { class: 'toolbar-spacer' }),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { rowCount += 10; persist(); buildGrid(); } }, iconEl('plus', 13), '10 dòng'),
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => saveXlsx(false) }, iconEl('save', 13), 'Lưu Drive (.XLSX)'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => saveXlsx(true) }, iconEl('download', 13), 'Tải .XLSX'),
    waffle.el,
    h('a', { class: 'btn btn-ghost btn-sm', href: 'https://sheets.google.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Sheets Web ↗')
  );

  const fxBar = h('div', { class: 'gsheets-fxbar' },
    cellBadge,
    h('span', { class: 'gsheets-fx-lbl' }, 'fx'),
    fxIn
  );

  buildGrid();
  return os.wm.open({
    appId: 'gsheets',
    title: 'Google Trang tính (Sheets)',
    icon: 'table',
    width: 1000,
    height: 630,
    singleton: true,
    content: h('div', { class: 'gp-app' }, header, fxBar, tableWrap),
    onClose: () => waffle.destroy()
  });
}

// ============================================================================
// 3. GOOGLE TRANG TRÌNH BÀY (SLIDES PC — FILMSTRIP + PRESENT + .PPTX)
// ============================================================================
export function openGoogleSlides(os) {
  const ex = reuseSingleton(os, 'gslides');
  if (ex) return ex;

  const THEMES = [
    { name: 'Tối hiện đại', bg: '#0f172a', fg: '#f8fafc', accent: '#38bdf8' },
    { name: 'Trắng Google', bg: '#ffffff', fg: '#1e293b', accent: '#1a73e8' },
    { name: 'Xanh ngọc', bg: '#064e3b', fg: '#ecfdf5', accent: '#34d399' },
    { name: 'Vàng ấm', bg: '#fffbeb', fg: '#451a03', accent: '#d97706' },
    { name: 'Tím sáng tạo', bg: '#2e1065', fg: '#f5f3ff', accent: '#c084fc' }
  ];

  const saved = loadLS(GSLIDES_KEY, {
    title: 'Bản trình bày chưa có tiêu đề',
    slides: [
      { title: 'Chào mừng đến với Google Slides', body: 'Tạo bài thuyết trình chuyên nghiệp ngay trên Windows 11 Pro.\n• Chỉnh sửa trực tiếp tiêu đề & nội dung.\n• Bấm Trình chiếu để xem toàn khung.\n• Xuất thẳng ra tệp .PPTX vào Google Drive!', themeIdx: 0 },
      { title: 'Nội dung chính', body: '1. Xác định mục tiêu rõ ràng\n2. Trình bày số liệu nổi bật\n3. Kết luận & kế hoạch hành động', themeIdx: 1 }
    ]
  });

  let slides = saved.slides?.length ? saved.slides : [{ title: 'Slide 1', body: '', themeIdx: 0 }];
  let activeIdx = 0;
  let presenting = false;

  const waffle = createGoogleWaffle(os);
  const titleIn = h('input', { type: 'text', class: 'gsuite-title-in', value: saved.title });
  const filmstrip = h('aside', { class: 'gslides-film' });
  const slideTitleIn = h('input', { type: 'text', class: 'gslides-canvas-title', placeholder: 'Nhấp để thêm tiêu đề...' });
  const slideBodyIn = h('textarea', { class: 'gslides-canvas-body', placeholder: 'Nhấp để thêm nội dung trình bày...' });
  const slideCard = h('div', { class: 'gslides-card' }, slideTitleIn, slideBodyIn);
  const presentOverlay = h('div', { class: 'gslides-present hidden' });

  const persist = () => saveLS(GSLIDES_KEY, { title: titleIn.value.trim() || 'Bản trình bày', slides });

  function renderFilmstrip() {
    filmstrip.innerHTML = '';
    slides.forEach((sl, idx) => {
      const th = THEMES[sl.themeIdx || 0] || THEMES[0];
      filmstrip.appendChild(h('button', {
        type: 'button',
        class: `gslides-thumb ${idx === activeIdx ? 'active' : ''}`,
        onClick: () => { activeIdx = idx; syncSlide(); }
      },
        h('span', { class: 'gslides-num' }, String(idx + 1)),
        h('div', { class: 'gslides-mini', style: { background: th.bg, color: th.fg } },
          h('strong', null, sl.title || `Slide ${idx + 1}`),
          h('small', null, (sl.body || '').slice(0, 40))
        )
      ));
    });
  }

  function syncSlide() {
    const sl = slides[activeIdx] || slides[0];
    const th = THEMES[sl.themeIdx || 0] || THEMES[0];
    slideCard.style.background = th.bg;
    slideCard.style.color = th.fg;
    slideTitleIn.style.color = th.accent;
    slideBodyIn.style.color = th.fg;
    slideTitleIn.value = sl.title || '';
    slideBodyIn.value = sl.body || '';
    renderFilmstrip();
  }

  function renderPresent() {
    presentOverlay.innerHTML = '';
    presentOverlay.classList.toggle('hidden', !presenting);
    if (!presenting) return;
    const sl = slides[activeIdx] || slides[0];
    const th = THEMES[sl.themeIdx || 0] || THEMES[0];
    presentOverlay.style.background = th.bg;
    presentOverlay.style.color = th.fg;
    presentOverlay.append(
      h('div', { class: 'gslides-pres-body' },
        h('h1', { style: { color: th.accent } }, sl.title || ''),
        h('pre', { class: 'gslides-pres-text' }, sl.body || '')
      ),
      h('div', { class: 'gslides-pres-bar' },
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { activeIdx = Math.max(0, activeIdx - 1); renderPresent(); } }, '‹ Trước'),
        h('span', null, `${activeIdx + 1} / ${slides.length}`),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { activeIdx = Math.min(slides.length - 1, activeIdx + 1); renderPresent(); } }, 'Tiếp ›'),
        h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { presenting = false; renderPresent(); syncSlide(); } }, 'Thoát trình chiếu')
      )
    );
  }

  slideTitleIn.addEventListener('input', () => { slides[activeIdx].title = slideTitleIn.value; persist(); renderFilmstrip(); });
  slideBodyIn.addEventListener('input', () => { slides[activeIdx].body = slideBodyIn.value; persist(); renderFilmstrip(); });
  titleIn.addEventListener('input', persist);

  async function savePptx(downloadToo = false) {
    const name = (titleIn.value.trim() || 'trinh_bay_google').replace(/[^\p{L}\p{N}_ -]+/gu, '_');
    const deck = {
      title: name,
      slides: slides.map((s) => ({ title: s.title || '', body: s.body || '', bg: (THEMES[s.themeIdx || 0] || THEMES[0]).bg }))
    };
    const u8 = await buildPptx(deck);
    const dest = os.vfs.uniquePath('/Documents', `${name}.pptx`);
    os.vfs.writeFile(dest, uint8ToDataUrl(u8, guessMime(dest)), guessMime(dest));
    if (downloadToo) triggerDownloadU8(u8, `${name}.pptx`, guessMime(dest));
    os.toast(`✅ Đã lưu Google Slides vào Drive (${dest})!`);
  }

  const header = h('div', { class: 'gp-header gslides-header' },
    appIconEl('gslides', 26),
    titleIn,
    h('div', { class: 'toolbar-spacer' }),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { slides.splice(activeIdx + 1, 0, { title: `Slide ${slides.length + 1}`, body: '', themeIdx: slides[activeIdx]?.themeIdx || 0 }); activeIdx++; persist(); syncSlide(); } }, iconEl('plus', 13), 'Slide'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { if (slides.length > 1) { slides.splice(activeIdx, 1); activeIdx = Math.max(0, activeIdx - 1); persist(); syncSlide(); } } }, iconEl('trash', 13)),
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { presenting = true; renderPresent(); } }, iconEl('play', 13), 'Trình chiếu'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => savePptx(false) }, iconEl('save', 13), 'Lưu .PPTX'),
    waffle.el,
    h('a', { class: 'btn btn-ghost btn-sm', href: 'https://slides.google.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Slides Web ↗')
  );

  const themeBar = h('div', { class: 'gsuite-fmtbar' },
    h('span', { class: 'settings-hint' }, 'Giao diện Slide:'),
    ...THEMES.map((th, i) => h('button', {
      type: 'button', class: 'term-chip',
      onClick: () => { slides[activeIdx].themeIdx = i; persist(); syncSlide(); }
    }, th.name))
  );

  syncSlide();
  return os.wm.open({
    appId: 'gslides',
    title: 'Google Trang trình bày (Slides)',
    icon: 'slide',
    width: 1000,
    height: 635,
    singleton: true,
    content: h('div', { class: 'gp-app' },
      header,
      themeBar,
      h('div', { class: 'gslides-body' }, filmstrip, h('div', { class: 'gslides-stage' }, slideCard)),
      presentOverlay
    ),
    onClose: () => waffle.destroy()
  });
}

// ============================================================================
// 4. GOOGLE PHOTOS PC (GALLERY + UPLOAD + FAVORITES + LIGHTBOX)
// ============================================================================
export function openGooglePhotos(os) {
  const ex = reuseSingleton(os, 'gphotos');
  if (ex) return ex;

  let section = 'all'; // 'all' | 'fav' | 'screens' | 'trash'
  let searchQ = '';
  let favSet = new Set(loadLS(GPHOTOS_FAV_KEY, []));
  let lightboxImg = null;
  let lbScale = 1;
  let lbRot = 0;

  const waffle = createGoogleWaffle(os);
  const searchIn = h('input', { type: 'search', class: 'gm-pc-search-in', placeholder: 'Tìm ảnh của bạn...' });
  const sidebarEl = h('aside', { class: 'gd-sidebar' });
  const gridEl = h('div', { class: 'gphotos-grid' });
  const lbEl = h('div', { class: 'gphotos-lb hidden' });

  const uploadIn = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'hidden' });
  uploadIn.addEventListener('change', async () => {
    if (!os.vfs.exists('/Pictures')) os.vfs.mkdir('/Pictures', true);
    let n = 0;
    for (const f of Array.from(uploadIn.files || [])) {
      const dataUrl = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = () => rej(new Error('Lỗi đọc ảnh'));
        r.readAsDataURL(f);
      });
      const dest = os.vfs.uniquePath('/Pictures', f.name);
      os.vfs.writeFile(dest, String(dataUrl), f.type || 'image/png');
      n++;
    }
    uploadIn.value = '';
    if (n) { os.toast(`✅ Đã tải ${n} ảnh vào Google Photos (/Pictures)!`); renderAll(); }
  });

  function allPhotos() {
    const out = [];
    const walk = (dir) => {
      let list = [];
      try { list = os.vfs.ls(dir); } catch { return; }
      for (const it of list) {
        if (it.path === '/Trash' && section !== 'trash') continue;
        if (it.type === 'dir') walk(it.path);
        else if (isImageFile(it.name)) {
          try {
            const src = String(os.vfs.readFile(it.path) || '');
            if (src.startsWith('data:image/')) out.push({ ...it, src });
          } catch { /* ignore */ }
        }
      }
    };
    walk(section === 'trash' ? '/Trash' : '/');
    return out.filter((p) => {
      if (section === 'fav' && !favSet.has(p.path)) return false;
      if (section === 'screens' && !/screen|chup|shot/i.test(p.name)) return false;
      if (searchQ && !p.name.toLowerCase().includes(searchQ)) return false;
      return true;
    }).sort((a, b) => (b.modifiedAt || 0) - (a.modifiedAt || 0));
  }

  function renderLightbox() {
    lbEl.innerHTML = '';
    lbEl.classList.toggle('hidden', !lightboxImg);
    if (!lightboxImg) return;
    const isFav = favSet.has(lightboxImg.path);
    lbEl.append(
      h('div', { class: 'gphotos-lb-bar' },
        h('strong', null, lightboxImg.name),
        h('div', { class: 'yt-now-acts' },
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { lbScale = Math.min(3, lbScale + 0.3); renderLightbox(); } }, iconEl('zoomIn', 14)),
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { lbScale = Math.max(0.5, lbScale - 0.3); renderLightbox(); } }, iconEl('zoomOut', 14)),
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { lbRot = (lbRot + 90) % 360; renderLightbox(); } }, iconEl('rotateCw', 14)),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => {
              if (isFav) favSet.delete(lightboxImg.path); else favSet.add(lightboxImg.path);
              saveLS(GPHOTOS_FAV_KEY, Array.from(favSet));
              renderLightbox(); renderGrid();
            }
          }, isFav ? '★ Bỏ thích' : '☆ Yêu thích'),
          h('a', { class: 'btn btn-ghost btn-sm', href: lightboxImg.src, download: lightboxImg.name }, iconEl('download', 14), 'Tải'),
          h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { lightboxImg = null; renderLightbox(); } }, 'Đóng')
        )
      ),
      h('div', { class: 'gphotos-lb-stage' },
        h('img', {
          src: lightboxImg.src, alt: lightboxImg.name,
          style: { transform: `scale(${lbScale}) rotate(${lbRot}deg)` }
        })
      )
    );
  }

  function renderSidebar() {
    sidebarEl.innerHTML = '';
    const navs = [
      { id: 'all', label: 'Ảnh', ico: 'image' },
      { id: 'fav', label: 'Yêu thích ★', ico: 'sparkles' },
      { id: 'screens', label: 'Chụp màn hình', ico: 'screenshot' },
      { id: 'trash', label: 'Thùng rác', ico: 'trash' }
    ];
    for (const n of navs) {
      sidebarEl.appendChild(h('button', {
        type: 'button', class: `yt-side-btn ${section === n.id ? 'active' : ''}`,
        onClick: () => { section = n.id; renderAll(); }
      }, iconEl(n.ico, 16), h('span', null, n.label)));
    }
  }

  function renderGrid() {
    const photos = allPhotos();
    gridEl.innerHTML = '';
    if (!photos.length) {
      gridEl.appendChild(h('div', { class: 'empty-state', style: { gridColumn: '1 / -1' } },
        iconEl('image', 36),
        h('p', null, 'Chưa có ảnh nào trong mục này. Bấm "+ Tải ảnh lên" để thêm ảnh từ điện thoại vào Google Photos PC!'),
        h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => uploadIn.click() }, iconEl('upload', 14), 'Tải ảnh từ máy lên')
      ));
      return;
    }
    for (const p of photos) {
      const isFav = favSet.has(p.path);
      gridEl.appendChild(h('div', {
        class: 'gphotos-tile',
        onClick: () => { lightboxImg = p; lbScale = 1; lbRot = 0; renderLightbox(); }
      },
        h('img', { src: p.src, alt: p.name, loading: 'lazy' }),
        h('div', { class: 'gphotos-tile-bar' },
          h('span', null, p.name),
          h('button', {
            type: 'button', class: `gmail-star-btn ${isFav ? 'on' : ''}`,
            onClick: (e) => {
              e.stopPropagation();
              if (isFav) favSet.delete(p.path); else favSet.add(p.path);
              saveLS(GPHOTOS_FAV_KEY, Array.from(favSet));
              renderGrid();
            }
          }, isFav ? '★' : '☆')
        )
      ));
    }
  }

  function renderAll() { renderSidebar(); renderGrid(); }
  searchIn.addEventListener('input', () => { searchQ = searchIn.value.trim().toLowerCase(); renderGrid(); });
  const unsub = os.vfs.subscribe(() => renderGrid());

  const header = h('div', { class: 'gp-header' },
    h('div', { class: 'gp-brand' }, appIconEl('gphotos', 26), h('strong', null, 'Google Photos')),
    h('div', { class: 'gm-pc-search-wrap' }, iconEl('search', 15), searchIn),
    h('div', { class: 'yt-pc-head-right' },
      h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => uploadIn.click() }, iconEl('upload', 13), 'Tải ảnh lên'),
      waffle.el,
      h('a', { class: 'btn btn-ghost btn-sm', href: 'https://photos.google.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Photos Web ↗')
    )
  );

  renderAll();
  return os.wm.open({
    appId: 'gphotos',
    title: 'Google Photos',
    icon: 'image',
    width: 1000,
    height: 630,
    singleton: true,
    content: h('div', { class: 'gp-app' }, uploadIn, header, h('div', { class: 'gd-pc-body' }, sidebarEl, h('div', { class: 'gd-main-col' }, gridEl)), lbEl),
    onClose: () => { waffle.destroy(); unsub(); }
  });
}

// ============================================================================
// 5. GOOGLE LỊCH (CALENDAR PC — MONTHLY GRID + COLORED EVENTS)
// ============================================================================
export function openGoogleCalendar(os) {
  const ex = reuseSingleton(os, 'gcalendar');
  if (ex) return ex;

  const today = new Date();
  const fmtKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  let curYear = today.getFullYear();
  let curMonth = today.getMonth();
  let events = loadLS(GCAL_KEY, [
    { id: 'e1', date: fmtKey(today), time: '09:00', title: 'Kiểm tra lịch công việc trên Windows 11', color: '#4285f4' },
    { id: 'e2', date: fmtKey(today), time: '14:45', title: 'Tập Gym giữ sức khỏe', color: '#34a853' }
  ]);

  const waffle = createGoogleWaffle(os);
  const monthLabel = h('strong', { class: 'gcal-month-lbl' });
  const sideEventsEl = h('div', { class: 'gcal-side-list' });
  const gridEl = h('div', { class: 'gcal-grid' });

  const saveEvs = () => saveLS(GCAL_KEY, events);

  async function addEvent(defaultDate = fmtKey(today)) {
    const title = await os.prompt('Tạo sự kiện Google Lịch', `Tên sự kiện cho ngày ${defaultDate}:`, '');
    if (!title) return;
    const time = await os.prompt('Giờ diễn ra', 'Nhập giờ (vd: 14:30):', '09:00');
    const colors = ['#4285f4', '#34a853', '#ea4335', '#fbbc05', '#8b5cf6'];
    events.push({ id: `ev_${Date.now()}`, date: defaultDate, time: time || '09:00', title: title.trim(), color: colors[events.length % colors.length] });
    saveEvs();
    renderAll();
    os.toast(`✅ Đã thêm sự kiện "${title.trim()}" vào Google Lịch!`);
  }

  function renderAll() {
    monthLabel.textContent = `Tháng ${curMonth + 1}, ${curYear}`;
    gridEl.innerHTML = '';
    const daysHdr = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    for (const d of daysHdr) gridEl.appendChild(h('div', { class: 'gcal-dow' }, d));

    const firstDay = new Date(curYear, curMonth, 1).getDay();
    const daysInMonth = new Date(curYear, curMonth + 1, 0).getDate();
    const todayStr = fmtKey(today);

    for (let i = 0; i < firstDay; i++) gridEl.appendChild(h('div', { class: 'gcal-cell is-pad' }));
    for (let day = 1; day <= daysInMonth; day++) {
      const ds = `${curYear}-${String(curMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayEvs = events.filter((e) => e.date === ds);
      gridEl.appendChild(h('div', {
        class: `gcal-cell ${ds === todayStr ? 'is-today' : ''}`,
        onClick: () => addEvent(ds)
      },
        h('span', { class: 'gcal-day-num' }, String(day)),
        ...dayEvs.slice(0, 3).map((ev) => h('div', {
          class: 'gcal-ev-pill', style: { background: ev.color },
          title: `${ev.time} ${ev.title} (Bấm để xóa)`,
          onClick: (e) => {
            e.stopPropagation();
            events = events.filter((x) => x.id !== ev.id);
            saveEvs();
            renderAll();
            os.toast(`Đã xóa sự kiện "${ev.title}"`);
          }
        }, `${ev.time} ${ev.title}`))
      ));
    }

    sideEventsEl.innerHTML = '';
    const upcoming = [...events].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)).slice(0, 12);
    if (!upcoming.length) {
      sideEventsEl.appendChild(h('p', { class: 'settings-hint' }, 'Chưa có sự kiện nào. Bấm vào 1 ngày trên lịch để tạo!'));
    }
    for (const ev of upcoming) {
      sideEventsEl.appendChild(h('div', { class: 'gcal-side-item' },
        h('span', { class: 'gs-dot', style: { background: ev.color } }),
        h('div', { style: { flex: '1', minWidth: '0' } },
          h('strong', null, ev.title),
          h('small', null, `${ev.date} • ${ev.time}`)
        ),
        h('button', {
          type: 'button', class: 'icon-btn', title: 'Xóa',
          onClick: () => { events = events.filter((x) => x.id !== ev.id); saveEvs(); renderAll(); }
        }, iconEl('x', 12))
      ));
    }
  }

  const header = h('div', { class: 'gp-header' },
    h('div', { class: 'gp-brand' }, appIconEl('gcalendar', 26), h('strong', null, 'Google Lịch')),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { curYear = today.getFullYear(); curMonth = today.getMonth(); renderAll(); } }, 'Hôm nay'),
    h('button', { type: 'button', class: 'icon-btn', onClick: () => { curMonth--; if (curMonth < 0) { curMonth = 11; curYear--; } renderAll(); } }, iconEl('chevLeft', 16)),
    h('button', { type: 'button', class: 'icon-btn', onClick: () => { curMonth++; if (curMonth > 11) { curMonth = 0; curYear++; } renderAll(); } }, iconEl('chevRight', 16)),
    monthLabel,
    h('div', { class: 'toolbar-spacer' }),
    waffle.el,
    h('a', { class: 'btn btn-ghost btn-sm', href: 'https://calendar.google.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Calendar Web ↗')
  );

  const sidebar = h('aside', { class: 'gd-sidebar' },
    h('button', { type: 'button', class: 'gd-new-fab', onClick: () => addEvent(fmtKey(today)) }, iconEl('plus', 17), 'Tạo sự kiện'),
    h('div', { class: 'gm-sec-lbl', style: { marginTop: '10px' } }, 'Sự kiện sắp tới'),
    sideEventsEl
  );

  renderAll();
  return os.wm.open({
    appId: 'gcalendar',
    title: 'Google Lịch (Calendar)',
    icon: 'calendar',
    width: 1000,
    height: 630,
    singleton: true,
    content: h('div', { class: 'gp-app' }, header, h('div', { class: 'gd-pc-body' }, sidebar, h('div', { class: 'gcal-main' }, gridEl))),
    onClose: () => waffle.destroy()
  });
}

// ============================================================================
// 6. GOOGLE KEEP PC (COLORED NOTES + CHECKLIST + PIN + ARCHIVE)
// ============================================================================
export function openGoogleKeep(os) {
  const ex = reuseSingleton(os, 'gkeep');
  if (ex) return ex;

  const COLORS = ['#1f2433', '#3b2427', '#3b331d', '#1c3629', '#1b3142', '#2f2242', '#3a2233'];
  let notes = loadLS(GKEEP_KEY, [
    { id: 'k1', title: 'Việc cần làm hôm nay', body: '', checklist: [{ text: 'Kiểm tra email & lịch', done: true }, { text: 'Hoàn thành báo cáo trên Google Docs', done: false }, { text: 'Tập thể dục 45 phút', done: false }], color: '#1b3142', pinned: true, status: 'active' },
    { id: 'k2', title: 'Ý tưởng nhanh', body: 'Google Keep trên Windows 11 hỗ trợ gắn ghim, đổi màu ghi chú, danh sách kiểm tra (Checklist) và tự động lưu bền vững.', checklist: null, color: '#3b331d', pinned: false, status: 'active' }
  ]);
  let tab = 'active'; // 'active' | 'pinned' | 'archive' | 'trash'
  let searchQ = '';
  let createColor = COLORS[0];
  let isCheckMode = false;

  const waffle = createGoogleWaffle(os);
  const searchIn = h('input', { type: 'search', class: 'gm-pc-search-in', placeholder: 'Tìm ghi chú Keep...' });
  const sidebarEl = h('aside', { class: 'gd-sidebar' });
  const titleIn = h('input', { type: 'text', class: 'gkeep-in-title', placeholder: 'Tiêu đề' });
  const bodyIn = h('textarea', { class: 'gkeep-in-body', rows: '2', placeholder: 'Tạo ghi chú... (chế độ Checklist: mỗi dòng 1 việc)' });
  const gridEl = h('div', { class: 'gkeep-grid' });

  const persist = () => saveLS(GKEEP_KEY, notes);

  function addNote() {
    const t = titleIn.value.trim();
    const b = bodyIn.value.trim();
    if (!t && !b) return;
    const checklist = isCheckMode
      ? b.split('\n').map((l) => l.trim()).filter(Boolean).map((text) => ({ text, done: false }))
      : null;
    notes.unshift({ id: `k_${Date.now()}`, title: t, body: isCheckMode ? '' : b, checklist, color: createColor, pinned: tab === 'pinned', status: 'active' });
    titleIn.value = ''; bodyIn.value = '';
    persist(); renderAll();
  }

  function renderSidebar() {
    sidebarEl.innerHTML = '';
    const navs = [
      { id: 'active', label: 'Ghi chú', ico: 'note' },
      { id: 'pinned', label: 'Đã ghim 📌', ico: 'pin' },
      { id: 'archive', label: 'Lưu trữ', ico: 'archive' },
      { id: 'trash', label: 'Thùng rác', ico: 'trash' }
    ];
    for (const n of navs) {
      sidebarEl.appendChild(h('button', {
        type: 'button', class: `yt-side-btn ${tab === n.id ? 'active' : ''}`,
        onClick: () => { tab = n.id; renderAll(); }
      }, iconEl(n.ico, 16), h('span', null, n.label)));
    }
  }

  function renderGrid() {
    gridEl.innerHTML = '';
    const list = notes.filter((n) => {
      if (tab === 'pinned') { if (!n.pinned || n.status !== 'active') return false; }
      else if (n.status !== tab) return false;
      if (searchQ) {
        const hay = `${n.title} ${n.body} ${(n.checklist || []).map((c) => c.text).join(' ')}`.toLowerCase();
        if (!hay.includes(searchQ)) return false;
      }
      return true;
    }).sort((a, b) => Number(b.pinned) - Number(a.pinned));

    if (!list.length) {
      gridEl.appendChild(h('div', { class: 'empty-state', style: { gridColumn: '1 / -1' } }, iconEl('note', 32), h('p', null, 'Chưa có ghi chú nào trong mục này.')));
      return;
    }

    for (const n of list) {
      const card = h('div', { class: 'gkeep-card', style: { background: n.color || COLORS[0] } },
        n.title ? h('div', { class: 'gkeep-card-title' }, h('strong', null, n.title), n.pinned ? h('span', null, '📌') : null) : null,
        n.body ? h('div', { class: 'gkeep-card-body' }, n.body) : null,
        Array.isArray(n.checklist) ? h('div', { class: 'gkeep-checks' },
          ...n.checklist.map((item) => h('label', { class: `gkeep-chk ${item.done ? 'done' : ''}` },
            h('input', {
              type: 'checkbox', checked: item.done,
              onChange: (e) => { item.done = e.target.checked; persist(); renderGrid(); }
            }),
            h('span', null, item.text)
          ))
        ) : null,
        h('div', { class: 'gkeep-card-foot' },
          h('div', { class: 'gkeep-dots' },
            ...COLORS.map((col) => h('button', {
              type: 'button', class: 'gkeep-dot', style: { background: col }, title: 'Đổi màu',
              onClick: () => { n.color = col; persist(); renderGrid(); }
            }))
          ),
          h('div', { class: 'gt-foot-acts' },
            h('button', { type: 'button', class: 'icon-btn', title: 'Ghim', onClick: () => { n.pinned = !n.pinned; persist(); renderGrid(); } }, iconEl('pin', 13)),
            h('button', { type: 'button', class: 'icon-btn', title: 'Lưu trữ', onClick: () => { n.status = n.status === 'archive' ? 'active' : 'archive'; persist(); renderGrid(); } }, iconEl('archive', 13)),
            h('button', {
              type: 'button', class: 'icon-btn', title: 'Xóa',
              onClick: () => {
                if (n.status === 'trash') notes = notes.filter((x) => x.id !== n.id);
                else n.status = 'trash';
                persist(); renderGrid();
              }
            }, iconEl('trash', 13))
          )
        )
      );
      gridEl.appendChild(card);
    }
  }

  function renderAll() { renderSidebar(); renderGrid(); }
  searchIn.addEventListener('input', () => { searchQ = searchIn.value.trim().toLowerCase(); renderGrid(); });

  const checkToggleBtn = h('button', {
    type: 'button', class: 'btn btn-ghost btn-sm',
    onClick: () => {
      isCheckMode = !isCheckMode;
      checkToggleBtn.classList.toggle('active', isCheckMode);
      bodyIn.placeholder = isCheckMode ? 'Mỗi dòng là 1 ô tích Checklist...' : 'Tạo ghi chú...';
    }
  }, iconEl('check', 13), 'Checklist');

  const createBox = h('div', { class: 'gkeep-create' },
    titleIn,
    bodyIn,
    h('div', { class: 'gkeep-create-bar' },
      h('div', { class: 'gkeep-dots' }, ...COLORS.map((col) => h('button', {
        type: 'button', class: 'gkeep-dot', style: { background: col },
        onClick: () => { createColor = col; createBox.style.background = col; }
      }))),
      checkToggleBtn,
      h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: addNote }, iconEl('plus', 13), 'Lưu ghi chú')
    )
  );

  const header = h('div', { class: 'gp-header' },
    h('div', { class: 'gp-brand' }, appIconEl('gkeep', 26), h('strong', null, 'Google Keep')),
    h('div', { class: 'gm-pc-search-wrap' }, iconEl('search', 15), searchIn),
    h('div', { class: 'yt-pc-head-right' },
      waffle.el,
      h('a', { class: 'btn btn-ghost btn-sm', href: 'https://keep.google.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Keep Web ↗')
    )
  );

  renderAll();
  return os.wm.open({
    appId: 'gkeep',
    title: 'Google Keep',
    icon: 'note',
    width: 980,
    height: 620,
    singleton: true,
    content: h('div', { class: 'gp-app' }, header, h('div', { class: 'gd-pc-body' }, sidebarEl, h('div', { class: 'gkeep-main' }, createBox, gridEl))),
    onClose: () => waffle.destroy()
  });
}

// ============================================================================
// 7. GOOGLE MEET PC (LANDING + LIVE CAMERA/MIC PREVIEW ROOM + IN-CALL CHAT)
// ============================================================================
export function openGoogleMeet(os) {
  const ex = reuseSingleton(os, 'gmeet');
  if (ex) return ex;

  let inRoom = false;
  let roomCode = '';
  let micOn = true;
  let camOn = true;
  let handRaised = false;
  let mediaStream = null;
  const chatMsgs = [{ who: 'Google Meet', text: 'Phòng họp đã sẵn sàng. Bạn có thể bật Camera/Mic hoặc mở phòng trực tuyến trên meet.google.com!' }];

  const waffle = createGoogleWaffle(os);
  const stageEl = h('div', { class: 'gmeet-stage' });
  const codeIn = h('input', { type: 'text', class: 'input', placeholder: 'Nhập mã hoặc liên kết (vd: abc-defg-hij)' });

  function genCode() {
    const pick = (n) => Array.from({ length: n }, () => 'abcdefghijkmnopqrstuvwxyz'[Math.floor(Math.random() * 25)]).join('');
    return `${pick(3)}-${pick(4)}-${pick(3)}`;
  }

  function stopStream() {
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
  }

  async function enterRoom(code) {
    roomCode = (code || genCode()).replace(/^https?:\/\/meet\.google\.com\//i, '').trim() || genCode();
    inRoom = true;
    renderStage();
  }

  function renderStage() {
    stageEl.innerHTML = '';
    if (!inRoom) {
      stopStream();
      stageEl.appendChild(h('div', { class: 'gmeet-landing' },
        h('div', { class: 'gmeet-hero-left' },
          h('h1', null, 'Cuộc gọi video và cuộc họp dành cho tất cả mọi người'),
          h('p', null, 'Kết nối, cộng tác và kiểm tra Camera/Mic ngay trong Google Meet PC — hỗ trợ mở thẳng phòng họp thật trên meet.google.com chỉ với 1 chạm.'),
          h('div', { class: 'gmeet-hero-acts' },
            h('button', { type: 'button', class: 'btn btn-primary', onClick: () => enterRoom(genCode()) }, iconEl('camera', 15), 'Cuộc họp mới'),
            codeIn,
            h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => enterRoom(codeIn.value) }, 'Tham gia')
          ),
          h('div', { style: { marginTop: '14px' } },
            h('a', { class: 'btn btn-ghost btn-sm', href: 'https://meet.google.com/new', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Tạo phòng Google Meet trực tuyến thật (meet.new) ↗')
          )
        ),
        h('div', { class: 'gmeet-hero-card' },
          appIconEl('gmeet', 68),
          h('strong', null, 'Sẵn sàng họp video HD'),
          h('p', null, 'Bấm "Cuộc họp mới" để vào phòng thử Camera, Mic, Giơ tay và Chat trực tiếp ngay trong cửa sổ Windows 11.')
        )
      ));
      return;
    }

    const videoEl = h('video', { class: 'gmeet-video', autoplay: true, muted: true, playsinline: true });
    const camStatus = h('div', { class: 'gmeet-avatar-fallback' },
      h('span', { class: 'gmail-avatar', style: { width: '74px', height: '74px', fontSize: '28px' } }, (os.getSettings().username || 'B').slice(0, 1).toUpperCase()),
      h('p', null, camOn ? 'Đang kết nối Camera...' : 'Camera đang tắt')
    );

    if (camOn && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: true, audio: false }).then((stream) => {
        if (!inRoom) { stream.getTracks().forEach((t) => t.stop()); return; }
        stopStream();
        mediaStream = stream;
        videoEl.srcObject = stream;
        camStatus.classList.add('hidden');
      }).catch(() => {
        camStatus.querySelector('p').textContent = 'Không có quyền Camera trên trình duyệt (đang dùng ảnh đại diện)';
      });
    }

    const chatList = h('div', { class: 'gmeet-chat-list' },
      ...chatMsgs.map((m) => h('div', { class: 'gmeet-chat-item' }, h('strong', null, m.who), h('span', null, m.text)))
    );
    const chatIn = h('input', { type: 'text', class: 'input', placeholder: 'Gửi tin nhắn trong cuộc gọi...' });
    const sendChat = () => {
      const v = chatIn.value.trim();
      if (!v) return;
      chatMsgs.push({ who: os.getSettings().username || 'Bạn', text: v });
      chatIn.value = '';
      renderStage();
    };
    chatIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });

    stageEl.appendChild(h('div', { class: 'gmeet-room' },
      h('div', { class: 'gmeet-room-main' },
        h('div', { class: 'gmeet-tile' },
          videoEl,
          camStatus,
          h('div', { class: 'gmeet-name-tag' },
            `${os.getSettings().username || 'Bạn'}${!micOn ? ' (🔇 Tắt tiếng)' : ''}${handRaised ? ' ✋' : ''}`
          )
        ),
        h('div', { class: 'gmeet-controls' },
          h('span', { class: 'mono gmeet-code' }, roomCode),
          h('button', { type: 'button', class: `gmeet-ctrl-btn ${!micOn ? 'is-off' : ''}`, onClick: () => { micOn = !micOn; renderStage(); } }, iconEl('mic', 16), micOn ? 'Mic' : 'Tắt Mic'),
          h('button', { type: 'button', class: `gmeet-ctrl-btn ${!camOn ? 'is-off' : ''}`, onClick: () => { camOn = !camOn; if (!camOn) stopStream(); renderStage(); } }, iconEl('camera', 16), camOn ? 'Cam' : 'Tắt Cam'),
          h('button', { type: 'button', class: `gmeet-ctrl-btn ${handRaised ? 'is-on' : ''}`, onClick: () => { handRaised = !handRaised; renderStage(); } }, '✋'),
          h('button', {
            type: 'button', class: 'gmeet-ctrl-btn',
            onClick: () => { navigator.clipboard?.writeText(`https://meet.google.com/${roomCode}`); os.toast('Đã sao chép liên kết phòng họp!'); }
          }, iconEl('copy', 15)),
          h('a', { class: 'gmeet-ctrl-btn', href: `https://meet.google.com/${roomCode}`, target: '_blank', rel: 'noopener noreferrer', title: 'Mở phòng thật trên Google Meet' }, iconEl('external', 15)),
          h('button', { type: 'button', class: 'gmeet-ctrl-btn is-end', onClick: () => { inRoom = false; stopStream(); renderStage(); } }, 'Kết thúc')
        )
      ),
      h('aside', { class: 'gmeet-chat-side' },
        h('div', { class: 'yt-upnext-head' }, 'Tin nhắn trong cuộc gọi'),
        chatList,
        h('div', { style: { display: 'flex', gap: '6px' } },
          chatIn,
          h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: sendChat }, 'Gửi')
        )
      )
    ));
  }

  const header = h('div', { class: 'gp-header' },
    h('div', { class: 'gp-brand' }, appIconEl('gmeet', 26), h('strong', null, 'Google Meet')),
    h('div', { class: 'toolbar-spacer' }),
    waffle.el,
    h('a', { class: 'btn btn-ghost btn-sm', href: 'https://meet.google.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Meet Web ↗')
  );

  renderStage();
  return os.wm.open({
    appId: 'gmeet',
    title: 'Google Meet',
    icon: 'camera',
    width: 980,
    height: 620,
    singleton: true,
    content: h('div', { class: 'gp-app' }, header, stageEl),
    onClose: () => { stopStream(); waffle.destroy(); }
  });
}

// ============================================================================
// 8. GOOGLE BIỂU MẪU (FORMS PC — BUILDER + LIVE FILL + RESPONSES + .XLSX)
// ============================================================================
export function openGoogleForms(os) {
  const ex = reuseSingleton(os, 'gforms');
  if (ex) return ex;

  const saved = loadLS(GFORMS_KEY, {
    title: 'Khảo sát ý kiến người dùng',
    desc: 'Điền thông tin bên dưới để gửi phản hồi ngay trong Google Biểu mẫu PC.',
    questions: [
      { id: 'q1', label: 'Họ và tên của bạn', type: 'short', required: true, options: [] },
      { id: 'q2', label: 'Bạn thích ứng dụng nào nhất?', type: 'radio', required: true, options: ['YouTube PC', 'Google Chrome', 'Google Drive', 'Gemini AI'] },
      { id: 'q3', label: 'Góp ý thêm', type: 'long', required: false, options: [] }
    ],
    responses: []
  });

  let form = saved;
  let tab = 'build'; // 'build' | 'preview' | 'responses'

  const waffle = createGoogleWaffle(os);
  const tabsBar = h('div', { class: 'gforms-tabs' });
  const bodyEl = h('div', { class: 'gforms-body' });

  const persist = () => saveLS(GFORMS_KEY, form);

  function renderTabs() {
    tabsBar.innerHTML = '';
    for (const [id, lbl] of [['build', 'Câu hỏi'], ['preview', 'Xem trước & Điền thử'], ['responses', `Câu trả lời (${form.responses.length})`]]) {
      tabsBar.appendChild(h('button', {
        type: 'button', class: `gt-lang-tab ${tab === id ? 'active' : ''}`,
        onClick: () => { tab = id; renderAll(); }
      }, lbl));
    }
  }

  function renderBody() {
    bodyEl.innerHTML = '';
    if (tab === 'build') {
      const titleIn = h('input', { type: 'text', class: 'gforms-title-in', value: form.title, placeholder: 'Tiêu đề biểu mẫu' });
      const descIn = h('input', { type: 'text', class: 'input', value: form.desc, placeholder: 'Mô tả biểu mẫu...' });
      titleIn.addEventListener('input', () => { form.title = titleIn.value; persist(); });
      descIn.addEventListener('input', () => { form.desc = descIn.value; persist(); });

      const list = h('div', { class: 'gforms-col' },
        h('div', { class: 'gforms-card gforms-hero-card' }, titleIn, descIn)
      );

      form.questions.forEach((q, idx) => {
        const qIn = h('input', { type: 'text', class: 'input', value: q.label, placeholder: 'Nội dung câu hỏi' });
        const typeSel = h('select', { class: 'input', style: { maxWidth: '170px' } },
          h('option', { value: 'short', selected: q.type === 'short' }, 'Trả lời ngắn'),
          h('option', { value: 'long', selected: q.type === 'long' }, 'Đoạn văn'),
          h('option', { value: 'radio', selected: q.type === 'radio' }, 'Trắc nghiệm'),
          h('option', { value: 'check', selected: q.type === 'check' }, 'Hộp kiểm')
        );
        qIn.addEventListener('input', () => { q.label = qIn.value; persist(); });
        typeSel.addEventListener('change', () => {
          q.type = typeSel.value;
          if ((q.type === 'radio' || q.type === 'check') && !q.options.length) q.options = ['Tùy chọn 1', 'Tùy chọn 2'];
          persist(); renderBody();
        });

        let optArea = null;
        if (q.type === 'radio' || q.type === 'check') {
          const optIn = h('input', { type: 'text', class: 'input', value: (q.options || []).join(', '), placeholder: 'Các lựa chọn, cách nhau bằng dấu phẩy...' });
          optIn.addEventListener('input', () => { q.options = optIn.value.split(',').map((s) => s.trim()).filter(Boolean); persist(); });
          optArea = h('label', { class: 'settings-field' }, h('span', null, 'Các lựa chọn (phân cách bằng dấu phẩy):'), optIn);
        }

        list.appendChild(h('div', { class: 'gforms-card' },
          h('div', { style: { display: 'flex', gap: '8px' } }, qIn, typeSel),
          optArea,
          h('div', { class: 'gforms-q-foot' },
            h('label', { class: 'sp-island-chk' },
              h('input', { type: 'checkbox', checked: Boolean(q.required), onChange: (e) => { q.required = e.target.checked; persist(); } }),
              h('span', null, 'Bắt buộc')
            ),
            h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { form.questions.splice(idx, 1); persist(); renderBody(); } }, iconEl('trash', 13), 'Xóa')
          )
        ));
      });

      list.appendChild(h('button', {
        type: 'button', class: 'btn btn-primary',
        onClick: () => { form.questions.push({ id: `q_${Date.now()}`, label: 'Câu hỏi mới', type: 'short', required: false, options: [] }); persist(); renderBody(); }
      }, iconEl('plus', 14), 'Thêm câu hỏi'));
      bodyEl.appendChild(list);
      return;
    }

    if (tab === 'preview') {
      const answers = {};
      const formEl = h('form', {
        class: 'gforms-col',
        onSubmit: (e) => {
          e.preventDefault();
          form.responses.unshift({ ts: new Date().toLocaleString('vi-VN'), data: { ...answers } });
          persist();
          os.toast('✅ Đã gửi câu trả lời vào Google Biểu mẫu!');
          tab = 'responses';
          renderAll();
        }
      },
        h('div', { class: 'gforms-card gforms-hero-card' }, h('h2', { style: { margin: '0 0 6px' } }, form.title), h('p', { class: 'settings-hint', style: { margin: '0' } }, form.desc))
      );

      for (const q of form.questions) {
        let field = null;
        if (q.type === 'short') {
          field = h('input', { type: 'text', class: 'input', required: q.required, placeholder: 'Câu trả lời của bạn', onInput: (e) => { answers[q.label] = e.target.value; } });
        } else if (q.type === 'long') {
          field = h('textarea', { class: 'gmail-compose-body', required: q.required, placeholder: 'Nhập đoạn văn...', onInput: (e) => { answers[q.label] = e.target.value; } });
        } else if (q.type === 'radio') {
          field = h('div', { class: 'gkeep-checks' }, ...(q.options || []).map((opt) => h('label', { class: 'gkeep-chk' },
            h('input', { type: 'radio', name: q.id, value: opt, required: q.required, onChange: () => { answers[q.label] = opt; } }),
            h('span', null, opt)
          )));
        } else {
          const picked = new Set();
          field = h('div', { class: 'gkeep-checks' }, ...(q.options || []).map((opt) => h('label', { class: 'gkeep-chk' },
            h('input', { type: 'checkbox', onChange: (e) => { if (e.target.checked) picked.add(opt); else picked.delete(opt); answers[q.label] = Array.from(picked).join(', '); } }),
            h('span', null, opt)
          )));
        }
        formEl.appendChild(h('div', { class: 'gforms-card' },
          h('strong', null, `${q.label}${q.required ? ' *' : ''}`),
          field
        ));
      }
      formEl.appendChild(h('button', { type: 'submit', class: 'btn btn-primary' }, iconEl('play', 14), 'Gửi biểu mẫu'));
      bodyEl.appendChild(formEl);
      return;
    }

    // Tab responses
    const col = h('div', { class: 'gforms-col' },
      h('div', { class: 'gforms-card', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' } },
        h('strong', null, `Tổng cộng ${form.responses.length} câu trả lời đã thu thập`),
        h('div', { class: 'gt-foot-acts' },
          h('button', {
            type: 'button', class: 'btn btn-primary btn-sm',
            onClick: async () => {
              const hdr = ['Thời gian', ...form.questions.map((q) => q.label)];
              const rows = [hdr, ...form.responses.map((r) => [r.ts, ...form.questions.map((q) => r.data?.[q.label] || '')])];
              const u8 = await buildXlsx(rows, 'CauTraLoi');
              const dest = os.vfs.uniquePath('/Documents', 'bieu_mau_ket_qua.xlsx');
              os.vfs.writeFile(dest, uint8ToDataUrl(u8, guessMime(dest)), guessMime(dest));
              os.toast(`✅ Đã xuất kết quả sang Google Drive (${dest})!`);
            }
          }, iconEl('table', 13), 'Xuất sang Sheets (.XLSX)'),
          form.responses.length ? h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => { form.responses = []; persist(); renderAll(); }
          }, iconEl('trash', 13), 'Xóa tất cả') : null
        )
      )
    );
    if (!form.responses.length) {
      col.appendChild(h('div', { class: 'empty-state' }, iconEl('doc', 32), h('p', null, 'Chưa có câu trả lời nào. Chuyển sang tab "Xem trước & Điền thử" để gửi thử!')));
    } else {
      for (const r of form.responses) {
        col.appendChild(h('div', { class: 'gforms-card' },
          h('small', { class: 'settings-hint' }, `🕒 ${r.ts}`),
          ...Object.entries(r.data || {}).map(([k, v]) => h('div', { style: { fontSize: '13px' } }, h('strong', null, `${k}: `), h('span', null, String(v))))
        ));
      }
    }
    bodyEl.appendChild(col);
  }

  function renderAll() { renderTabs(); renderBody(); }

  const header = h('div', { class: 'gp-header gforms-header' },
    h('div', { class: 'gp-brand' }, appIconEl('gforms', 26), h('strong', null, 'Google Biểu mẫu')),
    tabsBar,
    h('div', { class: 'toolbar-spacer' }),
    waffle.el,
    h('a', { class: 'btn btn-ghost btn-sm', href: 'https://forms.google.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Forms Web ↗')
  );

  renderAll();
  return os.wm.open({
    appId: 'gforms',
    title: 'Google Biểu mẫu (Forms)',
    icon: 'doc',
    width: 960,
    height: 625,
    singleton: true,
    content: h('div', { class: 'gp-app' }, header, bodyEl),
    onClose: () => waffle.destroy()
  });
}

// ============================================================================
// 9. GOOGLE NOTEBOOKLM PC (3-PANE SOURCES + SOURCE-GROUNDED AI + STUDIO)
// ============================================================================
export function openGoogleNotebookLM(os) {
  const ex = reuseSingleton(os, 'gnotebook');
  if (ex) return ex;

  loadPuterAI().catch(() => {});

  const saved = loadLS(GNB_KEY, {
    sources: [
      { id: 's1', name: 'Ghi chú khởi đầu NotebookLM', checked: true, text: 'NotebookLM là trợ lý nghiên cứu tài liệu của Google. Bạn có thể thêm tệp từ ổ đĩa Drive (/Documents, /Projects), dán ghi chú hoặc tải tệp .txt/.md, sau đó hỏi AI phân tích đúng dựa trên các nguồn đã chọn và nghe Audio Overview bằng giọng nói.' }
    ],
    chat: [
      { role: 'assistant', text: 'Xin chào! Hãy chọn các **Nguồn tài liệu** ở cột bên trái, sau đó đặt câu hỏi hoặc bấm các công cụ **Studio** bên phải (*Tóm tắt, FAQ, Dàn ý học tập, Audio Overview*)!' }
    ]
  });

  let sources = saved.sources || [];
  let chat = saved.chat || [];
  let busy = false;

  const waffle = createGoogleWaffle(os);
  const srcListEl = h('div', { class: 'gnb-src-list' });
  const chatEl = h('div', { class: 'gnb-chat-list' });
  const studioOutEl = h('div', { class: 'gnb-studio-out md-preview' });
  const qIn = h('input', { type: 'text', class: 'input', placeholder: 'Hỏi NotebookLM dựa trên các nguồn đã chọn...' });

  const uploadIn = h('input', { type: 'file', accept: '.txt,.md,.csv,.json,.html,.js,.py', multiple: true, class: 'hidden' });
  uploadIn.addEventListener('change', async () => {
    for (const f of Array.from(uploadIn.files || [])) {
      const txt = (await f.text()).slice(0, 12000);
      sources.unshift({ id: `s_${Date.now()}_${Math.random()}`, name: f.name, checked: true, text: txt });
    }
    uploadIn.value = '';
    persist(); renderSources();
    os.toast('✅ Đã thêm nguồn vào NotebookLM!');
  });

  const persist = () => saveLS(GNB_KEY, { sources: sources.slice(0, 20), chat: chat.slice(-30) });

  function activeContextText() {
    return sources.filter((s) => s.checked).map((s) => `=== NGUỒN: ${s.name} ===\n${s.text}`).join('\n\n').slice(0, 14000);
  }

  function renderSources() {
    srcListEl.innerHTML = '';
    for (const s of sources) {
      srcListEl.appendChild(h('div', { class: 'gnb-src-row' },
        h('input', { type: 'checkbox', checked: s.checked, onChange: (e) => { s.checked = e.target.checked; persist(); } }),
        h('span', { class: 'gnb-src-name', title: s.name }, s.name),
        h('button', { type: 'button', class: 'icon-btn', onClick: () => { sources = sources.filter((x) => x.id !== s.id); persist(); renderSources(); } }, iconEl('x', 12))
      ));
    }
  }

  function renderChat() {
    chatEl.innerHTML = '';
    for (const m of chat) {
      const body = h('div', { class: 'md-preview' });
      body.innerHTML = renderMarkdownSafe(m.text);
      chatEl.appendChild(h('div', { class: `agy-msg agy-msg-${m.role}` }, body));
    }
    requestAnimationFrame(() => { chatEl.scrollTop = chatEl.scrollHeight; });
  }

  async function askGrounded(promptText, targetStudio = false) {
    const ctx = activeContextText();
    if (!ctx) { os.toast('Hãy tích chọn ít nhất 1 nguồn tài liệu bên trái!', 'error'); return; }
    if (busy) return;
    busy = true;

    const sys = `Bạn là Google NotebookLM. CHỈ trả lời bằng tiếng Việt dựa trên các nguồn tài liệu sau đây (trích dẫn rõ tên nguồn):\n\n${ctx}`;
    let authP = null;
    if (!isPuterSignedIn() && typeof window !== 'undefined' && typeof window.puter?.auth?.signIn === 'function') {
      authP = signInPuter().catch(() => false);
    }

    if (targetStudio) {
      studioOutEl.textContent = '⏳ NotebookLM Studio đang tổng hợp từ nguồn...';
    } else {
      chat.push({ role: 'user', text: promptText });
      chat.push({ role: 'assistant', text: '*⏳ NotebookLM đang phân tích nguồn tài liệu...*' });
      renderChat();
    }

    try {
      if (authP) await authP;
      const ans = await callPuterAI('gemini-2.5-flash', [], promptText, sys, 30000);
      if (targetStudio) {
        studioOutEl.innerHTML = renderMarkdownSafe(ans);
        studioOutEl.dataset.raw = ans;
      } else {
        chat[chat.length - 1] = { role: 'assistant', text: ans };
      }
    } catch {
      // Honest offline source extractor when AI Cloud isn't unlocked yet
      const fallback = `### Tóm tắt trích xuất cục bộ từ ${sources.filter((s) => s.checked).length} nguồn\n\n` +
        sources.filter((s) => s.checked).map((s) => `**📄 ${s.name}**\n> ${s.text.slice(0, 320)}...`).join('\n\n') +
        `\n\n*(Bấm **Mở khóa AI Miễn Phí (Puter)** trong app Gemini để NotebookLM phân tích sâu hơn bằng Gemini 2.5)*`;
      if (targetStudio) {
        studioOutEl.innerHTML = renderMarkdownSafe(fallback);
        studioOutEl.dataset.raw = fallback;
      } else {
        chat[chat.length - 1] = { role: 'assistant', text: fallback };
      }
    } finally {
      busy = false;
      persist();
      renderChat();
    }
  }

  qIn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && qIn.value.trim()) { const q = qIn.value.trim(); qIn.value = ''; askGrounded(q, false); }
  });

  const leftPane = h('aside', { class: 'gnb-pane gnb-left' },
    h('div', { class: 'gnb-pane-head' }, h('strong', null, 'Nguồn tài liệu')),
    h('div', { style: { display: 'flex', gap: '6px', padding: '8px' } },
      h('button', { type: 'button', class: 'btn btn-primary btn-sm', style: { flex: '1' }, onClick: () => uploadIn.click() }, iconEl('upload', 12), 'Tải tệp'),
      h('button', {
        type: 'button', class: 'btn btn-ghost btn-sm', style: { flex: '1' },
        onClick: async () => {
          const text = await os.prompt('Thêm văn bản nguồn', 'Dán đoạn tài liệu / ghi chú cần phân tích:', '');
          if (!text) return;
          sources.unshift({ id: `s_${Date.now()}`, name: `Ghi chú ${sources.length + 1}`, checked: true, text: text.slice(0, 12000) });
          persist(); renderSources();
        }
      }, iconEl('plus', 12), 'Dán chữ'),
      h('button', {
        type: 'button', class: 'btn btn-ghost btn-sm', title: 'Nạp tệp từ ổ đĩa Drive (/Documents)',
        onClick: () => {
          let added = 0;
          for (const dir of ['/Documents', '/Projects']) {
            try {
              for (const f of os.vfs.ls(dir).slice(0, 5)) {
                if (f.type !== 'file' || sources.some((x) => x.name === f.path)) continue;
                const c = String(os.vfs.readFile(f.path) || '');
                if (c && !c.startsWith('data:')) {
                  sources.unshift({ id: `v_${Date.now()}_${added}`, name: f.path, checked: true, text: c.slice(0, 8000) });
                  added++;
                }
              }
            } catch { /* ignore */ }
          }
          persist(); renderSources();
          os.toast(added ? `✅ Đã nạp ${added} tệp từ Drive vào NotebookLM!` : 'Các tệp văn bản trong Drive đã được nạp.');
        }
      }, iconEl('folder', 12))
    ),
    srcListEl
  );

  const centerPane = h('div', { class: 'gnb-pane gnb-center' },
    h('div', { class: 'gnb-pane-head' }, h('strong', null, 'Trò chuyện trên nguồn (NotebookLM)')),
    chatEl,
    h('div', { class: 'gnb-composer' },
      qIn,
      h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { if (qIn.value.trim()) { const q = qIn.value.trim(); qIn.value = ''; askGrounded(q, false); } } }, iconEl('play', 13), 'Hỏi')
    )
  );

  const rightPane = h('aside', { class: 'gnb-pane gnb-right' },
    h('div', { class: 'gnb-pane-head' }, h('strong', null, 'Studio')),
    h('div', { class: 'gnb-studio-btns' },
      h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => askGrounded('Hãy viết bản tóm tắt ngắn gọn, rõ ràng các ý chính từ toàn bộ nguồn.', true) }, iconEl('sparkles', 13), 'Tóm tắt tài liệu'),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => askGrounded('Tạo 5 câu hỏi FAQ kèm đáp án ngắn dựa trên các nguồn.', true) }, '❓ Tạo FAQ'),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => askGrounded('Lập dàn ý ôn tập theo từng mục dễ nhớ từ các nguồn.', true) }, '📚 Dàn ý học tập'),
      h('button', {
        type: 'button', class: 'btn btn-ghost btn-sm',
        onClick: () => {
          const txt = studioOutEl.dataset.raw || activeContextText();
          if (!txt || !window.speechSynthesis) return;
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(txt.replace(/[#*`>]/g, ' ').slice(0, 1200));
          u.lang = 'vi-VN';
          window.speechSynthesis.speak(u);
          os.toast('🎙️ Đang phát Audio Overview NotebookLM...');
        }
      }, iconEl('volume', 13), '🎙️ Audio Overview')
    ),
    studioOutEl
  );

  const header = h('div', { class: 'gp-header' },
    h('div', { class: 'gp-brand' }, appIconEl('gnotebook', 26), h('strong', null, 'NotebookLM')),
    h('div', { class: 'toolbar-spacer' }),
    waffle.el,
    h('a', { class: 'btn btn-ghost btn-sm', href: 'https://notebooklm.google.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'NotebookLM Web ↗')
  );

  renderSources();
  renderChat();
  return os.wm.open({
    appId: 'gnotebook',
    title: 'Google NotebookLM',
    icon: 'sparkles',
    width: 1040,
    height: 640,
    singleton: true,
    content: h('div', { class: 'gp-app' }, uploadIn, header, h('div', { class: 'gnb-3pane' }, leftPane, centerPane, rightPane)),
    onClose: () => waffle.destroy()
  });
}
