// Utility & System Apps: Calculator, Paint Studio, Notes & Tasks, Task Manager, Image Viewer, Settings

import {
  h, iconEl, evalMath, formatBytes, formatDateTime, isImageFile, sha256Hex, WALLPAPERS
} from './utils.js';
import { normalizePath, splitPath } from './vfs.js';
import { SMOOTH_PRESETS, OPENAI_COLORS, DEFAULT_ISLANDS } from './smooth-core.js';

export { WALLPAPERS };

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
    const tel = os.smooth?.telemetry;
    const cpuEst = tel ? tel.cpu : Math.min(92, Math.max(6, Math.round(8 + wins.length * 6.5)));
    const ramPct = tel ? tel.ramPct : Math.min(95, Math.round((wins.reduce((s, w) => s + w.memMb, 140) / 2048) * 100));
    const gpuPct = tel ? tel.gpu : 9;
    const gpuTemp = tel ? tel.gpuTemp : 42;
    const ramGb = tel ? `${tel.ramGb} GB` : `${wins.reduce((s, w) => s + w.memMb, 140)} MB`;
    cpuHistory.push(cpuEst); cpuHistory.shift();
    ramHistory.push(ramPct); ramHistory.shift();
    drawChart();

    const st = os.vfs.getUsageStats();
    metricsRow.innerHTML = '';
    metricsRow.append(
      h('div', { class: 'tm-metric-card' }, h('small', null, 'CPU tổng'), h('strong', { style: { color: '#f59e0b' } }, `${cpuEst}%`)),
      h('div', { class: 'tm-metric-card' }, h('small', null, 'RAM (16 GB)'), h('strong', { style: { color: '#38bdf8' } }, `${ramPct}% • ${ramGb}`)),
      h('div', { class: 'tm-metric-card' }, h('small', null, 'GPU • Nhiệt độ'), h('strong', { style: { color: '#10b981' } }, `${gpuPct}% • ${gpuTemp}°C`)),
      h('div', { class: 'tm-metric-card' }, h('small', null, 'Ổ đĩa VFS'), h('strong', null, formatBytes(st.totalBytes)))
    );

    const perApp = tel?.perApp?.length
      ? tel.perApp
      : [{ pid: 0, name: 'Smooth Pro Shell', cpu: 0.5, memMb: 26, system: true }, ...wins.map((w) => ({ pid: w.pid, name: w.title, cpu: 2.2, memMb: w.memMb, system: false }))];

    procTable.innerHTML = '';
    procTable.appendChild(h('div', { class: 'tm-row tm-head tm-row-5' },
      h('span', null, 'PID'), h('span', null, 'Ứng dụng'), h('span', null, 'CPU'), h('span', null, 'RAM'), h('span', null, 'Hành động')
    ));
    for (const p of perApp) {
      procTable.appendChild(h('div', { class: 'tm-row tm-row-5' },
        h('span', { class: 'mono' }, p.system ? 'SYS' : String(p.pid)),
        h('span', { class: 'tm-name' }, p.name),
        h('span', { class: 'mono', style: { color: p.cpu > 10 ? '#f59e0b' : 'var(--text)' } }, `${p.cpu}%`),
        h('span', { class: 'mono' }, `${p.memMb} MB`),
        p.system
          ? h('span', { class: 'sp-sys-tag' }, 'Nhân OS')
          : h('div', { class: 'tm-acts' },
            h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => os.wm.focus(p.pid) }, 'Mở'),
            h('button', {
              type: 'button', class: 'btn btn-danger btn-sm',
              onClick: () => { os.wm.close(p.pid); os.toast(`Đã đóng tiến trình PID ${p.pid}`); }
            }, 'Đóng')
          )
      ));
    }
  }

  const root = h('div', { class: 'app-taskmgr' },
    metricsRow,
    h('div', { class: 'tm-chart-wrap' },
      h('div', { class: 'tm-chart-legend' },
        h('span', { style: { color: '#f59e0b' } }, '● CPU (%)'),
        h('span', { style: { color: '#38bdf8' } }, '● RAM (%)'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm', style: { marginLeft: 'auto' },
          onClick: () => os.smooth?.togglePanel('smooth-ai-panel')
        }, iconEl('bot', 13), 'Xem Hạn mức AI')
      ),
      chartCanvas
    ),
    procTable
  );

  const timer = setInterval(render, 1200);
  const unsub = os.wm.subscribe(render);

  const win = os.wm.open({
    appId: 'taskmgr',
    title: 'Giám sát hoạt động (CPU / RAM / GPU)',
    icon: 'activity',
    width: 720,
    height: 520,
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
export function openSettings(os, opts = {}) {
  const tabsDef = [
    { id: 'appearance', label: 'Giao diện & Kính' },
    { id: 'taskbar', label: 'Taskbar & Ô Home' },
    { id: 'ai', label: 'Hạn mức AI' },
    { id: 'system', label: 'Hệ thống' },
    { id: 'security', label: 'Bảo mật' },
    { id: 'storage', label: 'Lưu trữ & Sao lưu' },
    { id: 'diagnostics', label: 'Chẩn đoán' }
  ];
  let activeTab = tabsDef.some((t) => t.id === opts?.tab) ? opts.tab : 'appearance';
  let previewRevertTimer = null;
  let previewBackup = null;
  let previewSecLeft = 0;

  const navEl = h('nav', { class: 'settings-nav' });
  const contentEl = h('div', { class: 'settings-content' });

  const accents = [
    { id: 'violet', label: 'Tím lam', color: '#8b5cf6' },
    { id: 'sky', label: 'Xanh dương', color: '#0ea5e9' },
    { id: 'amber', label: 'Hổ phách', color: '#f59e0b' },
    { id: 'emerald', label: 'Ngọc lục bảo', color: '#10b981' },
    { id: 'rose', label: 'Đỏ hồng', color: '#f43f5e' }
  ];

  function cancelPresetPreview(revert = true) {
    if (previewRevertTimer) { clearInterval(previewRevertTimer); previewRevertTimer = null; }
    if (revert && previewBackup) {
      os.updateSettings(previewBackup);
      os.toast('Đã hoàn tác về giao diện trước đó.');
    }
    previewBackup = null;
    previewSecLeft = 0;
  }

  function tryPreset15s(preset) {
    if (!previewBackup) previewBackup = { ...os.getSettings() };
    if (previewRevertTimer) clearInterval(previewRevertTimer);
    os.updateSettings(preset.patch);
    previewSecLeft = 15;
    os.toast(`Đang dùng thử "${preset.name}" — giữ thay đổi trong 15 giây!`);
    renderBody();
    previewRevertTimer = setInterval(() => {
      previewSecLeft -= 1;
      const lbl = contentEl.querySelector('#sp-preview-countdown');
      if (lbl) lbl.textContent = `${previewSecLeft}s`;
      if (previewSecLeft <= 0) {
        cancelPresetPreview(true);
        renderBody();
      }
    }, 1000);
  }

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

    if (previewBackup) {
      contentEl.appendChild(h('div', { class: 'sp-try-banner' },
        h('span', null, 'Đang xem trước preset (tự hoàn tác sau ', h('strong', { id: 'sp-preview-countdown', class: 'mono' }, `${previewSecLeft}s`), ')'),
        h('div', { class: 'sp-pop-acts' },
          h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { cancelPresetPreview(false); os.toast('Đã lưu preset mới!'); renderBody(); } }, 'Giữ thay đổi'),
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { cancelPresetPreview(true); renderBody(); } }, 'Hoàn tác')
        )
      ));
    }

    if (activeTab === 'appearance') {
      const picFiles = os.vfs.ls('/Pictures').filter((f) => f.type === 'file' && isImageFile(f.name));
      const widgetCb = h('input', {
        type: 'checkbox', checked: cfg.showWidgets !== false,
        onChange: () => os.updateSettings({ showWidgets: widgetCb.checked })
      });
      const autoAccCb = h('input', {
        type: 'checkbox', checked: Boolean(cfg.autoAccent),
        onChange: () => { os.updateSettings({ autoAccent: autoAccCb.checked }); renderBody(); }
      });
      const nlCb = h('input', {
        type: 'checkbox', checked: Boolean(cfg.nightLight),
        onChange: () => { os.updateSettings({ nightLight: nlCb.checked }); renderBody(); }
      });

      contentEl.append(
        h('h3', { class: 'settings-heading' }, 'Phong cách hệ điều hành'),
        h('div', { class: 'settings-row' },
          h('button', {
            type: 'button', class: `btn ${cfg.layout === 'smoothpro' ? 'btn-primary' : 'btn-ghost'}`,
            onClick: () => { os.updateSettings({ layout: 'smoothpro' }); renderBody(); }
          }, iconEl('sparkles', 15), 'Smooth Pro (Đảo kính nổi)'),
          h('button', {
            type: 'button', class: `btn ${cfg.layout === 'macos' ? 'btn-primary' : 'btn-ghost'}`,
            onClick: () => { os.updateSettings({ layout: 'macos' }); renderBody(); }
          }, iconEl('os', 15), 'macOS Dock + Menu'),
          h('button', {
            type: 'button', class: `btn ${cfg.layout === 'win11' ? 'btn-primary' : 'btn-ghost'}`,
            onClick: () => { os.updateSettings({ layout: 'win11' }); renderBody(); }
          }, iconEl('layout', 15), 'Windows 11 Glass')
        ),
        h('h3', { class: 'settings-heading' }, 'Preset bố cục (Thử nhanh 15 giây)'),
        h('div', { class: 'sp-preset-grid' },
          ...SMOOTH_PRESETS.map((p) => h('div', { class: 'sp-preset-card' },
            h('strong', null, p.name),
            h('small', null, p.desc),
            h('div', { class: 'sp-pop-acts' },
              h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => tryPreset15s(p) }, 'Thử 15s'),
              h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { cancelPresetPreview(false); os.updateSettings(p.patch); os.toast(`Đã áp dụng "${p.name}"`); renderBody(); } }, 'Áp dụng')
            )
          ))
        ),
        h('h3', { class: 'settings-heading' }, 'Nền kính, Độ đục & Hiệu ứng chuyển động'),
        h('label', { class: 'qs-slider-row' },
          h('span', { class: 'sp-set-sl-lbl' }, 'Độ đục kính'),
          h('input', { type: 'range', min: '20', max: '96', value: String(cfg.glassOpacity ?? 60), onInput: (e) => { os.updateSettings({ glassOpacity: Number(e.target.value) }); e.target.nextSibling.textContent = `${e.target.value}%`; } }),
          h('span', { class: 'qs-slider-val mono' }, `${cfg.glassOpacity ?? 60}%`)
        ),
        h('label', { class: 'qs-slider-row' },
          h('span', { class: 'sp-set-sl-lbl' }, 'Độ nhòe Blur'),
          h('input', { type: 'range', min: '0', max: '40', value: String(cfg.glassBlur ?? 26), onInput: (e) => { os.updateSettings({ glassBlur: Number(e.target.value) }); e.target.nextSibling.textContent = `${e.target.value}px`; } }),
          h('span', { class: 'qs-slider-val mono' }, `${cfg.glassBlur ?? 26}px`)
        ),
        h('label', { class: 'qs-slider-row' },
          h('span', { class: 'sp-set-sl-lbl' }, 'Bo góc đảo'),
          h('input', { type: 'range', min: '8', max: '28', value: String(cfg.barRadius ?? 20), onInput: (e) => { os.updateSettings({ barRadius: Number(e.target.value) }); e.target.nextSibling.textContent = `${e.target.value}px`; } }),
          h('span', { class: 'qs-slider-val mono' }, `${cfg.barRadius ?? 20}px`)
        ),
        h('div', { class: 'settings-row', style: { marginTop: '8px' } },
          ...[['spring', 'Nảy lò xo mượt'], ['calm', 'Êm dịu (không nảy)'], ['reduced', 'Giảm chuyển động']].map(([id, lbl]) =>
            h('button', {
              type: 'button', class: `btn btn-sm ${(cfg.motionStyle || 'spring') === id ? 'btn-primary' : 'btn-ghost'}`,
              onClick: () => { os.updateSettings({ motionStyle: id }); renderBody(); }
            }, lbl)
          )
        ),
        h('label', { class: 'settings-toggle' }, widgetCb, h('span', null, 'Hiển thị Desktop Widgets (Đồng hồ, Thời tiết, Skill ghim, Ghi chú)')),
        h('label', { class: 'settings-toggle' }, nlCb, h('span', null, 'Bật Ánh sáng đêm (Night Light lọc ánh sáng xanh)')),
        h('h3', { class: 'settings-heading' }, 'Chế độ Sáng / Tối & Màu nhấn'),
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
        h('label', { class: 'settings-toggle' }, autoAccCb, h('span', null, 'Tự động chọn màu nhấn theo hình nền')),
        h('div', { class: 'accent-grid' },
          ...accents.map((a) => h('button', {
            type: 'button',
            class: `accent-chip ${!cfg.autoAccent && cfg.accent === a.id ? 'active' : ''}`,
            onClick: () => { os.updateSettings({ accent: a.id, autoAccent: false }); renderBody(); }
          }, h('span', { class: 'accent-dot', style: { background: a.color } }), a.label))
        ),
        h('h3', { class: 'settings-heading' }, 'Hình nền màn hình chính'),
        h('div', { class: 'wp-grid' },
          ...WALLPAPERS.map((wp) => h('button', {
            type: 'button',
            class: `wp-card ${!cfg.customWallpaper && cfg.wallpaper === wp.id ? 'active' : ''}`,
            onClick: () => { os.updateSettings({ wallpaper: wp.id, customWallpaper: '' }); renderBody(); }
          },
            h('span', { class: 'wp-thumb', style: { backgroundImage: wp.bg, backgroundSize: 'cover', backgroundPosition: 'center' } }),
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
    } else if (activeTab === 'taskbar') {
      const islands = Array.isArray(cfg.islands) && cfg.islands.length
        ? cfg.islands.map((x) => ({ ...x }))
        : DEFAULT_ISLANDS.map((x) => ({ ...x }));

      const moveIsland = (idx, dir) => {
        const next = idx + dir;
        if (next < 0 || next >= islands.length) return;
        const [moved] = islands.splice(idx, 1);
        islands.splice(next, 0, moved);
        os.updateSettings({ islands });
        renderBody();
      };
      const toggleIsland = (idx) => {
        islands[idx].visible = !islands[idx].visible;
        os.updateSettings({ islands });
        renderBody();
      };

      const nameBarCb = h('input', { type: 'checkbox', checked: cfg.showNameOnBar !== false, onChange: () => os.updateSettings({ showNameOnBar: nameBarCb.checked }) });
      const nameHomeCb = h('input', { type: 'checkbox', checked: cfg.showNameInHome !== false, onChange: () => os.updateSettings({ showNameInHome: nameHomeCb.checked }) });
      const gpuCb = h('input', { type: 'checkbox', checked: cfg.showGpuWidget !== false, onChange: () => os.updateSettings({ showGpuWidget: gpuCb.checked }) });
      const midCb = h('input', { type: 'checkbox', checked: Boolean(cfg.middleClickClose), onChange: () => os.updateSettings({ middleClickClose: midCb.checked }) });

      contentEl.append(
        h('h3', { class: 'settings-heading' }, 'Vị trí & Căn lề Thanh Đảo kính Smooth Pro'),
        h('div', { class: 'settings-row' },
          h('button', { type: 'button', class: `btn btn-sm ${(cfg.barPosition || 'bottom') === 'bottom' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => { os.updateSettings({ barPosition: 'bottom' }); renderBody(); } }, 'Cạnh dưới'),
          h('button', { type: 'button', class: `btn btn-sm ${cfg.barPosition === 'top' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => { os.updateSettings({ barPosition: 'top' }); renderBody(); } }, 'Cạnh trên'),
          h('button', { type: 'button', class: `btn btn-sm ${(cfg.barAlign || 'center') === 'center' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => { os.updateSettings({ barAlign: 'center' }); renderBody(); } }, 'Căn giữa cả hàng'),
          h('button', { type: 'button', class: `btn btn-sm ${cfg.barAlign === 'left' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => { os.updateSettings({ barAlign: 'left' }); renderBody(); } }, 'Căn trái')
        ),
        h('h3', { class: 'settings-heading' }, 'Chế độ Ô Home & Lời chào'),
        h('div', { class: 'settings-row' },
          ...[['greeting', 'Lời chào'], ['icon', 'Chỉ icon'], ['hideEmpty', 'Ẩn khi trống'], ['hidden', 'Ẩn hoàn toàn']].map(([id, lbl]) =>
            h('button', {
              type: 'button', class: `btn btn-sm ${(cfg.homePillMode || 'greeting') === id ? 'btn-primary' : 'btn-ghost'}`,
              onClick: () => { os.updateSettings({ homePillMode: id }); renderBody(); }
            }, lbl)
          )
        ),
        h('label', { class: 'settings-toggle' }, nameBarCb, h('span', null, 'Hiện tên người dùng trên Taskbar / Ô Home')),
        h('label', { class: 'settings-toggle' }, nameHomeCb, h('span', null, 'Hiện tên người dùng trong tiêu đề Bảng Home')),
        h('label', { class: 'settings-toggle' }, gpuCb, h('span', null, 'Hiển thị chỉ số GPU trên Cụm tài nguyên (Smooth Pro 1.2)')),
        h('label', { class: 'settings-toggle' }, midCb, h('span', null, 'Nhấp chuột giữa vào app trên thanh để đóng mọi cửa sổ của app đó')),
        h('h3', { class: 'settings-heading' }, 'Sắp xếp & Ẩn/Hiện từng Đảo kính trên thanh'),
        h('div', { class: 'sp-island-list' },
          ...islands.map((isl, idx) => h('div', { class: 'sp-island-row' },
            h('label', { class: 'sp-island-chk' },
              h('input', { type: 'checkbox', checked: isl.visible !== false, onChange: () => toggleIsland(idx) }),
              h('span', null, isl.label)
            ),
            h('div', { class: 'sp-pop-acts' },
              h('button', { type: 'button', class: 'icon-btn', disabled: idx === 0, title: 'Chuyển sang trái', onClick: () => moveIsland(idx, -1) }, iconEl('chevLeft', 14)),
              h('button', { type: 'button', class: 'icon-btn', disabled: idx === islands.length - 1, title: 'Chuyển sang phải', onClick: () => moveIsland(idx, 1) }, iconEl('chevRight', 14))
            )
          ))
        )
      );
    } else if (activeTab === 'ai') {
      const sources = os.smooth?.ai?.getAll() || [];
      contentEl.append(
        h('h3', { class: 'settings-heading' }, 'Kiểu bảng Hạn mức AI'),
        h('div', { class: 'settings-row' },
          ...[['bars', 'Thanh ngang'], ['rings', 'Vòng tròn'], ['tiles', 'Thẻ'], ['compact', 'Thu gọn']].map(([id, lbl]) =>
            h('button', {
              type: 'button', class: `btn btn-sm ${(cfg.aiPanelLayout || 'bars') === id ? 'btn-primary' : 'btn-ghost'}`,
              onClick: () => { os.updateSettings({ aiPanelLayout: id }); renderBody(); }
            }, lbl)
          )
        ),
        h('h3', { class: 'settings-heading' }, 'Kiểu hiển thị trên Taskbar'),
        h('div', { class: 'settings-row' },
          ...[['rings', 'Vòng tròn'], ['logos', 'Chỉ Logo'], ['logo_pct', 'Logo + %'], ['name_pct', 'Tên + %']].map(([id, lbl]) =>
            h('button', {
              type: 'button', class: `btn btn-sm ${(cfg.aiBarStyle || 'rings') === id ? 'btn-primary' : 'btn-ghost'}`,
              onClick: () => { os.updateSettings({ aiBarStyle: id }); renderBody(); }
            }, lbl)
          )
        ),
        h('h3', { class: 'settings-heading' }, 'Antigravity trên Taskbar & Hình dáng Logo'),
        h('div', { class: 'settings-row' },
          ...[['auto', 'Tự động (sát hạn nhất)'], ['gemini', 'Gemini'], ['claude_gpt', 'Claude & GPT']].map(([id, lbl]) =>
            h('button', {
              type: 'button', class: `btn btn-sm ${(cfg.aiAgyGroup || 'auto') === id ? 'btn-primary' : 'btn-ghost'}`,
              onClick: () => { os.updateSettings({ aiAgyGroup: id }); renderBody(); }
            }, lbl)
          ),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => { os.updateSettings({ aiLogoShape: cfg.aiLogoShape === 'square' ? 'circle' : 'square' }); renderBody(); }
          }, `Logo: ${cfg.aiLogoShape === 'square' ? 'Vuông' : 'Tròn'}`)
        ),
        h('h3', { class: 'settings-heading' }, '7 Màu sắc OpenAI / Codex'),
        h('div', { class: 'accent-grid' },
          ...OPENAI_COLORS.map((c) => h('button', {
            type: 'button',
            class: `accent-chip ${(cfg.aiOpenAIColor || 'emerald') === c.id ? 'active' : ''}`,
            onClick: () => { os.updateSettings({ aiOpenAIColor: c.id }); renderBody(); }
          }, h('span', { class: 'accent-dot', style: { background: c.hex } }), c.label))
        ),
        h('h3', { class: 'settings-heading' }, 'Nguồn dữ liệu đang theo dõi'),
        ...sources.map((src) => {
          const cb = h('input', {
            type: 'checkbox', checked: src.enabled !== false,
            onChange: () => { os.smooth.ai.toggleSource(src.id, cb.checked); renderBody(); }
          });
          return h('label', { class: 'settings-toggle' }, cb, h('span', null, `${src.name} — ${src.subtitle || `${src.windows.length} khung hạn mức`}`));
        }),
        h('div', { class: 'settings-row', style: { marginTop: '10px' } },
          h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => os.smooth?.togglePanel('smooth-ai-panel') }, iconEl('bot', 14), 'Mở Bảng Hạn mức AI & Thêm nguồn JSON')
        )
      );
    } else if (activeTab === 'system') {
      const userIn = h('input', { type: 'text', class: 'input', value: cfg.username || 'Người dùng', maxlength: '40' });
      const hostIn = h('input', { type: 'text', class: 'input', value: cfg.hostname || 'macbook-nova', maxlength: '32' });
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
              const hn = hostIn.value.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'macbook-nova';
              os.updateSettings({ username: u, hostname: hn });
              os.toast('Đã lưu thông tin hệ thống');
            }
          }, 'Lưu thay đổi'),
          h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => os.toggleFullscreen() }, iconEl('maximize', 15), 'Bật / Tắt toàn màn hình')
        ),
        h('h3', { class: 'settings-heading' }, 'Hành vi cửa sổ & Âm thanh'),
        h('label', { class: 'settings-toggle' }, autoMaxCb, h('span', null, 'Tự phóng to cửa sổ trên màn hình điện thoại nhỏ')),
        h('label', { class: 'settings-toggle' }, soundCb, h('span', null, 'Bật âm thanh phản hồi hệ thống')),
        h('h3', { class: 'settings-heading' }, 'Phím tắt Smooth Pro'),
        h('div', { class: 'sp-shortcuts-box mono' },
          'Ctrl+K: Spotlight thông minh (timer, yt, gh, clip, ai)\nAlt+H: Bảng Home tiếng Việt\nAlt+V / Ctrl+Shift+V: Lịch sử Clipboard & Mã QR\nAlt+I: Bảng Hạn mức AI\nAlt+A: Cài đặt nhanh tiếng Việt\nAlt+S: Kích hoạt nhanh 40 Skill\nAlt+X: Công cụ hệ thống (Win+X)\nAlt+Tab: Chuyển cửa sổ (lọc, bấm 1–9, Del đóng)'
        )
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
        ),
        h('h3', { class: 'settings-heading' }, 'Quyền riêng tư cục bộ'),
        h('p', { class: 'settings-desc' }, 'Mọi dữ liệu (Clipboard, Việc cần làm, Lịch, Ghi chú, Tệp VFS, Hạn mức AI) được lưu 100% cục bộ trên trình duyệt của bạn, không yêu cầu tài khoản, không theo dõi.'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: () => { os.smooth?.clipboard.clearUnpinned(); os.toast('Đã xóa các mục Clipboard chưa ghim'); }
        }, iconEl('trash', 14), 'Xóa lịch sử Clipboard chưa ghim')
      );
    } else if (activeTab === 'storage') {
      const st = os.vfs.getUsageStats();
      const pct = Math.min(100, Math.round((st.totalBytes / st.quotaBytes) * 100));
      const restoreCb = h('input', {
        type: 'checkbox', checked: cfg.restoreSession !== false,
        onChange: () => os.updateSettings({ restoreSession: restoreCb.checked })
      });
      const diCb = h('input', {
        type: 'checkbox', checked: cfg.showDynamicIsland !== false,
        onChange: () => os.updateSettings({ showDynamicIsland: diCb.checked })
      });
      const importInput = h('input', {
        type: 'file', accept: '.json,.novabak,application/json', class: 'hidden',
        onChange: async () => {
          const f = importInput.files?.[0];
          if (!f) return;
          try {
            const text = await f.text();
            await os.importFullBackup(text);
            os.toast('Đã khôi phục toàn bộ máy tính ảo (tệp + cài đặt + ứng dụng + phiên)!');
            renderBody();
          } catch (err) { os.toast(err.message, 'error'); }
          importInput.value = '';
        }
      });

      contentEl.append(
        h('h3', { class: 'settings-heading' }, `Ổ đĩa bền vững — ${st.backend || 'IndexedDB'}`),
        h('div', { class: 'storage-card' },
          h('div', { class: 'storage-top' },
            h('strong', null, `${formatBytes(st.totalBytes)} / ${formatBytes(st.quotaBytes)} (${pct}%)`),
            h('span', null, `${st.files} tệp • ${st.dirs} thư mục`)
          ),
          h('div', { class: 'progress-track' }, h('div', { class: 'progress-fill', style: { width: `${pct}%` } }))
        ),
        h('h3', { class: 'settings-heading' }, 'Lưu phiên & Khôi phục cho lần sau'),
        h('label', { class: 'settings-toggle' }, restoreCb, h('span', null, 'Tự động lưu & mở lại nguyên trạng cửa sổ, tệp, tab Code Studio cho lần dùng sau')),
        h('label', { class: 'settings-toggle' }, diCb, h('span', null, 'Hiển thị Dynamic Island kiểu iPhone Pro × PixelPerch ở đỉnh màn hình')),
        h('div', { class: 'settings-row', style: { marginTop: '8px' } },
          h('button', {
            type: 'button', class: 'btn btn-primary',
            onClick: async () => { await os.saveWorkspaceNow(true); renderBody(); }
          }, iconEl('save', 15), 'Lưu phiên ngay'),
          h('button', {
            type: 'button', class: 'btn btn-ghost',
            onClick: () => {
              const blob = new Blob([os.exportFullBackup()], { type: 'application/json' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `macos-nova-backup-${new Date().toISOString().slice(0, 10)}.novabak.json`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 3000);
              os.toast('Đã xuất bản sao lưu toàn bộ máy tính ảo (.novabak.json)');
            }
          }, iconEl('download', 15), 'Xuất sao lưu toàn máy'),
          h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => importInput.click() }, iconEl('upload', 15), 'Nhập sao lưu'),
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
    } else if (activeTab === 'diagnostics') {
      const st = os.vfs.getUsageStats();
      const sz = os.scaler.getSize();
      const tel = os.smooth?.telemetry;
      const summary = [
        `Hệ điều hành: macOS Nova 4.0 • Smooth Pro Edition`,
        `Bố cục: ${cfg.layout} | Vị trí bar: ${cfg.barPosition || 'bottom'} | Theme: ${cfg.theme} | Accent: ${cfg.accent}`,
        `Màn hình ảo: ${sz.w}×${sz.h} (Chế độ: ${os.scaler.mode}, Zoom: ${os.scaler.zoom.toFixed(2)}x, DPR: ${window.devicePixelRatio || 1})`,
        `Vật liệu kính: Độ đục ${cfg.glassOpacity ?? 60}%, Blur ${cfg.glassBlur ?? 26}px, Bo góc ${cfg.barRadius ?? 20}px, Motion: ${cfg.motionStyle || 'spring'}`,
        `Tài nguyên: CPU ${tel?.cpu ?? 0}% (Shell ~0.5%) | RAM ${tel?.ramPct ?? 0}% (${tel?.ramGb ?? 0} GB) | GPU ${tel?.gpu ?? 0}% (${tel?.gpuTemp ?? 40}°C)`,
        `Cửa sổ mở: ${os.wm.getAll().length} | VFS: ${formatBytes(st.totalBytes)} (${st.files} tệp, ${st.dirs} thư mục)`,
        `Bluetooth: ${os.smooth?.bt.getConnected().length ?? 0} đang kết nối | AI Sources: ${os.smooth?.ai.getEnabled().length ?? 0} | Clipboard: ${os.smooth?.clipboard.getAll().length ?? 0} mục`,
        `Khả năng trình duyệt: EyeDropper=${typeof window.EyeDropper === 'function'}, WebBluetooth=${Boolean(navigator.bluetooth)}, Online=${navigator.onLine}`
      ].join('\n');

      contentEl.append(
        h('h3', { class: 'settings-heading' }, 'Chẩn đoán hệ thống Smooth Pro'),
        h('pre', { class: 'sp-diag-pre mono' }, summary),
        h('div', { class: 'settings-row' },
          h('button', {
            type: 'button', class: 'btn btn-primary btn-sm',
            onClick: () => { navigator.clipboard?.writeText(summary).catch(() => {}); os.smooth?.clipboard.add({ content: summary, meta: 'Báo cáo Chẩn đoán' }); os.toast('Đã sao chép bản chẩn đoán hệ thống!'); }
          }, iconEl('copy', 14), 'Sao chép báo cáo chẩn đoán'),
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => renderBody() }, iconEl('refresh', 14), 'Cập nhật ngay')
        )
      );
    }
  }

  const root = h('div', { class: 'app-settings' }, navEl, contentEl);
  renderNav();
  renderBody();

  return os.wm.open({
    appId: 'settings',
    title: 'Cài đặt hệ thống • Smooth Pro',
    icon: 'settings',
    width: 820,
    height: 560,
    singleton: true,
    content: root,
    onClose: () => cancelPresetPreview(false)
  });
}
