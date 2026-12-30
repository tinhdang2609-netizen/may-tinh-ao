// Pro Mac Apps: Real x86 Linux WebAssembly VM (v86), Real Python 3.12 (Pyodide),
// Nova Keynote (Presentations), and Mac App Store (+ 4 installable apps: Pomodoro, Kanban, Typing, Diff)

import { h, iconEl, appIconEl, playTone } from './utils.js';
import { normalizePath, splitPath } from './vfs.js';
import { parsePptx, buildPptx, uint8ToDataUrl, dataUrlToUint8 } from './file-codecs.js';

// ============================================================================
// REAL PYTHON 3.12 WEBASSEMBLY RUNNER (PYODIDE)
// ============================================================================
function loadExternalScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') { resolve(); return; }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Không tải được ${src}`)), { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => { s.dataset.loaded = '1'; resolve(); };
    s.onerror = () => reject(new Error(`Không tải được ${src} (kiểm tra kết nối mạng)`));
    document.head.appendChild(s);
  });
}

export async function runPythonWasm(code, onStatus = null) {
  const t0 = performance.now();
  try {
    if (!window.__pyodidePromise) {
      if (onStatus) onStatus('Đang tải bộ máy Python 3.12 WebAssembly (lần đầu ~5–8 giây)...');
      window.__pyodidePromise = loadExternalScript('https://cdn.jsdelivr.net/pyodide/v0.27.4/full/pyodide.js')
        .then(() => window.loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.4/full/' }))
        .catch((err) => { window.__pyodidePromise = null; throw err; });
    }
    const py = await window.__pyodidePromise;
    if (onStatus) onStatus('Đang thực thi Python 3.12...');
    const logs = [];
    py.setStdout({ batched: (line) => logs.push({ level: 'log', text: line }) });
    py.setStderr({ batched: (line) => logs.push({ level: 'error', text: line }) });
    const res = await py.runPythonAsync(String(code ?? ''));
    return {
      ok: true,
      logs,
      result: res === undefined || res === null ? undefined : String(res),
      durationMs: Math.round(performance.now() - t0)
    };
  } catch (err) {
    return {
      ok: false,
      logs: [],
      error: err?.message || String(err),
      durationMs: Math.round(performance.now() - t0)
    };
  }
}

// ============================================================================
// 19. REAL x86 LINUX VIRTUAL MACHINE (v86 WebAssembly + Same-Origin Linux ISO)
// ============================================================================
export function openLinuxVM(os) {
  let emulator = null;
  let booted = false;

  const statusBadge = h('span', { class: 'vm-status-badge' }, 'Sẵn sàng khởi động');
  const screenText = h('div', { class: 'vm-text-screen' },
    'Linux x86 WebAssembly Virtual Machine (v86)\n' +
    '------------------------------------------------------------\n' +
    '• Nhân hệ điều hành thật : Linux x86 + BusyBox (images/linux4.iso)\n' +
    '• Bộ xử lý giả lập       : Intel x86 32-bit chạy trên WebAssembly\n' +
    '• RAM máy ảo             : 64 MB\n\n' +
    'Bấm nút "Khởi động Linux" phía trên để boot nhân Linux thật!\n' +
    '(Hoặc bấm "Nạp file .ISO" để boot hệ điều hành x86 tùy chọn từ máy bạn.)'
  );
  const screenCanvas = h('canvas', { class: 'vm-canvas-screen', style: { display: 'none' } });
  const screenContainer = h('div', { class: 'vm-screen-wrap', tabindex: '0' }, screenText, screenCanvas);

  const cmdInput = h('input', {
    type: 'text', class: 'input mono vm-cmd-input',
    placeholder: 'Nhập lệnh gửi vào Linux VM (vd: uname -a, ls -la /, cat /proc/cpuinfo)...',
    autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false'
  });

  function sendTextToVm(txt) {
    if (!emulator || !booted) { os.toast('Hãy bấm "Khởi động Linux" trước', 'error'); return; }
    try {
      emulator.keyboard_send_text(txt);
    } catch (err) {
      os.toast('Không gửi được phím: ' + err.message, 'error');
    }
  }

  function destroyVm() {
    if (emulator) {
      try { emulator.stop(); emulator.destroy(); } catch { /* ignore */ }
      emulator = null;
    }
    booted = false;
  }

  async function bootLinux(customFile = null) {
    destroyVm();
    statusBadge.textContent = 'Đang tải v86 WebAssembly...';
    screenText.textContent = 'Đang nạp máy ảo x86 WebAssembly (libv86 + SeaBIOS + VGA BIOS)...\nVui lòng đợi vài giây...';
    screenCanvas.style.display = 'none';
    screenText.style.display = 'block';

    try {
      await loadExternalScript('https://cdn.jsdelivr.net/npm/v86@latest/build/libv86.js');
      const V86Ctor = window.V86 || window.V86Starter;
      if (!V86Ctor) throw new Error('Không khởi tạo được trình giả lập v86');

      let cdromCfg;
      if (customFile) {
        statusBadge.textContent = `Đang nạp ${customFile.name}...`;
        cdromCfg = { buffer: await customFile.arrayBuffer() };
      } else {
        statusBadge.textContent = 'Đang tải nhân Linux (7.4 MB)...';
        cdromCfg = { url: './images/linux4.iso', async: false };
      }

      screenText.textContent = '';
      emulator = new V86Ctor({
        wasm_path: 'https://cdn.jsdelivr.net/npm/v86@latest/build/v86.wasm',
        memory_size: 64 * 1024 * 1024,
        vga_memory_size: 4 * 1024 * 1024,
        screen_container: screenContainer,
        bios: { url: 'https://cdn.jsdelivr.net/npm/v86@latest/bios/seabios.bin' },
        vga_bios: { url: 'https://cdn.jsdelivr.net/npm/v86@latest/bios/vgabios.bin' },
        cdrom: cdromCfg,
        autostart: true
      });
      booted = true;
      statusBadge.textContent = 'Đang chạy Linux x86 (Boot ~5–10 giây)';
      emulator.add_listener('emulator-ready', () => {
        statusBadge.textContent = 'Linux x86 đang hoạt động';
      });
    } catch (err) {
      statusBadge.textContent = 'Lỗi khởi động VM';
      screenText.textContent = `Không thể khởi động máy ảo Linux:\n${err.message}\n\nLưu ý: Máy ảo cần kết nối mạng để tải v86.wasm & BIOS (chỉ ~1.5 MB).`;
      os.toast(err.message, 'error');
    }
  }

  const isoInput = h('input', {
    type: 'file', accept: '.iso,.img,.bin', class: 'hidden',
    onChange: () => {
      const f = isoInput.files?.[0];
      if (f) bootLinux(f);
      isoInput.value = '';
    }
  });

  const toolbar = h('div', { class: 'app-toolbar' },
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => bootLinux(null) }, iconEl('play', 14), 'Khởi động Linux'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { if (emulator) { emulator.restart(); statusBadge.textContent = 'Đang khởi động lại...'; } } }, iconEl('refresh', 14), 'Khởi động lại'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => isoInput.click() }, iconEl('upload', 14), 'Nạp file .ISO'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => { if (emulator) emulator.keyboard_send_scancodes([0x1d, 0x2e, 0xae, 0x9d]); }
    }, 'Ctrl+C'),
    h('button', { type: 'button', class: 'btn btn-danger btn-sm', onClick: () => { destroyVm(); statusBadge.textContent = 'Đã tắt máy ảo'; } }, 'Tắt VM'),
    h('div', { class: 'toolbar-spacer' }),
    statusBadge,
    isoInput
  );

  const quickLinux = ['uname -a', 'ls -la /', 'cat /proc/cpuinfo', 'free -m', 'df -h', 'ps', 'clear'];
  const quickBar = h('div', { class: 'term-quickbar' },
    ...quickLinux.map((cmd) => h('button', {
      type: 'button', class: 'term-chip',
      onClick: () => sendTextToVm(cmd + '\n')
    }, cmd))
  );

  const sendRow = h('form', {
    class: 'vm-input-row',
    onSubmit: (e) => {
      e.preventDefault();
      sendTextToVm(cmdInput.value + '\n');
      cmdInput.value = '';
    }
  },
    cmdInput,
    h('button', { type: 'submit', class: 'btn btn-primary btn-sm' }, 'Gửi lệnh (Enter)')
  );

  const root = h('div', { class: 'app-linuxvm' }, toolbar, quickBar, screenContainer, sendRow);

  return os.wm.open({
    appId: 'linuxvm',
    title: 'Linux VM (x86 WebAssembly)',
    icon: 'cpu',
    width: 820,
    height: 580,
    singleton: true,
    content: root,
    onClose: () => destroyVm()
  });
}

// ============================================================================
// 20. NOVA KEYNOTE (SLIDE PRESENTATION EDITOR & FULLSCREEN PRESENTER)
// ============================================================================
const SLIDE_THEMES = {
  sequoia: { name: 'Sequoia Đêm', bg: 'linear-gradient(135deg, #0b1332 0%, #4c1d52 55%, #b45309 100%)', fg: '#ffffff', accent: '#fde68a' },
  midnight: { name: 'Midnight Pro', bg: 'linear-gradient(135deg, #090d16 0%, #1e293b 100%)', fg: '#f8fafc', accent: '#38bdf8' },
  ocean: { name: 'Xanh Đại dương', bg: 'linear-gradient(135deg, #0c4a6e 0%, #0284c7 100%)', fg: '#ffffff', accent: '#bae6fd' },
  emerald: { name: 'Ngọc Lục bảo', bg: 'linear-gradient(135deg, #064e3b 0%, #059669 100%)', fg: '#ffffff', accent: '#a7f3d0' },
  clean: { name: 'Trắng Tối giản', bg: 'linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%)', fg: '#0f172a', accent: '#0284c7' }
};

export function openKeynote(os, opts = {}) {
  let currentPath = opts.path ? normalizePath(opts.path) : '/Documents/Thuyet_trinh_mau.keynote.json';
  let deck = opts.importedDeck || {
    theme: 'sequoia',
    slides: [
      { title: 'macOS Nova 5.0', subtitle: 'Máy tính Mac ảo có Dynamic Island & Office .PPTX thật', bullets: 'Đọc & xuất trực tiếp file PowerPoint (.pptx), Word (.docx), Excel (.xlsx), PDF\nDynamic Island kiểu iPhone Pro × PixelPerch kéo thả tệp, nhạc & phần cứng\nCode Studio Pro đa tab + Python 3.12 + Cài đặt EXE & DOSBox x86 WASM' },
      { title: 'Lưu Bền Vững 256 MB', subtitle: 'Tắt máy mở lại dùng tiếp nguyên vẹn', bullets: 'Ổ đĩa IndexedDB hỗ trợ tệp lớn tới 50 MB không hỏng định dạng\nTự động lưu và khôi phục cửa sổ, tab code và ứng dụng đã cài\nBấm Xuất .PPTX ở thanh công cụ để tải file PowerPoint thật ngay!' }
    ]
  };

  if (!opts.importedDeck && currentPath && os.vfs.exists(currentPath) && !currentPath.toLowerCase().endsWith('.pptx')) {
    try {
      const parsed = JSON.parse(os.vfs.readFile(currentPath));
      if (parsed && Array.isArray(parsed.slides) && parsed.slides.length) deck = parsed;
    } catch { /* fallback sample deck */ }
  }

  let activeIdx = Math.max(0, Math.min(Number(opts.activeIdx) || 0, deck.slides.length - 1));
  let win = null;

  const thumbsEl = h('aside', { class: 'kn-sidebar' });
  const stageCard = h('div', { class: 'kn-slide-card' });
  const titleIn = h('input', { type: 'text', class: 'kn-title-in', placeholder: 'Tiêu đề trang chiếu...' });
  const subIn = h('input', { type: 'text', class: 'kn-sub-in', placeholder: 'Phụ đề ngắn...' });
  const bulletsIn = h('textarea', { class: 'kn-bullets-in', placeholder: 'Mỗi dòng là một ý chính (bullet)...' });
  const themeSel = h('select', { class: 'input word-select', 'aria-label': 'Chủ đề slide' },
    ...Object.entries(SLIDE_THEMES).map(([k, v]) => h('option', { value: k, selected: deck.theme === k }, v.name))
  );

  const pptxInput = h('input', {
    type: 'file', accept: '.pptx,.json', class: 'hidden',
    onChange: async () => {
      const f = pptxInput.files?.[0];
      pptxInput.value = '';
      if (!f) return;
      try {
        if (f.name.toLowerCase().endsWith('.pptx')) {
          const u8 = new Uint8Array(await f.arrayBuffer());
          const parsed = await parsePptx(u8);
          const dest = os.vfs.uniquePath('/Documents', f.name);
          os.vfs.writeFile(dest, uint8ToDataUrl(u8, 'application/vnd.openxmlformats-officedocument.presentationml.presentation'), 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
          deck = parsed;
          currentPath = dest;
          activeIdx = 0;
          if (win) os.wm.updateTitle(win.pid, `${f.name} — Keynote (.PPTX)`);
          render();
          os.toast(`Đã nhập ${parsed.slides.length} slide từ ${f.name}`);
        } else {
          const parsed = JSON.parse(await f.text());
          if (parsed?.slides?.length) { deck = parsed; activeIdx = 0; render(); os.toast(`Đã nhập ${f.name}`); }
        }
      } catch (err) { os.toast('Không đọc được tệp slide: ' + err.message, 'error'); }
    }
  });

  async function saveDeck(saveAs = false) {
    let target = currentPath;
    if (!target || saveAs) {
      const entered = await os.prompt('Lưu bài thuyết trình', 'Đường dẫn (.pptx hoặc .keynote.json):', target || '/Documents/bai_thuyet_trinh.pptx');
      if (!entered) return;
      target = normalizePath(/\.(pptx|json)$/i.test(entered) ? entered : `${entered}.pptx`);
    }
    try {
      if (target.toLowerCase().endsWith('.pptx')) {
        const bytes = await buildPptx(deck);
        os.vfs.writeFile(target, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.presentationml.presentation'), 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
      } else {
        os.vfs.writeFile(target, JSON.stringify(deck, null, 2), 'application/json');
      }
      currentPath = target;
      if (win) os.wm.updateTitle(win.pid, `${splitPath(target).name} — Keynote`);
      os.toast(`Đã lưu ${target}`);
      os.scheduleSessionSave?.();
    } catch (err) { os.toast(err.message, 'error'); }
  }

  async function exportRealPptx() {
    try {
      const bytes = await buildPptx(deck);
      const base = currentPath ? splitPath(currentPath).name.replace(/\.(keynote\.json|json|pptx)$/i, '') : 'thuyet_trinh';
      const fileName = `${base}.pptx`;
      const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      os.toast(`Đã xuất tệp PowerPoint thật: ${fileName} (${deck.slides.length} slide)`);
    } catch (err) { os.toast('Lỗi xuất .pptx: ' + err.message, 'error'); }
  }

  function applyThemeTo(el, themeKey) {
    const th = SLIDE_THEMES[themeKey] || SLIDE_THEMES.sequoia;
    el.style.background = th.bg;
    el.style.color = th.fg;
    el.style.setProperty('--slide-accent', th.accent);
  }

  function render() {
    const cur = deck.slides[activeIdx] || deck.slides[0];
    applyThemeTo(stageCard, deck.theme);
    titleIn.value = cur.title || '';
    subIn.value = cur.subtitle || '';
    bulletsIn.value = cur.bullets || '';

    thumbsEl.innerHTML = '';
    deck.slides.forEach((sl, idx) => {
      const th = SLIDE_THEMES[deck.theme] || SLIDE_THEMES.sequoia;
      thumbsEl.appendChild(h('button', {
        type: 'button',
        class: `kn-thumb ${idx === activeIdx ? 'active' : ''}`,
        style: { background: th.bg, color: th.fg },
        onClick: () => { activeIdx = idx; render(); }
      },
        h('span', { class: 'kn-thumb-num' }, String(idx + 1)),
        h('strong', null, sl.title || `Trang ${idx + 1}`)
      ));
    });
  }

  titleIn.addEventListener('input', () => { deck.slides[activeIdx].title = titleIn.value; renderThumbsTitle(); });
  subIn.addEventListener('input', () => { deck.slides[activeIdx].subtitle = subIn.value; });
  bulletsIn.addEventListener('input', () => { deck.slides[activeIdx].bullets = bulletsIn.value; });
  themeSel.addEventListener('change', () => { deck.theme = themeSel.value; render(); });

  function renderThumbsTitle() {
    const btns = thumbsEl.querySelectorAll('.kn-thumb strong');
    if (btns[activeIdx]) btns[activeIdx].textContent = deck.slides[activeIdx].title || `Trang ${activeIdx + 1}`;
  }

  function startPresent() {
    let idx = activeIdx;
    const overlay = h('div', { class: 'kn-present-overlay', role: 'dialog', 'aria-modal': 'true' });
    const slideView = h('div', { class: 'kn-present-slide' });
    const counter = h('span', { class: 'mono' });

    function drawSlide() {
      const sl = deck.slides[idx];
      applyThemeTo(slideView, deck.theme);
      slideView.innerHTML = '';
      slideView.append(
        h('h1', null, sl.title || ''),
        sl.subtitle ? h('p', { class: 'kn-p-sub' }, sl.subtitle) : null,
        h('ul', { class: 'kn-p-list' },
          ...(sl.bullets || '').split('\n').filter((l) => l.trim()).map((l) => h('li', null, l.trim()))
        )
      );
      counter.textContent = `${idx + 1} / ${deck.slides.length}`;
    }

    const closePresent = () => {
      window.removeEventListener('keydown', onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') closePresent();
      else if (e.key === 'ArrowRight' || e.key === ' ') { idx = Math.min(deck.slides.length - 1, idx + 1); drawSlide(); }
      else if (e.key === 'ArrowLeft') { idx = Math.max(0, idx - 1); drawSlide(); }
    };
    window.addEventListener('keydown', onKey);

    overlay.append(
      slideView,
      h('div', { class: 'kn-present-bar' },
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { idx = Math.max(0, idx - 1); drawSlide(); } }, '← Trước'),
        counter,
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { idx = Math.min(deck.slides.length - 1, idx + 1); drawSlide(); } }, 'Tiếp →'),
        h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: closePresent }, 'Thoát (ESC)')
      )
    );
    document.body.appendChild(overlay);
    drawSlide();
  }

  stageCard.append(titleIn, subIn, bulletsIn);
  const toolbar = h('div', { class: 'app-toolbar' },
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: startPresent }, iconEl('play', 14), 'Trình chiếu'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => saveDeck(false) }, iconEl('save', 14), 'Lưu'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => pptxInput.click() }, iconEl('upload', 14), 'Nhập .PPTX'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: exportRealPptx }, iconEl('download', 14), 'Xuất .PPTX'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => {
        deck.slides.splice(activeIdx + 1, 0, { title: `Trang ${deck.slides.length + 1}`, subtitle: '', bullets: 'Ý chính thứ nhất\nÝ chính thứ hai' });
        activeIdx++; render();
      }
    }, iconEl('plus', 14), 'Thêm'),
    h('button', {
      type: 'button', class: 'btn btn-danger btn-sm',
      onClick: () => {
        if (deck.slides.length <= 1) return;
        deck.slides.splice(activeIdx, 1);
        activeIdx = Math.max(0, activeIdx - 1);
        render();
      }
    }, iconEl('trash', 14), 'Xóa'),
    h('div', { class: 'toolbar-spacer' }),
    themeSel,
    pptxInput
  );

  const root = h('div', { class: 'app-keynote' },
    toolbar,
    h('div', { class: 'kn-body' }, thumbsEl, h('div', { class: 'kn-stage' }, stageCard))
  );

  win = os.wm.open({
    appId: 'keynote',
    title: `${currentPath ? splitPath(currentPath).name : 'Thuyết trình mới'} — Keynote (.PPTX)`,
    icon: 'slide',
    width: 920,
    height: 590,
    content: root
  });
  win.getSessionState = () => ({ path: currentPath, activeIdx });

  // Async parse if opened directly from a .pptx file in VFS
  if (!opts.importedDeck && currentPath && currentPath.toLowerCase().endsWith('.pptx') && os.vfs.exists(currentPath)) {
    parsePptx(dataUrlToUint8(os.vfs.readFile(currentPath)))
      .then((parsed) => { deck = parsed; activeIdx = Math.min(activeIdx, deck.slides.length - 1); render(); })
      .catch((err) => os.toast('Không thể đọc .pptx: ' + err.message, 'error'));
  }

  render();
  return win;
}

// ============================================================================
// 21. MAC APP STORE (INSTALL / UNINSTALL REAL BONUS APPS!)
// ============================================================================
export const STORE_APPS = [
  { id: 'pomodoro', name: 'Pomodoro Tập trung', category: 'Năng suất', desc: 'Đồng hồ làm việc tập trung 25 phút / nghỉ 5 phút kèm chuông báo và bộ đếm phiên.' },
  { id: 'kanban', name: 'Kanban Dự án', category: 'Văn phòng', desc: 'Bảng quản lý công việc 3 cột (Cần làm • Đang làm • Xong), tự động lưu vào /Documents.' },
  { id: 'typing', name: 'Luyện gõ 10 ngón', category: 'Học tập', desc: 'Kiểm tra tốc độ gõ phím WPM & độ chính xác theo thời gian thực.' },
  { id: 'diff', name: 'So sánh Mã & Văn bản', category: 'Lập trình', desc: 'So sánh trực quan từng dòng khác biệt giữa hai đoạn mã hoặc tài liệu.' }
];

export function openAppStore(os) {
  const listEl = h('div', { class: 'store-grid' });

  function render() {
    listEl.innerHTML = '';
    const installed = os.getInstalledStoreApps();

    for (const item of STORE_APPS) {
      const isInst = installed.includes(item.id);
      const actionWrap = h('div', { class: 'store-acts' });

      if (isInst) {
        actionWrap.append(
          h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => os.openApp(item.id) }, 'Mở'),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => { os.uninstallStoreApp(item.id); render(); }
          }, 'Gỡ')
        );
      } else {
        const btnInst = h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: () => {
            btnInst.disabled = true;
            btnInst.textContent = 'Đang cài...';
            setTimeout(() => {
              os.installStoreApp(item.id);
              render();
            }, 650);
          }
        }, iconEl('download', 14), 'Cài đặt');
        actionWrap.append(btnInst);
      }

      listEl.appendChild(h('div', { class: 'store-card' },
        appIconEl(item.id, 52),
        h('div', { class: 'store-info' },
          h('strong', null, item.name),
          h('small', { class: 'store-cat' }, item.category),
          h('p', null, item.desc)
        ),
        actionWrap
      ));
    }
  }

  const root = h('div', { class: 'app-store' },
    h('div', { class: 'store-hero' },
      h('div', null,
        h('h2', null, 'Mac App Store'),
        h('p', null, 'Cài đặt thêm ứng dụng thật vào Launchpad và gỡ bỏ bất cứ lúc nào.')
      ),
      h('div', { class: 'settings-row' },
        h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => os.openApp('linuxvm') }, 'Mở Linux VM x86'),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => os.openApp('keynote') }, 'Mở Keynote')
      )
    ),
    listEl
  );

  render();
  return os.wm.open({
    appId: 'appstore',
    title: 'App Store',
    icon: 'store',
    width: 780,
    height: 540,
    singleton: true,
    content: root
  });
}

// ============================================================================
// 4 INSTALLABLE STORE APPS: POMODORO, KANBAN, TYPING TEST, DIFF
// ============================================================================
export function openPomodoro(os) {
  let mode = 'focus';
  const DURATIONS = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
  let remain = DURATIONS.focus;
  let running = false, timer = null, sessions = 0;

  const disp = h('div', { class: 'pomo-time mono' }, '25:00');
  const meta = h('div', { class: 'settings-desc' }, 'Phiên hoàn thành: 0');
  const btnToggle = h('button', { type: 'button', class: 'btn btn-primary' }, 'Bắt đầu tập trung');

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  function setMode(m) {
    clearInterval(timer); running = false; mode = m; remain = DURATIONS[m];
    disp.textContent = fmt(remain); btnToggle.textContent = 'Bắt đầu';
  }

  btnToggle.addEventListener('click', () => {
    if (running) { clearInterval(timer); running = false; btnToggle.textContent = 'Tiếp tục'; return; }
    running = true; btnToggle.textContent = 'Tạm dừng';
    timer = setInterval(() => {
      remain--;
      disp.textContent = fmt(Math.max(0, remain));
      if (remain <= 0) {
        clearInterval(timer); running = false;
        if (mode === 'focus') sessions++;
        meta.textContent = `Phiên hoàn thành: ${sessions}`;
        playTone('alarm', 0.85, true);
        os.toast(mode === 'focus' ? 'Hoàn thành 1 phiên Pomodoro! Nghỉ ngơi chút nhé.' : 'Hết giờ nghỉ — quay lại tập trung nào!');
        btnToggle.textContent = 'Bắt đầu lại';
        remain = DURATIONS[mode];
      }
    }, 1000);
  });

  const root = h('div', { class: 'app-pomo' },
    h('div', { class: 'settings-row' },
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => setMode('focus') }, 'Tập trung (25p)'),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => setMode('short') }, 'Nghỉ ngắn (5p)'),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => setMode('long') }, 'Nghỉ dài (15p)')
    ),
    disp, meta,
    h('div', { class: 'settings-row' }, btnToggle, h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => setMode(mode) }, 'Đặt lại'))
  );

  return os.wm.open({
    appId: 'pomodoro', title: 'Pomodoro Tập trung', icon: 'activity', width: 420, height: 340, singleton: true,
    content: root, onClose: () => clearInterval(timer)
  });
}

export function openKanban(os) {
  const PATH = '/Documents/kanban.json';
  let data = {
    todo: ['Thiết kế giao diện mới', 'Kiểm tra sao lưu ổ đĩa'],
    doing: ['Thử nghiệm Linux VM x86'],
    done: ['Cài đặt macOS Nova 3.0']
  };
  try {
    if (os.vfs.exists(PATH)) {
      const p = JSON.parse(os.vfs.readFile(PATH));
      if (p && p.todo && p.doing && p.done) data = p;
    }
  } catch { /* fallback */ }

  const persist = () => { try { os.vfs.writeFile(PATH, JSON.stringify(data, null, 2), 'application/json'); } catch { /* ignore */ } };
  const colsWrap = h('div', { class: 'kb-cols' });
  const input = h('input', { type: 'text', class: 'input', placeholder: 'Thêm thẻ công việc mới...' });

  const COLS = [
    { key: 'todo', label: 'Cần làm', next: 'doing' },
    { key: 'doing', label: 'Đang làm', next: 'done' },
    { key: 'done', label: 'Hoàn thành', next: null }
  ];

  function render() {
    colsWrap.innerHTML = '';
    for (const col of COLS) {
      const list = data[col.key] || [];
      colsWrap.appendChild(h('div', { class: 'kb-col' },
        h('div', { class: 'kb-col-head' }, h('strong', null, col.label), h('span', { class: 'mono' }, String(list.length))),
        h('div', { class: 'kb-list' },
          ...list.map((txt, idx) => h('div', { class: 'kb-card' },
            h('span', null, txt),
            h('div', { class: 'kb-card-acts' },
              col.next ? h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { data[col.key].splice(idx, 1); data[col.next].push(txt); persist(); render(); } }, '→') : null,
              h('button', { type: 'button', class: 'icon-btn', onClick: () => { data[col.key].splice(idx, 1); persist(); render(); } }, iconEl('x', 13))
            )
          ))
        )
      ));
    }
  }

  const addForm = h('form', {
    class: 'app-toolbar',
    onSubmit: (e) => { e.preventDefault(); const v = input.value.trim(); if (!v) return; data.todo.push(v); input.value = ''; persist(); render(); }
  }, input, h('button', { type: 'submit', class: 'btn btn-primary btn-sm' }, iconEl('plus', 14), 'Thêm'));

  render();
  return os.wm.open({
    appId: 'kanban', title: 'Kanban Dự án', icon: 'layers', width: 780, height: 480, singleton: true,
    content: h('div', { class: 'app-kanban' }, addForm, colsWrap)
  });
}

export function openTyping(os) {
  const SAMPLES = [
    'macOS Nova cho phép bạn làm việc với trình soạn thảo, bảng tính, dòng lệnh và máy ảo Linux ngay trong trình duyệt.',
    'Học lập trình mỗi ngày giúp bạn rèn luyện tư duy giải quyết vấn đề rõ ràng, chính xác và bền bỉ hơn.',
    'The quick brown fox jumps over the lazy dog while running real WebAssembly Linux and Python 3 on macOS Nova.'
  ];
  let idx = 0, startTime = 0;
  const promptEl = h('div', { class: 'typing-prompt' }, SAMPLES[0]);
  const area = h('textarea', { class: 'notes-body-input', placeholder: 'Bắt đầu gõ chính xác đoạn văn phía trên để đo tốc độ WPM...' });
  const statEl = h('div', { class: 'toolbox-result mono' }, 'Tốc độ: 0 WPM  |  Độ chính xác: 100%');

  function update() {
    const target = SAMPLES[idx];
    const typed = area.value;
    if (!typed) { startTime = 0; statEl.textContent = 'Tốc độ: 0 WPM  |  Độ chính xác: 100%'; return; }
    if (!startTime) startTime = Date.now();
    const mins = Math.max(0.02, (Date.now() - startTime) / 60000);
    let correct = 0;
    for (let i = 0; i < typed.length; i++) if (typed[i] === target[i]) correct++;
    const acc = Math.round((correct / typed.length) * 100);
    const wpm = Math.round((correct / 5) / mins);
    statEl.textContent = `Tốc độ: ${wpm} WPM  |  Độ chính xác: ${acc}%  |  Tiến độ: ${Math.min(100, Math.round((typed.length / target.length) * 100))}%`;
  }
  area.addEventListener('input', update);

  const root = h('div', { class: 'toolbox-body' },
    h('div', { class: 'toolbox-card' },
      promptEl, area, statEl,
      h('div', { class: 'settings-row' },
        h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { idx = (idx + 1) % SAMPLES.length; promptEl.textContent = SAMPLES[idx]; area.value = ''; update(); area.focus(); } }, 'Đổi đoạn văn'),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { area.value = ''; update(); area.focus(); } }, 'Làm lại')
      )
    )
  );
  return os.wm.open({ appId: 'typing', title: 'Luyện gõ 10 ngón', icon: 'edit', width: 640, height: 430, singleton: true, content: root });
}

export function openDiff(os) {
  const leftIn = h('textarea', { class: 'notes-body-input mono', placeholder: 'Văn bản gốc (Trái)...' });
  const rightIn = h('textarea', { class: 'notes-body-input mono', placeholder: 'Văn bản mới (Phải)...' });
  leftIn.value = 'const os = "NovaOS";\nconst version = 2.0;\nconsole.log(os);';
  rightIn.value = 'const os = "macOS Nova";\nconst version = 3.0;\nconsole.log(os, version);';
  const outEl = h('div', { class: 'diff-output mono' });

  function compare() {
    const a = leftIn.value.split('\n');
    const b = rightIn.value.split('\n');
    const max = Math.max(a.length, b.length);
    outEl.innerHTML = '';
    for (let i = 0; i < max; i++) {
      if (a[i] === b[i]) {
        outEl.appendChild(h('div', { class: 'diff-line same' }, `  ${i + 1} | ${a[i] ?? ''}`));
      } else {
        if (a[i] !== undefined) outEl.appendChild(h('div', { class: 'diff-line del' }, `- ${i + 1} | ${a[i]}`));
        if (b[i] !== undefined) outEl.appendChild(h('div', { class: 'diff-line add' }, `+ ${i + 1} | ${b[i]}`));
      }
    }
  }
  leftIn.addEventListener('input', compare);
  rightIn.addEventListener('input', compare);
  compare();

  const root = h('div', { class: 'toolbox-body' },
    h('div', { class: 'diff-inputs' }, leftIn, rightIn),
    outEl
  );
  return os.wm.open({ appId: 'diff', title: 'So sánh Mã & Văn bản', icon: 'fileCode', width: 760, height: 520, singleton: true, content: root });
}
