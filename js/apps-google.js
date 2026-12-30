// Google Services Suite inside Windows 11 Pro Virtual PC:
// - YouTube (Real Live Embedded Player + Video Search + Paste URL)
// - Google Translate (Real Live CORS Google Translate API + TTS + Swap + Save)
// - Google Maps (Real Live Interactive Embedded Google Map + Search + Zoom)
// - Google Drive, Gmail & Full 16-Service Google Workspace Hub (Honest 1-tap launch + Local Office/VFS pairing)

import { h, iconEl, appIconEl } from './utils.js?v=6.3';
import { translateLive, searchYouTubeLive } from './web-search.js?v=6.3';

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
// 1. YOUTUBE APP (FREE LIVE SEARCH + HD THUMBNAIL FEED + EMBEDDED PLAYER)
// ============================================================================
export function openYouTube(os, opts = {}) {
  const curated = [
    { id: 'jfKfPfyJRdk', title: 'Lofi Girl — Nhạc học bài & làm việc 24/7', thumb: 'https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg' },
    { id: '4xDzrJKXOOY', title: 'Synthwave Radio — Nhạc code & tập trung', thumb: 'https://i.ytimg.com/vi/4xDzrJKXOOY/hqdefault.jpg' },
    { id: 'DWcJFNfaw9c', title: 'Mưa & Piano thư giãn nhẹ nhàng', thumb: 'https://i.ytimg.com/vi/DWcJFNfaw9c/hqdefault.jpg' },
    { id: 'rfscVS0vtbw', title: 'Learn Python — Khóa học lập trình miễn phí', thumb: 'https://i.ytimg.com/vi/rfscVS0vtbw/hqdefault.jpg' }
  ];

  const categories = [
    { label: 'Thịnh hành VN', q: 'nhạc việt nam thịnh hành mới nhất' },
    { label: 'Nhạc trẻ V-Pop', q: 'nhạc trẻ vpop remix hay nhất' },
    { label: 'Sơn Tùng M-TP', q: 'Sơn Tùng M-TP MV' },
    { label: 'Lo-Fi Học bài', q: 'lofi chill study beats' },
    { label: 'Công nghệ & AI', q: 'review công nghệ AI mới nhất tiếng việt' },
    { label: 'Bóng đá', q: 'highlight bóng đá mới nhất' },
    { label: 'Học tiếng Hàn', q: 'học tiếng hàn giao tiếp TOPIK' },
    { label: 'Học tiếng Anh', q: 'học tiếng anh giao tiếp người mới' },
    { label: 'Hài / Giải trí', q: 'phim ngắn hài việt nam' }
  ];

  const initialVid = extractYoutubeId(opts.videoId || opts.url);
  let curVideoId = initialVid || curated[0].id;
  let curVideoTitle = opts.title || curated.find((c) => c.id === curVideoId)?.title || 'Video YouTube';
  let curQuery = opts.query || '';
  let showPlayer = Boolean(initialVid || !opts.query);
  let autoPlay = Boolean(initialVid);
  let searchSeq = 0;
  let currentVideos = curated.slice();

  const searchIn = h('input', {
    type: 'search',
    class: 'input chrome-omnibox',
    value: curQuery,
    placeholder: 'Tìm tự do bất kỳ video, bài hát, kênh YouTube nào hoặc dán link...'
  });

  const playerSection = h('div', { class: 'yt-player-section' });
  const statusEl = h('div', { class: 'yt-feed-status' });
  const gridEl = h('div', { class: 'yt-grid' });
  const scrollBody = h('div', { class: 'yt-scroll-body' }, playerSection, statusEl, gridEl);

  function renderPlayer() {
    playerSection.innerHTML = '';
    if (!showPlayer || !curVideoId) {
      playerSection.classList.add('hidden');
      return;
    }
    playerSection.classList.remove('hidden');
    playerSection.append(
      h('div', { class: 'yt-player-wrap' },
        h('iframe', {
          class: 'yt-iframe',
          src: `https://www.youtube.com/embed/${curVideoId}?rel=0${autoPlay ? '&autoplay=1' : ''}`,
          title: curVideoTitle || 'YouTube Video Player',
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen',
          allowfullscreen: true
        })
      ),
      h('div', { class: 'yt-now-bar' },
        h('div', { class: 'yt-now-title' }, iconEl('play', 14), h('span', null, curVideoTitle)),
        h('div', { class: 'yt-now-acts' },
          h('a', {
            class: 'btn btn-ghost btn-sm',
            href: `https://www.youtube.com/watch?v=${curVideoId}`,
            target: '_blank', rel: 'noopener noreferrer'
          }, iconEl('external', 13), 'Mở YouTube ↗'),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => { showPlayer = false; renderPlayer(); }
          }, 'Thu gọn trình phát')
        )
      )
    );
  }

  function playVideo(vid, title = 'Video YouTube') {
    curVideoId = vid;
    curVideoTitle = title;
    showPlayer = true;
    autoPlay = true;
    renderPlayer();
    renderGrid();
    scrollBody.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderGrid() {
    gridEl.innerHTML = '';
    if (!currentVideos.length) {
      gridEl.appendChild(h('div', { class: 'fr-notice' },
        h('strong', null, 'Chưa tải được danh sách video từ YouTube.'),
        h('p', null, 'Thử từ khóa khác, bấm các mục gợi ý phía trên hoặc dán trực tiếp link YouTube vào thanh tìm kiếm.'),
        curQuery ? h('a', {
          class: 'btn btn-primary btn-sm',
          href: `https://www.youtube.com/results?search_query=${encodeURIComponent(curQuery)}`,
          target: '_blank', rel: 'noopener noreferrer'
        }, iconEl('external', 13), `Mở tìm kiếm "${curQuery}" trên YouTube ↗`) : null
      ));
      return;
    }
    for (const v of currentVideos) {
      gridEl.appendChild(h('button', {
        type: 'button',
        class: `yt-card ${v.id === curVideoId && showPlayer ? 'active' : ''}`,
        onClick: () => playVideo(v.id, v.title)
      },
        h('div', { class: 'yt-thumb-wrap' },
          h('img', {
            class: 'yt-thumb',
            src: v.thumb || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
            alt: v.title,
            loading: 'lazy',
            referrerpolicy: 'no-referrer'
          }),
          h('span', { class: 'yt-play-badge' }, iconEl('play', 14))
        ),
        h('div', { class: 'yt-card-title' }, v.title)
      ));
    }
  }

  async function doSearch(query, silentFallback = false) {
    const q = String(query || '').trim();
    if (!q) return;
    curQuery = q;
    searchIn.value = q;
    const req = ++searchSeq;
    statusEl.textContent = `⏳ Đang tìm video YouTube thật cho "${q}"...`;
    const list = await searchYouTubeLive(q);
    if (req !== searchSeq) return;
    if (list.length) {
      currentVideos = list;
      statusEl.textContent = `🎬 Tìm thấy ${list.length} video YouTube cho "${q}" — chạm bất kỳ video nào để phát ngay:`;
      renderGrid();
    } else if (!silentFallback) {
      statusEl.textContent = `⚠️ YouTube tạm giới hạn kết quả tự động cho "${q}" — thử bấm lại sau vài giây hoặc dán link video trực tiếp.`;
      renderGrid();
    } else {
      statusEl.textContent = '🎬 Gợi ý video nổi bật — nhập bất kỳ từ khóa nào phía trên để tìm tự do trên YouTube:';
    }
  }

  function handleSearch() {
    const val = searchIn.value.trim();
    if (!val) return;
    const vid = extractYoutubeId(val);
    if (vid) {
      playVideo(vid, `Video YouTube (${vid})`);
      os.toast('Đang phát video YouTube trực tiếp!');
      return;
    }
    doSearch(val, false);
  }

  searchIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleSearch(); });

  const catBar = h('div', { class: 'yt-cat-bar' },
    ...categories.map((c) => h('button', {
      type: 'button',
      class: 'term-chip',
      onClick: () => doSearch(c.q, false)
    }, c.label))
  );

  const toolbar = h('div', { class: 'app-toolbar' },
    appIconEl('youtube', 24),
    h('strong', null, 'YouTube'),
    searchIn,
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: handleSearch }, iconEl('search', 14), 'Tìm / Phát'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => { showPlayer = !showPlayer; renderPlayer(); }
    }, iconEl('play', 14), 'Trình phát'),
    h('a', { class: 'btn btn-ghost btn-sm', href: 'https://www.youtube.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'YouTube.com ↗')
  );

  renderPlayer();
  renderGrid();
  if (curQuery) {
    doSearch(curQuery, false);
  } else {
    statusEl.textContent = '🎬 Đang tải video nổi bật Việt Nam... (chạm bất kỳ video nào để xem ngay)';
    doSearch('nhạc trẻ việt nam mới nhất', true);
  }

  return os.wm.open({
    appId: 'youtube',
    title: 'YouTube — Tìm & Xem Video Tự Do',
    icon: 'play',
    width: 940,
    height: 620,
    content: h('div', { class: 'app-gapp' }, toolbar, catBar, scrollBody)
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
