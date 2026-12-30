// Core OS Applications & 28-App Catalog: Finder (+ Spacebar Quick Look), Terminal, Code Studio Pro IDE, Safari

import {
  h, iconEl, appIconEl, formatBytes, formatDateTime,
  getExt, isImageFile, renderMarkdownSafe, runSandboxedJS
} from './utils.js?v=6.3';
import { normalizePath, splitPath } from './vfs.js';
import { ShellSession } from './shell.js';
import { runPythonWasm } from './apps-pro.js';
import { isBinaryFileName, guessMime, createZip, highlightCodeHtml } from './file-codecs.js';
import { openQuickLook } from './apps-essential.js';
import {
  searchLiveWeb, fetchWikiArticle, searchWebResultsLive,
  searchYouTubeLive, fetchWebPageReader
} from './web-search.js?v=6.3';

export const APP_CATALOG = [
  { id: 'antigravity', name: 'Antigravity', icon: 'sparkles', category: 'Trí tuệ AI', pinned: true, desktop: true },
  { id: 'chatgpt', name: 'ChatGPT', icon: 'bot', category: 'Trí tuệ AI', pinned: true, desktop: true },
  { id: 'deepseek', name: 'DeepSeek', icon: 'bot', category: 'Trí tuệ AI', pinned: true, desktop: true },
  { id: 'claude', name: 'Claude AI', icon: 'sparkles', category: 'Trí tuệ AI', pinned: false, desktop: true },
  { id: 'gemini', name: 'Gemini AI', icon: 'sparkles', category: 'Trí tuệ AI', pinned: false, desktop: true },
  { id: 'grok', name: 'Grok AI', icon: 'zap', category: 'Trí tuệ AI', pinned: false, desktop: true },
  { id: 'browser', name: 'Chrome', icon: 'globe', category: 'Google', pinned: true, desktop: true },
  { id: 'youtube', name: 'YouTube', icon: 'play', category: 'Google', pinned: true, desktop: true },
  { id: 'gdrive', name: 'Google Drive', icon: 'cloud', category: 'Google', pinned: true, desktop: true },
  { id: 'gtranslate', name: 'Google Dịch', icon: 'globe', category: 'Google', pinned: false, desktop: true },
  { id: 'gmaps', name: 'Google Maps', icon: 'globe', category: 'Google', pinned: false, desktop: true },
  { id: 'gmail', name: 'Gmail', icon: 'globe', category: 'Google', pinned: false, desktop: true },
  { id: 'explorer', name: 'File Explorer', icon: 'folder', category: 'Hệ thống', pinned: true, desktop: true },
  { id: 'filereader', name: 'Đọc Tệp Pro', icon: 'bookOpen', category: 'Văn phòng', pinned: true, desktop: true },
  { id: 'word', name: 'Word (Pages)', icon: 'doc', category: 'Văn phòng', pinned: false, desktop: false },
  { id: 'sheet', name: 'Excel (Numbers)', icon: 'table', category: 'Văn phòng', pinned: false, desktop: false },
  { id: 'keynote', name: 'PowerPoint', icon: 'slide', category: 'Văn phòng', pinned: true, desktop: true },
  { id: 'editor', name: 'Code Studio Pro', icon: 'fileCode', category: 'Lập trình', pinned: true, desktop: true },
  { id: 'exerunner', name: 'Cài đặt EXE', icon: 'package', category: 'Hệ thống', pinned: true, desktop: true },
  { id: 'terminal', name: 'Terminal', icon: 'terminal', category: 'Lập trình', pinned: false, desktop: true },
  { id: 'linuxvm', name: 'Linux VM (x86)', icon: 'cpu', category: 'Hệ thống', pinned: false, desktop: false },
  { id: 'skillhub', name: 'Skill & Agent Hub', icon: 'sparkles', category: 'Hệ thống', pinned: true, desktop: true },
  { id: 'appstore', name: 'App Store', icon: 'store', category: 'Hệ thống', pinned: true, desktop: true },
  { id: 'music', name: 'Nhạc', icon: 'music', category: 'Đa phương tiện', pinned: true, desktop: false },
  { id: 'paint', name: 'Paint Studio', icon: 'palette', category: 'Đa phương tiện', pinned: false, desktop: false },
  { id: 'camera', name: 'Camera & Ghi âm', icon: 'camera', category: 'Đa phương tiện', pinned: false, desktop: false },
  { id: 'viewer', name: 'Ảnh', icon: 'image', category: 'Đa phương tiện', pinned: false, desktop: false },
  { id: 'notes', name: 'Ghi chú', icon: 'note', category: 'Văn phòng', pinned: true, desktop: false },
  { id: 'calendar', name: 'Lịch', icon: 'calendar', category: 'Văn phòng', pinned: false, desktop: false },
  { id: 'weather', name: 'Thời tiết', icon: 'cloud', category: 'Tiện ích', pinned: false, desktop: false },
  { id: 'calculator', name: 'Máy tính', icon: 'calculator', category: 'Tiện ích', pinned: false, desktop: false },
  { id: 'tools', name: 'Tiện ích Mac', icon: 'wrench', category: 'Tiện ích', pinned: false, desktop: false },
  { id: 'arcade', name: 'Trò chơi', icon: 'gamepad', category: 'Giải trí', pinned: true, desktop: false },
  { id: 'taskmgr', name: 'Giám sát HĐ', icon: 'activity', category: 'Hệ thống', pinned: false, desktop: false },
  { id: 'settings', name: 'Cài đặt', icon: 'settings', category: 'Hệ thống', pinned: true, desktop: false },
  // Optional Mac App Store installable apps
  { id: 'pomodoro', name: 'Pomodoro', icon: 'activity', category: 'Năng suất', pinned: false, desktop: false, storeOnly: true },
  { id: 'kanban', name: 'Kanban Dự án', icon: 'layers', category: 'Văn phòng', pinned: false, desktop: false, storeOnly: true },
  { id: 'typing', name: 'Luyện gõ 10 ngón', icon: 'edit', category: 'Học tập', pinned: false, desktop: false, storeOnly: true },
  { id: 'diff', name: 'So sánh Mã', icon: 'fileCode', category: 'Lập trình', pinned: false, desktop: false, storeOnly: true }
];

// ============================================================================
// 1. FILE EXPLORER (WITH IMAGE THUMBNAILS, SPACEBAR QUICK LOOK, 50MB BINARY UPLOAD)
// ============================================================================
export function openExplorer(os, opts = {}) {
  let cwd = normalizePath(opts.path || '/Desktop');
  if (!os.vfs.exists(cwd) || os.vfs.stat(cwd)?.type !== 'dir') cwd = '/Desktop';

  const history = [cwd];
  let histIdx = 0;
  let viewMode = 'grid';
  let sortBy = 'name';
  let searchQuery = '';
  let selectedPath = null;

  const sidebarItems = [
    { path: '/Desktop', label: 'Màn hình chính', icon: 'os' },
    { path: '/Documents', label: 'Tài liệu', icon: 'file' },
    { path: '/Downloads', label: 'Tải xuống', icon: 'download' },
    { path: '/Projects', label: 'Dự án Code', icon: 'fileCode' },
    { path: '/Applications', label: 'Ứng dụng đã cài', icon: 'package' },
    { path: '/Pictures', label: 'Hình ảnh', icon: 'image' },
    { path: '/Music', label: 'Âm nhạc', icon: 'music' },
    { path: '/Trash', label: 'Thùng rác', icon: 'trash' }
  ];

  const root = h('div', { class: 'app-explorer', tabindex: '0' });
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
  const sortSelect = h('select', {
    class: 'input exp-sort', 'aria-label': 'Sắp xếp tệp',
    onChange: () => { sortBy = sortSelect.value; renderList(); }
  },
    h('option', { value: 'name' }, 'Tên A–Z'),
    h('option', { value: 'date' }, 'Mới nhất'),
    h('option', { value: 'size' }, 'Kích thước')
  );

  async function importHostFiles(fileList) {
    const files = Array.from(fileList || []);
    for (const file of files) {
      if (file.size > 50 * 1024 * 1024) {
        os.toast(`"${file.name}" vượt quá 50 MB`, 'error');
        continue;
      }
      try {
        const isBinary = isBinaryFileName(file.name, file.type);
        const content = await new Promise((res, rej) => {
          const reader = new FileReader();
          reader.onload = () => res(reader.result);
          reader.onerror = () => rej(new Error('Không thể đọc tệp'));
          if (isBinary) reader.readAsDataURL(file);
          else reader.readAsText(file);
        });
        const dest = os.vfs.uniquePath(cwd === '/Trash' ? '/Downloads' : cwd, file.name);
        os.vfs.writeFile(dest, content, file.type || guessMime(file.name));
        os.toast(`Đã lưu "${file.name}" vào ${dest} (IndexedDB)`);
      } catch (err) {
        os.toast(err.message, 'error');
      }
    }
  }

  const fileUploadInput = h('input', {
    type: 'file', multiple: true, class: 'hidden',
    onChange: async () => { await importHostFiles(fileUploadInput.files); fileUploadInput.value = ''; }
  });

  const btnNewFolder = h('button', {
    type: 'button', class: 'btn btn-ghost btn-sm',
    onClick: async () => {
      const name = await os.prompt('Tạo thư mục mới', 'Nhập tên thư mục:', 'Thu_muc_moi');
      if (!name) return;
      try { os.vfs.mkdir(normalizePath(name, cwd)); os.toast(`Đã tạo thư mục "${name}"`); }
      catch (err) { os.toast(err.message, 'error'); }
    }
  }, iconEl('plus', 14), 'Thư mục');

  const btnNewFile = h('button', {
    type: 'button', class: 'btn btn-ghost btn-sm',
    onClick: async () => {
      const name = await os.prompt('Tạo tệp mới', 'Nhập tên tệp (vd: ghichu.txt, baocao.ndoc, bang.csv):', 'tep_moi.txt');
      if (!name) return;
      try { os.vfs.writeFile(normalizePath(name, cwd), ''); os.toast(`Đã tạo tệp "${name}"`); }
      catch (err) { os.toast(err.message, 'error'); }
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
        if (clip.mode === 'cut') { os.vfs.move(clip.path, cwd); os.fileClipboard = null; }
        else os.vfs.copy(clip.path, cwd);
        os.toast('Đã dán vào ' + cwd);
      } catch (err) { os.toast(err.message, 'error'); }
    }
  }, iconEl('copy', 14), 'Dán');

  const btnEmptyTrash = h('button', {
    type: 'button', class: 'btn btn-danger btn-sm hidden',
    onClick: async () => {
      const ok = await os.confirm('Dọn sạch Thùng rác', 'Xóa vĩnh viễn toàn bộ tệp trong Thùng rác?');
      if (!ok) return;
      os.vfs.emptyTrash();
      os.toast('Đã dọn sạch Thùng rác');
    }
  }, iconEl('trash', 14), 'Dọn thùng rác');

  const btnToggleView = h('button', {
    type: 'button', class: 'icon-btn', title: 'Đổi chế độ Lưới / Danh sách',
    onClick: () => { viewMode = viewMode === 'grid' ? 'list' : 'grid'; renderList(); }
  }, iconEl('list', 16));

  const toolbar = h('div', { class: 'app-toolbar exp-toolbar' },
    h('div', { class: 'toolbar-group' }, navBack, navFwd, navUp),
    pathInput, searchInput, sortSelect, btnToggleView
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
  root.append(toolbar, h('div', { class: 'exp-body' }, sidebar, mainPane), statusBar);

  // Drag & Drop real files straight into Explorer
  itemsContainer.addEventListener('dragover', (e) => { e.preventDefault(); itemsContainer.classList.add('drag-over'); });
  itemsContainer.addEventListener('dragleave', () => itemsContainer.classList.remove('drag-over'));
  itemsContainer.addEventListener('drop', async (e) => {
    e.preventDefault();
    itemsContainer.classList.remove('drag-over');
    if (e.dataTransfer?.files?.length) await importHostFiles(e.dataTransfer.files);
  });

  let win = null;

  function navigate(targetPath, pushHist = true) {
    const norm = normalizePath(targetPath);
    if (!os.vfs.exists(norm) || os.vfs.stat(norm)?.type !== 'dir') return;
    cwd = norm;
    selectedPath = null;
    if (pushHist) { history.splice(histIdx + 1); history.push(norm); histIdx = history.length - 1; }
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
    if (content.startsWith('data:')) a.href = content;
    else {
      const blob = new Blob([content], { type: st.mime || 'text/plain;charset=utf-8' });
      a.href = URL.createObjectURL(blob);
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
    a.download = st.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    os.toast(`Đang tải "${st.name}" về máy thật`);
  }

  function itemActions(item) {
    const actions = [];
    if (cwd === '/Trash') {
      actions.push({ label: 'Khôi phục', icon: 'restore', action: () => os.toast(`Đã khôi phục về ${os.vfs.restore(item.path)}`) });
      actions.push({
        label: 'Xóa vĩnh viễn', icon: 'trash', danger: true,
        action: async () => { if (await os.confirm('Xóa vĩnh viễn', `Xóa vĩnh viễn "${item.name}"?`)) os.vfs.remove(item.path, true); }
      });
      return actions;
    }
    actions.push({
      label: 'Mở', icon: item.type === 'dir' ? 'folder' : 'external',
      action: () => { if (item.type === 'dir') navigate(item.path); else os.openPath(item.path); }
    });
    if (item.type === 'file') {
      actions.push({ label: 'Xem nhanh (Space)', icon: 'eye', action: () => openQuickLook(os, item.path) });
      actions.push({ label: 'Ghim lên Dynamic Island', icon: 'pin', action: () => os.dynamicIsland?.addFileToShelf(item.path) });
    }
    if (item.type === 'file' && getExt(item.name) === 'html') {
      actions.push({ label: 'Mở bằng Trình duyệt', icon: 'globe', action: () => os.openApp('browser', { url: `file://${item.path}` }) });
    }
    actions.push({
      label: 'Đổi tên', icon: 'edit',
      action: async () => {
        const next = await os.prompt('Đổi tên', `Nhập tên mới cho "${item.name}":`, item.name);
        if (!next || next === item.name) return;
        try { os.vfs.rename(item.path, next); os.toast('Đã đổi tên'); } catch (err) { os.toast(err.message, 'error'); }
      }
    });
    actions.push({ label: 'Sao chép', icon: 'copy', action: () => { os.fileClipboard = { mode: 'copy', path: item.path }; os.toast(`Đã sao chép "${item.name}"`); renderAll(); } });
    actions.push({ label: 'Cắt', icon: 'copy', action: () => { os.fileClipboard = { mode: 'cut', path: item.path }; os.toast(`Đã cắt "${item.name}"`); renderAll(); } });
    if (item.type === 'file') {
      actions.push({ label: 'Tải về máy thật', icon: 'download', action: () => downloadToHost(item.path) });
    }
    actions.push({
      label: 'Thuộc tính', icon: 'info',
      action: () => os.alert(
        `Thuộc tính — ${item.name}`,
        `Đường dẫn: ${item.path}\nLoại: ${item.type === 'dir' ? 'Thư mục' : item.mime}\nKích thước: ${item.type === 'dir' ? `${item.size} mục` : formatBytes(item.size)}\nSửa đổi: ${formatDateTime(item.modifiedAt)}`
      )
    });
    actions.push({
      label: 'Xóa vào Thùng rác', icon: 'trash', danger: true,
      action: () => { os.vfs.remove(item.path, false); os.toast(`Đã chuyển "${item.name}" vào Thùng rác`); }
    });
    return actions;
  }

  function renderSidebar() {
    sidebarList.innerHTML = '';
    for (const s of sidebarItems) {
      sidebarList.appendChild(h('button', {
        type: 'button',
        class: `exp-side-btn ${cwd === s.path ? 'active' : ''}`,
        onClick: () => navigate(s.path)
      }, iconEl(s.icon, 16), h('span', null, s.label)));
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

  function fileIconFor(item) {
    if (item.type === 'dir') return { name: 'folder', cls: 'ico-folder' };
    if (isImageFile(item.name)) return { name: 'image', cls: 'ico-img' };
    const ext = getExt(item.name);
    if (ext === 'ndoc' || ext === 'docx') return { name: 'doc', cls: 'ico-word' };
    if (ext === 'csv' || ext === 'xlsx') return { name: 'table', cls: 'ico-sheet' };
    if (ext === 'pptx' || item.name.endsWith('.keynote.json')) return { name: 'slide', cls: 'ico-word' };
    if (ext === 'pdf') return { name: 'bookOpen', cls: 'ico-img' };
    if (ext === 'zip') return { name: 'archive', cls: 'ico-folder' };
    if (['exe', 'com', 'msi', 'napp'].includes(ext)) return { name: 'package', cls: 'ico-code' };
    if (['js', 'html', 'css', 'json', 'py', 'sh', 'ts', 'sql', 'md'].includes(ext)) return { name: 'fileCode', cls: 'ico-code' };
    return { name: 'file', cls: 'ico-file' };
  }

  function renderSelectionBar(items) {
    const sel = items.find((i) => i.path === selectedPath);
    if (!sel) { selectionBar.classList.add('hidden'); selectionBar.innerHTML = ''; return; }
    selectionBar.classList.remove('hidden');
    selectionBar.innerHTML = '';
    selectionBar.appendChild(h('span', { class: 'exp-sel-name' }, sel.name));
    const actsWrap = h('div', { class: 'exp-sel-acts' });
    for (const a of itemActions(sel)) {
      actsWrap.appendChild(h('button', {
        type: 'button', class: `btn btn-sm ${a.danger ? 'btn-danger' : 'btn-ghost'}`, onClick: a.action
      }, a.label));
    }
    selectionBar.appendChild(actsWrap);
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
    if (searchQuery) items = items.filter((it) => it.name.toLowerCase().includes(searchQuery));
    if (sortBy === 'date') items.sort((a, b) => (b.modifiedAt || 0) - (a.modifiedAt || 0));
    else if (sortBy === 'size') items.sort((a, b) => (b.size || 0) - (a.size || 0));

    itemsContainer.className = `exp-items exp-view-${viewMode}`;
    itemsContainer.innerHTML = '';

    if (!items.length) {
      itemsContainer.appendChild(
        h('div', { class: 'empty-state' },
          iconEl(cwd === '/Trash' ? 'trash' : 'folder', 34),
          h('p', null, searchQuery ? 'Không tìm thấy tệp nào khớp.' : (cwd === '/Trash' ? 'Thùng rác đang trống.' : 'Thư mục trống — kéo thả tệp (tới 50 MB) từ máy vào đây để tải lên.'))
        )
      );
    } else {
      for (const item of items) {
        const ico = fileIconFor(item);
        let visual = h('span', { class: `exp-item-icon ${ico.cls}` }, iconEl(ico.name, viewMode === 'grid' ? 32 : 18));
        if (viewMode === 'grid' && item.type === 'file' && isImageFile(item.name)) {
          try {
            const src = os.vfs.readFile(item.path);
            if (src.startsWith('data:image/')) {
              visual = h('img', { class: 'exp-thumb', src, alt: item.name });
            }
          } catch { /* fallback icon */ }
        }
        itemsContainer.appendChild(h('button', {
          type: 'button',
          class: `exp-item ${selectedPath === item.path ? 'selected' : ''}`,
          onClick: (e) => {
            e.stopPropagation();
            if (selectedPath === item.path && window.innerWidth < 740) {
              if (item.type === 'dir') navigate(item.path); else os.openPath(item.path);
              return;
            }
            selectedPath = item.path;
            renderList();
          },
          onDblclick: () => { if (item.type === 'dir') navigate(item.path); else os.openPath(item.path); },
          onContextmenu: (e) => {
            e.preventDefault(); e.stopPropagation();
            selectedPath = item.path; renderList();
            os.showContextMenu(e.clientX, e.clientY, itemActions(item));
          }
        },
          visual,
          h('span', { class: 'exp-item-name' }, item.name),
          viewMode === 'list' ? h('span', { class: 'exp-item-meta' }, item.type === 'dir' ? `${item.size} mục` : formatBytes(item.size)) : null,
          viewMode === 'list' ? h('span', { class: 'exp-item-date' }, formatDateTime(item.modifiedAt)) : null
        ));
      }
    }
    renderSelectionBar(items);
    statusBar.textContent = `${items.length} mục  •  ${cwd}  •  Chọn tệp rồi bấm phím Space để Xem nhanh`;
  }

  function renderAll() { renderSidebar(); renderList(); }
  itemsContainer.addEventListener('click', () => { if (selectedPath) { selectedPath = null; renderList(); } });
  root.addEventListener('keydown', (e) => {
    if (e.key === ' ' && selectedPath && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      const st = os.vfs.stat(selectedPath);
      if (st && st.type === 'file') { e.preventDefault(); openQuickLook(os, selectedPath); }
    }
  });

  const unsub = os.vfs.subscribe(() => renderAll());
  win = os.wm.open({
    appId: 'explorer',
    title: `${splitPath(cwd).name || 'Ổ đĩa gốc'} — Quản lý tệp`,
    icon: 'folder',
    width: 880,
    height: 570,
    content: root,
    onClose: () => unsub()
  });
  win.getSessionState = () => ({ path: cwd });

  renderAll();
  return win;
}

// ============================================================================
// 2. TERMINAL (NOVAOS SHELL + MATRIX EFFECT)
// ============================================================================
export function openTerminal(os, opts = {}) {
  let win = null;
  let matrixTimer = null;
  const session = new ShellSession({
    vfs: os.vfs,
    wm: os.wm,
    os,
    onClose: () => { if (win) os.wm.close(win.pid); }
  });
  if (opts.cwd && os.vfs.stat(opts.cwd)?.type === 'dir') session.cwd = normalizePath(opts.cwd);

  let histCursor = 0;
  const outputEl = h('div', { class: 'term-output', role: 'log', 'aria-live': 'polite' });
  const promptLabel = h('span', { class: 'term-prompt' }, session.getPrompt());
  const cmdInput = h('input', {
    type: 'text', class: 'term-input', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
    placeholder: 'Nhập lệnh (help, ls -l, neofetch, layout macos, matrix)...',
    'aria-label': 'Dòng lệnh Terminal'
  });

  const matrixOverlay = h('canvas', { class: 'term-matrix hidden', title: 'Bấm để thoát Matrix' });
  function stopMatrix() {
    if (matrixTimer) { clearInterval(matrixTimer); matrixTimer = null; }
    matrixOverlay.classList.add('hidden');
  }
  matrixOverlay.addEventListener('click', stopMatrix);

  function startMatrix() {
    stopMatrix();
    matrixOverlay.classList.remove('hidden');
    const rect = outputEl.getBoundingClientRect();
    matrixOverlay.width = Math.max(300, Math.round(rect.width));
    matrixOverlay.height = Math.max(200, Math.round(rect.height));
    const ctx = matrixOverlay.getContext('2d');
    const cols = Math.floor(matrixOverlay.width / 14);
    const drops = Array(cols).fill(1);
    const chars = '01NOVAOSABCDEFGHIJKLMNOPQRSTUVWXYZ#$%*';
    matrixTimer = setInterval(() => {
      ctx.fillStyle = 'rgba(7, 11, 18, 0.08)';
      ctx.fillRect(0, 0, matrixOverlay.width, matrixOverlay.height);
      ctx.fillStyle = '#10b981';
      ctx.font = '13px monospace';
      drops.forEach((y, i) => {
        ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * 14, y * 14);
        if (y * 14 > matrixOverlay.height && Math.random() > 0.97) drops[i] = 0;
        drops[i]++;
      });
    }, 45);
  }

  function appendLine(text, cls = '') {
    if (text === undefined || text === null) return;
    outputEl.appendChild(h('pre', { class: `term-line ${cls}` }, String(text)));
    outputEl.scrollTop = outputEl.scrollHeight;
  }

  async function runLine(raw) {
    stopMatrix();
    const cmd = raw.trim();
    appendLine(`${session.getPrompt()} ${cmd}`, 'term-cmd-echo');
    cmdInput.value = '';
    if (!cmd) return;
    if (cmd === 'matrix') {
      appendLine('Đang chạy hiệu ứng Matrix — chạm vào màn hình hoặc nhập lệnh khác để thoát.', 'term-hint');
      startMatrix();
      return;
    }
    const res = await session.execute(cmd);
    histCursor = session.history.length;
    if (res.clear) outputEl.innerHTML = '';
    else {
      if (res.output) appendLine(res.output, 'term-out');
      if (res.error) appendLine(res.error, 'term-err');
    }
    promptLabel.textContent = session.getPrompt();
  }

  cmdInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') runLine(cmdInput.value);
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (session.history.length && histCursor > 0) cmdInput.value = session.history[--histCursor]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); histCursor < session.history.length - 1 ? (cmdInput.value = session.history[++histCursor]) : (histCursor = session.history.length, cmdInput.value = ''); }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const comp = session.complete(cmdInput.value);
      if (typeof comp === 'string') cmdInput.value = comp;
      else if (Array.isArray(comp) && comp.length) appendLine(comp.join('   '), 'term-hint');
    } else if (e.key === 'c' && e.ctrlKey) { e.preventDefault(); stopMatrix(); appendLine(`${session.getPrompt()} ${cmdInput.value}^C`, 'term-hint'); cmdInput.value = ''; }
  });

  const quickCmds = ['help', 'neofetch', 'ls -l', 'tree /', 'ps', 'df', 'layout macos', 'layout win11', 'matrix'];
  const quickBar = h('div', { class: 'term-quickbar' },
    ...quickCmds.map((q) => h('button', { type: 'button', class: 'term-chip', onClick: () => { runLine(q); cmdInput.focus(); } }, q))
  );

  const stage = h('div', { class: 'term-stage' }, outputEl, matrixOverlay);
  const root = h('div', { class: 'app-terminal', onClick: () => cmdInput.focus() }, quickBar, stage, h('div', { class: 'term-input-row' }, promptLabel, cmdInput));
  appendLine('NovaOS Shell v2.5 — Hỗ trợ lệnh hệ thống, ống dẫn |, chuyển hướng > và chuyển giao diện layout macos / win11.', 'term-banner');

  win = os.wm.open({
    appId: 'terminal',
    title: 'Terminal — NovaOS Shell',
    icon: 'terminal',
    width: 760,
    height: 490,
    content: root,
    onClose: () => stopMatrix()
  });

  setTimeout(() => cmdInput.focus(), 40);
  return win;
}

// ============================================================================
// 3. CODE STUDIO PRO (VS CODE-STYLE MULTI-TAB IDE + SYNTAX + PROJECT TEMPLATES)
// ============================================================================
export function openEditor(os, opts = {}) {
  const defaultPath = os.vfs.exists('/Projects/web_demo/index.html') ? '/Projects/web_demo/index.html' : '/Projects/hello.js';
  let treeRoot = '/Projects';
  let showSidebar = true;
  let showFind = false;
  let previewMode = false;
  let fontSize = 13.5;
  let win = null;

  // Multi-tab state (restorable from saved session!)
  const tabs = [];
  let activeTabPath = null;

  function loadTab(path, contentOverride = null) {
    const norm = normalizePath(path);
    const existing = tabs.find((t) => t.path === norm);
    if (existing) {
      activeTabPath = norm;
      syncEditorFromActive();
      return;
    }
    let content = contentOverride;
    if (content === null) {
      try { content = os.vfs.exists(norm) ? os.vfs.readFile(norm) : ''; } catch { content = ''; }
    }
    tabs.push({ path: norm, content: String(content ?? ''), dirty: contentOverride !== null });
    activeTabPath = norm;
    syncEditorFromActive();
  }

  function currentTab() {
    return tabs.find((t) => t.path === activeTabPath) || tabs[0] || null;
  }

  const sidebarEl = h('aside', { class: 'ide-sidebar' });
  const treeListEl = h('div', { class: 'ide-tree' });
  const tabsBarEl = h('div', { class: 'ide-tabs' });
  const findBarEl = h('div', { class: 'ide-findbar hidden' });
  const findIn = h('input', { type: 'text', class: 'input ide-find-in', placeholder: 'Tìm kiếm (Ctrl+F)...' });
  const repIn = h('input', { type: 'text', class: 'input ide-find-in', placeholder: 'Thay thế bằng...' });
  const lineNums = h('div', { class: 'editor-lines', 'aria-hidden': 'true' });
  const highlightPre = h('pre', { class: 'editor-highlight mono', 'aria-hidden': 'true' });
  const textarea = h('textarea', {
    class: 'editor-textarea ide-textarea-overlay',
    spellcheck: 'false',
    autocomplete: 'off',
    autocapitalize: 'off',
    placeholder: 'Nhập mã HTML / CSS / JavaScript / Python / JSON / Markdown...'
  });
  const previewPane = h('div', { class: 'editor-preview hidden' });
  const consoleOut = h('div', { class: 'editor-console hidden' });
  const statusBar = h('div', { class: 'app-statusbar editor-status' });

  function updateTitle() {
    const t = currentTab();
    if (!win) return;
    const label = t ? splitPath(t.path).name : 'Chưa đặt tên.txt';
    os.wm.updateTitle(win.pid, `${label}${t?.dirty ? ' •' : ''} — Code Studio Pro`);
  }

  function renderHighlightAndLines() {
    const t = currentTab();
    const val = textarea.value;
    const ext = getExt(t?.path || 'js');
    highlightPre.innerHTML = highlightCodeHtml(val, ext) + '\n';
    const count = val.split('\n').length;
    const nums = [];
    for (let i = 1; i <= count; i++) nums.push(i);
    lineNums.textContent = nums.join('\n');
    const langLabel = (ext || 'TXT').toUpperCase();
    statusBar.textContent = `${t?.path || 'Tệp mới'}  •  ${langLabel}  •  ${count} dòng  •  ${val.length} ký tự  •  Ctrl+S Lưu • Ctrl+F Tìm`;
  }

  function renderTabs() {
    tabsBarEl.innerHTML = '';
    for (const t of tabs) {
      const name = splitPath(t.path).name || t.path;
      tabsBarEl.appendChild(h('div', {
        class: `ide-tab ${t.path === activeTabPath ? 'active' : ''}`,
        onClick: () => { activeTabPath = t.path; syncEditorFromActive(); }
      },
        iconEl('fileCode', 12),
        h('span', null, `${name}${t.dirty ? ' •' : ''}`),
        h('button', {
          type: 'button', class: 'ide-tab-close', title: 'Đóng tab',
          onClick: (e) => {
            e.stopPropagation();
            const idx = tabs.findIndex((x) => x.path === t.path);
            if (idx >= 0) tabs.splice(idx, 1);
            if (!tabs.length) loadTab(defaultPath);
            else {
              if (activeTabPath === t.path) activeTabPath = tabs[Math.max(0, idx - 1)].path;
              syncEditorFromActive();
            }
          }
        }, '×')
      ));
    }
  }

  function renderTree() {
    treeListEl.innerHTML = '';
    const walk = (dirPath, depth = 0) => {
      let items = [];
      try { items = os.vfs.ls(dirPath); } catch { return; }
      for (const it of items) {
        if (it.type === 'dir') {
          treeListEl.appendChild(h('div', {
            class: 'ide-tree-dir',
            style: { paddingLeft: `${8 + depth * 12}px` }
          }, iconEl('folder', 13), h('span', null, it.name)));
          if (depth < 3) walk(it.path, depth + 1);
        } else {
          treeListEl.appendChild(h('button', {
            type: 'button',
            class: `ide-tree-file ${it.path === activeTabPath ? 'active' : ''}`,
            style: { paddingLeft: `${12 + depth * 12}px` },
            onClick: () => loadTab(it.path)
          }, iconEl('fileCode', 12), h('span', null, it.name)));
        }
      }
    };
    walk(treeRoot, 0);
  }

  function syncEditorFromActive() {
    const t = currentTab();
    textarea.value = t ? t.content : '';
    renderTabs();
    renderTree();
    updateTitle();
    renderHighlightAndLines();
    if (previewMode) renderPreview();
    os.scheduleSessionSave?.();
  }

  async function saveFile(saveAs = false) {
    const t = currentTab();
    let target = t?.path;
    if (!target || saveAs) {
      const entered = await os.prompt('Lưu tệp mã nguồn', 'Đường dẫn lưu (vd: /Projects/app.js):', target || '/Projects/script.js');
      if (!entered) return false;
      target = normalizePath(entered);
    }
    try {
      const { dir } = splitPath(target);
      if (!os.vfs.exists(dir)) os.vfs.mkdir(dir, true);
      os.vfs.writeFile(target, textarea.value, guessMime(target));
      if (t) { t.path = target; t.content = textarea.value; t.dirty = false; activeTabPath = target; }
      syncEditorFromActive();
      os.toast(`Đã lưu ${target}`);
      return true;
    } catch (err) { os.toast(err.message, 'error'); return false; }
  }

  // Smart multi-file HTML preview: auto-inlines relative local CSS & JS from same VFS folder!
  function buildBundledHtml(htmlSrc, filePath) {
    const baseDir = filePath ? splitPath(filePath).dir : '/Projects';
    let out = String(htmlSrc);
    out = out.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi, (m, href) => {
      if (/^https?:\/\//i.test(href)) return m;
      const p = normalizePath(href, baseDir);
      if (os.vfs.exists(p)) {
        const css = tabs.find((t) => t.path === p)?.content ?? os.vfs.readFile(p);
        return `<style>\n${css}\n</style>`;
      }
      return m;
    });
    out = out.replace(/<script\b[^>]*src=["']([^"']+)["'][^>]*>\s*<\/script>/gi, (m, src) => {
      if (/^https?:\/\//i.test(src)) return m;
      const p = normalizePath(src, baseDir);
      if (os.vfs.exists(p)) {
        const js = tabs.find((t) => t.path === p)?.content ?? os.vfs.readFile(p);
        return `<script>\n${js}\n</script>`;
      }
      return m;
    });
    return out;
  }

  function renderPreview() {
    const t = currentTab();
    const ext = getExt(t?.path || '');
    previewPane.innerHTML = '';
    if (ext === 'html' || ext === 'htm' || textarea.value.trim().startsWith('<')) {
      const frame = h('iframe', { class: 'editor-iframe', sandbox: 'allow-scripts allow-forms allow-modals', title: 'Xem trước HTML' });
      frame.srcdoc = buildBundledHtml(textarea.value, t?.path);
      previewPane.appendChild(frame);
    } else if (ext === 'css' || ext === 'js') {
      // Auto-preview sibling index.html if editing CSS/JS in a web project!
      const dir = t ? splitPath(t.path).dir : '/Projects';
      const siblingHtml = normalizePath('index.html', dir);
      if (os.vfs.exists(siblingHtml)) {
        const htmlContent = tabs.find((x) => x.path === siblingHtml)?.content ?? os.vfs.readFile(siblingHtml);
        const frame = h('iframe', { class: 'editor-iframe', sandbox: 'allow-scripts allow-forms allow-modals', title: 'Xem trước Web Project' });
        frame.srcdoc = buildBundledHtml(htmlContent, siblingHtml);
        previewPane.appendChild(frame);
      } else {
        previewPane.appendChild(h('div', { class: 'fr-notice' }, h('p', null, 'Mở tệp .html hoặc đặt index.html cùng thư mục để xem trước trực tiếp.')));
      }
    } else {
      const mdWrap = h('div', { class: 'md-preview' });
      mdWrap.innerHTML = renderMarkdownSafe(textarea.value);
      previewPane.appendChild(mdWrap);
    }
  }

  async function runCode(forceLang = null) {
    const t = currentTab();
    const ext = getExt(t?.path || '');
    if (!forceLang && (ext === 'html' || ext === 'htm' || ext === 'css')) {
      previewMode = true;
      previewPane.classList.remove('hidden');
      renderPreview();
      return;
    }
    const isPy = forceLang === 'py' || (!forceLang && ext === 'py');

    consoleOut.classList.remove('hidden');
    const headMsg = h('div', { class: 'console-head' }, isPy ? 'Đang khởi chạy Python 3.12 WebAssembly...' : 'Đang chạy JavaScript trong hộp cát an toàn...');
    consoleOut.innerHTML = '';
    consoleOut.appendChild(headMsg);

    const res = isPy
      ? await runPythonWasm(textarea.value, (status) => { headMsg.textContent = status; })
      : await runSandboxedJS(textarea.value, 3500);

    consoleOut.innerHTML = '';
    const body = h('div', { class: 'console-body' });
    for (const log of (res.logs || [])) body.appendChild(h('div', { class: `console-line console-${log.level}` }, log.text));
    if (res.result !== undefined) body.appendChild(h('div', { class: 'console-line console-res' }, `=> ${res.result}`));
    if (!res.ok) body.appendChild(h('div', { class: 'console-line console-error' }, res.error));
    if (!body.childNodes.length) body.appendChild(h('div', { class: 'console-line' }, '(Không có dữ liệu in ra)'));
    consoleOut.append(
      h('div', { class: 'console-head' },
        h('span', null, `${isPy ? 'Python 3.12' : 'JavaScript'} — ${res.ok ? 'Hoàn tất' : 'Lỗi'} (${res.durationMs}ms)`),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => consoleOut.classList.add('hidden') }, 'Đóng')
      ),
      body
    );
  }

  function formatCurrentCode() {
    const t = currentTab();
    const ext = getExt(t?.path || '');
    if (ext === 'json') {
      try {
        textarea.value = JSON.stringify(JSON.parse(textarea.value), null, 2);
        if (t) { t.content = textarea.value; t.dirty = true; }
        renderHighlightAndLines();
        os.toast('Đã định dạng JSON chuẩn đẹp');
      } catch (e) { os.toast('JSON chưa hợp lệ: ' + e.message, 'error'); }
    } else {
      const cleaned = textarea.value.split('\n').map((l) => l.replace(/\s+$/g, '')).join('\n').trimEnd() + '\n';
      textarea.value = cleaned;
      if (t) { t.content = cleaned; t.dirty = true; }
      renderHighlightAndLines();
      os.toast('Đã dọn khoảng trắng & chuẩn hóa dòng');
    }
  }

  async function createProjectTemplate() {
    const choice = await os.prompt('Tạo Dự án mẫu mới', 'Nhập tên dự án (vd: my_web hoặc my_py):', 'du_an_web');
    if (!choice) return;
    const slug = choice.trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'du_an_moi';
    const dir = `/Projects/${slug}`;
    if (!os.vfs.exists(dir)) os.vfs.mkdir(dir, true);
    if (/py/i.test(slug)) {
      const p = `${dir}/main.py`;
      os.vfs.writeFile(p, `# Dự án Python 3.12 — ${slug}\nfor i in range(1, 6):\n    print(f"Bước {i}: {i**2}")\n`, 'text/x-python');
      loadTab(p);
    } else {
      os.vfs.writeFile(`${dir}/index.html`, `<!DOCTYPE html>\n<html lang="vi">\n<head><meta charset="UTF-8"><title>${slug}</title><link rel="stylesheet" href="style.css"></head>\n<body><div class="box"><h1>${slug}</h1><p>Chỉnh sửa trong Code Studio Pro!</p><button id="go">Bấm thử</button></div><script src="app.js"></script></body>\n</html>`, 'text/html');
      os.vfs.writeFile(`${dir}/style.css`, `body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f172a;color:#fff;font-family:system-ui}.box{padding:28px;border-radius:16px;background:#1e293b;text-align:center}button{background:#38bdf8;color:#0f172a;border:0;padding:8px 16px;border-radius:8px;font-weight:700;cursor:pointer}`, 'text/css');
      os.vfs.writeFile(`${dir}/app.js`, `document.getElementById('go').onclick = () => alert('Xin chào từ ${slug}!');\n`, 'application/javascript');
      loadTab(`${dir}/index.html`);
      loadTab(`${dir}/style.css`);
      loadTab(`${dir}/app.js`);
      activeTabPath = `${dir}/index.html`;
      syncEditorFromActive();
    }
    os.toast(`Đã khởi tạo dự án tại ${dir}`);
  }

  async function exportProjectZip() {
    const files = [];
    const walk = (dir, prefix = '') => {
      for (const it of os.vfs.ls(dir)) {
        const rel = prefix ? `${prefix}/${it.name}` : it.name;
        if (it.type === 'dir') walk(it.path, rel);
        else files.push({ name: rel, text: os.vfs.readFile(it.path) });
      }
    };
    try {
      walk(treeRoot);
      const zipBytes = await createZip(files);
      const blob = new Blob([zipBytes], { type: 'application/zip' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${splitPath(treeRoot).name || 'projects'}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      os.toast(`Đã xuất ${files.length} tệp dự án thành tệp .ZIP`);
    } catch (err) { os.toast('Lỗi xuất .zip: ' + err.message, 'error'); }
  }

  findBarEl.append(
    findIn,
    repIn,
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => {
        const q = findIn.value;
        if (!q) return;
        const pos = textarea.value.indexOf(q, textarea.selectionEnd);
        const idx = pos >= 0 ? pos : textarea.value.indexOf(q);
        if (idx >= 0) { textarea.focus(); textarea.setSelectionRange(idx, idx + q.length); }
        else os.toast('Không tìm thấy chuỗi khớp', 'error');
      }
    }, 'Tìm tiếp'),
    h('button', {
      type: 'button', class: 'btn btn-primary btn-sm',
      onClick: () => {
        const q = findIn.value;
        if (!q) return;
        const next = textarea.value.split(q).join(repIn.value);
        textarea.value = next;
        const t = currentTab();
        if (t) { t.content = next; t.dirty = true; }
        renderTabs(); renderHighlightAndLines();
        os.toast('Đã thay thế tất cả');
      }
    }, 'Thay tất cả'),
    h('button', { type: 'button', class: 'icon-btn', onClick: () => { showFind = false; findBarEl.classList.add('hidden'); } }, iconEl('x', 14))
  );

  textarea.addEventListener('input', () => {
    const t = currentTab();
    if (t) { t.content = textarea.value; t.dirty = true; }
    renderTabs();
    updateTitle();
    renderHighlightAndLines();
    if (previewMode) renderPreview();
    os.scheduleSessionSave?.();
  });
  textarea.addEventListener('scroll', () => {
    lineNums.scrollTop = textarea.scrollTop;
    highlightPre.scrollTop = textarea.scrollTop;
    highlightPre.scrollLeft = textarea.scrollLeft;
  });
  textarea.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveFile(false); }
    else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'f' || e.key.toLowerCase() === 'h')) {
      e.preventDefault();
      showFind = true;
      findBarEl.classList.remove('hidden');
      findIn.focus();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const s = textarea.selectionStart, end = textarea.selectionEnd;
      textarea.value = textarea.value.slice(0, s) + '  ' + textarea.value.slice(end);
      textarea.selectionStart = textarea.selectionEnd = s + 2;
      textarea.dispatchEvent(new Event('input'));
    }
  });

  sidebarEl.append(
    h('div', { class: 'ide-side-head' },
      h('strong', null, 'EXPLORER'),
      h('div', { class: 'ide-side-acts' },
        h('button', {
          type: 'button', class: 'icon-btn', title: 'Tệp mới',
          onClick: async () => {
            const name = await os.prompt('Tệp mới', 'Đường dẫn tệp mới:', `${treeRoot}/moi.js`);
            if (!name) return;
            const norm = normalizePath(name);
            const { dir } = splitPath(norm);
            if (!os.vfs.exists(dir)) os.vfs.mkdir(dir, true);
            os.vfs.writeFile(norm, '', guessMime(norm));
            loadTab(norm);
          }
        }, iconEl('plus', 14)),
        h('button', { type: 'button', class: 'icon-btn', title: 'Dự án mẫu', onClick: createProjectTemplate }, iconEl('folderPlus', 14)),
        h('button', { type: 'button', class: 'icon-btn', title: 'Xuất dự án .ZIP', onClick: exportProjectZip }, iconEl('archive', 14))
      )
    ),
    h('div', { class: 'ide-root-switch' },
      ...['/Projects', '/Documents', '/Desktop'].map((r) => h('button', {
        type: 'button', class: 'ide-root-chip',
        onClick: () => { treeRoot = r; renderTree(); }
      }, r.slice(1)))
    ),
    treeListEl
  );

  const toolbar = h('div', { class: 'app-toolbar' },
    h('button', { type: 'button', class: 'icon-btn', title: 'Ẩn/Hiện cây thư mục', onClick: () => { showSidebar = !showSidebar; sidebarEl.classList.toggle('hidden', !showSidebar); } }, iconEl('layout', 15)),
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => saveFile(false) }, iconEl('save', 14), 'Lưu'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => runCode(null) }, iconEl('play', 14), 'Chạy'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => runCode('py') }, 'Python 3'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => { previewMode = !previewMode; previewPane.classList.toggle('hidden', !previewMode); if (previewMode) renderPreview(); }
    }, 'Xem trước'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { showFind = !showFind; findBarEl.classList.toggle('hidden', !showFind); if (showFind) findIn.focus(); } }, iconEl('search', 13), 'Tìm'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: formatCurrentCode }, 'Format'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: createProjectTemplate }, '+ Dự án'),
    h('div', { class: 'toolbar-spacer' }),
    h('button', { type: 'button', class: 'icon-btn', title: 'Mở Terminal', onClick: () => os.openApp('terminal', { cwd: treeRoot }) }, iconEl('terminal', 15)),
    h('button', { type: 'button', class: 'icon-btn', title: 'Giảm cỡ chữ', onClick: () => { fontSize = Math.max(11, fontSize - 1); textarea.style.fontSize = lineNums.style.fontSize = highlightPre.style.fontSize = `${fontSize}px`; } }, iconEl('zoomOut', 14)),
    h('button', { type: 'button', class: 'icon-btn', title: 'Tăng cỡ chữ', onClick: () => { fontSize = Math.min(22, fontSize + 1); textarea.style.fontSize = lineNums.style.fontSize = highlightPre.style.fontSize = `${fontSize}px`; } }, iconEl('zoomIn', 14))
  );

  const codeStage = h('div', { class: 'editor-code-wrap ide-code-stage' },
    lineNums,
    h('div', { class: 'ide-code-layer' }, highlightPre, textarea)
  );
  const workCol = h('div', { class: 'ide-work-col' }, tabsBarEl, findBarEl, h('div', { class: 'editor-split' }, codeStage, previewPane), consoleOut);
  const root = h('div', { class: 'app-editor ide-pro' }, toolbar, h('div', { class: 'ide-body' }, sidebarEl, workCol), statusBar);

  const unsub = os.vfs.subscribe(() => renderTree());
  win = os.wm.open({
    appId: 'editor',
    title: 'Code Studio Pro',
    icon: 'fileCode',
    width: 980,
    height: 620,
    content: root,
    onClose: () => unsub()
  });

  // Restore saved multi-tab session or open requested file
  if (Array.isArray(opts.tabs) && opts.tabs.length) {
    for (const st of opts.tabs) {
      if (st?.path) loadTab(st.path, st.dirty ? st.content : null);
    }
    if (opts.activeTab && tabs.some((t) => t.path === opts.activeTab)) activeTabPath = opts.activeTab;
    syncEditorFromActive();
  } else {
    loadTab(opts.path ? normalizePath(opts.path) : defaultPath);
  }

  win.getSessionState = () => ({
    path: activeTabPath,
    activeTab: activeTabPath,
    tabs: tabs.slice(0, 8).map((t) => ({ path: t.path, dirty: t.dirty, content: t.dirty && t.content.length < 40000 ? t.content : undefined }))
  });

  return win;
}

// ============================================================================
// 4. GOOGLE CHROME (MULTI-TAB + FULL LIVE WEB SEARCH + UNIVERSAL WEB READER)
// ============================================================================
export function openBrowser(os, opts = {}) {
  const GOOGLE_HOME_URL = 'https://www.google.com/webhp?igu=1&hl=vi';
  const HOME_URL = 'nova://home';

  const bookmarks = [
    { label: 'Google Home', url: HOME_URL },
    { label: 'VnExpress', url: 'https://vnexpress.net' },
    { label: 'Báo 24h', url: 'https://www.24h.com.vn' },
    { label: 'Tinh Tế', url: 'https://tinhte.vn' },
    { label: 'Dân Trí', url: 'https://dantri.com.vn' },
    { label: 'YouTube', url: 'nova://app/youtube' },
    { label: 'Google.com gốc', url: GOOGLE_HOME_URL },
    { label: 'Wikipedia VI', url: 'nova://wiki/vi/Vi%E1%BB%87t%20Nam' },
    { label: 'Sổ Tay TOPIK', url: 'https://tinhdang2609-netizen.github.io/so-tay-topik/' },
    { label: 'Tiếng Anh 0→C1', url: 'https://tinhdang2609-netizen.github.io/english-my-tu-dau/' },
    { label: 'Sổ Tuyến Shipper', url: 'https://tinhdang2609-netizen.github.io/so-tuyen-shipper/' },
    { label: 'Quản lý Thu Chi', url: 'https://tinhdang2609-netizen.github.io/quan-ly-thu-chi/' },
    { label: 'Web nội bộ', url: 'file:///Projects/trang_mau.html' }
  ];

  const tabs = [];
  let activeTabId = null, tabSeq = 1, renderReqSeq = 0;
  const tabsBar = h('div', { class: 'browser-tabs chrome-tabs' });
  const urlInput = h('input', {
    type: 'text',
    class: 'input browser-url chrome-omnibox',
    placeholder: 'Tìm kiếm Google hoặc nhập bất kỳ địa chỉ web nào (vnexpress.net, tinhte.vn, 24h.com.vn)...',
    'aria-label': 'Thanh địa chỉ và tìm kiếm Google Chrome'
  });
  const noticeBar = h('div', { class: 'browser-notice hidden' });
  const viewport = h('div', { class: 'browser-viewport' });

  function ensureGoogleEmbeddable(urlStr) {
    try {
      const u = new URL(urlStr);
      if (/^(www\.)?google\.(com|com\.vn|vn)$/i.test(u.hostname)) {
        if (u.pathname === '/' || u.pathname === '/webhp') {
          u.pathname = '/webhp';
          u.searchParams.set('igu', '1');
          if (!u.searchParams.get('hl')) u.searchParams.set('hl', 'vi');
          return u.toString();
        }
        if (u.pathname === '/search') {
          u.searchParams.set('igu', '1');
          if (!u.searchParams.get('hl')) u.searchParams.set('hl', 'vi');
          return u.toString();
        }
      }
    } catch { /* ignore */ }
    return urlStr;
  }

  function isEmbedFriendlyUrl(urlStr) {
    try {
      const u = new URL(urlStr);
      const host = u.hostname.toLowerCase();
      if (host.endsWith('.github.io') || host === 'localhost' || host === '127.0.0.1') return true;
      if (/^(www\.)?google\.(com|com\.vn|vn)$/.test(host) && (u.searchParams.get('igu') === '1' || u.pathname.startsWith('/maps/embed'))) return true;
      if (/^(www\.)?youtube\.com$/.test(host) && u.pathname.startsWith('/embed/')) return true;
      if (host.endsWith('openstreetmap.org') && u.pathname.includes('/embed')) return true;
      if (host === 'www.bing.com' || host === 'bing.com') return true;
      if (host === 'archive.org' && u.pathname.startsWith('/embed/')) return true;
    } catch { /* ignore */ }
    return false;
  }

  function detectYoutubeLink(urlStr) {
    try {
      const u = new URL(urlStr);
      const host = u.hostname.toLowerCase().replace(/^www\.|^m\./, '');
      if (host === 'youtu.be' && u.pathname.length > 1) return { kind: 'video', url: urlStr };
      if (host === 'youtube.com') {
        if (u.pathname === '/watch' && u.searchParams.get('v')) return { kind: 'video', url: urlStr };
        if (u.pathname.startsWith('/shorts/') || u.pathname.startsWith('/live/')) return { kind: 'video', url: urlStr };
        if (u.pathname === '/results' && u.searchParams.get('search_query')) return { kind: 'search', query: u.searchParams.get('search_query') };
        if (u.pathname === '/' || !u.pathname) return { kind: 'home' };
      }
    } catch { /* ignore */ }
    return null;
  }

  function detectBuiltinAiHost(urlStr) {
    try {
      const host = new URL(urlStr).hostname.toLowerCase();
      if (host.includes('gemini.google.com')) return { appId: 'gemini', name: 'Gemini AI' };
      if (host.includes('chatgpt.com') || host.includes('chat.openai.com')) return { appId: 'chatgpt', name: 'ChatGPT' };
      if (host.includes('claude.ai')) return { appId: 'claude', name: 'Claude AI' };
      if (host.includes('deepseek.com')) return { appId: 'deepseek', name: 'DeepSeek' };
      if (host.includes('grok.com')) return { appId: 'grok', name: 'Grok AI' };
    } catch { /* ignore */ }
    return null;
  }

  function normalizeUrl(raw) {
    const s = String(raw || '').trim();
    if (!s || s === 'chrome://newtab' || s === 'nova://home') return HOME_URL;
    if (s.startsWith('nova://') || s.startsWith('file://')) return s;
    let candidate = null;
    if (/^https?:\/\//i.test(s)) candidate = ensureGoogleEmbeddable(s);
    else if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(s)) candidate = ensureGoogleEmbeddable(`https://${s}`);
    if (candidate) {
      if (isEmbedFriendlyUrl(candidate)) return candidate;
      return `nova://read?url=${encodeURIComponent(candidate)}`;
    }
    return `nova://search?q=${encodeURIComponent(s)}&tab=web`;
  }

  function parseNovaUrl(url) {
    if (url.startsWith('nova://search')) {
      const idx = url.indexOf('?');
      const params = new URLSearchParams(idx >= 0 ? url.slice(idx + 1) : '');
      return { kind: 'search', q: params.get('q') || '', tab: params.get('tab') || 'web' };
    }
    if (url.startsWith('nova://read')) {
      const idx = url.indexOf('?');
      const params = new URLSearchParams(idx >= 0 ? url.slice(idx + 1) : '');
      return { kind: 'read', url: params.get('url') || '' };
    }
    if (url.startsWith('nova://iframe')) {
      const idx = url.indexOf('?');
      const params = new URLSearchParams(idx >= 0 ? url.slice(idx + 1) : '');
      return { kind: 'iframe', url: params.get('url') || '' };
    }
    if (url.startsWith('nova://wiki/')) {
      const rest = url.slice('nova://wiki/'.length);
      const slash = rest.indexOf('/');
      const lang = slash > 0 ? rest.slice(0, slash) : 'vi';
      const title = decodeURIComponent(slash > 0 ? rest.slice(slash + 1) : rest);
      return { kind: 'wiki', lang, title };
    }
    return { kind: 'home' };
  }

  const activeTab = () => tabs.find((t) => t.id === activeTabId) || tabs[0];
  function createTab(initialUrl = HOME_URL) {
    const tab = { id: tabSeq++, title: 'Google Chrome', history: [normalizeUrl(initialUrl)], idx: 0 };
    tabs.push(tab); activeTabId = tab.id; renderAll();
  }
  function navigateTab(url, push = true) {
    const raw = String(url || '').trim();
    if (raw === 'nova://app/youtube') { os.openApp('youtube'); return; }
    const yt = /^https?:\/\//i.test(raw) ? detectYoutubeLink(raw) : null;
    if (yt) {
      if (yt.kind === 'video') os.openApp('youtube', { url: yt.url });
      else if (yt.kind === 'search') os.openApp('youtube', { query: yt.query });
      else os.openApp('youtube');
      os.toast('Đã mở trong ứng dụng YouTube tích hợp để xem không bị chặn!');
      return;
    }
    const tab = activeTab(); if (!tab) return;
    const target = normalizeUrl(raw);
    if (push) { tab.history.splice(tab.idx + 1); tab.history.push(target); tab.idx = tab.history.length - 1; }
    renderAll();
  }

  function renderHomePage() {
    const htmlFiles = os.vfs.search('.html', '/').filter((f) => f.type === 'file');
    const searchBox = h('input', {
      type: 'search',
      class: 'input chrome-home-input',
      placeholder: 'Tìm kiếm Google hoặc nhập web (vd: vnexpress.net, giá vàng hôm nay, tin tức bóng đá)...'
    });
    const goSearch = (mode = 'web') => {
      const q = searchBox.value.trim();
      if (!q) return;
      if (mode === 'ai') { os.openApp('antigravity', { prompt: q }); return; }
      if (mode === 'youtube') { os.openApp('youtube', { query: q }); return; }
      if (mode === 'google') { navigateTab(`nova://search?q=${encodeURIComponent(q)}&tab=google`); return; }
      navigateTab(q);
    };
    const searchForm = h('form', {
      class: 'browser-home-search',
      onSubmit: (e) => { e.preventDefault(); goSearch('web'); }
    },
      searchBox,
      h('button', { type: 'submit', class: 'btn btn-primary' }, iconEl('search', 14), 'Tìm kiếm')
    );

    const quickModes = h('div', { class: 'browser-quick-chips' },
      h('button', { type: 'button', class: 'term-chip', onClick: () => goSearch('google') }, 'Google.com gốc'),
      h('button', { type: 'button', class: 'term-chip', onClick: () => goSearch('youtube') }, 'Tìm trên YouTube'),
      h('button', { type: 'button', class: 'term-chip', onClick: () => goSearch('ai') }, 'Hỏi AI ngay'),
      ...['Giá vàng hôm nay', 'Tin tức Việt Nam hôm nay', 'Bóng đá mới nhất', 'Công nghệ AI'].map((sample) =>
        h('button', { type: 'button', class: 'term-chip', onClick: () => navigateTab(`nova://search?q=${encodeURIComponent(sample)}&tab=web`) }, sample)
      )
    );

    return h('div', { class: 'browser-home' },
      h('div', { class: 'browser-home-hero' },
        h('div', { class: 'chrome-hero-badge' }, appIconEl('browser', 50)),
        h('h2', { class: 'chrome-wordmark' },
          h('span', { style: { color: '#4285f4' } }, 'G'),
          h('span', { style: { color: '#ea4335' } }, 'o'),
          h('span', { style: { color: '#fbbc05' } }, 'o'),
          h('span', { style: { color: '#4285f4' } }, 'g'),
          h('span', { style: { color: '#34a853' } }, 'l'),
          h('span', { style: { color: '#ea4335' } }, 'e')
        ),
        h('p', null, 'Tìm kiếm toàn Web + Đọc báo/website vượt chặn Iframe + Xem YouTube tự do ngay trong Windows 11.')
      ),
      searchForm,
      quickModes,
      h('div', { class: 'browser-home-section' },
        h('h3', null, 'Trang web phổ biến & Ứng dụng'),
        h('div', { class: 'browser-shortcut-grid' },
          ...bookmarks.filter((b) => b.url !== HOME_URL).map((b) =>
            h('button', { type: 'button', class: 'browser-shortcut-card', onClick: () => navigateTab(b.url) },
              iconEl(b.url === 'nova://app/youtube' ? 'play' : 'globe', 18),
              h('span', null, b.label)
            )
          )
        )
      ),
      htmlFiles.length ? h('div', { class: 'browser-home-section' },
        h('h3', null, 'Trang HTML trên máy tính ảo'),
        h('div', { class: 'browser-shortcut-grid' },
          ...htmlFiles.map((f) =>
            h('button', { type: 'button', class: 'browser-shortcut-card', onClick: () => navigateTab(`file://${f.path}`) }, iconEl('fileCode', 18), h('span', null, f.path))
          )
        )
      ) : null
    );
  }

  function renderWebReaderPage(targetUrl) {
    const reqId = ++renderReqSeq;
    let host = targetUrl;
    try { host = new URL(targetUrl).hostname.replace(/^www\./, ''); } catch { /* ignore */ }
    const aiApp = detectBuiltinAiHost(targetUrl);

    const box = h('div', { class: 'chrome-reader' },
      h('div', { class: 'fr-loading' }, `⏳ Đang tải "${host}" qua Chrome Web Reader (không bị chặn Iframe)...`)
    );

    fetchWebPageReader(targetUrl).then((page) => {
      if (reqId !== renderReqSeq) return;
      box.innerHTML = '';

      const actionBar = h('div', { class: 'chrome-reader-head' },
        h('div', { class: 'chrome-reader-meta' },
          h('span', { class: 'fr-badge' }, `Chrome Web Reader • ${host}`),
          h('h1', null, page?.title || host),
          h('div', { class: 'chrome-reader-url mono' }, targetUrl)
        ),
        h('div', { class: 'ns-k-acts' },
          ...(aiApp ? [h('button', {
            type: 'button', class: 'btn btn-primary btn-sm',
            onClick: () => os.openApp(aiApp.appId)
          }, iconEl('sparkles', 13), `Mở App ${aiApp.name} tích hợp`)] : []),
          page?.markdown ? h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => {
              const safeName = (page.title || host).replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 30) || 'webpage';
              const p = os.vfs.uniquePath('/Documents', `${safeName}.md`);
              os.vfs.writeFile(p, `# ${page.title}\n\nNguồn: ${page.url}\n\n${page.markdown}`, 'text/markdown');
              os.toast(`Đã lưu trang vào ${p}`);
            }
          }, iconEl('save', 13), 'Lưu .md') : null,
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => navigateTab(`nova://iframe?url=${encodeURIComponent(targetUrl)}`)
          }, iconEl('globe', 13), 'Thử Iframe gốc'),
          h('a', {
            class: 'btn btn-primary btn-sm',
            href: targetUrl, target: '_blank', rel: 'noopener noreferrer'
          }, iconEl('external', 13), 'Mở tab ngoài ↗')
        )
      );

      if (!page || !page.markdown) {
        box.append(
          actionBar,
          h('div', { class: 'fr-notice' },
            h('strong', null, `Không thể đọc trực tiếp "${host}" trong chế độ nhúng`),
            h('p', null, aiApp
              ? `${aiApp.name} yêu cầu đăng nhập tài khoản gốc nên chặn trình đọc nhúng. Hãy bấm nút "Mở App ${aiApp.name} tích hợp" ở trên để hỏi đáp ngay trong Windows 11!`
              : 'Trang này yêu cầu đăng nhập, bật Cloudflare bảo vệ hoặc tạm giới hạn tốc độ tải. Bạn có thể bấm "Mở tab ngoài ↗" để vào trực tiếp trên trình duyệt chính.'),
            h('div', { class: 'ns-k-acts' },
              ...(aiApp ? [h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => os.openApp(aiApp.appId) }, iconEl('sparkles', 13), `Mở ${aiApp.name}`)] : []),
              h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => renderAll() }, iconEl('refresh', 13), 'Thử tải lại'),
              h('a', { class: 'btn btn-primary btn-sm', href: targetUrl, target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Mở tab ngoài ↗')
            )
          )
        );
        return;
      }

      const contentEl = h('div', { class: 'chrome-reader-body md-preview' });
      contentEl.innerHTML = renderMarkdownSafe(page.markdown.slice(0, 38000));

      // Intercept clicks on any article link so user browses seamlessly inside Chrome!
      contentEl.addEventListener('click', (e) => {
        const a = e.target.closest('a[href]');
        if (!a) return;
        const href = a.getAttribute('href') || '';
        if (!/^https?:\/\//i.test(href)) return;
        e.preventDefault();
        navigateTab(href);
      });

      box.append(actionBar, contentEl);
    });

    return box;
  }

  function renderSearchPage(query, initialTab = 'web') {
    const reqId = ++renderReqSeq;
    let subTab = initialTab === 'bing' ? 'web' : initialTab;
    const inlineIn = h('input', { type: 'search', class: 'input', value: query, placeholder: 'Tìm kiếm trên Web...' });
    const resultsArea = h('div', { class: 'ns-results' });
    const tabBtns = {};

    const wrap = h('div', { class: 'ns-page' },
      h('form', {
        class: 'ns-head',
        onSubmit: (e) => {
          e.preventDefault();
          if (inlineIn.value.trim()) navigateTab(`nova://search?q=${encodeURIComponent(inlineIn.value.trim())}&tab=${subTab}`);
        }
      },
        inlineIn,
        h('button', { type: 'submit', class: 'btn btn-primary btn-sm' }, iconEl('search', 14), 'Tìm'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: () => os.openApp('youtube', { query: inlineIn.value.trim() || query })
        }, iconEl('play', 14), 'YouTube'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: () => os.openApp('antigravity', { prompt: inlineIn.value.trim() || query })
        }, iconEl('sparkles', 14), 'Hỏi AI')
      ),
      h('div', { class: 'ns-tabs' },
        ...[
          ['web', 'Toàn Web (Đọc trực tiếp)'],
          ['google', 'Google.com gốc'],
          ['code', 'Wikipedia & Code']
        ].map(([id, label]) => {
          const b = h('button', {
            type: 'button',
            class: `term-chip ${subTab === id ? 'active' : ''}`,
            onClick: () => {
              subTab = id;
              Object.entries(tabBtns).forEach(([k, el]) => el.classList.toggle('active', k === id));
              renderSub();
            }
          }, label);
          tabBtns[id] = b;
          return b;
        }),
        h('a', { class: 'term-chip', href: `https://www.google.com/search?q=${encodeURIComponent(query)}`, target: '_blank', rel: 'noopener noreferrer' }, 'Google ↗')
      ),
      resultsArea
    );

    let webResults = null;
    let ytResults = null;
    let apiData = null;

    function renderSub() {
      resultsArea.innerHTML = '';
      if (subTab === 'google') {
        const gUrl = `https://www.google.com/search?igu=1&hl=vi&q=${encodeURIComponent(query)}`;
        resultsArea.append(
          h('div', { class: 'browser-notice' },
            h('span', null, 'Mẹo: Nếu bấm link trong Google.com bị báo từ chối kết nối, hãy chuyển về tab "Toàn Web (Đọc trực tiếp)" ở trên!'),
            h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { subTab = 'web'; tabBtns.web.click(); } }, 'Về Toàn Web')
          ),
          h('iframe', {
            class: 'ns-bing-frame',
            src: gUrl,
            sandbox: 'allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox',
            referrerpolicy: 'no-referrer',
            title: `Google: ${query}`
          })
        );
        return;
      }

      if (subTab === 'web') {
        if (webResults === null && apiData === null && ytResults === null) {
          resultsArea.appendChild(h('div', { class: 'fr-loading' }, `⏳ Đang tìm kiếm toàn Web & YouTube cho "${query}"...`));
          return;
        }

        // 1. Wikipedia Knowledge Card
        if (apiData?.summary) {
          const s = apiData.summary;
          resultsArea.appendChild(h('div', { class: 'ns-knowledge' },
            s.thumb ? h('img', { class: 'ns-k-thumb', src: s.thumb, alt: s.title }) : null,
            h('div', { class: 'ns-k-body' },
              h('div', { class: 'ns-k-top' },
                h('h3', null, s.title),
                s.description ? h('span', { class: 'fr-badge' }, s.description) : null
              ),
              h('p', null, s.extract),
              h('div', { class: 'ns-k-acts' },
                h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => navigateTab(s.novaUrl) }, iconEl('bookOpen', 13), 'Đọc toàn bài'),
                h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => os.openApp('antigravity', { prompt: `Giải thích chi tiết về ${s.title}` }) }, iconEl('sparkles', 13), 'Hỏi AI')
              )
            )
          ));
        }

        // 2. Live YouTube Video Strip (tap -> plays inside YouTube app immediately!)
        if (ytResults && ytResults.length) {
          resultsArea.appendChild(h('div', { class: 'ns-sec-row' },
            h('h4', { class: 'ns-sec-title' }, `🎬 Video YouTube liên quan (${ytResults.length})`),
            h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => os.openApp('youtube', { query }) }, 'Xem tất cả trong YouTube →')
          ));
          resultsArea.appendChild(h('div', { class: 'yt-strip' },
            ...ytResults.slice(0, 6).map((v) => h('button', {
              type: 'button', class: 'yt-card yt-strip-card',
              onClick: () => os.openApp('youtube', { videoId: v.id, title: v.title, query })
            },
              h('div', { class: 'yt-thumb-wrap' },
                h('img', { class: 'yt-thumb', src: v.thumb, alt: v.title, loading: 'lazy', referrerpolicy: 'no-referrer' }),
                h('span', { class: 'yt-play-badge' }, iconEl('play', 13))
              ),
              h('div', { class: 'yt-card-title' }, v.title)
            ))
          ));
        }

        // 3. Real Live Web Search Results (tap ANY result -> opens cleanly in Chrome Web Reader!)
        if (webResults && webResults.length) {
          resultsArea.appendChild(h('h4', { class: 'ns-sec-title' }, `🌐 Kết quả toàn Web (${webResults.length} trang — bấm để đọc ngay không bị chặn)`));
          for (const item of webResults) {
            resultsArea.appendChild(h('div', { class: 'ns-card' },
              h('div', { class: 'ns-card-head' },
                h('button', { type: 'button', class: 'ns-link-btn', onClick: () => navigateTab(item.url) }, item.title),
                h('span', { class: 'ns-badge' }, item.host)
              ),
              item.snippet ? h('p', { class: 'ns-snippet' }, item.snippet) : null,
              h('div', { class: 'ns-card-foot' },
                h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => navigateTab(item.url) }, iconEl('bookOpen', 13), 'Mở & Đọc ngay trong Chrome'),
                h('a', { class: 'ns-ext', href: item.url, target: '_blank', rel: 'noopener noreferrer' }, 'Mở tab ngoài ↗')
              )
            ));
          }
        } else if (webResults !== null) {
          // Fallback to Wikipedia / GitHub / StackOverflow if Bing reader was rate-limited
          const wikiAll = [...(apiData?.wikiVi || []), ...(apiData?.wikiEn || [])];
          if (wikiAll.length) {
            resultsArea.appendChild(h('h4', { class: 'ns-sec-title' }, `Bách khoa Wikipedia (${wikiAll.length} kết quả)`));
            for (const item of wikiAll) {
              resultsArea.appendChild(h('div', { class: 'ns-card' },
                h('div', { class: 'ns-card-head' },
                  h('button', { type: 'button', class: 'ns-link-btn', onClick: () => navigateTab(item.novaUrl) }, item.title),
                  h('span', { class: 'ns-badge' }, item.lang === 'vi' ? 'Wikipedia VI' : 'Wikipedia EN')
                ),
                h('p', { class: 'ns-snippet' }, item.snippet)
              ));
            }
          } else {
            resultsArea.appendChild(h('div', { class: 'fr-notice' },
              h('strong', null, `Không tải được kết quả tự động cho "${query}"`),
              h('p', null, 'Hãy chuyển sang tab "Google.com gốc" phía trên hoặc bấm "Hỏi AI" để tra cứu ngay!'),
              h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { subTab = 'google'; tabBtns.google.click(); } }, 'Mở Google.com gốc')
            ));
          }
        }
        return;
      }

      // Tab 'code' (Wikipedia + StackOverflow + GitHub + Hacker News)
      if (!apiData) {
        resultsArea.appendChild(h('div', { class: 'fr-loading' }, `Đang tải kết quả Wikipedia & Code cho "${query}"...`));
        return;
      }
      const d = apiData;
      const wikiAll = [...d.wikiVi, ...d.wikiEn];
      if (wikiAll.length) {
        resultsArea.appendChild(h('h4', { class: 'ns-sec-title' }, `Bách khoa Wikipedia (${wikiAll.length})`));
        for (const item of wikiAll) {
          resultsArea.appendChild(h('div', { class: 'ns-card' },
            h('div', { class: 'ns-card-head' },
              h('button', { type: 'button', class: 'ns-link-btn', onClick: () => navigateTab(item.novaUrl) }, item.title),
              h('span', { class: 'ns-badge' }, item.lang === 'vi' ? 'Wikipedia VI' : 'Wikipedia EN')
            ),
            h('p', { class: 'ns-snippet' }, item.snippet)
          ));
        }
      }
      if (d.stackoverflow.length) {
        resultsArea.appendChild(h('h4', { class: 'ns-sec-title' }, 'Hỏi đáp lập trình (StackOverflow)'));
        for (const s of d.stackoverflow) {
          resultsArea.appendChild(h('div', { class: 'ns-card' },
            h('div', { class: 'ns-card-head' },
              h('button', { type: 'button', class: 'ns-link-btn', onClick: () => navigateTab(s.url) }, s.title),
              h('span', { class: 'ns-badge' }, `${s.score} điểm${s.answered ? ' • Đã giải' : ''}`)
            ),
            s.tags.length ? h('div', { class: 'ns-tags' }, ...s.tags.map((t) => h('span', { class: 'exe-sec-chip mono' }, t))) : null
          ));
        }
      }
      if (d.github.length) {
        resultsArea.appendChild(h('h4', { class: 'ns-sec-title' }, 'Kho mã nguồn (GitHub)'));
        for (const g of d.github) {
          resultsArea.appendChild(h('div', { class: 'ns-card' },
            h('div', { class: 'ns-card-head' },
              h('button', { type: 'button', class: 'ns-link-btn mono', onClick: () => navigateTab(g.url) }, g.title),
              h('span', { class: 'ns-badge' }, `★ ${g.stars}${g.language ? ` • ${g.language}` : ''}`)
            ),
            h('p', { class: 'ns-snippet' }, g.snippet)
          ));
        }
      }
      if (d.hn.length) {
        resultsArea.appendChild(h('h4', { class: 'ns-sec-title' }, 'Tin công nghệ (Hacker News)'));
        for (const item of d.hn) {
          resultsArea.appendChild(h('div', { class: 'ns-card' },
            h('div', { class: 'ns-card-head' },
              h('button', { type: 'button', class: 'ns-link-btn', onClick: () => navigateTab(item.url) }, item.title),
              h('span', { class: 'ns-badge' }, `${item.points} pts • ${item.comments} bình luận`)
            )
          ));
        }
      }
    }

    renderSub();

    searchWebResultsLive(query).then((res) => {
      if (reqId !== renderReqSeq) return;
      webResults = res;
      if (subTab === 'web') renderSub();
    });
    searchYouTubeLive(query).then((res) => {
      if (reqId !== renderReqSeq) return;
      ytResults = res;
      if (subTab === 'web') renderSub();
    });
    searchLiveWeb(query).then((data) => {
      if (reqId !== renderReqSeq) return;
      apiData = data;
      if (subTab !== 'google') renderSub();
    });

    return wrap;
  }

  function renderWikiPage(lang, title) {
    const reqId = ++renderReqSeq;
    const box = h('div', { class: 'ns-wiki-page' }, h('div', { class: 'fr-loading' }, `Đang tải bài viết "${title}" từ Wikipedia (${lang.toUpperCase()})...`));
    fetchWikiArticle(lang, title).then((art) => {
      if (reqId !== renderReqSeq) return;
      box.innerHTML = '';
      if (!art) {
        box.appendChild(h('div', { class: 'fr-notice' },
          h('strong', null, `Không tìm thấy bài "${title}"`),
          h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => navigateTab(`nova://search?q=${encodeURIComponent(title)}`) }, 'Tìm kiếm bài liên quan')
        ));
        return;
      }
      const mdBody = art.extract
        .replace(/^===\s*(.+?)\s*===$/gm, '### $1')
        .replace(/^==\s*(.+?)\s*==$/gm, '## $1');
      const contentEl = h('div', { class: 'ns-wiki-body md-preview' });
      contentEl.innerHTML = renderMarkdownSafe(mdBody.slice(0, 18000));
      box.append(
        h('div', { class: 'ns-wiki-head' },
          h('div', null,
            h('span', { class: 'fr-badge' }, `Wikipedia ${art.lang.toUpperCase()} • Chế độ đọc sạch`),
            h('h1', null, art.title)
          ),
          h('div', { class: 'ns-k-acts' },
            h('button', {
              type: 'button', class: 'btn btn-primary btn-sm',
              onClick: () => {
                const p = os.vfs.uniquePath('/Documents', `${art.title.replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 28)}.md`);
                os.vfs.writeFile(p, `# ${art.title}\n\nNguồn: ${art.url}\n\n${mdBody}`, 'text/markdown');
                os.toast(`Đã lưu bài "${art.title}" vào ${p}`);
              }
            }, iconEl('save', 13), 'Lưu vào /Documents'),
            h('a', { class: 'btn btn-ghost btn-sm', href: art.url, target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Mở bản gốc')
          )
        ),
        ...(art.thumb ? [h('img', { class: 'ns-wiki-hero-img', src: art.thumb, alt: art.title })] : []),
        contentEl
      );
    });
    return box;
  }

  function renderAll() {
    const tab = activeTab(); if (!tab) return;
    const curUrl = tab.history[tab.idx];
    const parsedNova = curUrl.startsWith('nova://') ? parseNovaUrl(curUrl) : null;
    const isGoogleHome = curUrl.startsWith('https://www.google.com/webhp');
    const googleQuery = (() => {
      try {
        const u = new URL(curUrl);
        if (/^(www\.)?google\./i.test(u.hostname) && u.pathname === '/search') return u.searchParams.get('q') || '';
      } catch { /* ignore */ }
      return '';
    })();

    if (parsedNova?.kind === 'search') urlInput.value = parsedNova.q;
    else if (parsedNova?.kind === 'read' || parsedNova?.kind === 'iframe') urlInput.value = parsedNova.url;
    else if (curUrl === HOME_URL) urlInput.value = '';
    else if (isGoogleHome) urlInput.value = 'https://www.google.com';
    else urlInput.value = googleQuery || curUrl;

    if (curUrl === HOME_URL) tab.title = 'Google';
    else if (isGoogleHome) tab.title = 'Google.com gốc';
    else if (googleQuery) tab.title = `${googleQuery.slice(0, 18)} - Google`;
    else if (parsedNova?.kind === 'search') tab.title = `Tìm: ${parsedNova.q.slice(0, 18)}`;
    else if (parsedNova?.kind === 'wiki') tab.title = `Wiki: ${parsedNova.title.slice(0, 16)}`;
    else if (parsedNova?.kind === 'read' || parsedNova?.kind === 'iframe') {
      try { tab.title = new URL(parsedNova.url).hostname.replace(/^www\./, ''); } catch { tab.title = 'Web Reader'; }
    } else if (curUrl.startsWith('file://')) tab.title = splitPath(curUrl.slice(7)).name || 'Tệp nội bộ';
    else { try { tab.title = new URL(curUrl).hostname.replace(/^www\./, ''); } catch { tab.title = curUrl.slice(0, 20); } }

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
    tabsBar.appendChild(h('button', { type: 'button', class: 'icon-btn browser-new-tab', title: 'Tab mới', onClick: () => createTab(HOME_URL) }, iconEl('plus', 15)));

    viewport.innerHTML = '';
    noticeBar.classList.add('hidden');
    noticeBar.innerHTML = '';

    if (curUrl === HOME_URL) viewport.appendChild(renderHomePage());
    else if (parsedNova?.kind === 'search') viewport.appendChild(renderSearchPage(parsedNova.q, parsedNova.tab));
    else if (parsedNova?.kind === 'wiki') viewport.appendChild(renderWikiPage(parsedNova.lang, parsedNova.title));
    else if (parsedNova?.kind === 'read') viewport.appendChild(renderWebReaderPage(parsedNova.url));
    else if (curUrl.startsWith('file://')) {
      const vPath = normalizePath(curUrl.slice(7));
      try {
        const frame = h('iframe', { class: 'browser-iframe', sandbox: 'allow-scripts allow-forms allow-modals', title: vPath });
        frame.srcdoc = os.vfs.readFile(vPath);
        viewport.appendChild(frame);
      } catch (err) { viewport.appendChild(h('div', { class: 'empty-state' }, iconEl('file', 32), h('p', null, err.message))); }
    } else {
      const iframeTarget = parsedNova?.kind === 'iframe' ? parsedNova.url : curUrl;
      noticeBar.classList.remove('hidden');
      const extUrl = isGoogleHome
        ? 'https://www.google.com/'
        : (googleQuery ? `https://www.google.com/search?q=${encodeURIComponent(googleQuery)}` : iframeTarget);

      // Build array and filter falsy values so DOM append never renders literal "null"
      const barNodes = [
        h('span', null, isGoogleHome || googleQuery
          ? 'Google.com gốc (nếu bấm link bị chặn khung, hãy dùng tìm kiếm ở Trang chủ Google):'
          : 'Đang mở dạng khung (Iframe). Nếu trang báo từ chối kết nối, bấm Chế độ Đọc Web:'),
        !isGoogleHome && !googleQuery ? h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: () => navigateTab(`nova://read?url=${encodeURIComponent(iframeTarget)}`)
        }, iconEl('bookOpen', 13), 'Đọc Web (Vượt chặn)') : null,
        isGoogleHome || googleQuery ? h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: () => navigateTab(googleQuery ? `nova://search?q=${encodeURIComponent(googleQuery)}&tab=web` : HOME_URL)
        }, iconEl('search', 13), 'Chế độ Không bị chặn') : null,
        h('a', { class: 'btn btn-primary btn-sm', href: extUrl, target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Mở tab ngoài ↗')
      ].filter(Boolean);

      noticeBar.append(...barNodes);
      viewport.appendChild(h('iframe', {
        class: 'browser-iframe', src: iframeTarget,
        sandbox: 'allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox',
        referrerpolicy: 'no-referrer', title: tab.title
      }));
    }
  }

  urlInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') navigateTab(urlInput.value); });

  const navBar = h('div', { class: 'app-toolbar browser-navbar' },
    h('button', { type: 'button', class: 'icon-btn', title: 'Lùi lại', onClick: () => { const t = activeTab(); if (t && t.idx > 0) { t.idx--; renderAll(); } } }, iconEl('chevLeft', 16)),
    h('button', { type: 'button', class: 'icon-btn', title: 'Tiến tới', onClick: () => { const t = activeTab(); if (t && t.idx < t.history.length - 1) { t.idx++; renderAll(); } } }, iconEl('chevRight', 16)),
    h('button', { type: 'button', class: 'icon-btn', title: 'Tải lại', onClick: () => renderAll() }, iconEl('refresh', 15)),
    h('button', { type: 'button', class: 'icon-btn', title: 'Trang chủ Google', onClick: () => navigateTab(HOME_URL) }, iconEl('home', 15)),
    urlInput,
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => navigateTab(urlInput.value) }, iconEl('search', 14), 'Đi / Tìm')
  );
  const bmBar = h('div', { class: 'browser-bookmarks' }, ...bookmarks.map((b) => h('button', { type: 'button', class: 'browser-bm-btn', onClick: () => navigateTab(b.url) }, b.label)));
  const root = h('div', { class: 'app-browser' }, tabsBar, navBar, bmBar, noticeBar, viewport);
  createTab(opts.url || HOME_URL);

  return os.wm.open({
    appId: 'browser',
    title: 'Google Chrome',
    icon: 'globe',
    width: 960,
    height: 625,
    content: root
  });
}
