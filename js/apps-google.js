// Google Services Suite inside Windows 11 Pro Virtual PC:
// - YouTube (Real Live Embedded Player + Video Search + Paste URL)
// - Google Translate (Real Live CORS Google Translate API + TTS + Swap + Save)
// - Google Maps (Real Live Interactive Embedded Google Map + Search + Zoom)
// - Google Drive, Gmail & Full 16-Service Google Workspace Hub (Honest 1-tap launch + Local Office/VFS pairing)

import { h, iconEl, appIconEl } from './utils.js?v=6.4';
import { translateLive, searchYouTubeLive } from './web-search.js?v=6.4';

const YT_HIST_KEY = 'novaos_yt_history_v1';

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
// 1. YOUTUBE DESKTOP PC APP (SINGLETON ZERO-RELOAD + 2-PANE PC LAYOUT)
// ============================================================================
export function openYouTube(os, opts = {}) {
  // Reuse existing YouTube window so minimizing / switching never reloads video!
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
    { id: 'history', label: 'Lịch sử xem', icon: 'clock', q: '' }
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

  let historyList = [];
  try {
    const raw = localStorage.getItem(YT_HIST_KEY);
    if (raw) historyList = JSON.parse(raw);
  } catch { historyList = []; }

  let activeNav = 'home';
  let curVideoId = '';
  let curVideoTitle = '';
  let curQuery = opts.query || '';
  let viewMode = 'browse'; // 'browse' | 'watch'
  let searchSeq = 0;
  let currentVideos = curated.slice();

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

  // Persistent Watch View & single iframe instance (NEVER destroyed when minimizing or changing sidebar!)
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
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => setViewMode('browse')
          }, iconEl('chevLeft', 14), 'Quay lại danh sách'),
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
    try { localStorage.setItem(YT_HIST_KEY, JSON.stringify(historyList)); } catch { /* ignore */ }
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
      statusEl.textContent = label
        ? `🎬 ${label} — ${list.length} video`
        : `🎬 Kết quả tìm kiếm cho "${q}" (${list.length} video)`;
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
    if (vid) {
      playVideo(vid, `Video YouTube (${vid})`);
      return;
    }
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
      curVideoId ? null : null,
      h('button', {
        type: 'button', class: 'btn btn-ghost btn-sm',
        onClick: () => {
          if (curVideoId) setViewMode(viewMode === 'watch' ? 'browse' : 'watch');
          else os.toast('Hãy chọn 1 video để xem!');
        }
      }, iconEl('play', 13), 'Đang phát'),
      h('a', { class: 'btn btn-ghost btn-sm', href: 'https://www.youtube.com/', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 13), 'Web ↗')
    )
  );

  renderSidebar();
  renderChips();
  renderGrid();

  const handleOpts = (nextOpts = {}) => {
    const vid = extractYoutubeId(nextOpts.videoId || nextOpts.url);
    if (nextOpts.query) {
      searchIn.value = nextOpts.query;
      doSearch(nextOpts.query, false);
    }
    if (vid) {
      playVideo(vid, nextOpts.title || `Video YouTube (${vid})`);
    }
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
    content: h('div', { class: 'yt-pc-app' }, header, h('div', { class: 'yt-pc-body' }, sidebarEl, mainCol))
  });
  win._ytControl = { handleOpts, playVideo, doSearch };
  return win;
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
    singleton: true,
    content: h('div', { class: 'app-gapp' }, toolbar, body)
  });
}

// ============================================================================
// 3. GOOGLE MAPS (100% REAL LIVE INTERACTIVE EMBEDDED GOOGLE MAP)
// ============================================================================
export function openGoogleMaps(os, opts = {}) {
  const existing = os.wm.findByApp('gmaps');
  if (existing && !opts.query) {
    if (existing.minimized) os.wm.restore(existing.pid);
    os.wm.focus(existing.pid);
    return existing;
  }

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
    singleton: true,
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
    singleton: true,
    content: h('div', { class: 'app-gapp' }, toolbar, h('div', { class: 'gs-scroll' }, hero, grid))
  });
}
