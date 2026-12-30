// Google Services Suite inside Windows 11 Pro Virtual PC:
// - YouTube (Real Live Embedded Player + Video Search + Paste URL)
// - Google Translate (Real Live CORS Google Translate API + TTS + Swap + Save)
// - Google Maps (Real Live Interactive Embedded Google Map + Search + Zoom)
// - Google Drive, Gmail & Full 16-Service Google Workspace Hub (Honest 1-tap launch + Local Office/VFS pairing)

import { h, iconEl, appIconEl } from './utils.js?v=6.2';
import { translateLive } from './web-search.js?v=6.2';

export function extractYoutubeId(input) {
  const s = String(input || '').trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const patterns = [
    /[?&]v=([A-Za-z0-9_-]{11})/,
    /youtu\.be\/([A-Za-z0-9_-]{11})/,
    /youtube\.com\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/
  ];
  for (const rx of patterns) {
    const m = s.match(rx);
    if (m) return m[1];
  }
  return null;
}

export function buildGoogleMapsEmbedUrl(query, zoom = 13) {
  const q = encodeURIComponent(String(query || 'Hà Nội, Việt Nam').trim()).replace(/%20/g, '+');
  const z = Math.max(3, Math.min(20, Number(zoom) || 13));
  return `https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1s${q}!6i${z}!3m1!1svi!5m1!1svi`;
}

// ============================================================================
// 1. YOUTUBE APP (REAL EMBEDDED PLAYER + LIVE VIDEO SEARCH)
// ============================================================================
export function openYouTube(os, opts = {}) {
  const presets = [
    { id: 'jfKfPfyJRdk', title: 'Lofi Girl — Nhạc học bài & làm việc 24/7', cat: 'Nhạc' },
    { id: '4xDzrJKXOOY', title: 'Synthwave Radio — Nhạc code & tập trung', cat: 'Nhạc' },
    { id: 'DWcJFNfaw9c', title: 'Mưa & Piano thư giãn', cat: 'Thư giãn' },
    { id: 'rfscVS0vtbw', title: 'Learn Python — Khóa học lập trình miễn phí', cat: 'Học tập' }
  ];

  let mode = opts.query ? 'search' : 'player'; // 'player' | 'search'
  let curVideoId = extractYoutubeId(opts.videoId || opts.url) || presets[0].id;
  let curQuery = opts.query || '';

  const searchIn = h('input', {
    type: 'text',
    class: 'input chrome-omnibox',
    value: curQuery,
    placeholder: 'Tìm video YouTube hoặc dán link YouTube (https://youtu.be/...) để phát ngay...'
  });
  const stage = h('div', { class: 'gapp-stage' });

  function renderStage() {
    stage.innerHTML = '';
    if (mode === 'search' && curQuery) {
      const vidSearchUrl = `https://www.google.com/search?igu=1&hl=vi&tbm=vid&q=${encodeURIComponent(`site:youtube.com ${curQuery}`)}`;
      stage.append(
        h('div', { class: 'browser-notice' },
          h('span', null, `Đang tìm video YouTube cho "${curQuery}" — hoặc dán link video vào thanh trên để phát trực tiếp:`),
          h('a', {
            class: 'btn btn-primary btn-sm',
            href: `https://www.youtube.com/results?search_query=${encodeURIComponent(curQuery)}`,
            target: '_blank', rel: 'noopener noreferrer'
          }, iconEl('external', 13), 'Mở trên YouTube ↗')
        ),
        h('iframe', {
          class: 'browser-iframe',
          src: vidSearchUrl,
          sandbox: 'allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox',
          referrerpolicy: 'no-referrer',
          title: `Tìm YouTube: ${curQuery}`
        })
      );
      return;
    }

    stage.append(
      h('div', { class: 'yt-player-wrap' },
        h('iframe', {
          class: 'yt-iframe',
          src: `https://www.youtube.com/embed/${curVideoId}?rel=0`,
          title: 'YouTube Video Player',
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen',
          allowfullscreen: true
        })
      ),
      h('div', { class: 'yt-presets' },
        ...presets.map((p) => h('button', {
          type: 'button',
          class: `yt-preset-card ${p.id === curVideoId ? 'active' : ''}`,
          onClick: () => { curVideoId = p.id; mode = 'player'; renderStage(); }
        },
          h('span', { class: 'fr-badge' }, p.cat),
          h('strong', null, p.title)
        ))
      )
    );
  }

  function handleSearch() {
    const val = searchIn.value.trim();
    if (!val) return;
    const vid = extractYoutubeId(val);
    if (vid) {
      curVideoId = vid;
      mode = 'player';
      os.toast('Đang phát video YouTube trực tiếp!');
    } else {
      curQuery = val;
      mode = 'search';
    }
    renderStage();
  }

  searchIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleSearch(); });

  const toolbar = h('div', { class: 'app-toolbar' },
    appIconEl('youtube', 24),
    h('strong', null, 'YouTube'),
    searchIn,
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: handleSearch }, iconEl('search', 14), 'Tìm / Phát'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { mode = 'player'; renderStage(); } }, iconEl('play', 14), 'Trình phát'),
    h('a', { class: 'btn btn-ghost btn-sm', href: 'https://www.youtube.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'YouTube.com ↗')
  );

  renderStage();
  return os.wm.open({
    appId: 'youtube',
    title: 'YouTube — Xem & Tìm Video',
    icon: 'play',
    width: 920,
    height: 610,
    content: h('div', { class: 'app-gapp' }, toolbar, stage)
  });
}

// ============================================================================
// 2. GOOGLE DỊCH (100% REAL LIVE GOOGLE TRANSLATE + TTS SPEECH)
// ============================================================================
export function openGoogleTranslate(os, opts = {}) {
  const LANGS = [
    ['vi', 'Tiếng Việt'],
    ['en', 'Tiếng Anh (English)'],
    ['ko', 'Tiếng Hàn (한국어)'],
    ['ja', 'Tiếng Nhật (日本語)'],
    ['zh-CN', 'Tiếng Trung (中文)'],
    ['fr', 'Tiếng Pháp (Français)'],
    ['de', 'Tiếng Đức (Deutsch)'],
    ['es', 'Tiếng Tây Ban Nha']
  ];

  let targetLang = opts.target || 'en';
  const targetSel = h('select', { class: 'input word-select' },
    ...LANGS.map(([code, name]) => h('option', { value: code, selected: code === targetLang }, name))
  );
  const srcArea = h('textarea', {
    class: 'gt-textarea',
    placeholder: 'Nhập hoặc dán văn bản cần dịch (tự động nhận diện mọi ngôn ngữ)...',
    value: opts.text || ''
  });
  const outArea = h('textarea', {
    class: 'gt-textarea gt-out',
    readonly: true,
    placeholder: 'Bản dịch Google Dịch sẽ hiển thị ngay tại đây...'
  });
  const statusEl = h('span', { class: 'settings-hint' }, 'Tự động nhận diện ngôn ngữ gốc • Dùng API Google Translate trực tiếp');

  async function doTranslate() {
    const text = srcArea.value.trim();
    if (!text) { outArea.value = ''; return; }
    statusEl.textContent = '⏳ Đang dịch qua Google Dịch...';
    const res = await translateLive(text, targetSel.value);
    if (res) {
      outArea.value = res.translated;
      statusEl.textContent = `✅ Đã dịch tự động (${res.sourceLang.toUpperCase()} → ${res.targetLang.toUpperCase()})`;
    } else {
      statusEl.textContent = '⚠️ Không kết nối được Google Dịch (kiểm tra mạng).';
    }
  }

  let debounce = null;
  srcArea.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(doTranslate, 420);
  });
  targetSel.addEventListener('change', () => { targetLang = targetSel.value; doTranslate(); });

  const speak = (txt, lang) => {
    if (!txt || !window.speechSynthesis) { os.toast('Trình duyệt không hỗ trợ đọc giọng nói', 'error'); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = lang === 'vi' ? 'vi-VN' : (lang === 'ko' ? 'ko-KR' : (lang === 'ja' ? 'ja-JP' : 'en-US'));
    window.speechSynthesis.speak(u);
  };

  const toolbar = h('div', { class: 'app-toolbar' },
    appIconEl('gtranslate', 24),
    h('strong', null, 'Google Dịch'),
    h('span', { class: 'settings-hint' }, 'Tự động →'),
    targetSel,
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: doTranslate }, iconEl('zap', 14), 'Dịch ngay'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => {
        if (!outArea.value.trim()) return;
        srcArea.value = outArea.value;
        targetSel.value = targetSel.value === 'vi' ? 'en' : 'vi';
        doTranslate();
      }
    }, iconEl('refresh', 13), 'Đảo chiều'),
    h('div', { class: 'toolbar-spacer' }),
    h('a', { class: 'btn btn-ghost btn-sm', href: 'https://translate.google.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Web gốc ↗')
  );

  const body = h('div', { class: 'gt-body' },
    h('div', { class: 'gt-grid' },
      h('div', { class: 'gt-pane' },
        h('div', { class: 'gt-pane-head' },
          h('strong', null, 'Văn bản gốc (Tự động nhận diện)'),
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { srcArea.value = ''; outArea.value = ''; } }, 'Xóa')
        ),
        srcArea
      ),
      h('div', { class: 'gt-pane' },
        h('div', { class: 'gt-pane-head' },
          h('strong', null, 'Bản dịch Google'),
          h('div', { class: 'ns-k-acts' },
            h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => speak(outArea.value, targetSel.value) }, iconEl('volume', 13), 'Đọc'),
            h('button', {
              type: 'button', class: 'btn btn-ghost btn-sm',
              onClick: () => { navigator.clipboard?.writeText(outArea.value); os.toast('Đã sao chép bản dịch!'); }
            }, iconEl('copy', 13), 'Chép'),
            h('button', {
              type: 'button', class: 'btn btn-ghost btn-sm',
              onClick: () => {
                if (!outArea.value.trim()) return;
                const p = os.vfs.uniquePath('/Documents', 'ban_dich_google.md');
                os.vfs.writeFile(p, `# Bản dịch Google\n\n## Gốc\n${srcArea.value}\n\n## Dịch (${targetSel.value})\n${outArea.value}\n`, 'text/markdown');
                os.toast(`Đã lưu bản dịch vào ${p}`);
              }
            }, iconEl('save', 13), 'Lưu')
          )
        ),
        outArea
      )
    ),
    h('div', { class: 'app-statusbar' }, statusEl)
  );

  if (opts.text) setTimeout(doTranslate, 100);
  return os.wm.open({
    appId: 'gtranslate',
    title: 'Google Dịch (Translate)',
    icon: 'globe',
    width: 860,
    height: 520,
    content: h('div', { class: 'app-gapp' }, toolbar, body)
  });
}

// ============================================================================
// 3. GOOGLE MAPS (100% REAL LIVE INTERACTIVE EMBEDDED GOOGLE MAP)
// ============================================================================
export function openGoogleMaps(os, opts = {}) {
  let query = opts.query || 'Hà Nội, Việt Nam';
  let zoom = 13;

  const searchIn = h('input', {
    type: 'text',
    class: 'input chrome-omnibox',
    value: query,
    placeholder: 'Tìm địa điểm trên Google Maps (vd: Hà Nội, Suwon, TP. Hồ Chí Minh, Đà Nẵng)...'
  });
  const mapFrame = h('iframe', {
    class: 'browser-iframe',
    src: buildGoogleMapsEmbedUrl(query, zoom),
    referrerpolicy: 'no-referrer',
    allowfullscreen: true,
    title: 'Google Maps'
  });

  function updateMap(nextQ = null, nextZoom = null) {
    if (nextQ !== null) { query = nextQ.trim() || 'Hà Nội, Việt Nam'; searchIn.value = query; }
    if (nextZoom !== null) zoom = Math.max(4, Math.min(19, nextZoom));
    mapFrame.src = buildGoogleMapsEmbedUrl(query, zoom);
  }

  searchIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') updateMap(searchIn.value); });

  const quickPlaces = ['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Suwon, South Korea', 'Seoul'];
  const quickRow = h('div', { class: 'agy-ai-chips' },
    ...quickPlaces.map((pl) => h('button', { type: 'button', class: 'term-chip', onClick: () => updateMap(pl, 13) }, pl)),
    h('a', {
      class: 'term-chip',
      style: { textDecoration: 'none' },
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
      target: '_blank', rel: 'noopener noreferrer'
    }, 'Chỉ đường Maps gốc ↗')
  );

  const toolbar = h('div', { class: 'app-toolbar' },
    appIconEl('gmaps', 24),
    h('strong', null, 'Google Maps'),
    searchIn,
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => updateMap(searchIn.value) }, iconEl('search', 14), 'Tìm'),
    h('button', { type: 'button', class: 'icon-btn', title: 'Phóng to', onClick: () => updateMap(null, zoom + 2) }, iconEl('zoomIn', 15)),
    h('button', { type: 'button', class: 'icon-btn', title: 'Thu nhỏ', onClick: () => updateMap(null, zoom - 2) }, iconEl('zoomOut', 15))
  );

  return os.wm.open({
    appId: 'gmaps',
    title: 'Google Maps — Bản đồ trực tiếp',
    icon: 'globe',
    width: 920,
    height: 610,
    content: h('div', { class: 'app-gapp' }, toolbar, quickRow, h('div', { class: 'gapp-stage' }, mapFrame))
  });
}

// ============================================================================
// 4. GOOGLE DRIVE, GMAIL & FULL GOOGLE WORKSPACE SUITE HUB (16 SERVICES)
// ============================================================================
export const GOOGLE_SERVICES = [
  { id: 'drive', name: 'Google Drive', desc: 'Lưu trữ đám mây & đồng bộ tệp Google', url: 'https://drive.google.com/', localApp: 'explorer', localLabel: 'Mở Ổ đĩa 256MB cục bộ', color: '#1a73e8' },
  { id: 'gmail', name: 'Gmail', desc: 'Hộp thư điện tử Google Mail', url: 'https://mail.google.com/', color: '#ea4335' },
  { id: 'youtube', name: 'YouTube', desc: 'Xem & tìm video trực tiếp trên Win 11', localApp: 'youtube', localLabel: 'Mở App YouTube', url: 'https://www.youtube.com/', color: '#ff0000' },
  { id: 'translate', name: 'Google Dịch', desc: 'Dịch văn bản sống ngay trong cửa sổ', localApp: 'gtranslate', localLabel: 'Mở App Google Dịch', url: 'https://translate.google.com/', color: '#4285f4' },
  { id: 'maps', name: 'Google Maps', desc: 'Bản đồ tương tác trực tiếp ngay trong Win 11', localApp: 'gmaps', localLabel: 'Mở App Maps', url: 'https://maps.google.com/', color: '#34a853' },
  { id: 'gemini', name: 'Google Gemini', desc: 'Trợ lý AI Google Gemini 2.5', localApp: 'gemini', localLabel: 'Mở App Gemini AI', url: 'https://gemini.google.com/', color: '#818cf8' },
  { id: 'docs', name: 'Google Tài liệu (Docs)', desc: 'Soạn thảo văn bản trực tuyến', localApp: 'word', localLabel: 'Mở Word (.DOCX) cục bộ', url: 'https://docs.google.com/', color: '#2563eb' },
  { id: 'sheets', name: 'Google Trang tính (Sheets)', desc: 'Bảng tính & công thức trực tuyến', localApp: 'sheet', localLabel: 'Mở Excel (.XLSX) cục bộ', url: 'https://sheets.google.com/', color: '#10b981' },
  { id: 'slides', name: 'Google Trang trình bày', desc: 'Tạo slide thuyết trình trực tuyến', localApp: 'keynote', localLabel: 'Mở PowerPoint (.PPTX)', url: 'https://slides.google.com/', color: '#f59e0b' },
  { id: 'photos', name: 'Google Photos', desc: 'Thư viện ảnh & sao lưu đám mây', localApp: 'viewer', localLabel: 'Mở Thư viện ảnh cục bộ', url: 'https://photos.google.com/', color: '#f43f5e' },
  { id: 'calendar', name: 'Google Lịch', desc: 'Quản lý lịch biểu & nhắc việc', localApp: 'calendar', localLabel: 'Mở Lịch cục bộ', url: 'https://calendar.google.com/', color: '#38bdf8' },
  { id: 'meet', name: 'Google Meet', desc: 'Họp video trực tuyến', url: 'https://meet.google.com/', color: '#0ea5e9' },
  { id: 'keep', name: 'Google Keep', desc: 'Ghi chú nhanh đồng bộ tài khoản', localApp: 'notes', localLabel: 'Mở Ghi chú cục bộ', url: 'https://keep.google.com/', color: '#eab308' },
  { id: 'forms', name: 'Google Biểu mẫu (Forms)', desc: 'Tạo khảo sát & thu thập dữ liệu', url: 'https://forms.google.com/', color: '#8b5cf6' },
  { id: 'classroom', name: 'Google Classroom', desc: 'Lớp học & bài tập trực tuyến', url: 'https://classroom.google.com/', color: '#16a34a' },
  { id: 'notebooklm', name: 'NotebookLM', desc: 'AI nghiên cứu tài liệu của Google', url: 'https://notebooklm.google.com/', color: '#6366f1' }
];

export function openGoogleDriveHub(os, focusId = 'drive') {
  const focusSvc = GOOGLE_SERVICES.find((s) => s.id === focusId) || GOOGLE_SERVICES[0];
  const appId = focusId === 'gmail' ? 'gmail' : 'gdrive';
  const title = focusId === 'gmail' ? 'Gmail & Dịch vụ Google' : 'Google Drive & Tiện ích Google (16 dịch vụ)';

  const toolbar = h('div', { class: 'app-toolbar' },
    appIconEl(appId, 24),
    h('strong', null, title),
    h('div', { class: 'toolbar-spacer' }),
    h('a', { class: 'btn btn-primary btn-sm', href: focusSvc.url, target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), `Mở ${focusSvc.name} ↗`),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => os.openApp('settings', { tab: 'storage' }) }, iconEl('save', 13), 'Ổ đĩa & Sao lưu')
  );

  const hero = h('div', { class: 'gs-hero' },
    h('div', null,
      h('h3', null, `Trung tâm Dịch vụ Google (${GOOGLE_SERVICES.length} tiện ích)`),
      h('p', null, 'Các dịch vụ đăng nhập tài khoản Google (Drive, Gmail, Docs, Sheets, Photos, Meet...) được Google bảo mật chặn nhúng iframe nên sẽ mở thẳng trên tab Google chính thức với tài khoản bạn đã đăng nhập; còn YouTube, Google Dịch, Google Maps, Google Search & Gemini chạy trực tiếp ngay trong cửa sổ Windows 11!')
    )
  );

  const grid = h('div', { class: 'gs-grid' },
    ...GOOGLE_SERVICES.map((svc) => h('div', { class: `gs-card ${svc.id === focusId ? 'is-focus' : ''}` },
      h('div', { class: 'gs-card-top' },
        h('span', { class: 'gs-dot', style: { background: svc.color } }),
        h('strong', null, svc.name)
      ),
      h('p', null, svc.desc),
      h('div', { class: 'gs-card-acts' },
        svc.localApp ? h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: () => os.openApp(svc.localApp)
        }, iconEl('zap', 12), svc.localLabel) : null,
        h('a', {
          class: `btn ${svc.localApp ? 'btn-ghost' : 'btn-primary'} btn-sm`,
          href: svc.url, target: '_blank', rel: 'noopener noreferrer'
        }, iconEl('external', 12), 'Mở Google ↗')
      )
    ))
  );

  return os.wm.open({
    appId,
    title,
    icon: 'cloud',
    width: 920,
    height: 610,
    content: h('div', { class: 'app-gapp' }, toolbar, h('div', { class: 'gs-scroll' }, hero, grid))
  });
}
