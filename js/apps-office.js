// Office & Utility Suite: Nova Word (.docx/.ndoc), Nova Sheet (.xlsx/.csv Formula Spreadsheet), Calendar Planner, PC Toolbox

import {
  h, iconEl, sanitizeRichHtml, evaluateSheetCell, cellCoordToKey,
  parseCSV, toCSV
} from './utils.js';
import { normalizePath, splitPath } from './vfs.js';
import { parseDocx, buildDocx, parseXlsx, buildXlsx, uint8ToDataUrl, dataUrlToUint8 } from './file-codecs.js';

// ============================================================================
// 11. NOVA WORD (WYSIWYG RICH TEXT + REAL .DOCX IMPORT/EXPORT)
// ============================================================================
export function openWord(os, opts = {}) {
  let currentPath = opts.path ? normalizePath(opts.path) : '/Documents/Bao_cao_mau.ndoc';
  if (!os.vfs.exists(currentPath)) currentPath = null;
  let dirty = false;
  let win = null;

  const pageEl = h('div', {
    class: 'word-page',
    contenteditable: 'true',
    spellcheck: 'false',
    role: 'textbox',
    'aria-multiline': 'true',
    'aria-label': 'Nội dung tài liệu Nova Word'
  });

  if (opts.importedHtml) {
    pageEl.innerHTML = sanitizeRichHtml(opts.importedHtml);
  } else if (currentPath && !currentPath.toLowerCase().endsWith('.docx')) {
    try { pageEl.innerHTML = sanitizeRichHtml(os.vfs.readFile(currentPath)); } catch { pageEl.innerHTML = '<p></p>'; }
  } else {
    pageEl.innerHTML = '<h1>Tài liệu mới</h1><p>Bắt đầu soạn thảo văn bản của bạn tại đây...</p>';
  }

  const statusBar = h('div', { class: 'app-statusbar' });

  function updateStatus() {
    const txt = (pageEl.innerText || '').trim();
    const words = txt ? txt.split(/\s+/).length : 0;
    statusBar.textContent = `${currentPath || 'Tài liệu chưa lưu'}  •  ${words} từ  •  ${txt.length} ký tự`;
    if (win) {
      const name = currentPath ? splitPath(currentPath).name : 'Tai_lieu_moi.ndoc';
      os.wm.updateTitle(win.pid, `${name}${dirty ? ' •' : ''} — Pages (.DOCX)`);
    }
  }

  function exec(cmd, val = null) {
    pageEl.focus();
    try { document.execCommand(cmd, false, val); } catch { /* ignore */ }
    dirty = true;
    updateStatus();
  }

  async function saveDoc(saveAs = false) {
    let target = currentPath;
    if (!target || saveAs) {
      const entered = await os.prompt('Lưu tài liệu Pages', 'Nhập đường dẫn lưu (.ndoc hoặc .docx):', target || '/Documents/tai_lieu.docx');
      if (!entered) return;
      target = normalizePath(/\.(ndoc|html|docx)$/i.test(entered) ? entered : `${entered}.ndoc`);
    }
    try {
      const clean = sanitizeRichHtml(pageEl.innerHTML);
      if (target.toLowerCase().endsWith('.docx')) {
        const bytes = await buildDocx(clean, splitPath(target).name);
        os.vfs.writeFile(target, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      } else {
        os.vfs.writeFile(target, clean, 'text/html');
      }
      currentPath = target;
      dirty = false;
      updateStatus();
      os.toast(`Đã lưu ${target}`);
      os.scheduleSessionSave?.();
    } catch (err) { os.toast(err.message, 'error'); }
  }

  async function openDoc() {
    const entered = await os.prompt('Mở tài liệu', 'Đường dẫn tệp (.ndoc / .docx / .html):', currentPath || '/Documents/Bao_cao_mau.ndoc');
    if (!entered) return;
    const norm = normalizePath(entered);
    try {
      if (norm.toLowerCase().endsWith('.docx')) {
        pageEl.innerHTML = await parseDocx(dataUrlToUint8(os.vfs.readFile(norm)));
      } else {
        pageEl.innerHTML = sanitizeRichHtml(os.vfs.readFile(norm));
      }
      currentPath = norm;
      dirty = false;
      updateStatus();
    } catch (err) { os.toast(err.message, 'error'); }
  }

  const docxInput = h('input', {
    type: 'file', accept: '.docx,.html,.ndoc,.txt', class: 'hidden',
    onChange: async () => {
      const f = docxInput.files?.[0];
      docxInput.value = '';
      if (!f) return;
      try {
        if (f.name.toLowerCase().endsWith('.docx')) {
          const u8 = new Uint8Array(await f.arrayBuffer());
          const html = await parseDocx(u8);
          const dest = os.vfs.uniquePath('/Documents', f.name);
          os.vfs.writeFile(dest, uint8ToDataUrl(u8, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
          pageEl.innerHTML = html;
          currentPath = dest;
        } else {
          pageEl.innerHTML = sanitizeRichHtml(await f.text());
        }
        dirty = false;
        updateStatus();
        os.toast(`Đã nhập tài liệu ${f.name}`);
      } catch (err) { os.toast('Lỗi nhập tệp Word: ' + err.message, 'error'); }
    }
  });

  async function exportRealDocx() {
    try {
      const clean = sanitizeRichHtml(pageEl.innerHTML);
      const base = currentPath ? splitPath(currentPath).name.replace(/\.(ndoc|html|docx)$/i, '') : 'tai-lieu';
      const bytes = await buildDocx(clean, base);
      const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${base}.docx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      os.toast(`Đã xuất tệp Word thật: ${base}.docx`);
    } catch (err) { os.toast('Lỗi xuất .docx: ' + err.message, 'error'); }
  }

  function printDoc() {
    const clean = sanitizeRichHtml(pageEl.innerHTML);
    const frame = document.createElement('iframe');
    frame.style.position = 'fixed'; frame.style.right = '0'; frame.style.bottom = '0'; frame.style.width = '0'; frame.style.height = '0'; frame.style.border = '0';
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    doc.open();
    doc.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><style>body{font-family:system-ui,sans-serif;padding:28px;line-height:1.65;color:#111}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:6px}</style></head><body>${clean}</body></html>`);
    doc.close();
    setTimeout(() => {
      try { frame.contentWindow.focus(); frame.contentWindow.print(); } catch { os.toast('Trình duyệt không hỗ trợ hộp thoại in tại đây', 'error'); }
      setTimeout(() => frame.remove(), 2000);
    }, 150);
  }

  const colorPick = h('input', {
    type: 'color', value: '#1e293b', class: 'paint-color-input', title: 'Màu chữ',
    onInput: () => exec('foreColor', colorPick.value)
  });

  const blockSelect = h('select', {
    class: 'input word-select', 'aria-label': 'Kiểu đoạn văn',
    onChange: () => { exec('formatBlock', blockSelect.value); blockSelect.value = 'P'; }
  },
    h('option', { value: 'P' }, 'Văn bản thường'),
    h('option', { value: 'H1' }, 'Tiêu đề 1 (H1)'),
    h('option', { value: 'H2' }, 'Tiêu đề 2 (H2)'),
    h('option', { value: 'H3' }, 'Tiêu đề 3 (H3)'),
    h('option', { value: 'BLOCKQUOTE' }, 'Trích dẫn')
  );

  const toolbar = h('div', { class: 'app-toolbar word-toolbar' },
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => saveDoc(false) }, iconEl('save', 14), 'Lưu'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => docxInput.click() }, iconEl('upload', 14), 'Nhập .DOCX'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: exportRealDocx }, iconEl('download', 14), 'Xuất .DOCX'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: openDoc }, 'Mở VFS'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: printDoc }, iconEl('printer', 14), 'In / PDF'),
    h('div', { class: 'word-sep' }),
    blockSelect,
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', title: 'In đậm', onClick: () => exec('bold') }, h('strong', null, 'B')),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', title: 'In nghiêng', onClick: () => exec('italic') }, h('em', null, 'I')),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', title: 'Gạch chân', onClick: () => exec('underline') }, h('u', null, 'U')),
    colorPick,
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', title: 'Căn trái', onClick: () => exec('justifyLeft') }, 'Trái'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', title: 'Căn giữa', onClick: () => exec('justifyCenter') }, 'Giữa'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', title: 'Căn phải', onClick: () => exec('justifyRight') }, 'Phải'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', title: 'Danh sách chấm', onClick: () => exec('insertUnorderedList') }, '• List'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', title: 'Danh sách số', onClick: () => exec('insertOrderedList') }, '1. List'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm', title: 'Chèn bảng 3x3',
      onClick: () => exec('insertHTML', '<table><thead><tr><th>Cột 1</th><th>Cột 2</th><th>Cột 3</th></tr></thead><tbody><tr><td>Nội dung</td><td>Nội dung</td><td>Nội dung</td></tr><tr><td>Nội dung</td><td>Nội dung</td><td>Nội dung</td></tr></tbody></table><p></p>')
    }, '+ Bảng'),
    docxInput
  );

  pageEl.addEventListener('input', () => { dirty = true; updateStatus(); });
  pageEl.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveDoc(false); }
  });

  const desk = h('div', { class: 'word-desk' }, pageEl);
  const root = h('div', { class: 'app-word' }, toolbar, desk, statusBar);

  win = os.wm.open({
    appId: 'word',
    title: 'Pages (.DOCX)',
    icon: 'doc',
    width: 900,
    height: 600,
    content: root
  });
  win.getSessionState = () => ({ path: currentPath });

  if (!opts.importedHtml && currentPath && currentPath.toLowerCase().endsWith('.docx') && os.vfs.exists(currentPath)) {
    parseDocx(dataUrlToUint8(os.vfs.readFile(currentPath)))
      .then((html) => { pageEl.innerHTML = html; updateStatus(); })
      .catch((err) => os.toast('Không đọc được .docx: ' + err.message, 'error'));
  }

  updateStatus();
  return win;
}

// ============================================================================
// 12. NOVA SHEET (SPREADSHEET WITH REAL FORMULA ENGINE)
// ============================================================================
export function openSheet(os, opts = {}) {
  const ROWS = 24;
  const COLS = 9;
  let currentPath = opts.path ? normalizePath(opts.path) : '/Documents/Chi_tieu_thang.csv';
  if (!os.vfs.exists(currentPath)) currentPath = null;

  const cells = new Map();
  let selectedKey = 'A1';
  let formatCurrency = true;
  let win = null;

  function loadRows(parsed) {
    cells.clear();
    (parsed || []).forEach((row, r) => {
      if (r >= ROWS) return;
      row.forEach((val, c) => {
        if (c < COLS && val !== '' && val !== null && val !== undefined) {
          cells.set(cellCoordToKey(c, r), String(val));
        }
      });
    });
  }

  function loadCsv(path) {
    cells.clear();
    if (!path || !os.vfs.exists(path) || path.toLowerCase().endsWith('.xlsx')) return;
    try { loadRows(parseCSV(os.vfs.readFile(path))); } catch { /* ignore */ }
  }

  if (opts.importedRows) loadRows(opts.importedRows);
  else loadCsv(currentPath);

  const cellBadge = h('span', { class: 'sheet-cell-badge mono' }, selectedKey);
  const formulaInput = h('input', {
    type: 'text', class: 'input sheet-formula-input mono',
    placeholder: 'Nhập giá trị hoặc công thức (vd: =SUM(D2:D5), =B2*C2, =AVG(D2:D5))...'
  });
  const tableWrap = h('div', { class: 'sheet-grid-wrap' });
  const statusBar = h('div', { class: 'app-statusbar' });

  const getRaw = (k) => cells.get(String(k).toUpperCase()) ?? '';

  function formatDisplay(val) {
    if (typeof val === 'number') {
      return formatCurrency && Math.abs(val) >= 1000
        ? val.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
        : String(Number(val.toFixed(4)));
    }
    return String(val ?? '');
  }

  function renderGrid() {
    tableWrap.innerHTML = '';
    const table = h('table', { class: 'sheet-table' });
    const theadRow = h('tr', null, h('th', { class: 'sheet-corner' }, '#'));
    for (let c = 0; c < COLS; c++) {
      theadRow.appendChild(h('th', null, String.fromCharCode(65 + c)));
    }
    table.appendChild(h('thead', null, theadRow));

    const tbody = h('tbody');
    for (let r = 0; r < ROWS; r++) {
      const tr = h('tr', null, h('td', { class: 'sheet-row-num' }, String(r + 1)));
      for (let c = 0; c < COLS; c++) {
        const key = cellCoordToKey(c, r);
        const val = evaluateSheetCell(key, getRaw);
        const isNum = typeof val === 'number';
        const isErr = typeof val === 'string' && val.startsWith('#');
        const td = h('td', {
          class: `sheet-cell ${key === selectedKey ? 'selected' : ''} ${isNum ? 'num' : ''} ${isErr ? 'err' : ''} ${r === 0 ? 'head-row' : ''}`,
          tabindex: '0',
          onClick: () => selectCell(key),
          onDblclick: () => { selectCell(key); formulaInput.focus(); formulaInput.select(); }
        }, formatDisplay(val));
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    tableWrap.appendChild(table);

    cellBadge.textContent = selectedKey;
    formulaInput.value = getRaw(selectedKey);
    const evaluated = evaluateSheetCell(selectedKey, getRaw);
    statusBar.textContent = `${currentPath || 'Bảng tính mới'}  •  Ô ${selectedKey} = ${formatDisplay(evaluated)}  •  Hỗ trợ: =SUM, =AVG, =MIN, =MAX, =COUNT, =IF`;
  }

  function selectCell(key) {
    selectedKey = key;
    renderGrid();
  }

  function commitFormula() {
    const val = formulaInput.value;
    if (val === '') cells.delete(selectedKey);
    else cells.set(selectedKey, val);
    renderGrid();
  }

  formulaInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      commitFormula();
      const col = selectedKey.charCodeAt(0) - 65;
      const row = Math.min(ROWS - 1, parseInt(selectedKey.slice(1), 10));
      selectCell(cellCoordToKey(col, row));
    }
  });
  formulaInput.addEventListener('blur', commitFormula);

  function gridToRows() {
    let maxR = 0, maxC = 0;
    for (const [k] of cells.entries()) {
      const c = k.charCodeAt(0) - 65;
      const r = parseInt(k.slice(1), 10) - 1;
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
    }
    const rows = [];
    for (let r = 0; r <= maxR; r++) {
      const line = [];
      for (let c = 0; c <= maxC; c++) line.push(getRaw(cellCoordToKey(c, r)));
      rows.push(line);
    }
    return rows;
  }

  function gridToCsvText() { return toCSV(gridToRows()); }

  async function saveSheet(saveAs = false) {
    let target = currentPath;
    if (!target || saveAs) {
      const entered = await os.prompt('Lưu bảng tính (.xlsx hoặc .csv)', 'Đường dẫn lưu:', target || '/Documents/bang_tinh.xlsx');
      if (!entered) return;
      target = normalizePath(/\.(csv|xlsx)$/i.test(entered) ? entered : `${entered}.csv`);
    }
    try {
      if (target.toLowerCase().endsWith('.xlsx')) {
        const bytes = await buildXlsx(gridToRows(), 'BangTinh');
        os.vfs.writeFile(target, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      } else {
        os.vfs.writeFile(target, gridToCsvText(), 'text/csv');
      }
      currentPath = target;
      if (win) os.wm.updateTitle(win.pid, `${splitPath(target).name} — Numbers (.XLSX)`);
      os.toast(`Đã lưu ${target}`);
      os.scheduleSessionSave?.();
      renderGrid();
    } catch (err) { os.toast(err.message, 'error'); }
  }

  const xlsxInput = h('input', {
    type: 'file', accept: '.xlsx,.csv', class: 'hidden',
    onChange: async () => {
      const f = xlsxInput.files?.[0];
      xlsxInput.value = '';
      if (!f) return;
      try {
        if (f.name.toLowerCase().endsWith('.xlsx')) {
          const u8 = new Uint8Array(await f.arrayBuffer());
          const sheets = await parseXlsx(u8);
          const dest = os.vfs.uniquePath('/Documents', f.name);
          os.vfs.writeFile(dest, uint8ToDataUrl(u8, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          loadRows(sheets[0]?.rows || []);
          currentPath = dest;
        } else {
          loadRows(parseCSV(await f.text()));
        }
        if (win) os.wm.updateTitle(win.pid, `${f.name} — Numbers (.XLSX)`);
        renderGrid();
        os.toast(`Đã nhập bảng tính ${f.name}`);
      } catch (err) { os.toast('Lỗi nhập bảng tính: ' + err.message, 'error'); }
    }
  });

  async function exportRealXlsx() {
    try {
      const bytes = await buildXlsx(gridToRows(), 'BangTinh');
      const base = currentPath ? splitPath(currentPath).name.replace(/\.(csv|xlsx)$/i, '') : 'bang-tinh';
      const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${base}.xlsx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      os.toast(`Đã xuất tệp Excel thật: ${base}.xlsx`);
    } catch (err) { os.toast('Lỗi xuất .xlsx: ' + err.message, 'error'); }
  }

  const toolbar = h('div', { class: 'app-toolbar' },
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => saveSheet(false) }, iconEl('save', 14), 'Lưu'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => xlsxInput.click() }, iconEl('upload', 14), 'Nhập .XLSX'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: exportRealXlsx }, iconEl('download', 14), 'Xuất .XLSX'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => { formulaInput.value = '=SUM(D2:D5)'; commitFormula(); }
    }, 'Chèn =SUM'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => { formatCurrency = !formatCurrency; renderGrid(); }
    }, 'Số (1.000)'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: async () => {
        const ok = await os.confirm('Xóa bảng tính', 'Xóa sạch toàn bộ các ô đang hiển thị?');
        if (!ok) return;
        cells.clear();
        renderGrid();
      }
    }, 'Xóa trống'),
    xlsxInput
  );

  const formulaBar = h('div', { class: 'sheet-formulabar' },
    cellBadge,
    h('span', { class: 'sheet-fx mono' }, 'fx'),
    formulaInput,
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: commitFormula }, 'Áp dụng')
  );

  const root = h('div', { class: 'app-sheet' }, toolbar, formulaBar, tableWrap, statusBar);

  win = os.wm.open({
    appId: 'sheet',
    title: `${currentPath ? splitPath(currentPath).name : 'Bảng tính mới'} — Numbers (.XLSX)`,
    icon: 'table',
    width: 920,
    height: 590,
    content: root
  });
  win.getSessionState = () => ({ path: currentPath });

  if (!opts.importedRows && currentPath && currentPath.toLowerCase().endsWith('.xlsx') && os.vfs.exists(currentPath)) {
    parseXlsx(dataUrlToUint8(os.vfs.readFile(currentPath)))
      .then((sheets) => { loadRows(sheets[0]?.rows || []); renderGrid(); })
      .catch((err) => os.toast('Không đọc được .xlsx: ' + err.message, 'error'));
  }

  renderGrid();
  return win;
}

// ============================================================================
// 13. CALENDAR & PLANNER
// ============================================================================
export function openCalendarApp(os) {
  const EVENTS_PATH = '/Documents/events.json';
  let viewDate = new Date();
  let selectedDateStr = new Date().toISOString().slice(0, 10);

  function loadEvents() {
    try {
      const parsed = JSON.parse(os.vfs.readFile(EVENTS_PATH));
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }
  let events = loadEvents();

  function saveEvents() {
    try { os.vfs.writeFile(EVENTS_PATH, JSON.stringify(events, null, 2), 'application/json'); }
    catch (err) { os.toast(err.message, 'error'); }
  }

  const monthLabel = h('h3', { class: 'calapp-month' });
  const gridEl = h('div', { class: 'calapp-grid' });
  const dayTitle = h('h4', { class: 'calapp-day-title' });
  const evList = h('div', { class: 'calapp-ev-list' });
  const timeIn = h('input', { type: 'time', class: 'input', value: '09:00' });
  const titleIn = h('input', { type: 'text', class: 'input', placeholder: 'Tên sự kiện / nhắc việc...' });
  const catIn = h('select', { class: 'input' },
    h('option', { value: 'work' }, 'Công việc'),
    h('option', { value: 'personal' }, 'Cá nhân'),
    h('option', { value: 'important' }, 'Quan trọng')
  );

  function addEvent(e) {
    e.preventDefault();
    const title = titleIn.value.trim();
    if (!title) return;
    events.push({
      id: `ev-${Date.now()}`,
      date: selectedDateStr,
      time: timeIn.value || '09:00',
      title,
      category: catIn.value
    });
    titleIn.value = '';
    saveEvents();
    render();
    os.toast('Đã thêm sự kiện vào Lịch');
  }

  function render() {
    const y = viewDate.getFullYear();
    const m = viewDate.getMonth();
    const todayStr = new Date().toISOString().slice(0, 10);
    monthLabel.textContent = `Tháng ${m + 1}, ${y}`;

    gridEl.innerHTML = '';
    for (const wd of ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']) {
      gridEl.appendChild(h('div', { class: 'calapp-wd' }, wd));
    }
    const first = new Date(y, m, 1).getDay();
    const offset = first === 0 ? 6 : first - 1;
    const daysCount = new Date(y, m + 1, 0).getDate();

    for (let i = 0; i < offset; i++) gridEl.appendChild(h('div', { class: 'calapp-cell empty' }));
    for (let d = 1; d <= daysCount; d++) {
      const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEvs = events.filter((ev) => ev.date === ds);
      gridEl.appendChild(h('button', {
        type: 'button',
        class: `calapp-cell ${ds === todayStr ? 'today' : ''} ${ds === selectedDateStr ? 'selected' : ''}`,
        onClick: () => { selectedDateStr = ds; render(); }
      },
        h('span', { class: 'calapp-num' }, String(d)),
        dayEvs.length ? h('div', { class: 'calapp-dots' },
          ...dayEvs.slice(0, 3).map((ev) => h('span', { class: `calapp-dot cat-${ev.category}` }))
        ) : null
      ));
    }

    const [sy, sm, sd] = selectedDateStr.split('-');
    dayTitle.textContent = `Lịch ngày ${sd}/${sm}/${sy}`;
    evList.innerHTML = '';
    const dayEvs = events.filter((ev) => ev.date === selectedDateStr).sort((a, b) => a.time.localeCompare(b.time));
    if (!dayEvs.length) {
      evList.appendChild(h('div', { class: 'calapp-empty' }, 'Chưa có lịch hẹn nào trong ngày này.'));
    } else {
      for (const ev of dayEvs) {
        evList.appendChild(h('div', { class: `calapp-ev-card cat-${ev.category}` },
          h('span', { class: 'mono calapp-ev-time' }, ev.time),
          h('span', { class: 'calapp-ev-name' }, ev.title),
          h('button', {
            type: 'button', class: 'icon-btn', 'aria-label': 'Xóa sự kiện',
            onClick: () => { events = events.filter((x) => x.id !== ev.id); saveEvents(); render(); }
          }, iconEl('x', 13))
        ));
      }
    }
  }

  const form = h('form', { class: 'calapp-form', onSubmit: addEvent },
    h('div', { class: 'calapp-form-row' }, timeIn, catIn),
    titleIn,
    h('button', { type: 'submit', class: 'btn btn-primary' }, iconEl('plus', 14), 'Thêm lịch hẹn')
  );

  const root = h('div', { class: 'app-calapp' },
    h('div', { class: 'calapp-main' },
      h('div', { class: 'calapp-head' },
        h('button', { type: 'button', class: 'icon-btn', onClick: () => { viewDate.setMonth(viewDate.getMonth() - 1); render(); } }, iconEl('chevLeft', 16)),
        monthLabel,
        h('button', { type: 'button', class: 'icon-btn', onClick: () => { viewDate.setMonth(viewDate.getMonth() + 1); render(); } }, iconEl('chevRight', 16)),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: () => { viewDate = new Date(); selectedDateStr = viewDate.toISOString().slice(0, 10); render(); }
        }, 'Hôm nay')
      ),
      gridEl
    ),
    h('aside', { class: 'calapp-side' }, dayTitle, evList, form)
  );

  render();
  return os.wm.open({
    appId: 'calendar',
    title: 'Lịch & Kế hoạch',
    icon: 'calendar',
    width: 820,
    height: 540,
    singleton: true,
    content: root
  });
}

// ============================================================================
// 14. PC TOOLBOX (UNIT/CURRENCY CONVERTER, PASSWORD GEN, JSON/BASE64, COLOR)
// ============================================================================
export function openToolbox(os) {
  let tab = 'convert';
  const nav = h('div', { class: 'app-toolbar' });
  const body = h('div', { class: 'toolbox-body' });

  const tabs = [
    { id: 'convert', label: 'Đổi đơn vị & Tiền' },
    { id: 'password', label: 'Tạo mật khẩu' },
    { id: 'dev', label: 'JSON & Base64' },
    { id: 'color', label: 'Bộ chọn màu' }
  ];

  function renderNav() {
    nav.innerHTML = '';
    for (const t of tabs) {
      nav.appendChild(h('button', {
        type: 'button',
        class: `btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-ghost'}`,
        onClick: () => { tab = t.id; renderNav(); renderBody(); }
      }, t.label));
    }
  }

  function renderBody() {
    body.innerHTML = '';
    if (tab === 'convert') {
      const categories = {
        length: { label: 'Độ dài', units: { m: ['Mét (m)', 1], km: ['Kilômét (km)', 1000], cm: ['Centimét (cm)', 0.01], mm: ['Milimét (mm)', 0.001], inch: ['Inch', 0.0254], ft: ['Feet', 0.3048] } },
        mass: { label: 'Khối lượng', units: { kg: ['Kilôgam (kg)', 1], g: ['Gam (g)', 0.001], lb: ['Pound (lb)', 0.453592], oz: ['Ounce (oz)', 0.0283495] } },
        data: { label: 'Dữ liệu số', units: { B: ['Byte', 1], KB: ['KB', 1024], MB: ['MB', 1048576], GB: ['GB', 1073741824], TB: ['TB', 1099511627776] } },
        currency: { label: 'Tiền tệ (tham khảo)', units: { VND: ['VND (đ)', 1], KRW: ['KRW (₩)', 18.5], USD: ['USD ($)', 25400], JPY: ['JPY (¥)', 165], EUR: ['EUR (€)', 27400] } }
      };
      let catKey = 'currency';
      const catSel = h('select', { class: 'input' },
        ...Object.entries(categories).map(([k, v]) => h('option', { value: k, selected: k === catKey }, v.label))
      );
      const valIn = h('input', { type: 'number', class: 'input', value: '10000' });
      const fromSel = h('select', { class: 'input' });
      const toSel = h('select', { class: 'input' });
      const resultBox = h('div', { class: 'toolbox-result mono' });

      function fillUnits() {
        const units = categories[catKey].units;
        fromSel.innerHTML = ''; toSel.innerHTML = '';
        const keys = Object.keys(units);
        keys.forEach((k, i) => {
          fromSel.appendChild(h('option', { value: k, selected: i === 1 }, units[k][0]));
          toSel.appendChild(h('option', { value: k, selected: i === 0 }, units[k][0]));
        });
        calc();
      }
      function calc() {
        const u = categories[catKey].units;
        const v = Number(valIn.value) || 0;
        const base = v * u[fromSel.value][1];
        const out = base / u[toSel.value][1];
        resultBox.textContent = `${v.toLocaleString('vi-VN')} ${fromSel.value} = ${out.toLocaleString('vi-VN', { maximumFractionDigits: 4 })} ${toSel.value}`;
      }
      catSel.addEventListener('change', () => { catKey = catSel.value; fillUnits(); });
      valIn.addEventListener('input', calc);
      fromSel.addEventListener('change', calc);
      toSel.addEventListener('change', calc);

      body.append(
        h('div', { class: 'toolbox-card' },
          h('label', { class: 'settings-field' }, h('span', null, 'Loại chuyển đổi'), catSel),
          h('label', { class: 'settings-field' }, h('span', null, 'Giá trị đầu vào'), valIn),
          h('div', { class: 'toolbox-row' }, fromSel, h('span', null, '→'), toSel),
          resultBox
        )
      );
      fillUnits();
    } else if (tab === 'password') {
      const lenIn = h('input', { type: 'range', min: '8', max: '36', value: '16' });
      const lenLbl = h('strong', null, '16 ký tự');
      const cbUpper = h('input', { type: 'checkbox', checked: true });
      const cbNum = h('input', { type: 'checkbox', checked: true });
      const cbSym = h('input', { type: 'checkbox', checked: true });
      const outBox = h('div', { class: 'toolbox-result mono' });

      function gen() {
        let chars = 'abcdefghijklmnopqrstuvwxyz';
        if (cbUpper.checked) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (cbNum.checked) chars += '0123456789';
        if (cbSym.checked) chars += '!@#$%^&*()-_=+[]{}';
        const len = Number(lenIn.value);
        lenLbl.textContent = `${len} ký tự`;
        const arr = new Uint32Array(len);
        crypto.getRandomValues(arr);
        let res = '';
        for (let i = 0; i < len; i++) res += chars[arr[i] % chars.length];
        outBox.textContent = res;
      }
      lenIn.addEventListener('input', gen);
      cbUpper.addEventListener('change', gen);
      cbNum.addEventListener('change', gen);
      cbSym.addEventListener('change', gen);

      body.append(
        h('div', { class: 'toolbox-card' },
          outBox,
          h('div', { class: 'settings-row' },
            h('button', { type: 'button', class: 'btn btn-primary', onClick: gen }, iconEl('refresh', 14), 'Tạo mật khẩu mới'),
            h('button', {
              type: 'button', class: 'btn btn-ghost',
              onClick: () => { navigator.clipboard?.writeText(outBox.textContent); os.toast('Đã sao chép mật khẩu'); }
            }, iconEl('copy', 14), 'Sao chép')
          ),
          h('div', { class: 'toolbox-row' }, h('span', null, 'Độ dài:'), lenIn, lenLbl),
          h('label', { class: 'settings-toggle' }, cbUpper, 'Chữ in hoa (A-Z)'),
          h('label', { class: 'settings-toggle' }, cbNum, 'Chữ số (0-9)'),
          h('label', { class: 'settings-toggle' }, cbSym, 'Ký tự đặc biệt (!@#$...)')
        )
      );
      gen();
    } else if (tab === 'dev') {
      const inp = h('textarea', { class: 'notes-body-input mono', placeholder: 'Dán chuỗi JSON hoặc văn bản cần mã hóa Base64...' });
      const out = h('textarea', { class: 'notes-body-input mono', readonly: true, placeholder: 'Kết quả...' });
      body.append(
        h('div', { class: 'toolbox-card' },
          inp,
          h('div', { class: 'settings-row' },
            h('button', {
              type: 'button', class: 'btn btn-primary btn-sm',
              onClick: () => { try { out.value = JSON.stringify(JSON.parse(inp.value), null, 2); } catch (e) { out.value = 'Lỗi JSON: ' + e.message; } }
            }, 'Format JSON'),
            h('button', {
              type: 'button', class: 'btn btn-ghost btn-sm',
              onClick: () => { try { out.value = JSON.stringify(JSON.parse(inp.value)); } catch (e) { out.value = 'Lỗi JSON: ' + e.message; } }
            }, 'Minify JSON'),
            h('button', {
              type: 'button', class: 'btn btn-ghost btn-sm',
              onClick: () => {
                try {
                  const bytes = new TextEncoder().encode(inp.value);
                  out.value = btoa(String.fromCharCode(...bytes));
                } catch (e) { out.value = 'Lỗi: ' + e.message; }
              }
            }, 'Mã hóa Base64'),
            h('button', {
              type: 'button', class: 'btn btn-ghost btn-sm',
              onClick: () => {
                try {
                  const bin = atob(inp.value.trim());
                  out.value = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
                } catch (e) { out.value = 'Lỗi Base64: ' + e.message; }
              }
            }, 'Giải mã Base64')
          ),
          out
        )
      );
    } else if (tab === 'color') {
      const picker = h('input', { type: 'color', value: '#f59e0b', style: { width: '90px', height: '48px', border: '0', background: 'transparent', cursor: 'pointer' } });
      const info = h('div', { class: 'toolbox-result mono' });
      const swatch = h('div', { style: { height: '68px', borderRadius: '10px', border: '1px solid var(--border)' } });
      function updateColor() {
        const hex = picker.value.toUpperCase();
        const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
        const rn = r / 255, gn = g / 255, bn = b / 255;
        const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
        const l = (max + min) / 2;
        let hDeg = 0, s = 0;
        if (max !== min) {
          const d = max - min;
          s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
          if (max === rn) hDeg = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
          else if (max === gn) hDeg = ((bn - rn) / d + 2) * 60;
          else hDeg = ((rn - gn) / d + 4) * 60;
        }
        swatch.style.background = hex;
        info.textContent = `HEX: ${hex}  |  RGB: rgb(${r}, ${g}, ${b})  |  HSL: hsl(${Math.round(hDeg)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
      }
      picker.addEventListener('input', updateColor);
      body.append(
        h('div', { class: 'toolbox-card' },
          swatch,
          h('div', { class: 'settings-row' },
            picker,
            h('button', {
              type: 'button', class: 'btn btn-primary',
              onClick: () => { navigator.clipboard?.writeText(picker.value.toUpperCase()); os.toast(`Đã sao chép ${picker.value.toUpperCase()}`); }
            }, iconEl('copy', 14), 'Sao chép HEX')
          ),
          info
        )
      );
      updateColor();
    }
  }

  const root = h('div', { class: 'app-toolbox' }, nav, body);
  renderNav();
  renderBody();

  return os.wm.open({
    appId: 'tools',
    title: 'Bộ tiện ích PC',
    icon: 'wrench',
    width: 660,
    height: 490,
    singleton: true,
    content: root
  });
}
