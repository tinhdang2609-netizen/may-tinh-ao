// Core Productivity Apps: File Explorer, Terminal, Code Studio, and Nova Browser

import {
  h, iconEl, escHtml, formatBytes, formatDateTime,
  getExt, isImageFile, isCodeOrTextFile,
  renderMarkdownSafe, runSandboxedJS
} from './utils.js';
import { normalizePath, splitPath } from './vfs.js';
import { ShellSession } from './shell.js';

export const APP_CATALOG = [
  { id: 'explorer', name: 'Quản lý tệp', icon: 'folder', color: '#f59e0b', pinned: true, desktop: true },
  { id: 'terminal', name: 'Terminal', icon: 'terminal', color: '#10b981', pinned: true, desktop: true },
  { id: 'editor', name: 'Code Studio', icon: 'fileCode', color: '#38bdf8', pinned: true, desktop: true },
  { id: 'browser', name: 'Trình duyệt', icon: 'globe', color: '#6366f1', pinned: true, desktop: true },
  { id: 'notes', name: 'Ghi chú', icon: 'note', color: '#facc15', pinned: true, desktop: true },
  { id: 'paint', name: 'Paint Studio', icon: 'palette', color: '#f43f5e', pinned: true, desktop: true },
  { id: 'calculator', name: 'Máy tính', icon: 'calculator', color: '#2dd4bf', pinned: true, desktop: false },
  { id: 'viewer', name: 'Xem ảnh', icon: 'image', color: '#a855f7', pinned: false, desktop: false },
  { id: 'taskmgr', name: 'Quản lý tác vụ', icon: 'activity', color: '#fb923c', pinned: true, desktop: false },
  { id: 'settings', name: 'Cài đặt', icon: 'settings', color: '#94a3b8', pinned: true, desktop: true }
];

// ============================================================================
// 1. FILE EXPLORER
// ============================================================================
export function openExplorer(os, opts = {}) {
  let cwd = normalizePath(opts.path || '/Desktop');
  if (!os.vfs.exists(cwd) || os.vfs.stat(cwd)?.type !== 'dir') cwd = '/Desktop';

  const history = [cwd];
  let histIdx = 0;
  let viewMode = 'grid';
  let searchQuery = '';
  let selectedPath = null;

  const sidebarItems = [
    { path: '/Desktop', label: 'Màn hình chính', icon: 'os' },
    { path: '/Documents', label: 'Tài liệu', icon: 'file' },
    { path: '/Downloads', label: 'Tải xuống', icon: 'download' },
    { path: '/Pictures', label: 'Hình ảnh', icon: 'image' },
    { path: '/Projects', label: 'Dự án', icon: 'fileCode' },
    { path: '/Trash', label: 'Thùng rác', icon: 'trash' }
  ];

  const root = h('div', { class: 'app-explorer' });
  const navBack = h('button', { type: 'button', class: 'icon-btn', title: 'Quay lại', onClick: () => goHist(-1) }, iconEl('chevLeft', 16));
  const navFwd = h('button', { type: 'button', class: 'icon-btn', title: 'Đi tiếp', onClick: () => goHist(1) }, iconEl('chevRight', 16));
  const navUp = h('button', { type: 'button', class: 'icon-btn', title: 'Thư mục cha', onClick: () => navigate(splitPath(cwd).dir) }, iconEl('arrowUp', 16));
  const pathInput = h('input', {
    type: 'text', class: 'input exp-path-input', value: cwd, 'aria-label': 'Đường dẫn thư mục',
    onKeydown: (e) => {
      if (e.key === 'Enter') {
        const target = normalizePath(pathInput.value);
        if (os.vfs.stat(target)?.type === 'dir') navigate(target);
        else os.toast('Đường dẫn thư mục không tồn tại', 'error');
      }
    }
  });
  const searchInput = h('input', {
    type: 'search', class: 'input exp-search-input', placeholder: 'Tìm trong thư mục...',
    onInput: () => { searchQuery = searchInput.value.trim().toLowerCase(); renderList(); }
  });

  const fileUploadInput = h('input', {
    type: 'file', multiple: true, class: 'hidden',
    onChange: async () => {
      const files = Array.from(fileUploadInput.files || []);
      for (const file of files) {
        if (file.size > 1.8 * 1024 * 1024) {
          os.toast(`"${file.name}" vượt quá 1.8 MB (giới hạn lưu cục bộ)`, 'error');
          continue;
        }
        try {
          const isImg = file.type.startsWith('image/') || isImageFile(file.name);
          const content = await new Promise((res, rej) => {
            const reader = new FileReader();
            reader.onload = () => res(reader.result);
            reader.onerror = () => rej(new Error('Không thể đọc tệp'));
            if (isImg) reader.readAsDataURL(file);
            else reader.readAsText(file);
          });
          const dest = os.vfs.uniquePath(cwd, file.name);
          os.vfs.writeFile(dest, content, file.type || 'text/plain');
          os.toast(`Đã tải lên ${file.name}`);
        } catch (err) {
          os.toast(err.message, 'error');
        }
      }
      fileUploadInput.value = '';
    }
  });

  const btnNewFolder = h('button', {
    type: 'button', class: 'btn btn-ghost btn-sm',
    onClick: async () => {
      const name = await os.prompt('Tạo thư mục mới', 'Nhập tên thư mục:', 'Thu_muc_moi');
      if (!name) return;
      try {
        os.vfs.mkdir(normalizePath(name, cwd));
        os.toast(`Đã tạo thư mục "${name}"`);
      } catch (err) { os.toast(err.message, 'error'); }
    }
  }, iconEl('plus', 14), 'Thư mục');

  const btnNewFile = h('button', {
    type: 'button', class: 'btn btn-ghost btn-sm',
    onClick: async () => {
      const name = await os.prompt('Tạo tệp mới', 'Nhập tên tệp (vd: ghichu.txt, app.js):', 'tep_moi.txt');
      if (!name) return;
      try {
        const full = normalizePath(name, cwd);
        os.vfs.writeFile(full, '');
        os.toast(`Đã tạo tệp "${name}"`);
      } catch (err) { os.toast(err.message, 'error'); }
    }
  }, iconEl('file', 14), 'Tệp');

  const btnUpload = h('button', {
    type: 'button', class: 'btn btn-ghost btn-sm', title: 'Tải tệp từ thiết bị thật lên máy tính ảo',
    onClick: () => fileUploadInput.click()
  }, iconEl('upload', 14), 'Tải lên');

  const btnPaste = h('button', {
    type: 'button', class: 'btn btn-ghost btn-sm hidden',
    onClick: () => {
      const clip = os.fileClipboard;
      if (!clip) return;
      try {
        if (clip.mode === 'cut') {
          os.vfs.move(clip.path, cwd);
          os.fileClipboard = null;
        } else {
          os.vfs.copy(clip.path, cwd);
        }
        os.toast('Đã dán vào ' + cwd);
      } catch (err) { os.toast(err.message, 'error'); }
    }
  }, iconEl('copy', 14), 'Dán');

  const btnEmptyTrash = h('button', {
    type: 'button', class: 'btn btn-danger btn-sm hidden',
    onClick: async () => {
      const ok = await os.confirm('Dọn sạch Thùng rác', 'Xóa vĩnh viễn toàn bộ tệp trong Thùng rác? Không thể hoàn tác.');
      if (!ok) return;
      os.vfs.emptyTrash();
      os.toast('Đã dọn sạch Thùng rác');
    }
  }, iconEl('trash', 14), 'Dọn thùng rác');

  const btnToggleView = h('button', {
    type: 'button', class: 'icon-btn', title: 'Đổi chế độ hiển thị Lưới / Danh sách',
    onClick: () => {
      viewMode = viewMode === 'grid' ? 'list' : 'grid';
      renderList();
    }
  }, iconEl('list', 16));

  const toolbar = h('div', { class: 'app-toolbar exp-toolbar' },
    h('div', { class: 'toolbar-group' }, navBack, navFwd, navUp),
    pathInput,
    searchInput,
    btnToggleView
  );

  const actionbar = h('div', { class: 'exp-actionbar' },
    btnNewFolder, btnNewFile, btnUpload, btnPaste, btnEmptyTrash, fileUploadInput
  );

  const sidebarList = h('div', { class: 'exp-sidebar-list' });
  const storageMeta = h('div', { class: 'exp-storage' });
  const sidebar = h('aside', { class: 'exp-sidebar' }, sidebarList, storageMeta);

  const itemsContainer = h('div', { class: 'exp-items' });
  const selectionBar = h('div', { class: 'exp-selection-bar hidden' });
  const statusBar = h('div', { class: 'app-statusbar' });

  const mainPane = h('div', { class: 'exp-main' }, actionbar, selectionBar, itemsContainer);
  const split = h('div', { class: 'exp-body' }, sidebar, mainPane);
  root.append(toolbar, split, statusBar);

  let win = null;

  function navigate(targetPath, pushHist = true) {
    const norm = normalizePath(targetPath);
    if (!os.vfs.exists(norm) || os.vfs.stat(norm)?.type !== 'dir') return;
    cwd = norm;
    selectedPath = null;
    if (pushHist) {
      history.splice(histIdx + 1);
      history.push(norm);
      histIdx = history.length - 1;
    }
    pathInput.value = cwd;
    if (win) os.wm.updateTitle(win.pid, `${cwd === '/' ? 'Ổ đĩa gốc' : splitPath(cwd).name} — Quản lý tệp`);
    renderAll();
  }

  function goHist(delta) {
    const next = histIdx + delta;
    if (next < 0 || next >= history.length) return;
    histIdx = next;
    navigate(history[histIdx], false);
  }

  function downloadToHost(itemPath) {
    const st = os.vfs.stat(itemPath);
    if (!st || st.type !== 'file') return;
    const content = os.vfs.readFile(itemPath);
    const a = document.createElement('a');
    if (content.startsWith('data:')) {
      a.href = content;
    } else {
      const blob = new Blob([content], { type: st.mime || 'text/plain;charset=utf-8' });
      a.href = URL.createObjectURL(blob);
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
    a.download = st.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    os.toast(`Đang tải "${st.name}" về thiết bị thật`);
  }

  function itemActions(item) {
    const actions = [];
    if (cwd === '/Trash') {
      actions.push({
        label: 'Khôi phục', icon: 'restore',
        action: () => {
          const restored = os.vfs.restore(item.path);
          os.toast(`Đã khôi phục về ${restored}`);
        }
      });
      actions.push({
        label: 'Xóa vĩnh viễn', icon: 'trash', danger: true,
        action: async () => {
          const ok = await os.confirm('Xóa vĩnh viễn', `Xóa vĩnh viễn "${item.name}"?`);
          if (ok) os.vfs.remove(item.path, true);
        }
      });
      return actions;
    }
    actions.push({
      label: 'Mở', icon: item.type === 'dir' ? 'folder' : 'external',
      action: () => {
        if (item.type === 'dir') navigate(item.path);
        else os.openPath(item.path);
      }
    });
    if (item.type === 'file' && getExt(item.name) === 'html') {
      actions.push({
        label: 'Xem trong Trình duyệt', icon: 'globe',
        action: () => os.openApp('browser', { url: `file://${item.path}` })
      });
    }
    actions.push({
      label: 'Đổi tên', icon: 'edit',
      action: async () => {
        const next = await os.prompt('Đổi tên', `Nhập tên mới cho "${item.name}":`, item.name);
        if (!next || next === item.name) return;
        try {
          os.vfs.rename(item.path, next);
          os.toast('Đã đổi tên');
        } catch (err) { os.toast(err.message, 'error'); }
      }
    });
    actions.push({
      label: 'Sao chép', icon: 'copy',
      action: () => { os.fileClipboard = { mode: 'copy', path: item.path }; os.toast(`Đã sao chép "${item.name}"`); renderAll(); }
    });
    actions.push({
      label: 'Cắt (Di chuyển)', icon: 'copy',
      action: () => { os.fileClipboard = { mode: 'cut', path: item.path }; os.toast(`Đã cắt "${item.name}"`); renderAll(); }
    });
    if (item.type === 'file') {
      actions.push({
        label: 'Tải về máy thật', icon: 'download',
        action: () => downloadToHost(item.path)
      });
    }
    actions.push({
      label: 'Xóa vào Thùng rác', icon: 'trash', danger: true,
      action: () => {
        os.vfs.remove(item.path, false);
        os.toast(`Đã chuyển "${item.name}" vào Thùng rác`);
      }
    });
    return actions;
  }

  function renderSidebar() {
    sidebarList.innerHTML = '';
    for (const s of sidebarItems) {
      const btn = h('button', {
        type: 'button',
        class: `exp-side-btn ${cwd === s.path ? 'active' : ''}`,
        onClick: () => navigate(s.path)
      }, iconEl(s.icon, 16), h('span', null, s.label));
      sidebarList.appendChild(btn);
    }
    const st = os.vfs.getUsageStats();
    const pct = Math.min(100, Math.round((st.totalBytes / st.quotaBytes) * 100));
    storageMeta.innerHTML = '';
    storageMeta.append(
      h('div', { class: 'exp-storage-label' }, `Ổ đĩa ảo (${pct}%)`),
      h('div', { class: 'progress-track' }, h('div', { class: 'progress-fill', style: { width: `${pct}%` } })),
      h('div', { class: 'exp-storage-sub' }, `${formatBytes(st.totalBytes)} / ${formatBytes(st.quotaBytes)}`)
    );
  }

  function renderSelectionBar(items) {
    const sel = items.find((i) => i.path === selectedPath);
    if (!sel) {
      selectionBar.classList.add('hidden');
      selectionBar.innerHTML = '';
      return;
    }
    selectionBar.classList.remove('hidden');
    selectionBar.innerHTML = '';
    selectionBar.appendChild(h('span', { class: 'exp-sel-name' }, sel.name));
    const actsWrap = h('div', { class: 'exp-sel-acts' });
    for (const a of itemActions(sel)) {
      actsWrap.appendChild(h('button', {
        type: 'button',
        class: `btn btn-sm ${a.danger ? 'btn-danger' : 'btn-ghost'}`,
        onClick: a.action
      }, a.label));
    }
    selectionBar.appendChild(actsWrap);
  }

  function fileIconFor(item) {
    if (item.type === 'dir') return { name: 'folder', cls: 'ico-folder' };
    if (isImageFile(item.name)) return { name: 'image', cls: 'ico-img' };
    const ext = getExt(item.name);
    if (['js', 'html', 'css', 'json', 'py', 'sh'].includes(ext)) return { name: 'fileCode', cls: 'ico-code' };
    return { name: 'file', cls: 'ico-file' };
  }

  function renderList() {
    navBack.disabled = histIdx <= 0;
    navFwd.disabled = histIdx >= history.length - 1;
    navUp.disabled = cwd === '/';
    btnPaste.classList.toggle('hidden', !os.fileClipboard || cwd === '/Trash');
    btnEmptyTrash.classList.toggle('hidden', cwd !== '/Trash');
    btnNewFolder.classList.toggle('hidden', cwd === '/Trash');
    btnNewFile.classList.toggle('hidden', cwd === '/Trash');
    btnUpload.classList.toggle('hidden', cwd === '/Trash');

    let items = [];
    try { items = os.vfs.ls(cwd); } catch { items = []; }
    if (searchQuery) {
      items = items.filter((it) => it.name.toLowerCase().includes(searchQuery));
    }

    itemsContainer.className = `exp-items exp-view-${viewMode}`;
    itemsContainer.innerHTML = '';

    if (!items.length) {
      itemsContainer.appendChild(
        h('div', { class: 'empty-state' },
          iconEl(cwd === '/Trash' ? 'trash' : 'folder', 34),
          h('p', null, searchQuery ? 'Không tìm thấy tệp nào khớp.' : (cwd === '/Trash' ? 'Thùng rác đang trống.' : 'Thư mục này đang trống.'))
        )
      );
    } else {
      for (const item of items) {
        const ico = fileIconFor(item);
        const card = h('button', {
          type: 'button',
          class: `exp-item ${selectedPath === item.path ? 'selected' : ''}`,
          onClick: (e) => {
            e.stopPropagation();
            if (selectedPath === item.path && window.innerWidth < 740) {
              if (item.type === 'dir') navigate(item.path);
              else os.openPath(item.path);
              return;
            }
            selectedPath = item.path;
            renderList();
          },
          onDblclick: () => {
            if (item.type === 'dir') navigate(item.path);
            else os.openPath(item.path);
          },
          onContextmenu: (e) => {
            e.preventDefault();
            e.stopPropagation();
            selectedPath = item.path;
            renderList();
            os.showContextMenu(e.clientX, e.clientY, itemActions(item));
          }
        },
          h('span', { class: `exp-item-icon ${ico.cls}` }, iconEl(ico.name, viewMode === 'grid' ? 30 : 18)),
          h('span', { class: 'exp-item-name' }, item.name),
          viewMode === 'list' ? h('span', { class: 'exp-item-meta' }, item.type === 'dir' ? `${item.size} mục` : formatBytes(item.size)) : null,
          viewMode === 'list' ? h('span', { class: 'exp-item-date' }, formatDateTime(item.modifiedAt)) : null
        );
        itemsContainer.appendChild(card);
      }
    }

    renderSelectionBar(items);
    statusBar.textContent = `${items.length} mục  •  ${cwd}`;
  }

  function renderAll() {
    renderSidebar();
    renderList();
  }

  itemsContainer.addEventListener('click', () => {
    if (selectedPath) { selectedPath = null; renderList(); }
  });

  const unsub = os.vfs.subscribe(() => renderAll());
  win = os.wm.open({
    appId: 'explorer',
    title: `${splitPath(cwd).name || 'Ổ đĩa gốc'} — Quản lý tệp`,
    icon: 'folder',
    width: 820,
    height: 540,
    content: root,
    onClose: () => unsub()
  });

  renderAll();
  return win;
}

// ============================================================================
// 2. TERMINAL (BASH / SHELL ẢO)
// ============================================================================
export function openTerminal(os, opts = {}) {
  let win = null;
  const session = new ShellSession({
    vfs: os.vfs,
    wm: os.wm,
    os,
    onClose: () => { if (win) os.wm.close(win.pid); }
  });
  if (opts.cwd && os.vfs.stat(opts.cwd)?.type === 'dir') {
    session.cwd = normalizePath(opts.cwd);
  }

  let histCursor = 0;

  const outputEl = h('div', { class: 'term-output', role: 'log', 'aria-live': 'polite' });
  const promptLabel = h('span', { class: 'term-prompt' }, session.getPrompt());
  const cmdInput = h('input', {
    type: 'text',
    class: 'term-input',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    placeholder: 'Nhập lệnh (vd: help, ls, neofetch)...',
    'aria-label': 'Dòng lệnh Terminal'
  });

  function appendLine(text, cls = '') {
    if (text === undefined || text === null) return;
    const pre = h('pre', { class: `term-line ${cls}` }, String(text));
    outputEl.appendChild(pre);
    outputEl.scrollTop = outputEl.scrollHeight;
  }

  async function runLine(raw) {
    const cmd = raw.trim();
    appendLine(`${session.getPrompt()} ${cmd}`, 'term-cmd-echo');
    cmdInput.value = '';
    if (!cmd) return;
    const res = await session.execute(cmd);
    histCursor = session.history.length;
    if (res.clear) {
      outputEl.innerHTML = '';
    } else {
      if (res.output) appendLine(res.output, 'term-out');
      if (res.error) appendLine(res.error, 'term-err');
    }
    promptLabel.textContent = session.getPrompt();
  }

  cmdInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      runLine(cmdInput.value);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (session.history.length && histCursor > 0) {
        histCursor--;
        cmdInput.value = session.history[histCursor];
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histCursor < session.history.length - 1) {
        histCursor++;
        cmdInput.value = session.history[histCursor];
      } else {
        histCursor = session.history.length;
        cmdInput.value = '';
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const comp = session.complete(cmdInput.value);
      if (typeof comp === 'string') {
        cmdInput.value = comp;
      } else if (Array.isArray(comp) && comp.length) {
        appendLine(comp.join('   '), 'term-hint');
      }
    } else if (e.key === 'c' && e.ctrlKey) {
      e.preventDefault();
      appendLine(`${session.getPrompt()} ${cmdInput.value}^C`, 'term-hint');
      cmdInput.value = '';
    }
  });

  const quickCmds = ['help', 'ls -l', 'tree /', 'neofetch', 'ps', 'df', 'calc 2^10 + 24'];
  const quickBar = h('div', { class: 'term-quickbar' },
    ...quickCmds.map((q) => h('button', {
      type: 'button', class: 'term-chip',
      onClick: () => { runLine(q); cmdInput.focus(); }
    }, q))
  );

  const inputRow = h('div', { class: 'term-input-row' }, promptLabel, cmdInput);
  const root = h('div', { class: 'app-terminal', onClick: () => cmdInput.focus() }, quickBar, outputEl, inputRow);

  appendLine('NovaOS Shell v2.0 — Gõ "help" để xem các lệnh hỗ trợ, hoặc bấm phím gợi ý ở trên.', 'term-banner');

  win = os.wm.open({
    appId: 'terminal',
    title: 'Terminal — NovaOS Shell',
    icon: 'terminal',
    width: 740,
    height: 470,
    content: root
  });

  setTimeout(() => cmdInput.focus(), 40);
  return win;
}

// ============================================================================
// 3. CODE STUDIO & TEXT EDITOR
// ============================================================================
export function openEditor(os, opts = {}) {
  let currentPath = opts.path ? normalizePath(opts.path) : null;
  let initialContent = '';
  if (currentPath && os.vfs.exists(currentPath)) {
    try { initialContent = os.vfs.readFile(currentPath); } catch { initialContent = ''; }
  }
  let dirty = false;
  let previewMode = false;
  let fontSize = 14;

  const textarea = h('textarea', {
    class: 'editor-textarea',
    spellcheck: 'false',
    placeholder: 'Nhập văn bản hoặc viết mã HTML / JavaScript / Markdown tại đây...'
  });
  textarea.value = initialContent;

  const lineNums = h('div', { class: 'editor-lines', 'aria-hidden': 'true' });
  const previewPane = h('div', { class: 'editor-preview hidden' });
  const consoleOut = h('div', { class: 'editor-console hidden' });
  const statusBar = h('div', { class: 'app-statusbar editor-status' });

  let win = null;

  function updateTitle() {
    if (!win) return;
    const label = currentPath ? splitPath(currentPath).name : 'Chưa đặt tên.txt';
    os.wm.updateTitle(win.pid, `${label}${dirty ? ' •' : ''} — Code Studio`);
  }

  function updateLinesAndStats() {
    const val = textarea.value;
    const count = val.split('\n').length;
    const nums = [];
    for (let i = 1; i <= count; i++) nums.push(i);
    lineNums.textContent = nums.join('\n');
    const words = val.trim() ? val.trim().split(/\s+/).length : 0;
    statusBar.textContent = `${currentPath || 'Tệp mới'}  •  ${count} dòng  •  ${words} từ  •  ${val.length} ký tự`;
  }

  async function saveFile(saveAs = false) {
    let target = currentPath;
    if (!target || saveAs) {
      const suggested = target || '/Documents/tai_lieu.txt';
      const entered = await os.prompt('Lưu tệp', 'Nhập đường dẫn lưu (vd: /Projects/app.js):', suggested);
      if (!entered) return false;
      target = normalizePath(entered);
    }
    try {
      os.vfs.writeFile(target, textarea.value);
      currentPath = target;
      dirty = false;
      updateTitle();
      updateLinesAndStats();
      os.toast(`Đã lưu ${target}`);
      return true;
    } catch (err) {
      os.toast(err.message, 'error');
      return false;
    }
  }

  async function openFromVfs() {
    const entered = await os.prompt('Mở tệp', 'Nhập đường dẫn tệp cần mở (vd: /Projects/hello.js):', currentPath || '/Documents/Chao_mung.md');
    if (!entered) return;
    const norm = normalizePath(entered);
    try {
      const text = os.vfs.readFile(norm);
      currentPath = norm;
      textarea.value = text;
      dirty = false;
      updateTitle();
      updateLinesAndStats();
    } catch (err) {
      os.toast(err.message, 'error');
    }
  }

  function renderPreview() {
    const ext = getExt(currentPath || '');
    previewPane.innerHTML = '';
    if (ext === 'html' || ext === 'htm' || textarea.value.trim().startsWith('<')) {
      const frame = h('iframe', {
        class: 'editor-iframe',
        sandbox: 'allow-scripts allow-forms allow-modals',
        title: 'Xem trước HTML'
      });
      frame.srcdoc = textarea.value;
      previewPane.appendChild(frame);
    } else {
      const mdWrap = h('div', { class: 'md-preview' });
      mdWrap.innerHTML = renderMarkdownSafe(textarea.value);
      previewPane.appendChild(mdWrap);
    }
  }

  async function runCode() {
    const ext = getExt(currentPath || '');
    if (ext === 'html' || ext === 'htm') {
      previewMode = true;
      previewPane.classList.remove('hidden');
      renderPreview();
      return;
    }
    consoleOut.classList.remove('hidden');
    consoleOut.innerHTML = '<div class="console-head">Đang chạy JavaScript trong hộp cát an toàn...</div>';
    const res = await runSandboxedJS(textarea.value, 3000);
    consoleOut.innerHTML = '';
    const head = h('div', { class: 'console-head' },
      h('span', null, res.ok ? `Hoàn tất (${res.durationMs}ms)` : `Lỗi (${res.durationMs}ms)`),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => consoleOut.classList.add('hidden') }, 'Đóng')
    );
    const body = h('div', { class: 'console-body' });
    for (const log of (res.logs || [])) {
      body.appendChild(h('div', { class: `console-line console-${log.level}` }, log.text));
    }
    if (res.result !== undefined) {
      body.appendChild(h('div', { class: 'console-line console-res' }, `=> ${res.result}`));
    }
    if (!res.ok) {
      body.appendChild(h('div', { class: 'console-line console-error' }, res.error));
    }
    if (!body.childNodes.length) {
      body.appendChild(h('div', { class: 'console-line' }, '(Không có dữ liệu in ra)'));
    }
    consoleOut.append(head, body);
  }

  textarea.addEventListener('input', () => {
    dirty = true;
    updateTitle();
    updateLinesAndStats();
    if (previewMode) renderPreview();
  });
  textarea.addEventListener('scroll', () => { lineNums.scrollTop = textarea.scrollTop; });
  textarea.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveFile(false);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const s = textarea.selectionStart;
      const end = textarea.selectionEnd;
      textarea.value = textarea.value.slice(0, s) + '  ' + textarea.value.slice(end);
      textarea.selectionStart = textarea.selectionEnd = s + 2;
      dirty = true;
      updateTitle();
    }
  });

  const toolbar = h('div', { class: 'app-toolbar' },
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => saveFile(false) }, iconEl('save', 14), 'Lưu'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => saveFile(true) }, 'Lưu thành'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: openFromVfs }, 'Mở tệp'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: runCode }, iconEl('play', 14), 'Chạy mã'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => {
        previewMode = !previewMode;
        previewPane.classList.toggle('hidden', !previewMode);
        if (previewMode) renderPreview();
      }
    }, 'Xem trước'),
    h('div', { class: 'toolbar-spacer' }),
    h('button', {
      type: 'button', class: 'icon-btn', title: 'Giảm cỡ chữ',
      onClick: () => { fontSize = Math.max(11, fontSize - 1); textarea.style.fontSize = lineNums.style.fontSize = `${fontSize}px`; }
    }, iconEl('zoomOut', 15)),
    h('button', {
      type: 'button', class: 'icon-btn', title: 'Tăng cỡ chữ',
      onClick: () => { fontSize = Math.min(22, fontSize + 1); textarea.style.fontSize = lineNums.style.fontSize = `${fontSize}px`; }
    }, iconEl('zoomIn', 15))
  );

  const editorWrap = h('div', { class: 'editor-code-wrap' }, lineNums, textarea);
  const split = h('div', { class: 'editor-split' }, editorWrap, previewPane);
  const root = h('div', { class: 'app-editor' }, toolbar, split, consoleOut, statusBar);

  win = os.wm.open({
    appId: 'editor',
    title: `${currentPath ? splitPath(currentPath).name : 'Chưa đặt tên.txt'} — Code Studio`,
    icon: 'fileCode',
    width: 840,
    height: 560,
    content: root
  });

  updateLinesAndStats();
  return win;
}

// ============================================================================
// 4. NOVA BROWSER
// ============================================================================
export function openBrowser(os, opts = {}) {
  const bookmarks = [
    { label: 'Trang chủ', url: 'nova://home' },
    { label: 'Web nội bộ', url: 'file:///Projects/trang_mau.html' },
    { label: 'Wikipedia VI', url: 'https://vi.m.wikipedia.org/wiki/Trang_Ch%C3%ADnh' },
    { label: 'Bản đồ OSM', url: 'https://www.openstreetmap.org/export/embed.html?bbox=105.78%2C20.97%2C105.90%2C21.06&layer=mapnik' },
    { label: 'Archive.org', url: 'https://archive.org/' }
  ];

  const tabs = [];
  let activeTabId = null;
  let tabSeq = 1;

  const tabsBar = h('div', { class: 'browser-tabs' });
  const urlInput = h('input', {
    type: 'text', class: 'input browser-url',
    placeholder: 'Nhập địa chỉ web (https://...) hoặc tệp nội bộ (file:///Projects/trang_mau.html)...',
    'aria-label': 'Thanh địa chỉ trình duyệt'
  });
  const noticeBar = h('div', { class: 'browser-notice hidden' });
  const viewport = h('div', { class: 'browser-viewport' });

  function normalizeUrl(raw) {
    const s = String(raw || '').trim();
    if (!s || s === 'nova://home') return 'nova://home';
    if (s.startsWith('file://')) return s;
    if (/^https?:\/\//i.test(s)) return s;
    if (s.includes('.') && !s.includes(' ')) return `https://${s}`;
    return `https://vi.m.wikipedia.org/w/index.php?search=${encodeURIComponent(s)}`;
  }

  function activeTab() {
    return tabs.find((t) => t.id === activeTabId) || tabs[0];
  }

  function createTab(initialUrl = 'nova://home') {
    const tab = {
      id: tabSeq++,
      title: 'Trang chủ',
      history: [normalizeUrl(initialUrl)],
      idx: 0
    };
    tabs.push(tab);
    activeTabId = tab.id;
    renderAll();
  }

  function navigateTab(url, push = true) {
    const tab = activeTab();
    if (!tab) return;
    const target = normalizeUrl(url);
    if (push) {
      tab.history.splice(tab.idx + 1);
      tab.history.push(target);
      tab.idx = tab.history.length - 1;
    }
    renderAll();
  }

  function renderHomePage() {
    const htmlFiles = os.vfs.search('.html', '/').filter((f) => f.type === 'file');
    const searchForm = h('form', {
      class: 'browser-home-search',
      onSubmit: (e) => {
        e.preventDefault();
        const q = searchBox.value.trim();
        if (q) navigateTab(q);
      }
    });
    const searchBox = h('input', {
      type: 'search', class: 'input',
      placeholder: 'Tìm trên Wikipedia hoặc nhập URL (vd: vi.wikipedia.org)...'
    });
    searchForm.append(searchBox, h('button', { type: 'submit', class: 'btn btn-primary' }, 'Đi tới'));

    return h('div', { class: 'browser-home' },
      h('div', { class: 'browser-home-hero' },
        h('div', { class: 'browser-home-logo' }, iconEl('globe', 32)),
        h('h2', null, 'Nova Browser'),
        h('p', null, 'Duyệt trang web nội bộ trong máy tính ảo hoặc truy cập trang công khai.')
      ),
      searchForm,
      h('div', { class: 'browser-home-section' },
        h('h3', null, 'Lối tắt nhanh'),
        h('div', { class: 'browser-shortcut-grid' },
          ...bookmarks.filter((b) => b.url !== 'nova://home').map((b) =>
            h('button', { type: 'button', class: 'browser-shortcut-card', onClick: () => navigateTab(b.url) },
              iconEl('globe', 18),
              h('span', null, b.label)
            )
          )
        )
      ),
      htmlFiles.length ? h('div', { class: 'browser-home-section' },
        h('h3', null, 'Trang HTML trên máy tính ảo'),
        h('div', { class: 'browser-shortcut-grid' },
          ...htmlFiles.map((f) =>
            h('button', { type: 'button', class: 'browser-shortcut-card', onClick: () => navigateTab(`file://${f.path}`) },
              iconEl('fileCode', 18),
              h('span', null, f.path)
            )
          )
        )
      ) : null
    );
  }

  function renderAll() {
    const tab = activeTab();
    if (!tab) return;
    const curUrl = tab.history[tab.idx];
    urlInput.value = curUrl;

    if (curUrl === 'nova://home') tab.title = 'Trang chủ';
    else if (curUrl.startsWith('file://')) tab.title = splitPath(curUrl.slice(7)).name || 'Tệp nội bộ';
    else {
      try { tab.title = new URL(curUrl).hostname.replace(/^www\./, ''); }
      catch { tab.title = curUrl.slice(0, 20); }
    }

    tabsBar.innerHTML = '';
    for (const t of tabs) {
      tabsBar.appendChild(h('div', {
        class: `browser-tab ${t.id === activeTabId ? 'active' : ''}`,
        onClick: () => { activeTabId = t.id; renderAll(); }
      },
        h('span', { class: 'browser-tab-title' }, t.title),
        tabs.length > 1 ? h('button', {
          type: 'button', class: 'browser-tab-close', 'aria-label': 'Đóng tab',
          onClick: (e) => {
            e.stopPropagation();
            const i = tabs.findIndex((x) => x.id === t.id);
            tabs.splice(i, 1);
            if (activeTabId === t.id) activeTabId = tabs[Math.max(0, i - 1)].id;
            renderAll();
          }
        }, iconEl('x', 12)) : null
      ));
    }
    tabsBar.appendChild(h('button', {
      type: 'button', class: 'icon-btn browser-new-tab', title: 'Tab mới',
      onClick: () => createTab('nova://home')
    }, iconEl('plus', 15)));

    viewport.innerHTML = '';
    noticeBar.classList.add('hidden');
    noticeBar.innerHTML = '';

    if (curUrl === 'nova://home') {
      viewport.appendChild(renderHomePage());
    } else if (curUrl.startsWith('file://')) {
      const vPath = normalizePath(curUrl.slice(7));
      try {
        const html = os.vfs.readFile(vPath);
        const frame = h('iframe', {
          class: 'browser-iframe',
          sandbox: 'allow-scripts allow-forms allow-modals',
          title: vPath
        });
        frame.srcdoc = html;
        viewport.appendChild(frame);
      } catch (err) {
        viewport.appendChild(h('div', { class: 'empty-state' }, iconEl('file', 32), h('p', null, err.message)));
      }
    } else {
      noticeBar.classList.remove('hidden');
      noticeBar.append(
        h('span', null, 'Một số website lớn chặn nhúng khung (X-Frame-Options). Nếu trang trắng, bấm:'),
        h('a', {
          class: 'btn btn-ghost btn-sm',
          href: curUrl, target: '_blank', rel: 'noopener noreferrer'
        }, iconEl('external', 13), 'Mở tab ngoài')
      );
      const frame = h('iframe', {
        class: 'browser-iframe',
        src: curUrl,
        sandbox: 'allow-scripts allow-forms allow-same-origin allow-popups',
        referrerpolicy: 'no-referrer',
        title: tab.title
      });
      viewport.appendChild(frame);
    }
  }

  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') navigateTab(urlInput.value);
  });

  const navBar = h('div', { class: 'app-toolbar browser-navbar' },
    h('button', {
      type: 'button', class: 'icon-btn', title: 'Lùi lại',
      onClick: () => { const t = activeTab(); if (t && t.idx > 0) { t.idx--; renderAll(); } }
    }, iconEl('chevLeft', 16)),
    h('button', {
      type: 'button', class: 'icon-btn', title: 'Tiến tới',
      onClick: () => { const t = activeTab(); if (t && t.idx < t.history.length - 1) { t.idx++; renderAll(); } }
    }, iconEl('chevRight', 16)),
    h('button', { type: 'button', class: 'icon-btn', title: 'Tải lại', onClick: () => renderAll() }, iconEl('refresh', 15)),
    h('button', { type: 'button', class: 'icon-btn', title: 'Trang chủ', onClick: () => navigateTab('nova://home') }, iconEl('home', 15)),
    urlInput
  );

  const bmBar = h('div', { class: 'browser-bookmarks' },
    ...bookmarks.map((b) => h('button', {
      type: 'button', class: 'browser-bm-btn',
      onClick: () => navigateTab(b.url)
    }, b.label))
  );

  const root = h('div', { class: 'app-browser' }, tabsBar, navBar, bmBar, noticeBar, viewport);
  createTab(opts.url || 'nova://home');

  return os.wm.open({
    appId: 'browser',
    title: 'Nova Browser',
    icon: 'globe',
    width: 900,
    height: 600,
    content: root
  });
}
