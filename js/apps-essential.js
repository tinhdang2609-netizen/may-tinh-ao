// Essential Pro Apps:
// 1. Đọc Tệp Pro (filereader) — PDF (PDF.js canvas), PPTX, DOCX, XLSX, CSV, ZIP (browse+extract),
//    Markdown, JSON, HTML, Video, Audio, Image, Hex + PixelPerch Spacebar Quick Look
// 2. Cài đặt EXE & x86/DOS (exerunner) — Real PE/MZ Analyzer, Real DOSBox x86 WASM (emulators@8),
//    FAT12 1.44MB Floppy Packer for v86 VM, SFX ZIP Extractor & Persistent /Applications Installer

import {
  h, iconEl, appIconEl, formatBytes, getExt, isImageFile, isAudioFile,
  renderMarkdownSafe, sanitizeRichHtml, parseCSV
} from './utils.js?v=6.7.1';
import { normalizePath, splitPath } from './vfs.js';
import {
  isBinaryFileName, guessMime, uint8ToDataUrl, dataUrlToUint8, hexDump,
  readZip, parsePptx, parseDocx, parseXlsx, parsePEHeader,
  buildDemoDosComBytes, buildFat12Floppy, highlightCodeHtml
} from './file-codecs.js';
import { fetchWebPageHtml } from './web-search.js?v=6.7.1';

export const CUSTOM_APPS_KEY = 'novaos_custom_apps_v1';

const PDFJS_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
const PDFJS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
const EMULATORS_PREFIX = 'https://cdn.jsdelivr.net/npm/emulators@8/dist/';
const EMULATORS_JS = EMULATORS_PREFIX + 'emulators.js';

function loadScriptOnce(src) {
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

function downloadBytesToHost(bytes, filename, mime = 'application/octet-stream') {
  const blob = new Blob([bytes], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export function loadCustomApps() {
  try {
    const raw = localStorage.getItem(CUSTOM_APPS_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr;
    }
  } catch { /* ignore */ }
  return [];
}

export function saveCustomApps(list) {
  try { localStorage.setItem(CUSTOM_APPS_KEY, JSON.stringify(list)); } catch { /* ignore */ }
}

export function makeCustomAppIcon(app, size = 44) {
  if (!app) return appIconEl('exerunner', size);
  if (app.mappedAppId && !app.iconColor) return appIconEl(app.mappedAppId, size);
  const bg = app.iconBg || app.iconColor || 'linear-gradient(135deg,#0ea5e9,#2563eb)';
  const glyph = app.iconGlyph || String(app.name || 'A').trim().slice(0, 2).toUpperCase();
  const radius = Math.max(8, Math.round(size * 0.24));
  const fontSize = Math.max(12, Math.round(size * (glyph.length > 2 ? 0.32 : glyph.length > 1 ? 0.38 : 0.48)));
  return h('span', {
    class: 'custom-app-badge',
    style: {
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: `${radius}px`,
      background: bg,
      color: app.iconFg || '#ffffff',
      fontSize: `${fontSize}px`
    }
  }, glyph);
}

export function launchCustomApp(os, app) {
  if (!app) return;
  if (app.kind === 'webapp' && app.url && /^https?:\/\//i.test(app.url)) {
    const root = h('div', { class: 'store-webapp-shell' });
    const statusText = h('span', { class: 'store-webapp-url' }, app.url.replace(/^https?:\/\//i, ''));
    const body = h('div', { class: 'store-webapp-body' });
    let curUrl = app.url;

    const loadLive = async (targetUrl = curUrl, forceDirect = false) => {
      curUrl = targetUrl;
      statusText.textContent = targetUrl.replace(/^https?:\/\//i, '');
      body.innerHTML = '';
      if (app.embeddable || forceDirect) {
        const frame = h('iframe', {
          class: 'store-webapp-frame',
          src: targetUrl,
          title: app.name,
          sandbox: 'allow-scripts allow-same-origin allow-forms allow-popups allow-downloads allow-modals',
          allow: 'microphone; camera; clipboard-read; clipboard-write; fullscreen; autoplay'
        });
        body.appendChild(frame);
        return;
      }

      // Full-HTML live viewer for sites that block third-party iframe embedding
      body.appendChild(h('div', { class: 'store-webapp-loading' },
        makeCustomAppIcon(app, 54),
        h('strong', null, `Đang mở ${app.name}...`),
        h('span', null, 'Đang tải giao diện trang web thật vào cửa sổ ứng dụng PC.')
      ));
      const rendered = await fetchWebPageHtml(targetUrl);
      body.innerHTML = '';
      if (rendered?.srcdoc) {
        const frame = h('iframe', {
          class: 'store-webapp-frame',
          sandbox: 'allow-scripts allow-forms allow-popups',
          title: rendered.title || app.name
        });
        frame.srcdoc = rendered.srcdoc;
        body.appendChild(frame);
      } else {
        body.appendChild(h('div', { class: 'store-webapp-fallback' },
          makeCustomAppIcon(app, 64),
          h('h3', null, app.name),
          h('p', null, `${app.developer || 'Ứng dụng web'} yêu cầu mở trực tiếp trên trình duyệt gốc (do bảo mật tài khoản / phiên đăng nhập của nền tảng).`),
          h('div', { class: 'store-webapp-fallback-acts' },
            h('button', {
              type: 'button', class: 'btn btn-primary',
              onClick: () => window.open(targetUrl, '_blank', 'noopener')
            }, iconEl('external', 15), ' Mở ứng dụng gốc ngay ↗'),
            h('button', {
              type: 'button', class: 'btn btn-ghost',
              onClick: () => os.openApp('browser', { url: targetUrl })
            }, iconEl('globe', 15), ' Mở trên Chrome PC'),
            app.storeUrl ? h('button', {
              type: 'button', class: 'btn btn-ghost',
              onClick: () => window.open(app.storeUrl, '_blank', 'noopener')
            }, iconEl('download', 15), ' Tải bản gốc trên máy ↗') : null
          )
        ));
      }
    };

    const topBar = h('div', { class: 'store-webapp-bar' },
      h('div', { class: 'store-webapp-brand' },
        makeCustomAppIcon(app, 22),
        h('strong', null, app.name),
        statusText
      ),
      h('div', { class: 'store-webapp-acts' },
        h('button', { type: 'button', class: 'btn btn-ghost btn-xs', title: 'Tải lại', onClick: () => loadLive(curUrl, Boolean(app.embeddable)) }, iconEl('refresh', 13)),
        !app.embeddable ? h('button', { type: 'button', class: 'btn btn-ghost btn-xs', title: 'Thử nhúng trực tiếp', onClick: () => loadLive(curUrl, true) }, iconEl('play', 13), ' Trực tiếp') : null,
        h('button', { type: 'button', class: 'btn btn-ghost btn-xs', onClick: () => os.openApp('browser', { url: curUrl }) }, iconEl('globe', 13), ' Chrome'),
        app.storeUrl ? h('button', { type: 'button', class: 'btn btn-ghost btn-xs', onClick: () => window.open(app.storeUrl, '_blank', 'noopener') }, iconEl('store', 13), ' Cửa hàng gốc ↗') : null,
        h('button', { type: 'button', class: 'btn btn-primary btn-xs', onClick: () => window.open(curUrl, '_blank', 'noopener') }, iconEl('external', 13), ' Mở thật ↗')
      )
    );

    const onMsg = (ev) => {
      if (ev.data?.type === 'win11-chrome-nav' && typeof ev.data.url === 'string' && root.isConnected) {
        if (body.contains(ev.source?.frameElement)) loadLive(ev.data.url, false);
      }
    };
    window.addEventListener('message', onMsg);

    root.append(topBar, body);
    loadLive(app.url, Boolean(app.embeddable));
    os.wm.open({
      appId: app.sourceStore === 'appstore' ? 'appstore' : 'chplay',
      title: app.name,
      icon: 'package',
      width: 980,
      height: 640,
      content: root,
      onClose: () => window.removeEventListener('message', onMsg)
    });
    return;
  }

  if (app.kind === 'apk') {
    const infoRoot = h('div', { class: 'store-webapp-fallback', style: { height: '100%' } },
      makeCustomAppIcon(app, 68),
      h('h3', null, app.name),
      h('p', null, `Gói Android APK đã lưu trên ổ đĩa ảo (${app.entryPath || '/Downloads'}). Trình duyệt web không thể chạy trực tiếp mã máy Android nhị phân (.apk), bạn có thể tải file xuống điện thoại Android để cài đặt thật hoặc mở trong File Explorer.`),
      h('div', { class: 'store-webapp-fallback-acts' },
        h('button', { type: 'button', class: 'btn btn-primary', onClick: () => os.openApp('explorer', { path: '/Downloads' }) }, iconEl('folder', 15), ' Mở thư mục /Downloads'),
        app.storeUrl ? h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => window.open(app.storeUrl, '_blank', 'noopener') }, iconEl('external', 15), ' Mở trên CH Play ↗') : null
      )
    );
    os.wm.open({
      appId: 'chplay',
      title: `${app.name} (Gói APK)`,
      icon: 'package',
      width: 620,
      height: 400,
      content: infoRoot
    });
    return;
  }

  if (app.kind === 'html' && app.entryPath && os.vfs.exists(app.entryPath)) {
    const html = os.vfs.readFile(app.entryPath);
    const frame = h('iframe', { class: 'editor-iframe', sandbox: 'allow-scripts allow-forms allow-modals', title: app.name });
    frame.srcdoc = html;
    os.wm.open({
      appId: 'browser',
      title: `${app.name} — Ứng dụng đã cài`,
      icon: 'package',
      width: 880,
      height: 580,
      content: h('div', { style: { display: 'flex', height: '100%' } }, frame)
    });
    return;
  }
  if (app.kind === 'mapped' && app.mappedAppId) {
    os.openApp(app.mappedAppId, app.mappedOpts || {});
    os.toast(`Đã mở ${app.name}`);
    return;
  }
  if (app.entryPath && os.vfs.exists(app.entryPath)) {
    os.openApp('exerunner', { path: app.entryPath, autoDos: app.kind === 'dos' });
    return;
  }
  os.openApp('exerunner');
}

// ============================================================================
// UNIVERSAL FILE RENDERER (SHARED BY ĐỌC TỆP PRO & SPACEBAR QUICK LOOK)
// ============================================================================
async function renderFileInto(os, container, { name, path, content, mime, onEdit }) {
  container.innerHTML = '';
  const ext = getExt(name);
  const isVideo = ['mp4', 'webm', 'mov', 'ogg'].includes(ext) || String(mime).startsWith('video/');

  // 1. PDF (Real PDF.js Canvas Renderer — works natively on Android & Desktop!)
  if (ext === 'pdf' || mime === 'application/pdf') {
    const u8 = dataUrlToUint8(content);
    const header = h('div', { class: 'fr-subbar' });
    const stage = h('div', { class: 'fr-pdf-stage' }, h('div', { class: 'fr-loading' }, 'Đang tải bộ đọc PDF (PDF.js)...'));
    container.append(header, stage);

    try {
      await loadScriptOnce(PDFJS_URL);
      const pdfjsLib = window.pdfjsLib;
      if (!pdfjsLib) throw new Error('Không khởi tạo được PDF.js');
      pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      const pdfDoc = await pdfjsLib.getDocument({ data: u8 }).promise;
      let curPage = 1;
      let scale = 1.25;
      let textMode = false;

      const pageBadge = h('span', { class: 'mono fr-badge' }, `Trang 1 / ${pdfDoc.numPages}`);

      async function drawPage() {
        pageBadge.textContent = `Trang ${curPage} / ${pdfDoc.numPages} • ${Math.round(scale * 100)}%`;
        stage.innerHTML = '';
        const page = await pdfDoc.getPage(curPage);
        if (textMode) {
          const tc = await page.getTextContent();
          const txt = tc.items.map((it) => it.str).join(' ').replace(/\s{2,}/g, '\n');
          stage.append(
            h('div', { class: 'fr-text-card' },
              h('div', { class: 'fr-text-head' },
                h('strong', null, `Văn bản trích xuất — Trang ${curPage}`),
                h('button', {
                  type: 'button', class: 'btn btn-ghost btn-sm',
                  onClick: () => { navigator.clipboard?.writeText(txt).catch(() => {}); os.toast('Đã chép chữ trang PDF'); }
                }, iconEl('copy', 13), 'Sao chép')
              ),
              h('pre', { class: 'fr-plain-pre' }, txt || '(Trang này là hình ảnh scan hoặc không có lớp chữ)')
            )
          );
          return;
        }
        const vp = page.getViewport({ scale });
        const canvas = h('canvas', { class: 'fr-pdf-canvas' });
        canvas.width = Math.ceil(vp.width);
        canvas.height = Math.ceil(vp.height);
        stage.appendChild(canvas);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      }

      header.append(
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { if (curPage > 1) { curPage--; drawPage(); } } }, '← Trước'),
        pageBadge,
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { if (curPage < pdfDoc.numPages) { curPage++; drawPage(); } } }, 'Tiếp →'),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { scale = Math.max(0.6, scale - 0.2); drawPage(); } }, iconEl('zoomOut', 14)),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { scale = Math.min(2.6, scale + 0.2); drawPage(); } }, iconEl('zoomIn', 14)),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { textMode = !textMode; drawPage(); } }, textMode ? 'Xem trang' : 'Trích chữ'),
        h('div', { class: 'toolbar-spacer' }),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => downloadBytesToHost(u8, name, 'application/pdf') }, iconEl('download', 14), 'Tải về')
      );
      await drawPage();
    } catch (err) {
      stage.innerHTML = '';
      stage.append(
        h('div', { class: 'fr-notice' },
          h('strong', null, 'Không tải được trình dựng PDF.js trực tuyến'),
          h('p', null, err.message),
          h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => downloadBytesToHost(u8, name, 'application/pdf') }, iconEl('download', 14), 'Tải tệp PDF về thiết bị')
        )
      );
    }
    return;
  }

  // 2. PPTX (PowerPoint OOXML Reader — Offline Pure JS!)
  if (ext === 'pptx') {
    const u8 = dataUrlToUint8(content);
    try {
      const deck = await parsePptx(u8);
      let idx = 0;
      const rail = h('aside', { class: 'fr-slide-rail' });
      const view = h('div', { class: 'fr-slide-main' });
      const counter = h('span', { class: 'mono fr-badge' });

      function drawSlide() {
        const sl = deck.slides[idx] || deck.slides[0];
        counter.textContent = `Slide ${idx + 1} / ${deck.slides.length}`;
        rail.innerHTML = '';
        deck.slides.forEach((s, i) => {
          rail.appendChild(h('button', {
            type: 'button',
            class: `fr-slide-thumb ${i === idx ? 'active' : ''}`,
            onClick: () => { idx = i; drawSlide(); }
          }, h('span', { class: 'mono' }, String(i + 1)), h('span', null, s.title || `Trang ${i + 1}`)));
        });

        view.innerHTML = '';
        const bullets = (sl.bullets || '').split('\n').filter((l) => l.trim());
        view.append(
          h('div', { class: 'fr-pptx-card' },
            h('h1', null, sl.title || `Trang ${idx + 1}`),
            sl.subtitle ? h('p', { class: 'fr-pptx-sub' }, sl.subtitle) : null,
            bullets.length ? h('ul', { class: 'fr-pptx-list' }, ...bullets.map((b) => h('li', null, b))) : null,
            sl.images?.length ? h('div', { class: 'fr-pptx-imgs' }, ...sl.images.map((im) => h('img', { src: im.dataUrl, alt: im.name }))) : null
          ),
          sl.notes ? h('div', { class: 'fr-pptx-notes' }, h('strong', null, 'Ghi chú diễn giả: '), sl.notes) : null
        );
      }

      const bar = h('div', { class: 'fr-subbar' },
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { if (idx > 0) { idx--; drawSlide(); } } }, '← Trước'),
        counter,
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { if (idx < deck.slides.length - 1) { idx++; drawSlide(); } } }, 'Tiếp →'),
        h('div', { class: 'toolbar-spacer' }),
        h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: () => {
            if (onEdit) onEdit();
            os.openApp('keynote', { path, importedDeck: deck });
          }
        }, iconEl('edit', 14), 'Sửa & Trình chiếu trong Keynote')
      );

      container.append(bar, h('div', { class: 'fr-pptx-body' }, rail, view));
      drawSlide();
    } catch (err) {
      container.append(h('div', { class: 'fr-notice' }, h('strong', null, 'Không thể đọc tệp .pptx'), h('p', null, err.message)));
    }
    return;
  }

  // 3. DOCX / NDOC (Word Reader)
  if (ext === 'docx' || ext === 'ndoc') {
    try {
      const html = ext === 'docx' ? await parseDocx(content) : sanitizeRichHtml(content);
      const paper = h('article', { class: 'fr-doc-paper' });
      paper.innerHTML = html;
      const bar = h('div', { class: 'fr-subbar' },
        h('span', { class: 'fr-badge' }, ext === 'docx' ? 'Microsoft Word (.docx)' : 'Nova Word (.ndoc)'),
        h('div', { class: 'toolbar-spacer' }),
        h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: () => {
            if (onEdit) onEdit();
            os.openApp('word', { path, importedHtml: html });
          }
        }, iconEl('edit', 14), 'Mở chỉnh sửa trong Pages')
      );
      container.append(bar, h('div', { class: 'fr-doc-wrap' }, paper));
    } catch (err) {
      container.append(h('div', { class: 'fr-notice' }, h('strong', null, 'Không thể đọc tài liệu Word'), h('p', null, err.message)));
    }
    return;
  }

  // 4. XLSX / CSV (Excel Spreadsheet Reader)
  if (ext === 'xlsx' || ext === 'csv') {
    try {
      const sheets = ext === 'xlsx'
        ? await parseXlsx(content)
        : [{ name: name, rows: parseCSV(String(content)) }];
      let activeSheet = 0;
      let filterQ = '';
      const tabsWrap = h('div', { class: 'fr-sheet-tabs' });
      const searchIn = h('input', {
        type: 'search', class: 'input fr-mini-search', placeholder: 'Lọc dòng...',
        onInput: () => { filterQ = searchIn.value.trim().toLowerCase(); drawTable(); }
      });
      const tableWrap = h('div', { class: 'fr-table-wrap' });

      function drawTable() {
        tabsWrap.innerHTML = '';
        sheets.forEach((sh, i) => {
          tabsWrap.appendChild(h('button', {
            type: 'button', class: `btn btn-sm ${i === activeSheet ? 'btn-primary' : 'btn-ghost'}`,
            onClick: () => { activeSheet = i; drawTable(); }
          }, sh.name));
        });
        const rows = sheets[activeSheet]?.rows || [];
        const filtered = filterQ
          ? rows.filter((r, i) => i === 0 || r.some((c) => String(c).toLowerCase().includes(filterQ)))
          : rows;
        const table = h('table', { class: 'fr-data-table' });
        filtered.slice(0, 300).forEach((row, rIdx) => {
          const tr = h('tr');
          row.forEach((cell) => tr.appendChild(h(rIdx === 0 ? 'th' : 'td', null, String(cell ?? ''))));
          table.appendChild(tr);
        });
        tableWrap.innerHTML = '';
        tableWrap.appendChild(table);
      }

      const bar = h('div', { class: 'fr-subbar' },
        tabsWrap,
        searchIn,
        h('div', { class: 'toolbar-spacer' }),
        h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: () => {
            if (onEdit) onEdit();
            os.openApp('sheet', { path, importedRows: sheets[activeSheet]?.rows });
          }
        }, iconEl('edit', 14), 'Sửa trong Numbers')
      );
      container.append(bar, tableWrap);
      drawTable();
    } catch (err) {
      container.append(h('div', { class: 'fr-notice' }, h('strong', null, 'Không thể đọc bảng tính'), h('p', null, err.message)));
    }
    return;
  }

  // 5. ZIP Archive Browser + Extractor!
  if (ext === 'zip') {
    try {
      const zip = await readZip(content);
      const files = zip.list.filter((e) => !e.isDir);
      const previewBox = h('div', { class: 'fr-zip-preview' }, h('p', { class: 'settings-desc' }, 'Chọn một tệp bên trái để xem nhanh nội dung bên trong file nén .ZIP.'));

      async function extractAllToVfs() {
        const baseName = name.replace(/\.zip$/i, '') || 'giai_nen';
        const destRoot = normalizePath(`/Downloads/${baseName}_${Date.now().toString(36).slice(-4)}`);
        os.vfs.mkdir(destRoot, true);
        let count = 0;
        for (const item of files) {
          const cleanRel = item.name.replace(/^\/+/, '').replace(/\.\.\//g, '');
          if (!cleanRel) continue;
          const full = normalizePath(`${destRoot}/${cleanRel}`);
          const { dir } = splitPath(full);
          if (!os.vfs.exists(dir)) os.vfs.mkdir(dir, true);
          const isBin = isBinaryFileName(cleanRel);
          const val = isBin ? uint8ToDataUrl(item.bytes, guessMime(cleanRel)) : new TextDecoder('utf-8').decode(item.bytes);
          os.vfs.writeFile(full, val, guessMime(cleanRel));
          count++;
        }
        os.toast(`Đã giải nén ${count} tệp vào ${destRoot}`);
        os.openApp('explorer', { path: destRoot });
      }

      const listEl = h('div', { class: 'fr-zip-list' },
        ...files.map((item) => h('button', {
          type: 'button', class: 'fr-zip-row',
          onClick: () => {
            previewBox.innerHTML = '';
            const iExt = getExt(item.name);
            if (isImageFile(item.name)) {
              previewBox.append(h('img', { src: uint8ToDataUrl(item.bytes, guessMime(item.name)), class: 'fr-media-img', alt: item.name }));
            } else if (!isBinaryFileName(item.name) || ['json', 'xml', 'svg', 'md', 'txt', 'js', 'html', 'css', 'py', 'csv'].includes(iExt)) {
              const txt = new TextDecoder('utf-8').decode(item.bytes);
              const pre = h('pre', { class: 'fr-code-pre mono' });
              pre.innerHTML = highlightCodeHtml(txt.slice(0, 60000), iExt);
              previewBox.append(h('div', { class: 'fr-text-head' }, h('strong', null, item.name), h('span', { class: 'mono' }, formatBytes(item.size))), pre);
            } else {
              previewBox.append(h('pre', { class: 'fr-plain-pre mono' }, hexDump(item.bytes, 1024)));
            }
          }
        },
          iconEl('file', 14),
          h('span', { class: 'fr-zip-name' }, item.name),
          h('span', { class: 'mono fr-zip-sz' }, formatBytes(item.size))
        ))
      );

      const bar = h('div', { class: 'fr-subbar' },
        h('span', { class: 'fr-badge' }, `ZIP • ${files.length} tệp`),
        h('div', { class: 'toolbar-spacer' }),
        h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: extractAllToVfs }, iconEl('archive', 14), 'Giải nén tất cả vào /Downloads')
      );
      container.append(bar, h('div', { class: 'fr-zip-split' }, listEl, previewBox));
    } catch (err) {
      container.append(h('div', { class: 'fr-notice' }, h('strong', null, 'Không thể đọc tệp .zip'), h('p', null, err.message)));
    }
    return;
  }

  // 6. Image / Video / Audio
  if (isImageFile(name)) {
    container.append(h('div', { class: 'fr-media-wrap' }, h('img', { src: content, class: 'fr-media-img', alt: name })));
    return;
  }
  if (isVideo) {
    container.append(h('div', { class: 'fr-media-wrap' }, h('video', { src: content, controls: true, class: 'fr-media-video' })));
    return;
  }
  if (isAudioFile(name)) {
    container.append(h('div', { class: 'fr-media-wrap' },
      h('div', { class: 'fr-audio-card' },
        iconEl('music', 42),
        h('strong', null, name),
        h('audio', { src: content, controls: true })
      )
    ));
    return;
  }

  // 7. EXE / COM / MSI -> Quick PE summary + jump to EXE Runner
  if (['exe', 'com', 'msi'].includes(ext)) {
    const info = parsePEHeader(content, name);
    container.append(
      h('div', { class: 'fr-notice' },
        h('strong', null, `${name} (${formatBytes(info.size)})`),
        h('p', null, `Kiến trúc: ${info.arch} • Hệ con: ${info.subsystem}`),
        info.packers.length ? h('p', null, `Nhận diện: ${info.packers.join(', ')}`) : null,
        h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: () => { if (onEdit) onEdit(); os.openApp('exerunner', { path }); }
        }, iconEl('package', 14), 'Mở bằng Trình Cài đặt EXE & x86'),
        h('pre', { class: 'fr-plain-pre mono', style: { marginTop: '12px', maxHeight: '240px' } }, hexDump(dataUrlToUint8(content), 1024))
      )
    );
    return;
  }

  // 8. Markdown
  if (ext === 'md') {
    const wrap = h('div', { class: 'fr-doc-paper md-preview' });
    wrap.innerHTML = renderMarkdownSafe(String(content));
    const bar = h('div', { class: 'fr-subbar' },
      h('span', { class: 'fr-badge' }, 'Markdown (.md)'),
      h('div', { class: 'toolbar-spacer' }),
      path ? h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { if (onEdit) onEdit(); os.openApp('editor', { path }); } }, iconEl('edit', 14), 'Sửa trong Code Studio') : null
    );
    container.append(bar, h('div', { class: 'fr-doc-wrap' }, wrap));
    return;
  }

  // 9. HTML Live Preview
  if (ext === 'html' || ext === 'htm') {
    let showSrc = false;
    const body = h('div', { class: 'fr-html-body' });
    function drawHtml() {
      body.innerHTML = '';
      if (showSrc) {
        const pre = h('pre', { class: 'fr-code-pre mono' });
        pre.innerHTML = highlightCodeHtml(String(content), 'html');
        body.appendChild(pre);
      } else {
        const frame = h('iframe', { class: 'editor-iframe', sandbox: 'allow-scripts allow-forms', title: name });
        frame.srcdoc = String(content);
        body.appendChild(frame);
      }
    }
    const bar = h('div', { class: 'fr-subbar' },
      h('span', { class: 'fr-badge' }, 'HTML Trang Web'),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { showSrc = !showSrc; drawHtml(); } }, showSrc ? 'Xem kết quả' : 'Xem mã nguồn'),
      h('div', { class: 'toolbar-spacer' }),
      path ? h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { if (onEdit) onEdit(); os.openApp('editor', { path }); } }, iconEl('edit', 14), 'Mở trong Code Studio') : null
    );
    container.append(bar, body);
    drawHtml();
    return;
  }

  // 10. JSON / Code / Plain text / Binary Hex fallback
  if (typeof content === 'string' && !content.startsWith('data:')) {
    let text = content;
    let jsonStatus = '';
    if (ext === 'json') {
      try { text = JSON.stringify(JSON.parse(content), null, 2); jsonStatus = 'JSON hợp lệ ✓'; }
      catch (e) { jsonStatus = `JSON lỗi: ${e.message}`; }
    }
    const pre = h('pre', { class: 'fr-code-pre mono' });
    pre.innerHTML = highlightCodeHtml(text.slice(0, 120000), ext || 'txt');
    const bar = h('div', { class: 'fr-subbar' },
      h('span', { class: 'fr-badge' }, jsonStatus || `Tệp ${ext ? '.' + ext.toUpperCase() : 'văn bản'} • ${text.split('\n').length} dòng`),
      h('div', { class: 'toolbar-spacer' }),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { navigator.clipboard?.writeText(text).catch(() => {}); os.toast('Đã chép nội dung tệp'); } }, iconEl('copy', 14), 'Chép'),
      path ? h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { if (onEdit) onEdit(); os.openApp('editor', { path }); } }, iconEl('edit', 14), 'Sửa trong Code Studio') : null
    );
    container.append(bar, h('div', { class: 'fr-code-wrap' }, pre));
    return;
  }

  // Fallback Hex Viewer for any unknown binary file
  const u8 = dataUrlToUint8(content);
  container.append(
    h('div', { class: 'fr-subbar' },
      h('span', { class: 'fr-badge' }, `Trình xem Hex • ${formatBytes(u8.length)}`),
      h('div', { class: 'toolbar-spacer' }),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => downloadBytesToHost(u8, name, mime) }, iconEl('download', 14), 'Tải về')
    ),
    h('pre', { class: 'fr-plain-pre mono', style: { flex: '1', margin: '10px' } }, hexDump(u8, 4096))
  );
}

// ============================================================================
// PIXELPERCH / MACOS SPACEBAR QUICK LOOK OVERLAY
// ============================================================================
export async function openQuickLook(os, path) {
  const norm = normalizePath(path);
  const st = os.vfs.stat(norm);
  if (!st || st.type !== 'file') return;

  const existing = document.getElementById('ql-overlay');
  if (existing) existing.remove();

  const body = h('div', { class: 'ql-body' });
  const close = () => {
    window.removeEventListener('keydown', onKey);
    overlay.remove();
  };
  const onKey = (e) => { if (e.key === 'Escape' || e.key === ' ') { e.preventDefault(); close(); } };
  window.addEventListener('keydown', onKey);

  const overlay = h('div', {
    id: 'ql-overlay', class: 'ql-overlay', role: 'dialog', 'aria-modal': 'true',
    onClick: (e) => { if (e.target === overlay) close(); }
  },
    h('div', { class: 'ql-card' },
      h('div', { class: 'ql-head' },
        h('div', { class: 'ql-title' }, iconEl('eye', 16), h('strong', null, st.name), h('span', { class: 'mono' }, formatBytes(st.size))),
        h('div', { class: 'ql-acts' },
          h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { close(); os.openApp('filereader', { path: norm }); } }, 'Mở bằng Đọc Tệp Pro'),
          h('button', { type: 'button', class: 'icon-btn', onClick: close, 'aria-label': 'Đóng' }, iconEl('x', 16))
        )
      ),
      body
    )
  );
  (document.getElementById('pc-stage') || document.body).appendChild(overlay);
  await renderFileInto(os, body, { name: st.name, path: norm, content: os.vfs.readFile(norm), mime: st.mime, onEdit: close });
}

// ============================================================================
// APP 27: ĐỌC TỆP PRO (UNIVERSAL FILE READER)
// ============================================================================
export function openFileReader(os, opts = {}) {
  let currentPath = opts.path ? normalizePath(opts.path) : null;
  let currentName = currentPath ? splitPath(currentPath).name : null;
  let win = null;

  const viewport = h('div', { class: 'fr-viewport' });
  const statusBar = h('div', { class: 'app-statusbar' }, 'Hỗ trợ đọc trực tiếp: PDF • PPTX • DOCX • XLSX • CSV • ZIP • Markdown • JSON • HTML • Video/Audio • Hex');

  async function openVfsPath(p) {
    const norm = normalizePath(p);
    const st = os.vfs.stat(norm);
    if (!st || st.type !== 'file') { os.toast(`Không tìm thấy tệp ${norm}`, 'error'); return; }
    currentPath = norm;
    currentName = st.name;
    if (win) os.wm.updateTitle(win.pid, `${st.name} — Đọc Tệp Pro`);
    statusBar.textContent = `${norm}  •  ${formatBytes(st.size)}  •  ${st.mime}`;
    await renderFileInto(os, viewport, { name: st.name, path: norm, content: os.vfs.readFile(norm), mime: st.mime });
    os.scheduleSessionSave?.();
  }

  async function openHostFile(file) {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { os.toast('Tệp vượt quá giới hạn 50 MB', 'error'); return; }
    const isBin = isBinaryFileName(file.name, file.type);
    const content = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = () => rej(new Error('Không thể đọc tệp từ thiết bị'));
      if (isBin) r.readAsDataURL(file); else r.readAsText(file);
    }).catch((err) => { os.toast(err.message, 'error'); return null; });
    if (content === null) return;

    const dest = os.vfs.uniquePath('/Downloads', file.name);
    os.vfs.writeFile(dest, content, file.type || guessMime(file.name));
    os.toast(`Đã lưu "${file.name}" vào ${dest} (IndexedDB bền vững)`);
    await openVfsPath(dest);
  }

  function renderWelcome() {
    const recentDocs = [
      ...os.vfs.ls('/Documents').filter((f) => f.type === 'file'),
      ...os.vfs.ls('/Downloads').filter((f) => f.type === 'file'),
      ...os.vfs.ls('/Desktop').filter((f) => f.type === 'file')
    ].slice(0, 12);

    viewport.innerHTML = '';
    viewport.append(
      h('div', { class: 'fr-welcome' },
        h('div', { class: 'fr-drop-hero' },
          iconEl('bookOpen', 40),
          h('h2', null, 'Đọc Tệp Pro — Đa Định Dạng'),
          h('p', null, 'Kéo thả hoặc chọn tệp từ điện thoại/máy tính để mở ngay. Tự động lưu vào ổ đĩa IndexedDB (256 MB) để lần sau dùng tiếp!'),
          h('div', { class: 'fr-fmt-pills' },
            ...['PDF', 'PPTX', 'DOCX', 'XLSX', 'CSV', 'ZIP', 'MD', 'JSON', 'HTML', 'MP4/MP3', 'EXE/HEX'].map((f) => h('span', { class: 'fr-fmt-pill' }, f))
          ),
          h('button', { type: 'button', class: 'btn btn-primary', onClick: () => fileInput.click() }, iconEl('upload', 15), 'Chọn tệp từ máy thật (tối đa 50 MB)')
        ),
        h('h3', { class: 'settings-heading' }, 'Tệp có sẵn trên máy tính ảo'),
        h('div', { class: 'fr-recent-grid' },
          ...recentDocs.map((f) => h('button', {
            type: 'button', class: 'fr-recent-item',
            onClick: () => openVfsPath(f.path)
          },
            iconEl('file', 16),
            h('div', null, h('strong', null, f.name), h('small', null, `${f.path} • ${formatBytes(f.size)}`))
          ))
        )
      )
    );
  }

  const fileInput = h('input', {
    type: 'file', class: 'hidden',
    onChange: () => { const f = fileInput.files?.[0]; if (f) openHostFile(f); fileInput.value = ''; }
  });

  const toolbar = h('div', { class: 'app-toolbar' },
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => fileInput.click() }, iconEl('upload', 14), 'Mở từ máy thật'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: async () => {
        const p = await os.prompt('Mở tệp trong VFS', 'Nhập đường dẫn tệp (vd: /Documents/Chao_mung.md):', currentPath || '/Documents/Chao_mung.md');
        if (p) await openVfsPath(p);
      }
    }, iconEl('folder', 14), 'Mở từ Finder'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: renderWelcome }, iconEl('home', 14), 'Trang chủ'),
    h('div', { class: 'toolbar-spacer' }),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => { if (currentPath) os.dynamicIsland?.addFileToShelf(currentPath); else os.toast('Hãy mở một tệp trước'); }
    }, iconEl('pin', 14), 'Ghim vào Dynamic Island'),
    fileInput
  );

  const root = h('div', { class: 'app-filereader' }, toolbar, viewport, statusBar);
  root.addEventListener('dragover', (e) => { e.preventDefault(); root.classList.add('drag-over'); });
  root.addEventListener('dragleave', () => root.classList.remove('drag-over'));
  root.addEventListener('drop', (e) => {
    e.preventDefault();
    root.classList.remove('drag-over');
    if (e.dataTransfer?.files?.[0]) openHostFile(e.dataTransfer.files[0]);
  });

  win = os.wm.open({
    appId: 'filereader',
    title: currentName ? `${currentName} — Đọc Tệp Pro` : 'Đọc Tệp Pro (PDF • PPTX • DOCX • ZIP)',
    icon: 'bookOpen',
    width: 920,
    height: 610,
    content: root
  });
  win.getSessionState = () => ({ path: currentPath });

  if (currentPath && os.vfs.exists(currentPath)) openVfsPath(currentPath);
  else renderWelcome();
  return win;
}

// ============================================================================
// APP 28: CÀI ĐẶT EXE & x86/DOS RUNNER (PE ANALYZER + DOSBOX WASM + FAT12 VM)
// ============================================================================
export function openExeRunner(os, opts = {}) {
  let activeTab = opts.autoDos ? 'dosbox' : 'installer';
  let loadedFile = null; // { name, path, bytes, info }
  let dosCi = null;
  let win = null;

  const tabBar = h('div', { class: 'exe-tabs' });
  const bodyEl = h('div', { class: 'exe-body' });
  const statusEl = h('div', { class: 'app-statusbar' }, 'Phân tích PE/MZ thật • Chạy DOS 16-bit bằng DOSBox WASM • Đóng gói đĩa FAT12 cho v86 VM • Lưu vĩnh viễn /Applications');

  function stopDos() {
    if (dosCi) {
      try { dosCi.exit(); } catch { /* ignore */ }
      dosCi = null;
    }
  }

  function loadBinary(name, bytes, vfsPath = null) {
    const info = parsePEHeader(bytes, name);
    loadedFile = { name, path: vfsPath, bytes, info };
    statusEl.textContent = `${name} • ${formatBytes(bytes.length)} • ${info.arch}`;
    render();
  }

  async function loadFromHost(file) {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { os.toast('Tệp vượt quá 50 MB', 'error'); return; }
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const ext = getExt(file.name);

    // Save into /Downloads in persistent IndexedDB VFS
    const dest = os.vfs.uniquePath('/Downloads', file.name);
    const isTextPkg = ext === 'napp' || ext === 'html' || ext === 'htm';
    const content = isTextPkg ? new TextDecoder('utf-8').decode(bytes) : uint8ToDataUrl(bytes, guessMime(file.name));
    os.vfs.writeFile(dest, content, guessMime(file.name));

    if (ext === 'napp' || ext === 'html' || ext === 'htm') {
      await installWebOrNapp(file.name, dest, content);
      return;
    }
    loadBinary(file.name, bytes, dest);
    os.toast(`Đã nạp & lưu ${file.name} vào ${dest}`);
  }

  async function installWebOrNapp(fileName, vfsPath, rawText) {
    const ext = getExt(fileName);
    let appName = fileName.replace(/\.(napp|html|htm)$/i, '');
    let entryPath = vfsPath;
    if (ext === 'napp') {
      try {
        const pkg = JSON.parse(rawText);
        appName = pkg.name || appName;
        const appDir = normalizePath(`/Applications/${appName.replace(/[^a-zA-Z0-9_-]/g, '_')}`);
        if (!os.vfs.exists(appDir)) os.vfs.mkdir(appDir, true);
        entryPath = `${appDir}/index.html`;
        os.vfs.writeFile(entryPath, pkg.html || `<h1>${appName}</h1>`, 'text/html');
      } catch {
        os.toast('Tệp .napp JSON không hợp lệ', 'error');
        return;
      }
    } else {
      const appDir = normalizePath(`/Applications/${appName.replace(/[^a-zA-Z0-9_-]/g, '_')}`);
      if (!os.vfs.exists(appDir)) os.vfs.mkdir(appDir, true);
      entryPath = `${appDir}/index.html`;
      os.vfs.writeFile(entryPath, rawText, 'text/html');
    }
    registerInstalledApp({
      id: `custom_${Date.now().toString(36)}`,
      name: appName,
      kind: 'html',
      entryPath,
      installedAt: Date.now(),
      desktop: true
    });
    activeTab = 'installed';
    render();
    os.toast(`Đã cài đặt "${appName}" vào /Applications & Màn hình chính!`);
  }

  function registerInstalledApp(rec) {
    const list = loadCustomApps().filter((a) => a.name !== rec.name);
    list.unshift(rec);
    saveCustomApps(list);
    os._renderDesktop?.();
    os._renderLaunchpad?.('');
    os._renderStartMenu?.('');
  }

  async function installCurrentExe() {
    if (!loadedFile) return;
    const cleanName = loadedFile.name.replace(/\.(exe|com|msi)$/i, '');
    const dirSlug = cleanName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'App';
    const appDir = normalizePath(`/Applications/${dirSlug}`);
    if (!os.vfs.exists(appDir)) os.vfs.mkdir(appDir, true);

    let entryPath = `${appDir}/${loadedFile.name}`;
    os.vfs.writeFile(entryPath, uint8ToDataUrl(loadedFile.bytes, guessMime(loadedFile.name)), guessMime(loadedFile.name));

    let kind = loadedFile.info.canRunDosBox ? 'dos' : (loadedFile.info.mappedApp ? 'mapped' : 'exe');
    let mappedAppId = loadedFile.info.mappedApp?.appId || null;

    // If SFX ZIP contains an index.html, extract and install as runnable app!
    if (loadedFile.info.hasEmbeddedZip) {
      try {
        const zip = await readZip(loadedFile.bytes);
        let foundHtml = null;
        for (const item of zip.list) {
          if (item.isDir) continue;
          const rel = item.name.replace(/^\/+/, '').replace(/\.\.\//g, '');
          if (!rel) continue;
          const full = normalizePath(`${appDir}/${rel}`);
          const { dir } = splitPath(full);
          if (!os.vfs.exists(dir)) os.vfs.mkdir(dir, true);
          const isBin = isBinaryFileName(rel);
          os.vfs.writeFile(full, isBin ? uint8ToDataUrl(item.bytes, guessMime(rel)) : new TextDecoder('utf-8').decode(item.bytes), guessMime(rel));
          if (/index\.html?$/i.test(rel) && !foundHtml) foundHtml = full;
        }
        if (foundHtml) { kind = 'html'; entryPath = foundHtml; }
        os.toast(`Đã giải nén gói SFX vào ${appDir}`);
      } catch { /* keep binary */ }
    }

    registerInstalledApp({
      id: `exe_${Date.now().toString(36)}`,
      name: cleanName,
      fileName: loadedFile.name,
      arch: loadedFile.info.arch,
      kind,
      mappedAppId,
      entryPath,
      installedAt: Date.now(),
      desktop: true
    });

    await os.vfs.saveNow?.();
    activeTab = 'installed';
    render();
    os.toast(`Đã cài đặt "${cleanName}" vào /Applications (lưu bền vững cho lần sau)!`);
  }

  function exportFat12AndOpenVm() {
    if (!loadedFile) return;
    const img = buildFat12Floppy([{ name: loadedFile.name, bytes: loadedFile.bytes }]);
    const imgPath = normalizePath(`/Downloads/${loadedFile.name.replace(/\.[^.]+$/, '')}_diskA.img`);
    os.vfs.writeFile(imgPath, uint8ToDataUrl(img, 'application/octet-stream'), 'application/octet-stream');
    downloadBytesToHost(img, `${loadedFile.name.replace(/\.[^.]+$/, '')}_diskA.img`);
    os.toast(`Đã tạo ảnh đĩa mềm FAT12 (1.44 MB) chứa ${loadedFile.name} tại ${imgPath}`);
    os.openApp('linuxvm');
  }

  async function runInDosBox(mountEl) {
    stopDos();
    const target = loadedFile || { name: 'HELLO.COM', bytes: buildDemoDosComBytes(), info: parsePEHeader(buildDemoDosComBytes(), 'HELLO.COM') };
    const safeDosName = target.name.toUpperCase().replace(/[^A-Z0-9._-]/g, '').slice(0, 12) || 'APP.EXE';

    mountEl.innerHTML = '';
    const dosStatus = h('div', { class: 'exe-dos-status' }, `Đang tải DOSBox WebAssembly (${safeDosName})...`);
    const canvas = h('canvas', { class: 'exe-dos-canvas', width: 640, height: 400, tabindex: '0' });
    const ctx = canvas.getContext('2d');
    const cmdIn = h('input', { type: 'text', class: 'input mono', placeholder: 'Nhập lệnh DOS (vd: dir, ver, cls, ' + safeDosName + ') rồi Enter...' });

    const sendChars = (str) => {
      if (!dosCi) return;
      for (const ch of str) {
        const code = ch.toUpperCase().charCodeAt(0);
        if (ch === '\n') dosCi.simulateKeyPress(257); // KBD_enter in js-dos
        else if (ch === ' ') dosCi.simulateKeyPress(32);
        else if (code >= 48 && code <= 90) dosCi.simulateKeyPress(code);
        else if (ch === '.') dosCi.simulateKeyPress(46);
      }
    };

    const form = h('form', {
      class: 'vm-input-row',
      onSubmit: (e) => { e.preventDefault(); sendChars(cmdIn.value + '\n'); cmdIn.value = ''; }
    },
      cmdIn,
      h('button', { type: 'submit', class: 'btn btn-primary btn-sm' }, 'Gửi DOS'),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => sendChars('dir\n') }, 'dir'),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => sendChars(safeDosName + '\n') }, `Chạy ${safeDosName}`),
      h('button', { type: 'button', class: 'btn btn-danger btn-sm', onClick: () => { stopDos(); dosStatus.textContent = 'Đã dừng DOSBox x86.'; } }, 'Dừng')
    );

    mountEl.append(dosStatus, h('div', { class: 'exe-dos-screen' }, canvas), form);

    try {
      await loadScriptOnce(EMULATORS_JS);
      if (!window.emulators) throw new Error('Không khởi tạo được emulators@8');
      window.emulators.pathPrefix = EMULATORS_PREFIX;

      const dosboxConf = [
        '[dosbox]',
        'machine=svga_s3',
        'memsize=16',
        '[cpu]',
        'core=auto',
        'cycles=auto',
        '[autoexec]',
        '@echo off',
        'mount c .',
        'c:',
        'cls',
        safeDosName
      ].join('\n');

      dosCi = await window.emulators.dosboxDirect([
        { path: safeDosName, contents: target.bytes },
        { dosboxConf, jsdosConf: { version: '8' } }
      ]);

      dosStatus.textContent = `DOSBox x86 WebAssembly đang chạy thật — C:\\>${safeDosName}`;
      const ev = dosCi.events();
      let imgData = ctx.createImageData(canvas.width, canvas.height);

      ev.onFrameSize((w, hVal) => {
        if (w > 0 && hVal > 0) {
          canvas.width = w;
          canvas.height = hVal;
          imgData = ctx.createImageData(w, hVal);
        }
      });

      ev.onFrame((rgb, rgba) => {
        if (rgba && rgba.length === imgData.data.length) {
          imgData.data.set(rgba);
          ctx.putImageData(imgData, 0, 0);
        } else if (rgb) {
          const dst = imgData.data;
          const pixels = Math.min(rgb.length / 3, dst.length / 4);
          for (let i = 0, j = 0; i < pixels; i++, j += 3) {
            const k = i * 4;
            dst[k] = rgb[j];
            dst[k + 1] = rgb[j + 1];
            dst[k + 2] = rgb[j + 2];
            dst[k + 3] = 255;
          }
          ctx.putImageData(imgData, 0, 0);
        }
      });

      canvas.addEventListener('keydown', (e) => {
        if (!dosCi) return;
        e.preventDefault();
        const k = e.key === 'Enter' ? 257 : (e.key === 'Backspace' ? 259 : (e.key === 'Escape' ? 256 : e.keyCode));
        dosCi.sendKeyEvent(k, true);
      });
      canvas.addEventListener('keyup', (e) => {
        if (!dosCi) return;
        const k = e.key === 'Enter' ? 257 : (e.key === 'Backspace' ? 259 : (e.key === 'Escape' ? 256 : e.keyCode));
        dosCi.sendKeyEvent(k, false);
      });
    } catch (err) {
      dosStatus.textContent = `Lỗi khởi chạy DOSBox WASM: ${err.message}`;
      os.toast(err.message, 'error');
    }
  }

  const fileInput = h('input', {
    type: 'file', accept: '.exe,.com,.msi,.napp,.html,.htm', class: 'hidden',
    onChange: () => { const f = fileInput.files?.[0]; if (f) loadFromHost(f); fileInput.value = ''; }
  });

  function render() {
    tabBar.innerHTML = '';
    const tabs = [
      ['installer', 'Cài đặt & Phân tích .EXE'],
      ['dosbox', 'DOSBox x86 (Chạy .EXE/.COM thật)'],
      ['installed', `Đã cài đặt (${loadCustomApps().length})`]
    ];
    for (const [id, lbl] of tabs) {
      tabBar.appendChild(h('button', {
        type: 'button', class: `btn btn-sm ${activeTab === id ? 'btn-primary' : 'btn-ghost'}`,
        onClick: () => { activeTab = id; render(); }
      }, lbl));
    }

    bodyEl.innerHTML = '';

    if (activeTab === 'installer') {
      bodyEl.append(
        h('div', { class: 'exe-drop-zone' },
          iconEl('package', 34),
          h('div', null,
            h('strong', null, 'Kéo thả hoặc chọn tệp .EXE / .COM / .MSI / .NAPP / .HTML'),
            h('p', null, 'Phân tích nhị phân PE/MZ thật, chạy trực tiếp .EXE/.COM 16-bit trên DOSBox x86 WASM, trích xuất SFX ZIP, đóng gói đĩa FAT12 cho v86 VM hoặc cài vào /Applications lưu vĩnh viễn.')
          ),
          h('div', { class: 'exe-drop-acts' },
            h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => fileInput.click() }, iconEl('upload', 14), 'Chọn tệp .EXE'),
            h('button', {
              type: 'button', class: 'btn btn-ghost btn-sm',
              onClick: () => {
                const demoBytes = buildDemoDosComBytes();
                const demoPath = '/Downloads/HELLO.COM';
                os.vfs.writeFile(demoPath, uint8ToDataUrl(demoBytes, 'application/x-msdos-program'), 'application/x-msdos-program');
                loadBinary('HELLO.COM', demoBytes, demoPath);
                activeTab = 'dosbox';
                render();
              }
            }, iconEl('play', 14), 'Chạy thử HELLO.COM (x86 thật)')
          )
        )
      );

      if (loadedFile) {
        const { info } = loadedFile;
        const isWinNative = info.kind === 'pe32' || info.kind === 'pe64' || info.kind === 'msi';
        bodyEl.append(
          h('div', { class: 'exe-inspect-card' },
            h('div', { class: 'exe-inspect-head' },
              h('strong', null, loadedFile.name),
              h('span', { class: `exe-pill ${info.canRunDosBox ? 'ok' : 'warn'}` }, info.canRunDosBox ? 'Chạy trực tiếp trên DOSBox x86!' : info.arch)
            ),
            h('div', { class: 'exe-meta-grid' },
              h('div', null, h('small', null, 'Định dạng'), h('strong', null, info.kind.toUpperCase())),
              h('div', null, h('small', null, 'Kiến trúc CPU'), h('strong', null, info.arch)),
              h('div', null, h('small', null, 'Hệ con (Subsystem)'), h('strong', null, info.subsystem)),
              h('div', null, h('small', null, 'Dung lượng'), h('strong', null, formatBytes(info.size))),
              info.compiledAt ? h('div', null, h('small', null, 'Ngày biên dịch'), h('strong', null, info.compiledAt)) : null,
              info.packers.length ? h('div', null, h('small', null, 'Bộ đóng gói'), h('strong', null, info.packers.join(', '))) : null
            ),
            info.sections.length ? h('div', { class: 'exe-sec-chips' },
              ...info.sections.map((s) => h('span', { class: 'mono exe-sec-chip' }, `${s.name} (${formatBytes(s.rawSize)})`))
            ) : null,
            isWinNative ? h('div', { class: 'exe-honest-note' },
              iconEl('info', 15),
              h('span', null, 'Lưu ý kỹ thuật trung thực: Trình duyệt web (Chrome/Safari) không có nhân Windows 64-bit/DirectX nên không thể thực thi trực tiếp file Win32/Win64 nặng (như Photoshop/Office/Game 3D). Bạn có thể: (1) Cài vào /Applications để lưu & mở bằng app tương đương trên Nova, (2) Đóng gói đĩa FAT12 gắn vào máy ảo x86 v86 (kèm ảnh Windows 95/98/XP/ReactOS của bạn), hoặc (3) Dùng Winlator/Box64 trên Android nếu cần chạy game/app Win64 nặng.')
            ) : null,
            h('div', { class: 'exe-action-row' },
              info.canRunDosBox ? h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { activeTab = 'dosbox'; render(); } }, iconEl('play', 14), 'Chạy ngay trên DOSBox x86') : null,
              h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: installCurrentExe }, iconEl('download', 14), 'Cài vào /Applications & Desktop'),
              info.mappedApp ? h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => os.openApp(info.mappedApp.appId) }, iconEl('sparkles', 14), `Mở bằng ${info.mappedApp.label}`) : null,
              h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: exportFat12AndOpenVm }, iconEl('harddrive', 14), 'Đóng gói đĩa FAT12 (A:\\) cho v86 VM')
            )
          )
        );
      }
    } else if (activeTab === 'dosbox') {
      const mount = h('div', { class: 'exe-dos-wrap' });
      bodyEl.appendChild(mount);
      runInDosBox(mount);
    } else if (activeTab === 'installed') {
      const apps = loadCustomApps();
      if (!apps.length) {
        bodyEl.append(h('div', { class: 'fr-notice' },
          h('strong', null, 'Chưa có ứng dụng cài thêm trong /Applications'),
          h('p', null, 'Tải lên tệp .EXE, .COM, .NAPP hoặc tệp Web .HTML ở tab đầu tiên rồi bấm "Cài vào /Applications" — mọi ứng dụng sẽ được lưu bền vững cho các lần mở máy sau.')
        ));
      } else {
        bodyEl.append(h('div', { class: 'store-grid' },
          ...apps.map((app) => h('div', { class: 'store-card' },
            appIconEl(app.mappedAppId || 'exerunner', 46),
            h('div', { class: 'store-info' },
              h('strong', null, app.name),
              h('small', { class: 'store-cat' }, `${app.kind.toUpperCase()} • ${app.arch || 'Nova Package'}`),
              h('p', null, app.entryPath)
            ),
            h('div', { class: 'store-acts' },
              h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => launchCustomApp(os, app) }, 'Mở'),
              h('button', {
                type: 'button', class: 'btn btn-ghost btn-sm',
                onClick: () => {
                  const next = loadCustomApps().filter((x) => x.id !== app.id);
                  saveCustomApps(next);
                  os._renderDesktop?.();
                  os._renderLaunchpad?.('');
                  os._renderStartMenu?.('');
                  render();
                  os.toast(`Đã gỡ "${app.name}"`);
                }
              }, 'Gỡ')
            )
          ))
        ));
      }
    }
  }

  const root = h('div', { class: 'app-exerunner' }, tabBar, bodyEl, statusEl, fileInput);
  root.addEventListener('dragover', (e) => { e.preventDefault(); root.classList.add('drag-over'); });
  root.addEventListener('dragleave', () => root.classList.remove('drag-over'));
  root.addEventListener('drop', (e) => {
    e.preventDefault();
    root.classList.remove('drag-over');
    if (e.dataTransfer?.files?.[0]) loadFromHost(e.dataTransfer.files[0]);
  });

  win = os.wm.open({
    appId: 'exerunner',
    title: 'Cài đặt EXE & x86/DOS Runner',
    icon: 'package',
    width: 880,
    height: 590,
    content: root,
    onClose: () => stopDos()
  });

  if (opts.path && os.vfs.exists(opts.path)) {
    const norm = normalizePath(opts.path);
    const bytes = dataUrlToUint8(os.vfs.readFile(norm));
    loadBinary(splitPath(norm).name, bytes, norm);
  } else {
    render();
  }
  return win;
}
