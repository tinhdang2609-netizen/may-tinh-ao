// Complete Desktop-PC Google Services Suite for Windows 11 Pro Virtual PC:
// - Shared Google 9-Dots Waffle App Switcher (16 Google Services) across every Google app
// - YouTube Desktop PC (2-pane sidebar + Watch Mode split + persistent zero-reload player + history)
// - Google Drive Desktop PC (2-pane Drive UI + "+ Mới" menu + real 256MB VFS + Stars + Storage Meter)
// - Gmail Desktop PC (3-pane Inbox/Starred/Sent/Drafts/Trash + Category tabs + Reader + Floating Compose)
// - Google Translate Desktop PC (language tabs + live CORS translate + Mic + TTS + Phrasebook)
// - Google Maps Desktop PC (full-bleed live Map + Road/Satellite layer + floating search + Directions + Saved places)

import {
  h, iconEl, appIconEl, formatBytes, formatDateTime, getExt, isImageFile
} from './utils.js?v=6.7.1';
import { normalizePath, splitPath } from './vfs.js?v=6.7.1';
import { guessMime, isBinaryFileName } from './file-codecs.js?v=6.7.1';
import { translateLive, searchYouTubeLive } from './web-search.js?v=6.7.1';

const YT_HIST_KEY = 'novaos_yt_history_v1';
const GDRIVE_STARS_KEY = 'novaos_gdrive_stars_v1';
const GMAIL_STORE_KEY = 'novaos_gmail_messages_v1';
const GTRANS_HIST_KEY = 'novaos_gtranslate_saved_v1';
const GMAPS_SAVED_KEY = 'novaos_gmaps_saved_v1';

function loadStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return fallback;
}

function saveStore(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}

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

export function buildGoogleMapsEmbedUrl(query, zoom = 13, layer = 'road') {
  const q = encodeURIComponent(String(query || 'Hà Nội, Việt Nam').trim()).replace(/%20/g, '+');
  const z = Math.max(3, Math.min(20, Number(zoom) || 13));
  if (layer === 'satellite') {
    return `https://www.google.com/maps/embed?origin=mfe&pb=!1m4!2m1!1s${q}!5e1!6i${z}!3m1!1svi!5m1!1svi`;
  }
  return `https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1s${q}!6i${z}!3m1!1svi!5m1!1svi`;
}

// 17 Complete Desktop-PC Google Services + Shared 9-Dots Google Waffle Switcher
export const GOOGLE_SERVICES = [
  { id: 'search', name: 'Chrome', desc: 'Google Chrome & Tìm kiếm Web thật', url: 'https://www.google.com/', localApp: 'browser', iconApp: 'browser', color: '#4285f4' },
  { id: 'youtube', name: 'YouTube', desc: 'Xem & tìm video tự do PC', url: 'https://www.youtube.com/', localApp: 'youtube', iconApp: 'youtube', color: '#ff0000' },
  { id: 'chplay', name: 'CH Play', desc: 'Cửa hàng ứng dụng & trò chơi Google Play', url: 'https://play.google.com/', localApp: 'chplay', iconApp: 'chplay', color: '#01875f' },
  { id: 'drive', name: 'Drive', desc: 'Ổ đĩa lưu trữ 256MB bền vững', url: 'https://drive.google.com/', localApp: 'gdrive', iconApp: 'gdrive', color: '#1a73e8' },
  { id: 'gmail', name: 'Gmail', desc: 'Hộp thư điện tử PC 3 cột', url: 'https://mail.google.com/', localApp: 'gmail', iconApp: 'gmail', color: '#ea4335' },
  { id: 'translate', name: 'Dịch', desc: 'Google Dịch sống + Mic + Đọc', url: 'https://translate.google.com/', localApp: 'gtranslate', iconApp: 'gtranslate', color: '#4285f4' },
  { id: 'maps', name: 'Maps', desc: 'Bản đồ đường phố & Vệ tinh', url: 'https://maps.google.com/', localApp: 'gmaps', iconApp: 'gmaps', color: '#34a853' },
  { id: 'gemini', name: 'Gemini', desc: 'Trợ lý AI Google Gemini 2.5', url: 'https://gemini.google.com/', localApp: 'gemini', iconApp: 'gemini', color: '#818cf8' },
  { id: 'docs', name: 'Tài liệu', desc: 'Google Docs soạn thảo & xuất .DOCX', url: 'https://docs.google.com/', localApp: 'gdocs', iconApp: 'gdocs', color: '#2563eb' },
  { id: 'sheets', name: 'Trang tính', desc: 'Google Sheets công thức & xuất .XLSX', url: 'https://sheets.google.com/', localApp: 'gsheets', iconApp: 'gsheets', color: '#0f9d58' },
  { id: 'slides', name: 'Trình bày', desc: 'Google Slides trình chiếu & .PPTX', url: 'https://slides.google.com/', localApp: 'gslides', iconApp: 'gslides', color: '#f4b400' },
  { id: 'photos', name: 'Photos', desc: 'Thư viện ảnh Google Photos PC', url: 'https://photos.google.com/', localApp: 'gphotos', iconApp: 'gphotos', color: '#ea4335' },
  { id: 'calendar', name: 'Lịch', desc: 'Google Lịch quản lý sự kiện', url: 'https://calendar.google.com/', localApp: 'gcalendar', iconApp: 'gcalendar', color: '#4285f4' },
  { id: 'keep', name: 'Keep', desc: 'Google Keep ghi chú & checklist màu', url: 'https://keep.google.com/', localApp: 'gkeep', iconApp: 'gkeep', color: '#fbbc05' },
  { id: 'meet', name: 'Meet', desc: 'Google Meet họp video Camera & Mic', url: 'https://meet.google.com/', localApp: 'gmeet', iconApp: 'gmeet', color: '#00897b' },
  { id: 'forms', name: 'Biểu mẫu', desc: 'Google Forms tạo khảo sát & tổng hợp', url: 'https://forms.google.com/', localApp: 'gforms', iconApp: 'gforms', color: '#673ab7' },
  { id: 'notebooklm', name: 'NotebookLM', desc: 'AI phân tích nguồn tài liệu & Audio', url: 'https://notebooklm.google.com/', localApp: 'gnotebook', iconApp: 'gnotebook', color: '#6366f1' }
];

export function createGoogleWaffle(os) {
  const wrap = h('div', { class: 'gwaffle-wrap' });
  const pop = h('div', { class: 'gwaffle-pop hidden' },
    h('div', { class: 'gwaffle-grid' },
      ...GOOGLE_SERVICES.map((svc) => h('button', {
        type: 'button',
        class: 'gwaffle-item',
        title: svc.desc,
        onClick: (e) => {
          e.stopPropagation();
          pop.classList.add('hidden');
          if (svc.localApp) os.openApp(svc.localApp);
          else window.open(svc.url, '_blank', 'noopener,noreferrer');
        }
      },
        svc.iconApp
          ? appIconEl(svc.iconApp, 28)
          : h('span', { class: 'gwaffle-dot-ico', style: { background: svc.color } }, svc.name.slice(0, 1)),
        h('span', { class: 'gwaffle-lbl' }, svc.name)
      ))
    )
  );
  const btn = h('button', {
    type: 'button',
    class: 'gwaffle-btn',
    title: 'Các ứng dụng của Google',
    'aria-label': 'Các ứng dụng của Google',
    onClick: (e) => {
      e.stopPropagation();
      pop.classList.toggle('hidden');
    }
  }, iconEl('grid', 16));

  const onDocClick = (e) => {
    if (!wrap.contains(e.target)) pop.classList.add('hidden');
  };
  document.addEventListener('click', onDocClick);
  wrap.append(btn, pop);
  return { el: wrap, destroy: () => document.removeEventListener('click', onDocClick) };
}

// ============================================================================
// 1. YOUTUBE DESKTOP PC APP (SINGLETON ZERO-RELOAD + 2-PANE PC LAYOUT)
// ============================================================================
export function openYouTube(os, opts = {}) {
  const existing = os.wm.findByApp('youtube');
  if (existing) {
    if (existing.minimized) os.wm.restore(existing.pid);
    os.wm.focus(existing.pid);
    if (existing._ytControl && (opts.videoId || opts.url || opts.query)) {
      existing._ytControl.handleOpts(opts);
    }
    return existing;
  }

  const curated = [
    { id: 'jfKfPfyJRdk', title: 'Lofi Girl — Nhạc học bài & làm việc 24/7', thumb: 'https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg' },
    { id: '4xDzrJKXOOY', title: 'Synthwave Radio — Nhạc code & tập trung', thumb: 'https://i.ytimg.com/vi/4xDzrJKXOOY/hqdefault.jpg' },
    { id: 'DWcJFNfaw9c', title: 'Mưa & Piano thư giãn nhẹ nhàng', thumb: 'https://i.ytimg.com/vi/DWcJFNfaw9c/hqdefault.jpg' },
    { id: 'rfscVS0vtbw', title: 'Learn Python — Khóa học lập trình miễn phí', thumb: 'https://i.ytimg.com/vi/rfscVS0vtbw/hqdefault.jpg' }
  ];

  const navItems = [
    { id: 'home', label: 'Trang chủ', icon: 'home', q: 'nhạc việt nam thịnh hành mới nhất' },
    { id: 'shorts', label: 'Shorts', icon: 'zap', q: '#shorts giải trí việt nam' },
    { id: 'trending', label: 'Thịnh hành', icon: 'sparkles', q: 'top thịnh hành youtube việt nam hôm nay' },
    { id: 'music', label: 'Âm nhạc', icon: 'music', q: 'nhạc trẻ vpop remix mới nhất' },
    { id: 'gaming', label: 'Trò chơi', icon: 'gamepad', q: 'highlight game liên quân minecraft việt nam' },
    { id: 'sports', label: 'Thể thao', icon: 'play', q: 'highlight bóng đá mới nhất hôm nay' },
    { id: 'news', label: 'Tin tức', icon: 'globe', q: 'tin tức thời sự việt nam hôm nay' },
    { id: 'edu', label: 'Học tập', icon: 'bookOpen', q: 'học tiếng anh tiếng hàn TOPIK lập trình' },
    { id: 'history', label: 'Lịch sử xem', icon: 'timer', q: '' }
  ];

  const chips = [
    { label: 'Tất cả', q: 'nhạc việt nam thịnh hành mới nhất' },
    { label: 'Âm nhạc V-Pop', q: 'nhạc trẻ vpop remix hay nhất' },
    { label: 'Sơn Tùng M-TP', q: 'Sơn Tùng M-TP MV' },
    { label: 'Lo-Fi Học bài', q: 'lofi chill study beats' },
    { label: 'Công nghệ & AI', q: 'review công nghệ AI mới nhất tiếng việt' },
    { label: 'Bóng đá', q: 'highlight bóng đá mới nhất' },
    { label: 'Hài / Phim ngắn', q: 'phim ngắn hài việt nam' }
  ];

  let historyList = loadStore(YT_HIST_KEY, []);
  let activeNav = 'home';
  let curVideoId = '';
  let curVideoTitle = '';
  let curQuery = opts.query || '';
  let viewMode = 'browse';
  let searchSeq = 0;
  let currentVideos = curated.slice();

  const waffle = createGoogleWaffle(os);
  const searchIn = h('input', {
    type: 'search',
    class: 'yt-pc-search-in',
    value: curQuery,
    placeholder: 'Tìm kiếm trên YouTube hoặc dán link video...'
  });

  const sidebarEl = h('aside', { class: 'yt-pc-sidebar' });
  const chipsBar = h('div', { class: 'yt-cat-bar' });
  const statusEl = h('div', { class: 'yt-feed-status' });
  const browseWrap = h('div', { class: 'yt-browse-wrap' });
  const gridEl = h('div', { class: 'yt-grid' });
  browseWrap.append(chipsBar, statusEl, gridEl);

  const watchWrap = h('div', { class: 'yt-watch-split hidden' });
  const playerIframe = h('iframe', {
    class: 'yt-iframe',
    title: 'YouTube Video Player',
    allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen',
    allowfullscreen: true
  });
  const watchTitleEl = h('h2', { class: 'yt-watch-title' });
  const watchExtLink = h('a', {
    class: 'btn btn-ghost btn-sm',
    href: 'https://www.youtube.com/',
    target: '_blank', rel: 'noopener noreferrer'
  }, iconEl('external', 13), 'Mở YouTube.com ↗');
  const upNextList = h('div', { class: 'yt-upnext-list' });

  watchWrap.append(
    h('div', { class: 'yt-watch-left' },
      h('div', { class: 'yt-watch-player-box' }, playerIframe),
      h('div', { class: 'yt-watch-meta' },
        watchTitleEl,
        h('div', { class: 'yt-now-acts' },
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => setViewMode('browse') }, iconEl('chevLeft', 14), 'Quay lại danh sách'),
          watchExtLink
        )
      )
    ),
    h('div', { class: 'yt-watch-right' },
      h('div', { class: 'yt-upnext-head' }, 'Video tiếp theo & Đề xuất'),
      upNextList
    )
  );

  const mainCol = h('div', { class: 'yt-pc-main' }, browseWrap, watchWrap);

  function saveHistory(vid, title, thumb) {
    historyList = [{ id: vid, title, thumb: thumb || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` }, ...historyList.filter((x) => x.id !== vid)].slice(0, 30);
    saveStore(YT_HIST_KEY, historyList);
  }

  function setViewMode(mode) {
    viewMode = mode;
    browseWrap.classList.toggle('hidden', mode !== 'browse');
    watchWrap.classList.toggle('hidden', mode !== 'watch');
    if (mode === 'watch') renderUpNext();
  }

  function playVideo(vid, title = 'Video YouTube', thumb = '') {
    if (!vid) return;
    const changed = curVideoId !== vid;
    curVideoId = vid;
    curVideoTitle = title || `Video YouTube (${vid})`;
    watchTitleEl.textContent = curVideoTitle;
    watchExtLink.href = `https://www.youtube.com/watch?v=${vid}`;
    if (changed) {
      playerIframe.src = `https://www.youtube.com/embed/${vid}?rel=0&autoplay=1&playsinline=1`;
    }
    saveHistory(vid, curVideoTitle, thumb);
    setViewMode('watch');
    renderUpNext();
    renderGrid();
  }

  function renderSidebar() {
    sidebarEl.innerHTML = '';
    for (const item of navItems) {
      sidebarEl.appendChild(h('button', {
        type: 'button',
        class: `yt-side-btn ${activeNav === item.id ? 'active' : ''}`,
        onClick: () => {
          activeNav = item.id;
          renderSidebar();
          setViewMode('browse');
          if (item.id === 'history') {
            currentVideos = historyList.length ? historyList : curated;
            statusEl.textContent = historyList.length
              ? `🕘 Lịch sử đã xem (${historyList.length} video)`
              : '🕘 Chưa có lịch sử xem — chạm bất kỳ video nào để xem ngay:';
            renderGrid();
          } else {
            doSearch(item.q, false, item.label);
          }
        }
      }, iconEl(item.icon, 16), h('span', null, item.label)));
    }
  }

  function renderChips() {
    chipsBar.innerHTML = '';
    for (const c of chips) {
      chipsBar.appendChild(h('button', {
        type: 'button',
        class: `term-chip ${curQuery === c.q ? 'active' : ''}`,
        onClick: () => {
          activeNav = 'home';
          renderSidebar();
          setViewMode('browse');
          doSearch(c.q, false, c.label);
        }
      }, c.label));
    }
  }

  function renderGrid() {
    gridEl.innerHTML = '';
    if (!currentVideos.length) {
      gridEl.appendChild(h('div', { class: 'fr-notice' },
        h('strong', null, 'Không tải được danh sách video lúc này.'),
        h('p', null, 'Thử từ khóa khác hoặc dán trực tiếp link YouTube vào ô tìm kiếm phía trên.')
      ));
      return;
    }
    for (const v of currentVideos) {
      gridEl.appendChild(h('button', {
        type: 'button',
        class: `yt-card ${v.id === curVideoId ? 'active' : ''}`,
        onClick: () => playVideo(v.id, v.title, v.thumb)
      },
        h('div', { class: 'yt-thumb-wrap' },
          h('img', {
            class: 'yt-thumb',
            src: v.thumb || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
            alt: v.title, loading: 'lazy', referrerpolicy: 'no-referrer'
          }),
          h('span', { class: 'yt-play-badge' }, iconEl('play', 14))
        ),
        h('div', { class: 'yt-card-title' }, v.title)
      ));
    }
  }

  function renderUpNext() {
    upNextList.innerHTML = '';
    const pool = currentVideos.length ? currentVideos : curated;
    for (const v of pool) {
      upNextList.appendChild(h('button', {
        type: 'button',
        class: `yt-upnext-card ${v.id === curVideoId ? 'active' : ''}`,
        onClick: () => playVideo(v.id, v.title, v.thumb)
      },
        h('img', {
          class: 'yt-upnext-thumb',
          src: v.thumb || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
          alt: v.title, loading: 'lazy', referrerpolicy: 'no-referrer'
        }),
        h('div', { class: 'yt-upnext-title' }, v.title)
      ));
    }
  }

  async function doSearch(query, silentFallback = false, label = '') {
    const q = String(query || '').trim();
    if (!q) return;
    curQuery = q;
    renderChips();
    const req = ++searchSeq;
    statusEl.textContent = `⏳ Đang tải video YouTube${label ? ` (${label})` : ` cho "${q}"`}...`;
    const list = await searchYouTubeLive(q);
    if (req !== searchSeq) return;
    if (list.length) {
      currentVideos = list;
      statusEl.textContent = label ? `🎬 ${label} — ${list.length} video` : `🎬 Kết quả tìm kiếm cho "${q}" (${list.length} video)`;
      renderGrid();
      if (viewMode === 'watch') renderUpNext();
    } else if (!silentFallback) {
      statusEl.textContent = `⚠️ YouTube tạm giới hạn tìm kiếm cho "${q}" — thử bấm lại sau vài giây hoặc dán link video trực tiếp.`;
      renderGrid();
    } else {
      statusEl.textContent = '🎬 Video đề xuất nổi bật — gõ bất kỳ bài hát hoặc chủ đề nào vào thanh tìm kiếm YouTube phía trên';
    }
  }

  function handleSearch() {
    const val = searchIn.value.trim();
    if (!val) return;
    const vid = extractYoutubeId(val);
    if (vid) { playVideo(vid, `Video YouTube (${vid})`); return; }
    setViewMode('browse');
    doSearch(val, false);
  }

  searchIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleSearch(); });

  const header = h('div', { class: 'yt-pc-header' },
    h('button', {
      type: 'button', class: 'yt-pc-brand',
      onClick: () => { activeNav = 'home'; renderSidebar(); setViewMode('browse'); }
    }, appIconEl('youtube', 26), h('strong', null, 'YouTube'), h('span', { class: 'yt-pc-vn' }, 'VN')),
    h('div', { class: 'yt-pc-search-wrap' },
      searchIn,
      h('button', { type: 'button', class: 'yt-pc-search-btn', title: 'Tìm kiếm', onClick: handleSearch }, iconEl('search', 16))
    ),
    h('div', { class: 'yt-pc-head-right' },
      h('button', {
        type: 'button', class: 'btn btn-ghost btn-sm',
        onClick: () => {
          if (curVideoId) setViewMode(viewMode === 'watch' ? 'browse' : 'watch');
          else os.toast('Hãy chọn 1 video để xem!');
        }
      }, iconEl('play', 13), 'Đang phát'),
      waffle.el,
      h('a', { class: 'btn btn-ghost btn-sm', href: 'https://www.youtube.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Web ↗')
    )
  );

  renderSidebar();
  renderChips();
  renderGrid();

  const handleOpts = (nextOpts = {}) => {
    const vid = extractYoutubeId(nextOpts.videoId || nextOpts.url);
    if (nextOpts.query) { searchIn.value = nextOpts.query; doSearch(nextOpts.query, false); }
    if (vid) playVideo(vid, nextOpts.title || `Video YouTube (${vid})`);
  };

  const initialVid = extractYoutubeId(opts.videoId || opts.url);
  if (initialVid) {
    handleOpts(opts);
    if (!opts.query) doSearch('nhạc việt nam thịnh hành mới nhất', true, 'Trang chủ');
  } else if (curQuery) {
    doSearch(curQuery, false);
  } else {
    doSearch('nhạc việt nam thịnh hành mới nhất', true, 'Trang chủ');
  }

  const win = os.wm.open({
    appId: 'youtube',
    title: 'YouTube',
    icon: 'play',
    width: 1020,
    height: 640,
    singleton: true,
    content: h('div', { class: 'yt-pc-app' }, header, h('div', { class: 'yt-pc-body' }, sidebarEl, mainCol)),
    onClose: () => waffle.destroy()
  });
  win._ytControl = { handleOpts, playVideo, doSearch };
  return win;
}

// ============================================================================
// 2. GOOGLE DỊCH DESKTOP PC (LIKE TRANSLATE.GOOGLE.COM + MIC + PHRASEBOOK)
// ============================================================================
export function openGoogleTranslate(os, opts = {}) {
  const existing = os.wm.findByApp('gtranslate');
  if (existing && !opts.text) {
    if (existing.minimized) os.wm.restore(existing.pid);
    os.wm.focus(existing.pid);
    return existing;
  }

  const QUICK_SRC = [
    ['auto', 'Phát hiện ngôn ngữ'],
    ['vi', 'Tiếng Việt'],
    ['en', 'Tiếng Anh'],
    ['ko', 'Tiếng Hàn'],
    ['ja', 'Tiếng Nhật']
  ];
  const QUICK_TGT = [
    ['vi', 'Tiếng Việt'],
    ['en', 'Tiếng Anh'],
    ['ko', 'Tiếng Hàn'],
    ['ja', 'Tiếng Nhật'],
    ['zh-CN', 'Tiếng Trung'],
    ['fr', 'Tiếng Pháp'],
    ['de', 'Tiếng Đức'],
    ['es', 'Tây Ban Nha']
  ];

  let srcLang = 'auto';
  let tgtLang = opts.target || 'en';
  let detectedLang = '';
  let savedList = loadStore(GTRANS_HIST_KEY, []);
  let showSaved = false;
  let recognition = null;
  let listening = false;

  const waffle = createGoogleWaffle(os);
  const srcTabsEl = h('div', { class: 'gt-lang-tabs' });
  const tgtTabsEl = h('div', { class: 'gt-lang-tabs' });
  const srcArea = h('textarea', {
    class: 'gt-textarea',
    maxlength: '5000',
    placeholder: 'Nhập văn bản hoặc bấm 🎙️ Mic để nói...',
    value: opts.text || ''
  });
  const outArea = h('textarea', {
    class: 'gt-textarea gt-out',
    readonly: true,
    placeholder: 'Bản dịch'
  });
  const charCount = h('span', { class: 'gt-char-count' }, '0 / 5.000');
  const statusEl = h('span', { class: 'settings-hint' }, 'Google Dịch trực tiếp • Tự động dịch khi gõ');
  const savedDrawer = h('div', { class: 'gt-saved-drawer hidden' });

  const fileIn = h('input', { type: 'file', accept: '.txt,.md,.csv,.json,.html', class: 'hidden' });
  fileIn.addEventListener('change', async () => {
    const f = fileIn.files?.[0];
    if (!f) return;
    srcArea.value = (await f.text()).slice(0, 4800);
    updateCount();
    doTranslate();
    fileIn.value = '';
  });

  function updateCount() {
    charCount.textContent = `${srcArea.value.length.toLocaleString('vi-VN')} / 5.000`;
  }

  function speak(txt, lang) {
    if (!txt || !window.speechSynthesis) { os.toast('Trình duyệt không hỗ trợ đọc giọng nói', 'error'); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(txt);
    const map = { vi: 'vi-VN', en: 'en-US', ko: 'ko-KR', ja: 'ja-JP', 'zh-CN': 'zh-CN', fr: 'fr-FR', de: 'de-DE', es: 'es-ES' };
    u.lang = map[lang] || 'en-US';
    window.speechSynthesis.speak(u);
  }

  function renderLangTabs() {
    srcTabsEl.innerHTML = '';
    for (const [code, label] of QUICK_SRC) {
      const display = code === 'auto' && detectedLang ? `Phát hiện (${detectedLang.toUpperCase()})` : label;
      srcTabsEl.appendChild(h('button', {
        type: 'button',
        class: `gt-lang-tab ${srcLang === code ? 'active' : ''}`,
        onClick: () => { srcLang = code; renderLangTabs(); doTranslate(); }
      }, display));
    }
    tgtTabsEl.innerHTML = '';
    for (const [code, label] of QUICK_TGT.slice(0, 5)) {
      tgtTabsEl.appendChild(h('button', {
        type: 'button',
        class: `gt-lang-tab ${tgtLang === code ? 'active' : ''}`,
        onClick: () => { tgtLang = code; renderLangTabs(); doTranslate(); }
      }, label));
    }
    const moreSel = h('select', {
      class: 'gt-more-sel',
      title: 'Ngôn ngữ khác',
      onChange: (e) => { if (e.target.value) { tgtLang = e.target.value; renderLangTabs(); doTranslate(); } }
    },
      h('option', { value: '' }, '▾ Thêm'),
      ...QUICK_TGT.slice(5).map(([c, l]) => h('option', { value: c, selected: tgtLang === c }, l))
    );
    tgtTabsEl.appendChild(moreSel);
  }

  function renderSaved() {
    savedDrawer.innerHTML = '';
    savedDrawer.appendChild(h('div', { class: 'gt-saved-head' },
      h('strong', null, `★ Sổ từ vựng đã lưu (${savedList.length})`),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { showSaved = false; savedDrawer.classList.add('hidden'); } }, 'Đóng')
    ));
    if (!savedList.length) {
      savedDrawer.appendChild(h('p', { class: 'settings-hint', style: { padding: '10px 14px' } }, 'Chưa có câu dịch nào được gắn sao ★.'));
      return;
    }
    const list = h('div', { class: 'gt-saved-list' });
    for (const item of savedList) {
      list.appendChild(h('div', { class: 'gt-saved-row' },
        h('button', {
          type: 'button', class: 'gt-saved-pick',
          onClick: () => {
            srcArea.value = item.src;
            outArea.value = item.out;
            tgtLang = item.tgt || tgtLang;
            updateCount();
            renderLangTabs();
          }
        },
          h('strong', null, item.src.slice(0, 70)),
          h('span', null, `${item.tgt.toUpperCase()}: ${item.out.slice(0, 90)}`)
        ),
        h('button', {
          type: 'button', class: 'icon-btn', title: 'Xóa',
          onClick: () => {
            savedList = savedList.filter((x) => x.id !== item.id);
            saveStore(GTRANS_HIST_KEY, savedList);
            renderSaved();
          }
        }, iconEl('x', 13))
      ));
    }
    savedDrawer.appendChild(list);
  }

  async function doTranslate() {
    const text = srcArea.value.trim();
    if (!text) { outArea.value = ''; detectedLang = ''; renderLangTabs(); return; }
    statusEl.textContent = '⏳ Đang dịch qua Google Dịch...';
    const res = await translateLive(text, tgtLang);
    if (res) {
      outArea.value = res.translated;
      detectedLang = res.sourceLang || '';
      renderLangTabs();
      statusEl.textContent = `✅ Đã dịch (${(res.sourceLang || 'AUTO').toUpperCase()} → ${res.targetLang.toUpperCase()})`;
    } else {
      statusEl.textContent = '⚠️ Không kết nối được Google Dịch (kiểm tra mạng).';
    }
  }

  let debounce = null;
  srcArea.addEventListener('input', () => {
    updateCount();
    clearTimeout(debounce);
    debounce = setTimeout(doTranslate, 380);
  });

  const micBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Dịch bằng giọng nói (Mic)',
    onClick: () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { os.toast('Trình duyệt chưa hỗ trợ Mic giọng nói', 'error'); return; }
      if (listening && recognition) { recognition.stop(); return; }
      recognition = new SR();
      recognition.lang = srcLang === 'en' ? 'en-US' : (srcLang === 'ko' ? 'ko-KR' : 'vi-VN');
      listening = true;
      micBtn.classList.add('is-listening');
      os.toast('🎙️ Đang nghe giọng nói...');
      recognition.onresult = (ev) => {
        srcArea.value = Array.from(ev.results).map((r) => r[0].transcript).join('');
        updateCount();
      };
      recognition.onend = () => { listening = false; micBtn.classList.remove('is-listening'); doTranslate(); };
      recognition.onerror = () => { listening = false; micBtn.classList.remove('is-listening'); };
      recognition.start();
    }
  }, '🎙️');

  const header = h('div', { class: 'gp-header' },
    h('div', { class: 'gp-brand' }, appIconEl('gtranslate', 26), h('strong', null, 'Google Dịch')),
    h('div', { class: 'gt-mode-pills' },
      h('span', { class: 'gt-mode-pill active' }, 'Văn bản'),
      h('button', { type: 'button', class: 'gt-mode-pill', onClick: () => fileIn.click() }, iconEl('upload', 13), 'Tải tệp (.txt/.md)'),
      h('button', {
        type: 'button', class: 'gt-mode-pill',
        onClick: () => { showSaved = !showSaved; savedDrawer.classList.toggle('hidden', !showSaved); if (showSaved) renderSaved(); }
      }, `★ Đã lưu (${savedList.length})`)
    ),
    h('div', { class: 'toolbar-spacer' }),
    waffle.el,
    h('a', { class: 'btn btn-ghost btn-sm', href: 'https://translate.google.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Web ↗')
  );

  const langBar = h('div', { class: 'gt-pc-langbar' },
    srcTabsEl,
    h('button', {
      type: 'button', class: 'gt-swap-btn', title: 'Hoán đổi ngôn ngữ',
      onClick: () => {
        const prevTgt = tgtLang;
        if (srcLang !== 'auto') tgtLang = srcLang;
        else if (detectedLang) tgtLang = detectedLang;
        srcLang = prevTgt;
        if (outArea.value.trim()) {
          srcArea.value = outArea.value;
          updateCount();
        }
        renderLangTabs();
        doTranslate();
      }
    }, '⇄'),
    tgtTabsEl
  );

  const splitGrid = h('div', { class: 'gt-pc-grid' },
    h('div', { class: 'gt-pc-card' },
      h('div', { class: 'gt-pc-card-top' },
        srcArea,
        h('button', {
          type: 'button', class: 'icon-btn gt-clear-x', title: 'Xóa văn bản',
          onClick: () => { srcArea.value = ''; outArea.value = ''; updateCount(); }
        }, iconEl('x', 15))
      ),
      h('div', { class: 'gt-pc-card-foot' },
        h('div', { class: 'gt-foot-acts' },
          micBtn,
          h('button', { type: 'button', class: 'icon-btn', title: 'Nghe văn bản gốc', onClick: () => speak(srcArea.value, detectedLang || (srcLang === 'auto' ? 'vi' : srcLang)) }, iconEl('volume', 15))
        ),
        charCount
      )
    ),
    h('div', { class: 'gt-pc-card gt-pc-card-out' },
      h('div', { class: 'gt-pc-card-top' }, outArea),
      h('div', { class: 'gt-pc-card-foot' },
        h('div', { class: 'gt-foot-acts' },
          h('button', { type: 'button', class: 'icon-btn', title: 'Nghe bản dịch', onClick: () => speak(outArea.value, tgtLang) }, iconEl('volume', 15)),
          h('button', {
            type: 'button', class: 'icon-btn', title: 'Sao chép bản dịch',
            onClick: () => { navigator.clipboard?.writeText(outArea.value); os.toast('Đã sao chép bản dịch!'); }
          }, iconEl('copy', 15)),
          h('button', {
            type: 'button', class: 'icon-btn', title: 'Lưu vào Sổ từ vựng ★',
            onClick: () => {
              if (!srcArea.value.trim() || !outArea.value.trim()) return;
              savedList.unshift({ id: Date.now(), src: srcArea.value.trim(), out: outArea.value.trim(), tgt: tgtLang });
              savedList = savedList.slice(0, 50);
              saveStore(GTRANS_HIST_KEY, savedList);
              if (showSaved) renderSaved();
              os.toast('★ Đã lưu vào Sổ từ vựng Google Dịch!');
            }
          }, '★'),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => {
              if (!outArea.value.trim()) return;
              const p = os.vfs.uniquePath('/Documents', 'ban_dich_google.md');
              os.vfs.writeFile(p, `# Bản dịch Google\n\n## Gốc\n${srcArea.value}\n\n## Dịch (${tgtLang})\n${outArea.value}\n`, 'text/markdown');
              os.toast(`Đã lưu bản dịch vào ${p}`);
            }
          }, iconEl('save', 13), 'Lưu Drive')
        ),
        statusEl
      )
    )
  );

  renderLangTabs();
  updateCount();
  if (opts.text) setTimeout(doTranslate, 100);

  return os.wm.open({
    appId: 'gtranslate',
    title: 'Google Dịch',
    icon: 'globe',
    width: 920,
    height: 560,
    singleton: true,
    content: h('div', { class: 'gp-app gt-pc-app' }, fileIn, header, langBar, splitGrid, savedDrawer),
    onClose: () => waffle.destroy()
  });
}

// ============================================================================
// 3. GOOGLE MAPS DESKTOP PC (FULL-BLEED MAP + ROAD/SATELLITE + DIRECTIONS)
// ============================================================================
export function openGoogleMaps(os, opts = {}) {
  const existing = os.wm.findByApp('gmaps');
  if (existing && !opts.query) {
    if (existing.minimized) os.wm.restore(existing.pid);
    os.wm.focus(existing.pid);
    return existing;
  }

  let query = opts.query || 'Hà Nội, Việt Nam';
  let zoom = 14;
  let layer = 'road'; // 'road' | 'satellite'
  let sidebarOpen = true;
  let showDirections = false;
  let savedPlaces = loadStore(GMAPS_SAVED_KEY, [
    { name: 'Hà Nội, Việt Nam', tag: 'Thủ đô' },
    { name: 'TP. Hồ Chí Minh', tag: 'Việt Nam' },
    { name: 'Suwon, South Korea', tag: 'Hàn Quốc' },
    { name: 'Đà Nẵng, Việt Nam', tag: 'Du lịch' }
  ]);

  const waffle = createGoogleWaffle(os);
  const searchIn = h('input', {
    type: 'search',
    class: 'gm-search-in',
    value: query,
    placeholder: 'Tìm kiếm trên Google Maps...'
  });
  const dirFromIn = h('input', { type: 'text', class: 'input', placeholder: 'Điểm xuất phát (vd: Hà Nội)...' });
  const dirToIn = h('input', { type: 'text', class: 'input', value: query, placeholder: 'Điểm đến (vd: Hải Phòng)...' });

  const mapFrame = h('iframe', {
    class: 'gm-full-iframe',
    src: buildGoogleMapsEmbedUrl(query, zoom, layer),
    referrerpolicy: 'no-referrer',
    allowfullscreen: true,
    title: 'Google Maps'
  });

  const placeTitleEl = h('h3', { class: 'gm-place-title' }, query);
  const layerBtn = h('button', { type: 'button', class: 'gm-layer-fab' }, '🛰️ Vệ tinh');
  const savedListEl = h('div', { class: 'gm-saved-list' });
  const dirPanel = h('div', { class: 'gm-dir-panel hidden' });
  const sidePanel = h('aside', { class: 'gm-side-panel' });

  function updateMap(nextQ = null, nextZoom = null, nextLayer = null) {
    if (nextQ !== null) {
      query = nextQ.trim() || 'Hà Nội, Việt Nam';
      searchIn.value = query;
      dirToIn.value = query;
      placeTitleEl.textContent = query;
    }
    if (nextZoom !== null) zoom = Math.max(4, Math.min(20, nextZoom));
    if (nextLayer !== null) layer = nextLayer;
    layerBtn.textContent = layer === 'road' ? '🛰️ Vệ tinh' : '🗺️ Bản đồ';
    mapFrame.src = buildGoogleMapsEmbedUrl(query, zoom, layer);
  }

  function renderSavedPlaces() {
    savedListEl.innerHTML = '';
    for (const pl of savedPlaces) {
      savedListEl.appendChild(h('div', { class: 'gm-saved-row' },
        h('button', {
          type: 'button', class: 'gm-saved-btn',
          onClick: () => updateMap(pl.name, 14)
        }, iconEl('globe', 14), h('span', null, pl.name), h('small', null, pl.tag || '')),
        h('button', {
          type: 'button', class: 'icon-btn', title: 'Xóa',
          onClick: () => {
            savedPlaces = savedPlaces.filter((x) => x.name !== pl.name);
            saveStore(GMAPS_SAVED_KEY, savedPlaces);
            renderSavedPlaces();
          }
        }, iconEl('x', 12))
      ));
    }
  }

  dirPanel.append(
    h('div', { class: 'gm-dir-head' },
      h('strong', null, 'Chỉ đường Google Maps'),
      h('button', { type: 'button', class: 'icon-btn', onClick: () => { showDirections = false; dirPanel.classList.add('hidden'); } }, iconEl('x', 14))
    ),
    dirFromIn,
    dirToIn,
    h('div', { class: 'gm-dir-acts' },
      h('button', {
        type: 'button', class: 'btn btn-primary btn-sm',
        onClick: () => {
          const dest = dirToIn.value.trim() || query;
          const orig = dirFromIn.value.trim();
          updateMap(dest, 13);
          const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}${orig ? `&origin=${encodeURIComponent(orig)}` : ''}`;
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      }, iconEl('external', 13), 'Bắt đầu chỉ đường ↗')
    )
  );

  layerBtn.addEventListener('click', () => updateMap(null, null, layer === 'road' ? 'satellite' : 'road'));
  searchIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') updateMap(searchIn.value, 14); });

  const searchCard = h('div', { class: 'gm-search-card' },
    h('button', {
      type: 'button', class: 'icon-btn', title: 'Ẩn/Hiện bảng thông tin',
      onClick: () => { sidebarOpen = !sidebarOpen; sidePanel.classList.toggle('collapsed', !sidebarOpen); }
    }, iconEl('layout', 15)),
    searchIn,
    h('button', { type: 'button', class: 'icon-btn', title: 'Tìm kiếm', onClick: () => updateMap(searchIn.value, 14) }, iconEl('search', 16)),
    h('button', {
      type: 'button', class: 'icon-btn gm-dir-ico', title: 'Chỉ đường',
      onClick: () => { showDirections = !showDirections; sidebarOpen = true; sidePanel.classList.remove('collapsed'); dirPanel.classList.toggle('hidden', !showDirections); }
    }, '↱')
  );

  sidePanel.append(
    h('div', { class: 'gm-side-body' },
      h('div', { class: 'gm-place-card' },
        h('span', { class: 'fr-badge' }, 'Google Maps PC'),
        placeTitleEl,
        h('div', { class: 'gm-place-acts' },
          h('button', {
            type: 'button', class: 'btn btn-primary btn-sm',
            onClick: () => { showDirections = true; dirPanel.classList.remove('hidden'); }
          }, '↱ Chỉ đường'),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => {
              if (!savedPlaces.some((p) => p.name.toLowerCase() === query.toLowerCase())) {
                savedPlaces.unshift({ name: query, tag: 'Đã lưu' });
                saveStore(GMAPS_SAVED_KEY, savedPlaces);
                renderSavedPlaces();
                os.toast(`★ Đã lưu "${query}" vào Google Maps!`);
              }
            }
          }, '★ Lưu'),
          h('a', {
            class: 'btn btn-ghost btn-sm',
            href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
            target: '_blank', rel: 'noopener noreferrer'
          }, iconEl('external', 12), 'Mở Maps ↗')
        )
      ),
      dirPanel,
      h('div', { class: 'gm-sec-lbl' }, 'Địa điểm đã lưu'),
      savedListEl
    )
  );

  const nearbyChips = ['Nhà hàng', 'Cà phê', 'Trạm xăng', 'Khách sạn', 'Bệnh viện', 'ATM', 'Siêu thị'];
  const floatChips = h('div', { class: 'gm-float-chips' },
    ...nearbyChips.map((cat) => h('button', {
      type: 'button', class: 'gm-chip',
      onClick: () => updateMap(`${cat} gần ${query.replace(/^.+gần\s+/i, '')}`, 15)
    }, cat))
  );

  const zoomBox = h('div', { class: 'gm-zoom-fabs' },
    h('button', { type: 'button', class: 'gm-zoom-btn', title: 'Phóng to', onClick: () => updateMap(null, zoom + 2) }, '+'),
    h('button', { type: 'button', class: 'gm-zoom-btn', title: 'Thu nhỏ', onClick: () => updateMap(null, zoom - 2) }, '−')
  );

  const topRightBox = h('div', { class: 'gm-top-right' }, waffle.el);

  renderSavedPlaces();
  const root = h('div', { class: 'gm-pc-app' },
    mapFrame,
    h('div', { class: 'gm-overlay-top' }, searchCard, floatChips),
    topRightBox,
    sidePanel,
    layerBtn,
    zoomBox
  );

  return os.wm.open({
    appId: 'gmaps',
    title: 'Google Maps',
    icon: 'globe',
    width: 1020,
    height: 640,
    singleton: true,
    content: root,
    onClose: () => waffle.destroy()
  });
}

// ============================================================================
// 4. GOOGLE DRIVE DESKTOP PC & GMAIL DESKTOP PC (FULL REAL PC WORKSPACES)
// ============================================================================
function openDesktopGmail(os) {
  const existing = os.wm.findByApp('gmail');
  if (existing) {
    if (existing.minimized) os.wm.restore(existing.pid);
    os.wm.focus(existing.pid);
    return existing;
  }

  const defaultMails = [
    {
      id: 'm1', folder: 'inbox', cat: 'primary', starred: true, unread: true,
      from: 'Google Workspace Team', email: 'workspace-noreply@google.com',
      subject: 'Chào mừng bạn đến với Gmail trên Windows 11 Pro',
      body: 'Xin chào!\n\nGiao diện Gmail Desktop PC của bạn đã sẵn sàng với đầy đủ Hộp thư đến, Thư gắn sao, Đã gửi, Thư nháp và trình Soạn thư nổi góc dưới phải.\n\n• Bấm "Soạn thư" để viết email mới — có nút gửi trực tiếp qua tài khoản Gmail thật của bạn (mail.google.com) hoặc lưu ngay vào Thư nháp / Đã gửi.\n• Bấm "Mở Gmail thật ↗" trên góc phải để mở ngay hộp thư Google đã đăng nhập trên điện thoại của bạn.',
      ts: Date.now() - 1800_000
    },
    {
      id: 'm2', folder: 'inbox', cat: 'primary', starred: false, unread: true,
      from: 'Google Drive', email: 'drive-shares@google.com',
      subject: 'Ổ đĩa 256MB IndexedDB đã đồng bộ thành công',
      body: 'Mọi tệp Word (.docx), Excel (.xlsx), PowerPoint (.pptx), ảnh và mã nguồn của bạn trong Google Drive PC đều được lưu bền vững ngay trên thiết bị.\n\nBạn có thể mở ứng dụng Google Drive bằng nút 9 chấm (⋮⋮⋮) ở góc trên bên phải.',
      ts: Date.now() - 7200_000
    },
    {
      id: 'm3', folder: 'inbox', cat: 'social', starred: false, unread: false,
      from: 'YouTube', email: 'noreply@youtube.com',
      subject: 'Video thịnh hành Việt Nam hôm nay đã cập nhật',
      body: 'Mở ứng dụng YouTube Desktop PC để xem video không bị reload khi thu nhỏ và tìm kiếm tự do bất kỳ bài hát hay kênh nào.',
      ts: Date.now() - 28000_000
    },
    {
      id: 'm4', folder: 'inbox', cat: 'promo', starred: false, unread: false,
      from: 'Google AI Studio', email: 'ai-studio@google.com',
      subject: 'Lấy Gemini API Key miễn phí cho trợ lý AI',
      body: 'Bạn có thể tạo khóa Gemini API miễn phí tại https://aistudio.google.com/apikey và dán vào mục API Key của ứng dụng Gemini để trò chuyện không giới hạn.',
      ts: Date.now() - 86400_000
    }
  ];

  let mails = loadStore(GMAIL_STORE_KEY, defaultMails);
  let activeFolder = 'inbox'; // 'inbox' | 'starred' | 'sent' | 'drafts' | 'trash'
  let activeCat = 'primary';  // 'primary' | 'social' | 'promo'
  let selectedId = mails[0]?.id || null;
  let searchQ = '';
  let composeOpen = false;

  const waffle = createGoogleWaffle(os);
  const searchIn = h('input', { type: 'search', class: 'gm-pc-search-in', placeholder: 'Tìm kiếm trong thư...' });
  const sidebarEl = h('aside', { class: 'gmail-sidebar' });
  const catTabsEl = h('div', { class: 'gmail-cats' });
  const listEl = h('div', { class: 'gmail-list' });
  const readerEl = h('div', { class: 'gmail-reader' });
  const composeBox = h('div', { class: 'gmail-compose hidden' });

  const toIn = h('input', { type: 'email', class: 'input', placeholder: 'Người nhận (vd: ten@gmail.com)' });
  const subIn = h('input', { type: 'text', class: 'input', placeholder: 'Chủ đề' });
  const bodyIn = h('textarea', { class: 'gmail-compose-body', placeholder: 'Nhập nội dung thư...' });

  const persistMails = () => saveStore(GMAIL_STORE_KEY, mails);

  function openCompose(prefill = {}) {
    composeOpen = true;
    if (prefill.to !== undefined) toIn.value = prefill.to;
    if (prefill.subject !== undefined) subIn.value = prefill.subject;
    if (prefill.body !== undefined) bodyIn.value = prefill.body;
    composeBox.classList.remove('hidden');
    toIn.focus();
  }

  function filteredMails() {
    return mails.filter((m) => {
      if (activeFolder === 'starred') {
        if (!m.starred || m.folder === 'trash') return false;
      } else if (m.folder !== activeFolder) return false;
      if (activeFolder === 'inbox' && activeCat && (m.cat || 'primary') !== activeCat) return false;
      if (searchQ) {
        const hay = `${m.from} ${m.email} ${m.subject} ${m.body}`.toLowerCase();
        if (!hay.includes(searchQ)) return false;
      }
      return true;
    }).sort((a, b) => (b.ts || 0) - (a.ts || 0));
  }

  function renderSidebar() {
    const count = (f) => mails.filter((m) => (f === 'starred' ? m.starred && m.folder !== 'trash' : m.folder === f)).length;
    const unreadInbox = mails.filter((m) => m.folder === 'inbox' && m.unread).length;
    const items = [
      { id: 'inbox', label: 'Hộp thư đến', icon: 'doc', badge: unreadInbox || count('inbox') },
      { id: 'starred', label: 'Có gắn dấu sao', icon: 'sparkles', badge: count('starred') },
      { id: 'sent', label: 'Đã gửi', icon: 'play', badge: count('sent') },
      { id: 'drafts', label: 'Thư nháp', icon: 'file', badge: count('drafts') },
      { id: 'trash', label: 'Thùng rác', icon: 'trash', badge: count('trash') }
    ];
    sidebarEl.innerHTML = '';
    sidebarEl.appendChild(h('button', {
      type: 'button', class: 'gmail-compose-fab',
      onClick: () => openCompose({ to: '', subject: '', body: '' })
    }, '✏️ Soạn thư'));

    for (const it of items) {
      sidebarEl.appendChild(h('button', {
        type: 'button',
        class: `yt-side-btn gmail-nav-btn ${activeFolder === it.id ? 'active' : ''}`,
        onClick: () => { activeFolder = it.id; renderAll(); }
      },
        iconEl(it.icon, 15),
        h('span', { style: { flex: '1' } }, it.label),
        it.badge ? h('small', { class: 'gmail-badge' }, String(it.badge)) : null
      ));
    }
  }

  function renderCats() {
    catTabsEl.innerHTML = '';
    catTabsEl.classList.toggle('hidden', activeFolder !== 'inbox');
    if (activeFolder !== 'inbox') return;
    for (const [id, label] of [['primary', 'Chính'], ['social', 'Mạng xã hội'], ['promo', 'Quảng cáo']]) {
      catTabsEl.appendChild(h('button', {
        type: 'button',
        class: `gmail-cat-tab ${activeCat === id ? 'active' : ''}`,
        onClick: () => { activeCat = id; renderAll(); }
      }, label));
    }
  }

  function renderList() {
    const items = filteredMails();
    listEl.innerHTML = '';
    if (!items.length) {
      listEl.appendChild(h('div', { class: 'empty-state' }, iconEl('doc', 28), h('p', null, 'Không có thư nào trong mục này.')));
      return;
    }
    for (const m of items) {
      listEl.appendChild(h('div', {
        class: `gmail-row ${m.id === selectedId ? 'selected' : ''} ${m.unread ? 'unread' : ''}`,
        onClick: () => {
          selectedId = m.id;
          if (m.unread) { m.unread = false; persistMails(); }
          renderAll();
        }
      },
        h('button', {
          type: 'button', class: `gmail-star-btn ${m.starred ? 'on' : ''}`, title: 'Gắn dấu sao',
          onClick: (e) => { e.stopPropagation(); m.starred = !m.starred; persistMails(); renderAll(); }
        }, m.starred ? '★' : '☆'),
        h('div', { class: 'gmail-row-body' },
          h('div', { class: 'gmail-row-top' },
            h('strong', null, m.from || m.email),
            h('span', { class: 'gmail-date' }, formatDateTime(m.ts).slice(0, 11))
          ),
          h('div', { class: 'gmail-row-subj' }, m.subject || '(Không có chủ đề)'),
          h('div', { class: 'gmail-row-snip' }, String(m.body || '').replace(/\s+/g, ' ').slice(0, 75))
        )
      ));
    }
  }

  function renderReader() {
    readerEl.innerHTML = '';
    const m = mails.find((x) => x.id === selectedId);
    if (!m) {
      readerEl.appendChild(h('div', { class: 'empty-state' }, iconEl('doc', 34), h('p', null, 'Chọn một thư ở danh sách bên trái để đọc.')));
      return;
    }
    readerEl.append(
      h('div', { class: 'gmail-read-head' },
        h('h2', null, m.subject || '(Không có chủ đề)'),
        h('div', { class: 'gmail-read-acts' },
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => openCompose({ to: m.email || '', subject: `Re: ${m.subject}`, body: `\n\n--- Thư gốc ---\n${m.body}` })
          }, '↩ Trả lời'),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => {
              const p = os.vfs.uniquePath('/Documents', `email_${Date.now().toString().slice(-4)}.md`);
              os.vfs.writeFile(p, `# ${m.subject}\nTừ: ${m.from} <${m.email}>\n\n${m.body}`, 'text/markdown');
              os.toast(`Đã lưu thư vào Drive (${p})`);
            }
          }, iconEl('save', 13), 'Lưu Drive'),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => {
              if (m.folder === 'trash') mails = mails.filter((x) => x.id !== m.id);
              else m.folder = 'trash';
              selectedId = null;
              persistMails();
              renderAll();
            }
          }, iconEl('trash', 13), m.folder === 'trash' ? 'Xóa vĩnh viễn' : 'Xóa')
        )
      ),
      h('div', { class: 'gmail-read-meta' },
        h('span', { class: 'gmail-avatar' }, (m.from || 'G').slice(0, 1).toUpperCase()),
        h('div', null,
          h('strong', null, m.from || 'Không rõ'),
          h('div', { class: 'settings-hint' }, `<${m.email || 'user@gmail.com'}> • ${formatDateTime(m.ts)}`)
        )
      ),
      h('div', { class: 'gmail-read-text' }, m.body || '')
    );
  }

  function renderAll() { renderSidebar(); renderCats(); renderList(); renderReader(); }

  composeBox.append(
    h('div', { class: 'gmail-compose-head' },
      h('strong', null, 'Thư mới'),
      h('button', { type: 'button', class: 'icon-btn', onClick: () => { composeOpen = false; composeBox.classList.add('hidden'); } }, iconEl('x', 14))
    ),
    h('div', { class: 'gmail-compose-fields' }, toIn, subIn, bodyIn),
    h('div', { class: 'gmail-compose-foot' },
      h('button', {
        type: 'button', class: 'btn btn-primary btn-sm',
        onClick: () => {
          const to = toIn.value.trim();
          const subject = subIn.value.trim() || '(Không có chủ đề)';
          const body = bodyIn.value.trim();
          if (!to && !body) { os.toast('Hãy nhập người nhận hoặc nội dung thư', 'error'); return; }
          mails.unshift({ id: `m_${Date.now()}`, folder: 'sent', cat: 'primary', starred: false, unread: false, from: `Đến: ${to || 'Bản thân'}`, email: to, subject, body, ts: Date.now() });
          persistMails();
          composeBox.classList.add('hidden');
          activeFolder = 'sent';
          selectedId = mails[0].id;
          renderAll();
          if (to) {
            const gmailWeb = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
            window.open(gmailWeb, '_blank', 'noopener,noreferrer');
            os.toast('✅ Đã lưu vào Đã gửi & mở trang gửi thật trên Gmail!');
          } else {
            os.toast('✅ Đã lưu vào mục Đã gửi!');
          }
        }
      }, iconEl('play', 13), 'Gửi qua Gmail'),
      h('button', {
        type: 'button', class: 'btn btn-ghost btn-sm',
        onClick: () => {
          mails.unshift({ id: `d_${Date.now()}`, folder: 'drafts', cat: 'primary', starred: false, unread: false, from: `Nháp → ${toIn.value.trim() || '...'}`, email: toIn.value.trim(), subject: subIn.value.trim() || '(Thư nháp)', body: bodyIn.value, ts: Date.now() });
          persistMails();
          composeBox.classList.add('hidden');
          activeFolder = 'drafts';
          renderAll();
          os.toast('Đã lưu thư nháp!');
        }
      }, iconEl('save', 13), 'Lưu nháp')
    )
  );

  searchIn.addEventListener('input', () => { searchQ = searchIn.value.trim().toLowerCase(); renderList(); });

  const header = h('div', { class: 'gp-header' },
    h('div', { class: 'gp-brand' }, appIconEl('gmail', 26), h('strong', null, 'Gmail')),
    h('div', { class: 'gm-pc-search-wrap' }, iconEl('search', 15), searchIn),
    h('div', { class: 'yt-pc-head-right' },
      waffle.el,
      h('a', { class: 'btn btn-primary btn-sm', href: 'https://mail.google.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Mở Gmail thật ↗')
    )
  );

  renderAll();
  return os.wm.open({
    appId: 'gmail',
    title: 'Gmail',
    icon: 'doc',
    width: 1020,
    height: 635,
    singleton: true,
    content: h('div', { class: 'gp-app gmail-pc-app' },
      header,
      h('div', { class: 'gmail-pc-body' },
        sidebarEl,
        h('div', { class: 'gmail-list-col' }, catTabsEl, listEl),
        readerEl
      ),
      composeBox
    ),
    onClose: () => waffle.destroy()
  });
}

function openDesktopGoogleDrive(os) {
  const existing = os.wm.findByApp('gdrive');
  if (existing) {
    if (existing.minimized) os.wm.restore(existing.pid);
    os.wm.focus(existing.pid);
    return existing;
  }

  let activeSection = 'home'; // 'home' | 'mydrive' | 'recent' | 'starred' | 'trash'
  let curDir = '/Documents';
  let typeFilter = 'all'; // 'all' | 'doc' | 'sheet' | 'slide' | 'img' | 'code'
  let viewMode = 'grid'; // 'grid' | 'list'
  let searchQ = '';
  let starredPaths = new Set(loadStore(GDRIVE_STARS_KEY, []));

  const waffle = createGoogleWaffle(os);
  const searchIn = h('input', { type: 'search', class: 'gm-pc-search-in', placeholder: 'Tìm trong Drive...' });
  const sidebarEl = h('aside', { class: 'gd-sidebar' });
  const mainHeadEl = h('div', { class: 'gd-main-head' });
  const filterBar = h('div', { class: 'gd-filter-bar' });
  const filesStage = h('div', { class: 'gd-files-stage' });
  const newMenu = h('div', { class: 'gd-new-menu hidden' });

  const uploadIn = h('input', { type: 'file', multiple: true, class: 'hidden' });
  uploadIn.addEventListener('change', async () => {
    const targetDir = activeSection === 'mydrive' ? curDir : '/Documents';
    let okCount = 0;
    for (const file of Array.from(uploadIn.files || [])) {
      try {
        const dest = os.vfs.uniquePath(targetDir, file.name);
        if (isBinaryFileName(file.name) || isImageFile(file.name)) {
          const dataUrl = await new Promise((res, rej) => {
            const r = new FileReader();
            r.onload = () => res(r.result);
            r.onerror = () => rej(new Error('Lỗi đọc tệp'));
            r.readAsDataURL(file);
          });
          os.vfs.writeFile(dest, String(dataUrl), file.type || guessMime(file.name));
        } else {
          os.vfs.writeFile(dest, await file.text(), file.type || guessMime(file.name));
        }
        okCount++;
      } catch (err) { os.toast(err.message, 'error'); }
    }
    uploadIn.value = '';
    if (okCount) { os.toast(`✅ Đã tải ${okCount} tệp lên Google Drive (${targetDir})!`); renderAll(); }
  });

  const saveStars = () => saveStore(GDRIVE_STARS_KEY, Array.from(starredPaths));

  function collectAllFiles() {
    const out = [];
    const walk = (dir) => {
      let list = [];
      try { list = os.vfs.ls(dir); } catch { return; }
      for (const it of list) {
        if (it.path === '/Trash') continue;
        if (it.type === 'dir') walk(it.path);
        else out.push(it);
      }
    };
    walk('/');
    return out;
  }

  function fileBadgeInfo(item) {
    if (item.type === 'dir') return { cls: 'gd-ico-folder', ico: 'folder', tag: 'Thư mục' };
    const ext = getExt(item.name);
    if (['docx', 'ndoc', 'doc', 'md', 'txt', 'pdf'].includes(ext)) return { cls: 'gd-ico-doc', ico: 'doc', tag: ext.toUpperCase() };
    if (['xlsx', 'csv', 'xls'].includes(ext)) return { cls: 'gd-ico-sheet', ico: 'table', tag: ext.toUpperCase() };
    if (['pptx', 'ppt', 'json'].includes(ext) && item.name.includes('keynote') || ext === 'pptx') return { cls: 'gd-ico-slide', ico: 'slide', tag: 'PPTX' };
    if (isImageFile(item.name)) return { cls: 'gd-ico-img', ico: 'image', tag: 'Ảnh' };
    if (['js', 'py', 'html', 'css', 'json', 'ts'].includes(ext)) return { cls: 'gd-ico-code', ico: 'fileCode', tag: ext.toUpperCase() };
    return { cls: 'gd-ico-file', ico: 'file', tag: (ext || 'FILE').toUpperCase() };
  }

  function matchesType(item) {
    if (typeFilter === 'all' || item.type === 'dir') return true;
    const ext = getExt(item.name);
    if (typeFilter === 'doc') return ['docx', 'ndoc', 'doc', 'md', 'txt', 'pdf'].includes(ext);
    if (typeFilter === 'sheet') return ['xlsx', 'csv', 'xls'].includes(ext);
    if (typeFilter === 'slide') return ext === 'pptx' || item.name.endsWith('.keynote.json');
    if (typeFilter === 'img') return isImageFile(item.name);
    if (typeFilter === 'code') return ['js', 'py', 'html', 'css', 'json', 'ts'].includes(ext);
    return true;
  }

  function buildNewMenu() {
    newMenu.innerHTML = '';
    const actions = [
      { label: 'Tải tệp từ máy lên', ico: 'upload', fn: () => uploadIn.click() },
      {
        label: 'Thư mục mới', ico: 'folderPlus',
        fn: async () => {
          const name = await os.prompt('Thư mục mới trên Drive', 'Nhập tên thư mục:', 'Thu_muc_moi');
          if (!name) return;
          const base = activeSection === 'mydrive' ? curDir : '/Documents';
          try { os.vfs.mkdir(normalizePath(name, base), true); activeSection = 'mydrive'; curDir = base; renderAll(); }
          catch (err) { os.toast(err.message, 'error'); }
        }
      },
      { label: 'Google Tài liệu (Docs)', ico: 'doc', fn: () => os.openApp('gdocs') },
      { label: 'Google Trang tính (Sheets)', ico: 'table', fn: () => os.openApp('gsheets') },
      { label: 'Google Trang trình bày (Slides)', ico: 'slide', fn: () => os.openApp('gslides') }
    ];
    for (const a of actions) {
      newMenu.appendChild(h('button', {
        type: 'button', class: 'gd-new-item',
        onClick: (e) => { e.stopPropagation(); newMenu.classList.add('hidden'); a.fn(); }
      }, iconEl(a.ico, 15), h('span', null, a.label)));
    }
  }

  function renderSidebar() {
    const st = os.vfs.getUsageStats();
    const pct = Math.min(100, Math.max(1, Math.round((st.totalBytes / st.quotaBytes) * 100)));
    const navs = [
      { id: 'home', label: 'Trang chủ', ico: 'home' },
      { id: 'mydrive', label: 'Drive của tôi', ico: 'harddrive' },
      { id: 'recent', label: 'Gần đây', ico: 'timer' },
      { id: 'starred', label: 'Có gắn dấu sao', ico: 'sparkles' },
      { id: 'trash', label: 'Thùng rác', ico: 'trash' }
    ];

    sidebarEl.innerHTML = '';
    const newBtnWrap = h('div', { class: 'gd-new-wrap' },
      h('button', {
        type: 'button', class: 'gd-new-fab',
        onClick: (e) => { e.stopPropagation(); buildNewMenu(); newMenu.classList.toggle('hidden'); }
      }, iconEl('plus', 17), 'Mới'),
      newMenu
    );
    sidebarEl.appendChild(newBtnWrap);

    for (const n of navs) {
      sidebarEl.appendChild(h('button', {
        type: 'button',
        class: `yt-side-btn ${activeSection === n.id ? 'active' : ''}`,
        onClick: () => { activeSection = n.id; if (n.id === 'mydrive') curDir = '/'; renderAll(); }
      }, iconEl(n.ico, 16), h('span', null, n.label)));
    }

    sidebarEl.appendChild(h('div', { class: 'gd-storage-box' },
      h('div', { class: 'gd-storage-lbl' }, iconEl('cloud', 14), h('span', null, 'Bộ nhớ Drive')),
      h('div', { class: 'gd-storage-track' }, h('div', { class: 'gd-storage-fill', style: { width: `${pct}%` } })),
      h('small', null, `Đã dùng ${formatBytes(st.totalBytes)} / ${formatBytes(st.quotaBytes)}`),
      h('button', {
        type: 'button', class: 'btn btn-ghost btn-sm', style: { marginTop: '6px', width: '100%' },
        onClick: () => os.openApp('settings', { tab: 'storage' })
      }, 'Sao lưu / Khôi phục')
    ));
  }

  function renderFilterBar() {
    filterBar.innerHTML = '';
    const types = [
      ['all', 'Tất cả'],
      ['doc', 'Tài liệu / PDF'],
      ['sheet', 'Bảng tính'],
      ['slide', 'Trang trình bày'],
      ['img', 'Hình ảnh'],
      ['code', 'Mã nguồn']
    ];
    for (const [id, label] of types) {
      filterBar.appendChild(h('button', {
        type: 'button',
        class: `term-chip ${typeFilter === id ? 'active' : ''}`,
        onClick: () => { typeFilter = id; renderAll(); }
      }, label));
    }
  }

  function renderMain() {
    let items = [];
    let heading = 'Chào mừng bạn đến với Google Drive';

    if (activeSection === 'home') {
      items = collectAllFiles().sort((a, b) => (b.modifiedAt || 0) - (a.modifiedAt || 0));
      heading = 'Trang chủ Drive — Tệp đề xuất';
    } else if (activeSection === 'mydrive') {
      try { items = os.vfs.ls(curDir).filter((x) => x.path !== '/Trash'); } catch { items = []; }
      heading = curDir === '/' ? 'Drive của tôi' : `Drive của tôi ${curDir}`;
    } else if (activeSection === 'recent') {
      items = collectAllFiles().sort((a, b) => (b.modifiedAt || 0) - (a.modifiedAt || 0));
      heading = 'Tệp mở gần đây';
    } else if (activeSection === 'starred') {
      items = collectAllFiles().filter((f) => starredPaths.has(f.path));
      heading = 'Có gắn dấu sao ★';
    } else if (activeSection === 'trash') {
      try { items = os.vfs.ls('/Trash'); } catch { items = []; }
      heading = 'Thùng rác Drive';
    }

    if (searchQ) items = items.filter((it) => it.name.toLowerCase().includes(searchQ) || it.path.toLowerCase().includes(searchQ));
    items = items.filter(matchesType);

    mainHeadEl.innerHTML = '';
    mainHeadEl.append(
      h('div', { class: 'gd-head-left' },
        activeSection === 'mydrive' && curDir !== '/' ? h('button', {
          type: 'button', class: 'icon-btn', title: 'Lên thư mục cha',
          onClick: () => { curDir = splitPath(curDir).dir || '/'; renderAll(); }
        }, iconEl('chevLeft', 16)) : null,
        h('h2', null, heading)
      ),
      h('div', { class: 'gd-head-right' },
        activeSection === 'trash' && items.length ? h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: () => { os.vfs.emptyTrash(); os.toast('Đã dọn sạch thùng rác Drive!'); renderAll(); }
        }, iconEl('trash', 13), 'Dọn thùng rác') : null,
        h('button', {
          type: 'button', class: 'icon-btn', title: viewMode === 'grid' ? 'Chuyển dạng danh sách' : 'Chuyển dạng lưới',
          onClick: () => { viewMode = viewMode === 'grid' ? 'list' : 'grid'; renderMain(); }
        }, iconEl(viewMode === 'grid' ? 'list' : 'grid', 16))
      )
    );

    filesStage.innerHTML = '';
    filesStage.className = `gd-files-stage gd-view-${viewMode}`;

    if (!items.length) {
      filesStage.appendChild(h('div', { class: 'empty-state' },
        iconEl('cloud', 34),
        h('p', null, 'Chưa có tệp nào phù hợp. Bấm "+ Mới" bên trái để tải tệp từ máy hoặc tạo Tài liệu / Bảng tính / Slide mới!')
      ));
      return;
    }

    for (const item of items) {
      const info = fileBadgeInfo(item);
      const isStar = starredPaths.has(item.path);
      let thumbEl = h('div', { class: `gd-file-thumb ${info.cls}` }, iconEl(info.ico, viewMode === 'grid' ? 32 : 18));
      if (viewMode === 'grid' && item.type === 'file' && isImageFile(item.name)) {
        try {
          const data = os.vfs.readFile(item.path);
          if (String(data).startsWith('data:image/')) {
            thumbEl = h('img', { class: 'gd-img-thumb', src: data, alt: item.name });
          }
        } catch { /* ignore */ }
      }

      const openItem = () => {
        if (item.type === 'dir') { activeSection = 'mydrive'; curDir = item.path; renderAll(); }
        else os.openPath(item.path);
      };

      filesStage.appendChild(h('div', { class: 'gd-file-card', onClick: openItem },
        thumbEl,
        h('div', { class: 'gd-file-info' },
          h('strong', { class: 'gd-file-name', title: item.path }, item.name),
          h('small', { class: 'gd-file-meta' }, `${info.tag} • ${item.type === 'dir' ? `${item.size} mục` : formatBytes(item.size)}`)
        ),
        h('div', { class: 'gd-file-acts', onClick: (e) => e.stopPropagation() },
          item.type === 'file' ? h('button', {
            type: 'button', class: `gmail-star-btn ${isStar ? 'on' : ''}`, title: 'Gắn dấu sao',
            onClick: () => {
              if (isStar) starredPaths.delete(item.path); else starredPaths.add(item.path);
              saveStars();
              renderMain();
            }
          }, isStar ? '★' : '☆') : null,
          activeSection === 'trash'
            ? h('button', {
              type: 'button', class: 'icon-btn', title: 'Khôi phục',
              onClick: () => { os.vfs.restoreFromTrash(item.name); os.toast(`Đã khôi phục ${item.name}`); renderAll(); }
            }, iconEl('refresh', 13))
            : h('button', {
              type: 'button', class: 'icon-btn', title: 'Chuyển vào thùng rác',
              onClick: () => { os.vfs.moveToTrash(item.path); os.toast(`Đã chuyển ${item.name} vào Thùng rác`); renderAll(); }
            }, iconEl('trash', 13))
        )
      ));
    }
  }

  function renderAll() { renderSidebar(); renderFilterBar(); renderMain(); }

  searchIn.addEventListener('input', () => { searchQ = searchIn.value.trim().toLowerCase(); renderMain(); });
  const closeNewMenu = () => newMenu.classList.add('hidden');
  document.addEventListener('click', closeNewMenu);
  const unsubVfs = os.vfs.subscribe(() => renderAll());

  const header = h('div', { class: 'gp-header' },
    h('div', { class: 'gp-brand' }, appIconEl('gdrive', 26), h('strong', null, 'Drive')),
    h('div', { class: 'gm-pc-search-wrap' }, iconEl('search', 15), searchIn),
    h('div', { class: 'yt-pc-head-right' },
      waffle.el,
      h('a', { class: 'btn btn-primary btn-sm', href: 'https://drive.google.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Mở Drive đám mây ↗')
    )
  );

  renderAll();
  return os.wm.open({
    appId: 'gdrive',
    title: 'Google Drive',
    icon: 'cloud',
    width: 1020,
    height: 635,
    singleton: true,
    content: h('div', { class: 'gp-app gd-pc-app' },
      uploadIn,
      header,
      h('div', { class: 'gd-pc-body' },
        sidebarEl,
        h('div', { class: 'gd-main-col' }, mainHeadEl, filterBar, filesStage)
      )
    ),
    onClose: () => {
      document.removeEventListener('click', closeNewMenu);
      waffle.destroy();
      unsubVfs();
    }
  });
}

export function openGoogleDriveHub(os, focusId = 'drive') {
  if (focusId === 'gmail') return openDesktopGmail(os);
  return openDesktopGoogleDrive(os);
}
