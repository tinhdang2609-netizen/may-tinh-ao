// Utility & System Apps: Calculator, Paint Studio, Notes & Tasks, Task Manager, Image Viewer, Settings

import {
  h, iconEl, evalMath, formatBytes, formatDateTime, isImageFile, sha256Hex
} from './utils.js';
import { normalizePath, splitPath } from './vfs.js';

export const WALLPAPERS = [
  { id: 'aurora', label: 'Cực quang Đêm', preview: 'radial-gradient(circle at 20% 20%, #0ea5e9, transparent 50%), radial-gradient(circle at 80% 75%, #f59e0b, transparent 48%), #090d16' },
  { id: 'amber', label: 'Hoàng hôn Hổ phách', preview: 'radial-gradient(circle at 75% 25%, #f59e0b, transparent 52%), radial-gradient(circle at 20% 80%, #b45309, transparent 55%), #0c0a09' },
  { id: 'emerald', label: 'Rừng Sâu', preview: 'radial-gradient(circle at 30% 25%, #10b981, transparent 52%), radial-gradient(circle at 80% 80%, #0f766e, transparent 50%), #051310' },
  { id: 'slate', label: 'Thép Tối Giản', preview: 'linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #020617 100%)' },
  { id: 'dawn', label: 'Bình minh Nhẹ', preview: 'radial-gradient(circle at 25% 20%, #fb7185, transparent 55%), radial-gradient(circle at 80% 75%, #38bdf8, transparent 55%), #111827' },
  { id: 'sand', label: 'Giấy Sáng', preview: 'radial-gradient(circle at 20% 25%, #fde68a, transparent 52%), radial-gradient(circle at 80% 80%, #bae6fd, transparent 55%), #f1f5f9' }
];

// ============================================================================
// 5. SCIENTIFIC CALCULATOR
// ============================================================================
export function openCalculator(os) {
  let expr = '';
  let lastResult = '0';
  let sciMode = false;
  let degMode = true;
  const calcHistory = [];

  const exprDisplay = h('div', { class: 'calc-expr' }, '');
  const resultDisplay = h('div', { class: 'calc-result' }, '0');
  const histList = h('div', { class: 'calc-history hidden' });
  const sciRow = h('div', { class: 'calc-sci-grid hidden' });

  function updateDisplay() {
    exprDisplay.textContent = expr || ' ';
    resultDisplay.textContent = lastResult;
  }

  function appendToken(tok) {
    if (lastResult === 'Lỗi') lastResult = '0';
    expr += tok;
    updateDisplay();
  }

  function evaluate() {
    if (!expr.trim()) return;
    try {
      const val = evalMath(expr, degMode);
      calcHistory.unshift({ expr, val: String(val) });
      if (calcHistory.length > 25) calcHistory.pop();
      lastResult = String(val);
      expr = String(val);
      renderHistory();
      updateDisplay();
    } catch (err) {
      lastResult = 'Lỗi';
      exprDisplay.textContent = err.message;
      resultDisplay.textContent = 'Lỗi';
    }
  }

  function renderHistory() {
    histList.innerHTML = '';
    if (!calcHistory.length) {
      histList.appendChild(h('div', { class: 'calc-hist-empty' }, 'Chưa có lịch sử phép tính.'));
      return;
    }
    for (const item of calcHistory) {
      histList.appendChild(h('button', {
        type: 'button', class: 'calc-hist-item',
        onClick: () => { expr = item.expr; lastResult = item.val; updateDisplay(); }
      },
        h('span', { class: 'calc-hist-expr' }, item.expr),
        h('strong', null, `= ${item.val}`)
      ));
    }
  }

  const sciButtons = [
    { l: 'sin', v: 'sin(' }, { l: 'cos', v: 'cos(' }, { l: 'tan', v: 'tan(' }, { l: '√', v: 'sqrt(' },
    { l: 'log', v: 'log(' }, { l: 'ln', v: 'ln(' }, { l: 'x²', v: '^2' }, { l: 'xʸ', v: '^' },
    { l: '(', v: '(' }, { l: ')', v: ')' }, { l: 'π', v: 'π' }, { l: 'e', v: 'e' }
  ];
  for (const b of sciButtons) {
    sciRow.appendChild(h('button', {
      type: 'button', class: 'calc-btn calc-btn-sci',
      onClick: () => appendToken(b.v)
    }, b.l));
  }

  const stdButtons = [
    { l: 'C', cls: 'calc-btn-fn', fn: () => { expr = ''; lastResult = '0'; updateDisplay(); } },
    { l: '⌫', cls: 'calc-btn-fn', fn: () => { expr = expr.slice(0, -1); updateDisplay(); } },
    { l: '%', cls: 'calc-btn-fn', v: '%' },
    { l: '÷', cls: 'calc-btn-op', v: '÷' },
    { l: '7', v: '7' }, { l: '8', v: '8' }, { l: '9', v: '9' }, { l: '×', cls: 'calc-btn-op', v: '×' },
    { l: '4', v: '4' }, { l: '5', v: '5' }, { l: '6', v: '6' }, { l: '−', cls: 'calc-btn-op', v: '-' },
    { l: '1', v: '1' }, { l: '2', v: '2' }, { l: '3', v: '3' }, { l: '+', cls: 'calc-btn-op', v: '+' },
    { l: '±', fn: () => { expr = expr.startsWith('-') ? expr.slice(1) : (expr ? '-' + expr : '-'); updateDisplay(); } },
    { l: '0', v: '0' }, { l: '.', v: '.' },
    { l: '=', cls: 'calc-btn-eq', fn: evaluate }
  ];

  const stdGrid = h('div', { class: 'calc-std-grid' },
    ...stdButtons.map((b) => h('button', {
      type: 'button',
      class: `calc-btn ${b.cls || ''}`,
      onClick: () => b.fn ? b.fn() : appendToken(b.v)
    }, b.l))
  );

  const btnDeg = h('button', {
    type: 'button', class: 'btn btn-ghost btn-sm',
    onClick: () => { degMode = !degMode; btnDeg.textContent = degMode ? 'DEG' : 'RAD'; }
  }, 'DEG');

  const btnSci = h('button', {
    type: 'button', class: 'btn btn-ghost btn-sm',
    onClick: () => {
      sciMode = !sciMode;
      sciRow.classList.toggle('hidden', !sciMode);
      btnSci.classList.toggle('active', sciMode);
    }
  }, 'Khoa học');

  const btnHist = h('button', {
    type: 'button', class: 'btn btn-ghost btn-sm',
    onClick: () => {
      histList.classList.toggle('hidden');
      renderHistory();
    }
  }, 'Lịch sử');

  const root = h('div', { class: 'app-calc', tabindex: '0' },
    h('div', { class: 'calc-topbar' }, btnSci, btnDeg, btnHist),
    h('div', { class: 'calc-screen' }, exprDisplay, resultDisplay),
    histList,
    sciRow,
    stdGrid
  );

  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); evaluate(); }
    else if (e.key === 'Backspace') { e.preventDefault(); expr = expr.slice(0, -1); updateDisplay(); }
    else if (e.key === 'Escape') { expr = ''; lastResult = '0'; updateDisplay(); }
    else if (/^[0-9+\-*/.^()%]$/.test(e.key)) { e.preventDefault(); appendToken(e.key); }
  });

  return os.wm.open({
    appId: 'calculator',
    title: 'Máy tính',
    icon: 'calculator',
    width: 360,
    height: 510,
    minWidth: 290,
    minHeight: 420,
    content: root
  });
}

// ============================================================================
// 6. PAINT STUDIO
// ============================================================================
export function openPaint(os, opts = {}) {
  const CW = 900;
  const CH = 540;
  const canvas = h('canvas', { class: 'paint-canvas', width: CW, height: CH });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CW, CH);

  let tool = 'pen';
  let color = '#0f172a';
  let size = 4;
  let drawing = false;
  let startPt = null;
  let snapshotBeforeShape = null;

  const undoStack = [];
  const redoStack = [];
  function pushUndo() {
    undoStack.push(ctx.getImageData(0, 0, CW, CH));
    if (undoStack.length > 25) undoStack.shift();
    redoStack.length = 0;
  }
  pushUndo();

  if (opts.imageDataUrl) {
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, CW, CH);
      const scale = Math.min(CW / img.width, CH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (CW - dw) / 2, (CH - dh) / 2, dw, dh);
      pushUndo();
    };
    img.src = opts.imageDataUrl;
  }

  function hexToRgba(hex) {
    const clean = hex.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
      255
    ];
  }

  function floodFill(sx, sy, fillHex) {
    const x0 = Math.floor(sx);
    const y0 = Math.floor(sy);
    if (x0 < 0 || y0 < 0 || x0 >= CW || y0 >= CH) return;
    const imgData = ctx.getImageData(0, 0, CW, CH);
    const data = imgData.data;
    const startIdx = (y0 * CW + x0) * 4;
    const target = [data[startIdx], data[startIdx + 1], data[startIdx + 2], data[startIdx + 3]];
    const repl = hexToRgba(fillHex);
    if (target.every((v, i) => v === repl[i])) return;

    const stack = [[x0, y0]];
    const match = (idx) =>
      Math.abs(data[idx] - target[0]) <= 24 &&
      Math.abs(data[idx + 1] - target[1]) <= 24 &&
      Math.abs(data[idx + 2] - target[2]) <= 24;

    const visited = new Uint8Array(CW * CH);
    while (stack.length) {
      const [x, y] = stack.pop();
      const flat = y * CW + x;
      if (x < 0 || y < 0 || x >= CW || y >= CH || visited[flat]) continue;
      const idx = flat * 4;
      if (!match(idx)) continue;
      visited[flat] = 1;
      data[idx] = repl[0];
      data[idx + 1] = repl[1];
      data[idx + 2] = repl[2];
      data[idx + 3] = 255;
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    ctx.putImageData(imgData, 0, 0);
  }

  function getPt(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CW,
      y: ((e.clientY - rect.top) / rect.height) * CH
    };
  }

  canvas.addEventListener('pointerdown', async (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const pt = getPt(e);
    if (tool === 'fill') {
      floodFill(pt.x, pt.y, color);
      pushUndo();
      return;
    }
    if (tool === 'text') {
      const txt = await os.prompt('Chèn chữ lên tranh', 'Nhập nội dung chữ:', '');
      if (!txt) return;
      ctx.fillStyle = color;
      ctx.font = `600 ${Math.max(18, size * 4)}px "Be Vietnam Pro", sans-serif`;
      ctx.fillText(txt, pt.x, pt.y);
      pushUndo();
      return;
    }

    canvas.setPointerCapture(e.pointerId);
    drawing = true;
    startPt = pt;
    snapshotBeforeShape = ctx.getImageData(0, 0, CW, CH);

    if (tool === 'pen' || tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
      ctx.lineWidth = tool === 'eraser' ? size * 2.5 : size;
      ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
      ctx.stroke();
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const pt = getPt(e);
    if (tool === 'pen' || tool === 'eraser') {
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (snapshotBeforeShape) {
      ctx.putImageData(snapshotBeforeShape, 0, 0);
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (tool === 'line') {
        ctx.moveTo(startPt.x, startPt.y);
        ctx.lineTo(pt.x, pt.y);
      } else if (tool === 'rect') {
        ctx.strokeRect(startPt.x, startPt.y, pt.x - startPt.x, pt.y - startPt.y);
      } else if (tool === 'circle') {
        const r = Math.hypot(pt.x - startPt.x, pt.y - startPt.y);
        ctx.arc(startPt.x, startPt.y, r, 0, Math.PI * 2);
      }
      ctx.stroke();
    }
  });

  function finishStroke() {
    if (!drawing) return;
    drawing = false;
    snapshotBeforeShape = null;
    pushUndo();
  }
  canvas.addEventListener('pointerup', finishStroke);
  canvas.addEventListener('pointercancel', finishStroke);

  const toolsDef = [
    { id: 'pen', label: 'Bút' },
    { id: 'eraser', label: 'Tẩy' },
    { id: 'line', label: 'Đoạn' },
    { id: 'rect', label: 'H.Chữ nhật' },
    { id: 'circle', label: 'H.Tròn' },
    { id: 'fill', label: 'Tô màu' },
    { id: 'text', label: 'Chữ' }
  ];
  const toolButtons = toolsDef.map((t) => {
    const b = h('button', {
      type: 'button',
      class: `btn btn-sm ${t.id === tool ? 'btn-primary' : 'btn-ghost'}`,
      onClick: () => {
        tool = t.id;
        toolButtons.forEach((btn, idx) => {
          btn.className = `btn btn-sm ${toolsDef[idx].id === tool ? 'btn-primary' : 'btn-ghost'}`;
        });
      }
    }, t.label);
    return b;
  });

  const swatches = ['#0f172a', '#ef4444', '#f59e0b', '#10b981', '#0ea5e9', '#6366f1', '#ec4899', '#ffffff'];
  const colorPicker = h('input', {
    type: 'color', value: color, class: 'paint-color-input', title: 'Chọn màu tùy ý',
    onInput: () => { color = colorPicker.value; }
  });
  const sizeSlider = h('input', {
    type: 'range', min: '1', max: '28', value: String(size), class: 'paint-size', 'aria-label': 'Độ dày nét vẽ',
    onInput: () => { size = Number(sizeSlider.value); }
  });

  const toolbar = h('div', { class: 'app-toolbar paint-toolbar' },
    ...toolButtons,
    h('div', { class: 'paint-colors' },
      ...swatches.map((sw) => h('button', {
        type: 'button', class: 'paint-swatch', style: { background: sw }, title: sw,
        onClick: () => { color = sw; colorPicker.value = sw; }
      })),
      colorPicker
    ),
    h('label', { class: 'paint-size-wrap' }, 'Nét', sizeSlider),
    h('button', {
      type: 'button', class: 'icon-btn', title: 'Hoàn tác',
      onClick: () => {
        if (undoStack.length <= 1) return;
        redoStack.push(undoStack.pop());
        ctx.putImageData(undoStack[undoStack.length - 1], 0, 0);
      }
    }, iconEl('undo', 15)),
    h('button', {
      type: 'button', class: 'icon-btn', title: 'Làm lại',
      onClick: () => {
        if (!redoStack.length) return;
        const img = redoStack.pop();
        undoStack.push(img);
        ctx.putImageData(img, 0, 0);
      }
    }, iconEl('redo', 15)),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, CW, CH); pushUndo(); }
    }, 'Xóa trắng'),
    h('button', {
      type: 'button', class: 'btn btn-primary btn-sm',
      onClick: async () => {
        const name = await os.prompt('Lưu tranh vào /Pictures', 'Nhập tên tệp ảnh:', `tranh_${Date.now().toString().slice(-4)}.png`);
        if (!name) return;
        const finalName = name.endsWith('.png') ? name : `${name}.png`;
        try {
          const dataUrl = canvas.toDataURL('image/png');
          os.vfs.writeFile(`/Pictures/${finalName}`, dataUrl, 'image/png');
          os.toast(`Đã lưu /Pictures/${finalName}`);
        } catch (err) { os.toast(err.message, 'error'); }
      }
    }, iconEl('save', 14), 'Lưu'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => {
        const dataUrl = canvas.toDataURL('image/png');
        os.setCustomWallpaper(dataUrl);
        os.toast('Đã đặt bức tranh làm hình nền máy tính!');
      }
    }, 'Đặt hình nền'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => {
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = 'novaos-paint.png';
        a.click();
      }
    }, iconEl('download', 14), 'PNG')
  );

  const stage = h('div', { class: 'paint-stage' }, canvas);
  const root = h('div', { class: 'app-paint' }, toolbar, stage);

  return os.wm.open({
    appId: 'paint',
    title: 'Paint Studio',
    icon: 'palette',
    width: 900,
    height: 600,
    content: root
  });
}

// ============================================================================
// 7. NOTES & CHECKLIST TASKS
// ============================================================================
export function openNotes(os) {
  const NOTES_FILE = '/Documents/notes.json';

  function loadNotes() {
    try {
      const parsed = JSON.parse(os.vfs.readFile(NOTES_FILE));
      if (Array.isArray(parsed)) return parsed;
    } catch { /* fallback */ }
    return [];
  }

  let notes = loadNotes();
  if (!notes.length) {
    notes = [{ id: `n-${Date.now()}`, title: 'Ghi chú đầu tiên', body: '', pinned: false, todos: [], updatedAt: Date.now() }];
  }
  let activeId = notes[0].id;
  let filterText = '';

  function persist() {
    try {
      os.vfs.writeFile(NOTES_FILE, JSON.stringify(notes, null, 2), 'application/json');
    } catch (err) { os.toast(err.message, 'error'); }
  }

  const searchInput = h('input', {
    type: 'search', class: 'input', placeholder: 'Tìm ghi chú...',
    onInput: () => { filterText = searchInput.value.trim().toLowerCase(); renderList(); }
  });
  const listEl = h('div', { class: 'notes-list' });
  const titleInput = h('input', {
    type: 'text', class: 'notes-title-input', placeholder: 'Tiêu đề ghi chú...',
    onInput: () => {
      const cur = currentNote();
      if (!cur) return;
      cur.title = titleInput.value;
      cur.updatedAt = Date.now();
      persist();
      renderList();
    }
  });
  const bodyArea = h('textarea', {
    class: 'notes-body-input', placeholder: 'Viết nội dung ghi chú tại đây...',
    onInput: () => {
      const cur = currentNote();
      if (!cur) return;
      cur.body = bodyArea.value;
      cur.updatedAt = Date.now();
      persist();
    }
  });
  const todosWrap = h('div', { class: 'notes-todos' });
  const newTodoInput = h('input', { type: 'text', class: 'input', placeholder: 'Thêm đầu việc mới rồi nhấn Enter...' });

  function currentNote() {
    return notes.find((n) => n.id === activeId) || notes[0];
  }

  function addTodo() {
    const cur = currentNote();
    const txt = newTodoInput.value.trim();
    if (!cur || !txt) return;
    if (!Array.isArray(cur.todos)) cur.todos = [];
    cur.todos.push({ text: txt, done: false });
    cur.updatedAt = Date.now();
    newTodoInput.value = '';
    persist();
    renderTodos();
  }
  newTodoInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') addTodo(); });

  function renderTodos() {
    todosWrap.innerHTML = '';
    const cur = currentNote();
    if (!cur) return;
    const list = cur.todos || [];
    for (let i = 0; i < list.length; i++) {
      const td = list[i];
      const cb = h('input', {
        type: 'checkbox',
        checked: td.done,
        onChange: () => { td.done = cb.checked; cur.updatedAt = Date.now(); persist(); renderTodos(); }
      });
      todosWrap.appendChild(h('div', { class: `todo-row ${td.done ? 'done' : ''}` },
        h('label', { class: 'todo-label' }, cb, h('span', null, td.text)),
        h('button', {
          type: 'button', class: 'icon-btn', 'aria-label': 'Xóa đầu việc',
          onClick: () => { list.splice(i, 1); cur.updatedAt = Date.now(); persist(); renderTodos(); }
        }, iconEl('x', 13))
      ));
    }
  }

  function renderEditor() {
    const cur = currentNote();
    if (!cur) return;
    titleInput.value = cur.title || '';
    bodyArea.value = cur.body || '';
    renderTodos();
  }

  function renderList() {
    listEl.innerHTML = '';
    const sorted = [...notes]
      .filter((n) => !filterText || (n.title + ' ' + n.body).toLowerCase().includes(filterText))
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.updatedAt || 0) - (a.updatedAt || 0));

    for (const n of sorted) {
      listEl.appendChild(h('button', {
        type: 'button',
        class: `note-item ${n.id === activeId ? 'active' : ''}`,
        onClick: () => { activeId = n.id; renderList(); renderEditor(); }
      },
        h('strong', null, n.title || 'Không tiêu đề'),
        h('small', null, formatDateTime(n.updatedAt || Date.now()))
      ));
    }
  }

  const sidebar = h('aside', { class: 'notes-sidebar' },
    h('div', { class: 'notes-side-top' },
      searchInput,
      h('button', {
        type: 'button', class: 'btn btn-primary btn-sm',
        onClick: () => {
          const item = { id: `n-${Date.now()}`, title: 'Ghi chú mới', body: '', pinned: false, todos: [], updatedAt: Date.now() };
          notes.unshift(item);
          activeId = item.id;
          persist();
          renderList();
          renderEditor();
          titleInput.focus();
        }
      }, iconEl('plus', 14), 'Mới')
    ),
    listEl
  );

  const editorPane = h('div', { class: 'notes-editor' },
    h('div', { class: 'notes-editor-head' },
      titleInput,
      h('button', {
        type: 'button', class: 'btn btn-danger btn-sm',
        onClick: async () => {
          if (notes.length <= 1) { os.toast('Cần giữ lại ít nhất 1 ghi chú'); return; }
          const ok = await os.confirm('Xóa ghi chú', 'Bạn muốn xóa ghi chú đang chọn?');
          if (!ok) return;
          notes = notes.filter((n) => n.id !== activeId);
          activeId = notes[0].id;
          persist();
          renderList();
          renderEditor();
        }
      }, iconEl('trash', 14))
    ),
    bodyArea,
    h('div', { class: 'notes-todo-section' },
      h('div', { class: 'notes-todo-title' }, 'Danh sách việc cần làm'),
      todosWrap,
      h('div', { class: 'notes-todo-add' },
        newTodoInput,
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: addTodo }, 'Thêm')
      )
    )
  );

  const root = h('div', { class: 'app-notes' }, sidebar, editorPane);
  renderList();
  renderEditor();

  return os.wm.open({
    appId: 'notes',
    title: 'Ghi chú & Việc cần làm',
    icon: 'note',
    width: 780,
    height: 520,
    singleton: true,
    content: root
  });
}

// ============================================================================
// 8. TASK MANAGER
// ============================================================================
export function openTaskManager(os) {
  const cpuHistory = new Array(40).fill(14);
  const ramHistory = new Array(40).fill(28);
  const chartCanvas = h('canvas', { class: 'tm-chart', width: 520, height: 110 });
  const chartCtx = chartCanvas.getContext('2d');
  const metricsRow = h('div', { class: 'tm-metrics' });
  const procTable = h('div', { class: 'tm-table' });

  function drawChart() {
    const w = chartCanvas.width;
    const ht = chartCanvas.height;
    chartCtx.clearRect(0, 0, w, ht);
    chartCtx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    chartCtx.lineWidth = 1;
    for (let y = 25; y < ht; y += 25) {
      chartCtx.beginPath(); chartCtx.moveTo(0, y); chartCtx.lineTo(w, y); chartCtx.stroke();
    }

    const plot = (arr, color) => {
      chartCtx.strokeStyle = color;
      chartCtx.lineWidth = 2;
      chartCtx.beginPath();
      arr.forEach((val, idx) => {
        const x = (idx / (arr.length - 1)) * w;
        const y = ht - (Math.min(100, Math.max(0, val)) / 100) * (ht - 12) - 6;
        if (idx === 0) chartCtx.moveTo(x, y);
        else chartCtx.lineTo(x, y);
      });
      chartCtx.stroke();
    };
    plot(ramHistory, '#38bdf8');
    plot(cpuHistory, '#f59e0b');
  }

  function render() {
    const wins = os.wm.getAll();
    const totalRam = wins.reduce((sum, w) => sum + w.memMb, 140);
    const cpuEst = Math.min(92, Math.max(6, Math.round(8 + wins.length * 6.5 + (Math.random() * 8 - 3))));
    const ramPct = Math.min(95, Math.round((totalRam / 2048) * 100));
    cpuHistory.push(cpuEst); cpuHistory.shift();
    ramHistory.push(ramPct); ramHistory.shift();
    drawChart();

    const st = os.vfs.getUsageStats();
    metricsRow.innerHTML = '';
    metricsRow.append(
      h('div', { class: 'tm-metric-card' }, h('small', null, 'CPU ảo'), h('strong', { style: { color: '#f59e0b' } }, `${cpuEst}%`)),
      h('div', { class: 'tm-metric-card' }, h('small', null, 'RAM ước tính'), h('strong', { style: { color: '#38bdf8' } }, `${totalRam} MB`)),
      h('div', { class: 'tm-metric-card' }, h('small', null, 'Tiến trình'), h('strong', null, `${wins.length} ứng dụng`)),
      h('div', { class: 'tm-metric-card' }, h('small', null, 'Ổ đĩa VFS'), h('strong', null, formatBytes(st.totalBytes)))
    );

    procTable.innerHTML = '';
    procTable.appendChild(h('div', { class: 'tm-row tm-head' },
      h('span', null, 'PID'), h('span', null, 'Ứng dụng'), h('span', null, 'RAM'), h('span', null, 'Hành động')
    ));
    for (const w of wins) {
      procTable.appendChild(h('div', { class: 'tm-row' },
        h('span', { class: 'mono' }, String(w.pid)),
        h('span', { class: 'tm-name' }, w.title),
        h('span', { class: 'mono' }, `${w.memMb} MB`),
        h('div', { class: 'tm-acts' },
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => os.wm.focus(w.pid) }, 'Mở'),
          h('button', {
            type: 'button', class: 'btn btn-danger btn-sm',
            onClick: () => { os.wm.close(w.pid); os.toast(`Đã đóng tiến trình PID ${w.pid}`); }
          }, 'Đóng')
        )
      ));
    }
  }

  const root = h('div', { class: 'app-taskmgr' },
    metricsRow,
    h('div', { class: 'tm-chart-wrap' },
      h('div', { class: 'tm-chart-legend' },
        h('span', { style: { color: '#f59e0b' } }, '● CPU ảo'),
        h('span', { style: { color: '#38bdf8' } }, '● RAM ảo')
      ),
      chartCanvas
    ),
    procTable
  );

  const timer = setInterval(render, 1200);
  const unsub = os.wm.subscribe(render);

  const win = os.wm.open({
    appId: 'taskmgr',
    title: 'Trình quản lý tác vụ',
    icon: 'activity',
    width: 680,
    height: 500,
    singleton: true,
    content: root,
    onClose: () => { clearInterval(timer); unsub(); }
  });

  render();
  return win;
}

// ============================================================================
// 9. IMAGE / MEDIA VIEWER
// ============================================================================
export function openViewer(os, opts = {}) {
  let currentPath = opts.path ? normalizePath(opts.path) : null;
  let zoom = 1;
  let angle = 0;

  // Fallback to first image in /Pictures if opened directly
  if (!currentPath) {
    const pics = os.vfs.ls('/Pictures').filter((f) => f.type === 'file' && isImageFile(f.name));
    if (pics.length) currentPath = pics[0].path;
  }

  const imgEl = h('img', { class: 'viewer-img', alt: 'Xem trước hình ảnh' });
  const stage = h('div', { class: 'viewer-stage' }, imgEl);
  const infoBar = h('div', { class: 'app-statusbar' });
  let win = null;

  function getSiblingImages() {
    if (!currentPath) return [];
    const { dir } = splitPath(currentPath);
    try {
      return os.vfs.ls(dir).filter((f) => f.type === 'file' && isImageFile(f.name));
    } catch { return []; }
  }

  function applyTransform() {
    imgEl.style.transform = `scale(${zoom}) rotate(${angle}deg)`;
  }

  function loadCurrent() {
    if (!currentPath || !os.vfs.exists(currentPath)) {
      stage.innerHTML = '';
      stage.appendChild(h('div', { class: 'empty-state' }, iconEl('image', 36), h('p', null, 'Chưa có hình ảnh nào trong /Pictures.')));
      infoBar.textContent = 'Không có ảnh';
      return;
    }
    const data = os.vfs.readFile(currentPath);
    stage.innerHTML = '';
    imgEl.src = data;
    imgEl.alt = splitPath(currentPath).name;
    stage.appendChild(imgEl);
    zoom = 1;
    angle = 0;
    applyTransform();
    infoBar.textContent = `${currentPath}  •  Thu phóng: ${Math.round(zoom * 100)}%`;
    if (win) os.wm.updateTitle(win.pid, `${splitPath(currentPath).name} — Xem ảnh`);
  }

  function stepImage(delta) {
    const list = getSiblingImages();
    if (list.length < 2) return;
    const idx = list.findIndex((i) => i.path === currentPath);
    const next = (idx + delta + list.length) % list.length;
    currentPath = list[next].path;
    loadCurrent();
  }

  const toolbar = h('div', { class: 'app-toolbar' },
    h('button', { type: 'button', class: 'icon-btn', title: 'Ảnh trước', onClick: () => stepImage(-1) }, iconEl('chevLeft', 16)),
    h('button', { type: 'button', class: 'icon-btn', title: 'Ảnh kế tiếp', onClick: () => stepImage(1) }, iconEl('chevRight', 16)),
    h('button', { type: 'button', class: 'icon-btn', title: 'Thu nhỏ', onClick: () => { zoom = Math.max(0.25, +(zoom - 0.2).toFixed(2)); applyTransform(); infoBar.textContent = `${currentPath}  •  Thu phóng: ${Math.round(zoom * 100)}%`; } }, iconEl('zoomOut', 16)),
    h('button', { type: 'button', class: 'icon-btn', title: 'Phóng to', onClick: () => { zoom = Math.min(3.5, +(zoom + 0.2).toFixed(2)); applyTransform(); infoBar.textContent = `${currentPath}  •  Thu phóng: ${Math.round(zoom * 100)}%`; } }, iconEl('zoomIn', 16)),
    h('button', { type: 'button', class: 'icon-btn', title: 'Xoay 90°', onClick: () => { angle = (angle + 90) % 360; applyTransform(); } }, iconEl('rotateCw', 16)),
    h('div', { class: 'toolbar-spacer' }),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => {
        if (!currentPath) return;
        os.setCustomWallpaper(os.vfs.readFile(currentPath));
        os.toast('Đã đặt ảnh này làm hình nền!');
      }
    }, 'Đặt làm hình nền'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => {
        if (!currentPath) return;
        const a = document.createElement('a');
        a.href = os.vfs.readFile(currentPath);
        a.download = splitPath(currentPath).name;
        a.click();
      }
    }, iconEl('download', 14), 'Tải về')
  );

  const root = h('div', { class: 'app-viewer' }, toolbar, stage, infoBar);
  win = os.wm.open({
    appId: 'viewer',
    title: 'Xem ảnh',
    icon: 'image',
    width: 780,
    height: 540,
    content: root
  });

  loadCurrent();
  return win;
}

// ============================================================================
// 10. SYSTEM SETTINGS
// ============================================================================
export function openSettings(os) {
  let activeTab = 'appearance';
  const tabsDef = [
    { id: 'appearance', label: 'Giao diện' },
    { id: 'system', label: 'Hệ thống' },
    { id: 'security', label: 'Bảo mật' },
    { id: 'storage', label: 'Lưu trữ & Sao lưu' }
  ];

  const navEl = h('nav', { class: 'settings-nav' });
  const contentEl = h('div', { class: 'settings-content' });

  const accents = [
    { id: 'amber', label: 'Hổ phách', color: '#f59e0b' },
    { id: 'sky', label: 'Xanh dương', color: '#0ea5e9' },
    { id: 'emerald', label: 'Ngọc lục bảo', color: '#10b981' },
    { id: 'rose', label: 'Đỏ hồng', color: '#f43f5e' },
    { id: 'violet', label: 'Tím lam', color: '#8b5cf6' }
  ];

  function renderNav() {
    navEl.innerHTML = '';
    for (const t of tabsDef) {
      navEl.appendChild(h('button', {
        type: 'button',
        class: `settings-nav-btn ${activeTab === t.id ? 'active' : ''}`,
        onClick: () => { activeTab = t.id; renderNav(); renderBody(); }
      }, t.label));
    }
  }

  function renderBody() {
    const cfg = os.getSettings();
    contentEl.innerHTML = '';

    if (activeTab === 'appearance') {
      const picFiles = os.vfs.ls('/Pictures').filter((f) => f.type === 'file' && isImageFile(f.name));
      contentEl.append(
        h('h3', { class: 'settings-heading' }, 'Chế độ hiển thị'),
        h('div', { class: 'settings-row' },
          h('button', {
            type: 'button', class: `btn ${cfg.theme === 'dark' ? 'btn-primary' : 'btn-ghost'}`,
            onClick: () => { os.updateSettings({ theme: 'dark' }); renderBody(); }
          }, iconEl('moon', 15), 'Chế độ tối'),
          h('button', {
            type: 'button', class: `btn ${cfg.theme === 'light' ? 'btn-primary' : 'btn-ghost'}`,
            onClick: () => { os.updateSettings({ theme: 'light' }); renderBody(); }
          }, iconEl('sun', 15), 'Chế độ sáng')
        ),
        h('h3', { class: 'settings-heading' }, 'Màu nhấn hệ thống'),
        h('div', { class: 'accent-grid' },
          ...accents.map((a) => h('button', {
            type: 'button',
            class: `accent-chip ${cfg.accent === a.id ? 'active' : ''}`,
            onClick: () => { os.updateSettings({ accent: a.id }); renderBody(); }
          }, h('span', { class: 'accent-dot', style: { background: a.color } }), a.label))
        ),
        h('h3', { class: 'settings-heading' }, 'Hình nền màn hình chính'),
        h('div', { class: 'wp-grid' },
          ...WALLPAPERS.map((wp) => h('button', {
            type: 'button',
            class: `wp-card ${!cfg.customWallpaper && cfg.wallpaper === wp.id ? 'active' : ''}`,
            onClick: () => { os.updateSettings({ wallpaper: wp.id, customWallpaper: '' }); renderBody(); }
          },
            h('span', { class: 'wp-thumb', style: { background: wp.preview } }),
            h('span', { class: 'wp-name' }, wp.label)
          ))
        ),
        picFiles.length ? h('div', { class: 'settings-subblock' },
          h('h4', null, 'Hoặc chọn ảnh từ /Pictures'),
          h('div', { class: 'settings-row' },
            ...picFiles.map((f) => h('button', {
              type: 'button', class: 'btn btn-ghost btn-sm',
              onClick: () => { os.setCustomWallpaper(os.vfs.readFile(f.path)); os.toast(`Đã áp dụng ${f.name}`); renderBody(); }
            }, f.name))
          )
        ) : null
      );
    } else if (activeTab === 'system') {
      const userIn = h('input', { type: 'text', class: 'input', value: cfg.username || 'Người dùng', maxlength: '40' });
      const hostIn = h('input', { type: 'text', class: 'input', value: cfg.hostname || 'novaos-pc', maxlength: '32' });
      const autoMaxCb = h('input', {
        type: 'checkbox', checked: cfg.autoMaxMobile !== false,
        onChange: () => os.updateSettings({ autoMaxMobile: autoMaxCb.checked })
      });
      const soundCb = h('input', {
        type: 'checkbox', checked: cfg.soundEnabled !== false,
        onChange: () => os.updateSettings({ soundEnabled: soundCb.checked })
      });

      contentEl.append(
        h('h3', { class: 'settings-heading' }, 'Thông tin máy tính ảo'),
        h('label', { class: 'settings-field' }, h('span', null, 'Tên người dùng'), userIn),
        h('label', { class: 'settings-field' }, h('span', null, 'Tên máy (Hostname)'), hostIn),
        h('div', { class: 'settings-row' },
          h('button', {
            type: 'button', class: 'btn btn-primary',
            onClick: () => {
              const u = userIn.value.trim() || 'Người dùng';
              const hn = hostIn.value.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'novaos-pc';
              os.updateSettings({ username: u, hostname: hn });
              os.toast('Đã lưu thông tin hệ thống');
            }
          }, 'Lưu thay đổi'),
          h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => os.toggleFullscreen() }, iconEl('maximize', 15), 'Bật / Tắt toàn màn hình')
        ),
        h('h3', { class: 'settings-heading' }, 'Hành vi cửa sổ & Âm thanh'),
        h('label', { class: 'settings-toggle' }, autoMaxCb, h('span', null, 'Tự phóng to cửa sổ trên màn hình điện thoại nhỏ')),
        h('label', { class: 'settings-toggle' }, soundCb, h('span', null, 'Bật âm thanh phản hồi hệ thống'))
      );
    } else if (activeTab === 'security') {
      const pinIn = h('input', { type: 'password', inputmode: 'numeric', maxlength: '12', class: 'input', placeholder: 'Nhập mã PIN mới (4–12 ký tự)...' });
      contentEl.append(
        h('h3', { class: 'settings-heading' }, 'Màn hình khóa & Mã PIN'),
        h('p', { class: 'settings-desc' }, cfg.pinHash
          ? 'Đã bật mã PIN mở khóa (được lưu dạng băm SHA-256 cục bộ trên thiết bị).'
          : 'Hiện chưa đặt mã PIN. Bạn có thể đặt PIN tùy chọn cho màn hình khóa.'),
        h('label', { class: 'settings-field' }, h('span', null, 'Đặt hoặc đổi mã PIN'), pinIn),
        h('div', { class: 'settings-row' },
          h('button', {
            type: 'button', class: 'btn btn-primary',
            onClick: async () => {
              const val = pinIn.value.trim();
              if (val.length < 4) { os.toast('Mã PIN cần ít nhất 4 ký tự', 'error'); return; }
              const hash = await sha256Hex(val);
              os.updateSettings({ pinHash: hash });
              pinIn.value = '';
              os.toast('Đã thiết lập mã PIN bảo vệ');
              renderBody();
            }
          }, 'Lưu mã PIN'),
          cfg.pinHash ? h('button', {
            type: 'button', class: 'btn btn-ghost',
            onClick: () => { os.updateSettings({ pinHash: '' }); os.toast('Đã gỡ bỏ mã PIN'); renderBody(); }
          }, 'Gỡ mã PIN') : null,
          h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => os.lockScreen() }, iconEl('lock', 15), 'Khóa màn hình ngay')
        )
      );
    } else if (activeTab === 'storage') {
      const st = os.vfs.getUsageStats();
      const pct = Math.min(100, Math.round((st.totalBytes / st.quotaBytes) * 100));
      const importInput = h('input', {
        type: 'file', accept: '.json,application/json', class: 'hidden',
        onChange: async () => {
          const f = importInput.files?.[0];
          if (!f) return;
          try {
            const text = await f.text();
            os.vfs.importJSON(text);
            os.toast('Đã khôi phục toàn bộ dữ liệu từ bản sao lưu!');
            renderBody();
          } catch (err) { os.toast(err.message, 'error'); }
          importInput.value = '';
        }
      });

      contentEl.append(
        h('h3', { class: 'settings-heading' }, 'Dung lượng lưu trữ cục bộ'),
        h('div', { class: 'storage-card' },
          h('div', { class: 'storage-top' },
            h('strong', null, `${formatBytes(st.totalBytes)} / ${formatBytes(st.quotaBytes)} (${pct}%)`),
            h('span', null, `${st.files} tệp • ${st.dirs} thư mục`)
          ),
          h('div', { class: 'progress-track' }, h('div', { class: 'progress-fill', style: { width: `${pct}%` } }))
        ),
        h('h3', { class: 'settings-heading' }, 'Sao lưu & Khôi phục máy tính ảo'),
        h('div', { class: 'settings-row' },
          h('button', {
            type: 'button', class: 'btn btn-primary',
            onClick: () => {
              const blob = new Blob([os.vfs.exportJSON()], { type: 'application/json' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `novaos-backup-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 3000);
              os.toast('Đã xuất tệp sao lưu NovaOS (.json)');
            }
          }, iconEl('download', 15), 'Xuất bản sao lưu'),
          h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => importInput.click() }, iconEl('upload', 15), 'Nhập bản sao lưu'),
          importInput
        ),
        h('h3', { class: 'settings-heading' }, 'Khôi phục gốc'),
        h('button', {
          type: 'button', class: 'btn btn-danger',
          onClick: async () => {
            const ok = await os.confirm('Khôi phục cài đặt gốc', 'Toàn bộ tệp và cài đặt tùy chỉnh trên máy tính ảo sẽ quay về mặc định ban đầu. Tiếp tục?');
            if (!ok) return;
            os.factoryReset();
            renderBody();
          }
        }, iconEl('refresh', 15), 'Đặt lại máy tính ảo về mặc định')
      );
    }
  }

  const root = h('div', { class: 'app-settings' }, navEl, contentEl);
  renderNav();
  renderBody();

  return os.wm.open({
    appId: 'settings',
    title: 'Cài đặt hệ thống',
    icon: 'settings',
    width: 780,
    height: 540,
    singleton: true,
    content: root
  });
}
