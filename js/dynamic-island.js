// Authentic iPhone 16/17 Pro × PixelPerch Dynamic Island Controller (Zero-Flicker Persistent DOM)
// Mounts persistent compact pill + detached bubble + expanded 5-tab card ONCE.
// 1-second ticks and slider drags ONLY patch live values in-place — NEVER wipe DOM or replay morph animation!

import { h, iconEl, formatBytes, formatTime, playTone } from './utils.js';
import { formatCountdown, solarToLunarVN, parseQuickEvent } from './smooth-core.js';
import { isBinaryFileName, guessMime } from './file-codecs.js';
import { openQuickLook } from './apps-essential.js';

export const ISLAND_SHELF_KEY = 'novaos_island_shelf_v1';

const TABS = [
  { id: 'music', label: 'Nhạc', icon: 'music' },
  { id: 'shelf', label: 'Khay tệp', icon: 'archive' },
  { id: 'hw', label: 'Phần cứng', icon: 'cpu' },
  { id: 'cal', label: 'Lịch', icon: 'calendar' },
  { id: 'ctrl', label: 'Điều khiển', icon: 'sliders' }
];

const fmtSec = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class DynamicIslandController {
  constructor(os) {
    this.os = os;
    this.root = document.getElementById('iphone-dynamic-island');
    this.expanded = false;
    this.activeTab = 'music';
    this.flash = null;
    this.flashTimer = null;
    this.shelf = this._loadShelf();
    this._mounted = false;
    this._refs = {};

    if (this.root) {
      this._mount();
      this._bindDnD();
      this.patchLive();
      setInterval(() => this.patchLive(), 1000);
    }
  }

  _loadShelf() {
    try {
      const raw = localStorage.getItem(ISLAND_SHELF_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr.slice(0, 20);
      }
    } catch { /* ignore */ }
    return [];
  }

  _saveShelf() {
    try { localStorage.setItem(ISLAND_SHELF_KEY, JSON.stringify(this.shelf)); } catch { /* ignore */ }
  }

  addFileToShelf(vfsPath) {
    const st = this.os.vfs.stat(vfsPath);
    if (!st || st.type !== 'file') return;
    this.shelf = [{ path: st.path, name: st.name, size: st.size, addedAt: Date.now() }, ...this.shelf.filter((x) => x.path !== st.path)].slice(0, 20);
    this._saveShelf();
    if (this.expanded && this.activeTab === 'shelf') this._renderTabBody();
    this.notify('archive', 'Đã thêm vào Khay Tệp', st.name, '#38bdf8');
  }

  removeFileFromShelf(vfsPath) {
    this.shelf = this.shelf.filter((x) => x.path !== vfsPath);
    this._saveShelf();
    if (this.expanded && this.activeTab === 'shelf') this._renderTabBody();
    this.patchLive();
  }

  async importHostFilesToShelf(fileList) {
    const files = Array.from(fileList || []);
    for (const file of files) {
      if (file.size > 50 * 1024 * 1024) {
        this.os.toast(`"${file.name}" vượt quá 50 MB`, 'error');
        continue;
      }
      const isBin = isBinaryFileName(file.name, file.type);
      const content = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = () => rej(new Error('Lỗi đọc tệp'));
        if (isBin) r.readAsDataURL(file); else r.readAsText(file);
      }).catch(() => null);
      if (content === null) continue;
      const dest = this.os.vfs.uniquePath('/Downloads', file.name);
      this.os.vfs.writeFile(dest, content, file.type || guessMime(file.name));
      this.addFileToShelf(dest);
    }
    this.openTab('shelf');
  }

  notify(icon, title, sub = '', accent = '#10b981', ms = 2800) {
    if (!this.root || this.os.getSettings().showDynamicIsland === false) return;
    this.flash = { icon, title, sub, accent, expiresAt: Date.now() + ms };
    if (this.flashTimer) clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => {
      this.flash = null;
      this.patchLive();
    }, ms);
    this.patchLive();
  }

  openTab(tabId) {
    const wasExpanded = this.expanded;
    this.activeTab = tabId;
    this.expanded = true;
    this._syncExpandedState(!wasExpanded);
    this._renderTabBody();
    this.patchLive();
  }

  toggleExpand(tab = null) {
    if (tab) { this.openTab(tab); return; }
    this.expanded = !this.expanded;
    playTone('click', (this.os.getSettings().volume ?? 65) / 100, this.os.getSettings().soundEnabled !== false);
    this._syncExpandedState(this.expanded);
    if (this.expanded) this._renderTabBody();
    this.patchLive();
  }

  collapse() {
    if (!this.expanded) return;
    this.expanded = false;
    this._syncExpandedState(false);
    this.patchLive();
  }

  // Keep backwards compatibility with callers invoking .render()
  render() {
    this.patchLive();
    if (this.expanded && (this.activeTab === 'shelf' || this.activeTab === 'hw')) {
      // Only refresh shelf/hw metadata without recreating active inputs/sliders
      this._patchExpandedLive();
    }
  }

  _mount() {
    if (this._mounted) return;
    this._mounted = true;
    this.root.innerHTML = '';

    // 1. Persistent Compact Pill + Detached Secondary Bubble
    const pillContent = h('span', { class: 'di-pill-inner' });
    const mainPill = h('button', {
      type: 'button',
      class: 'di-pill',
      title: 'Dynamic Island (Chạm để mở • Kéo thả tệp vào đây • Alt+Space)',
      onPointerdown: (e) => e.stopPropagation(),
      onClick: (e) => { e.stopPropagation(); this.toggleExpand(); }
    }, pillContent);

    const bubbleBtn = h('button', {
      type: 'button',
      class: 'di-bubble hidden',
      onPointerdown: (e) => e.stopPropagation(),
      onClick: (e) => {
        e.stopPropagation();
        this.openTab(bubbleBtn.dataset.tab || 'hw');
      }
    });

    const compactRow = h('div', { class: 'di-compact-row' }, mainPill, bubbleBtn);

    // 2. Persistent Expanded PixelPerch x iPhone Card (NEVER wiped on 1s tick!)
    const tabIndicator = h('span', { class: 'di-tab-indicator', 'aria-hidden': 'true' });
    const tabBtns = new Map();
    const tabBar = h('div', { class: 'di-tabbar', style: { '--di-tab-idx': '0' } },
      tabIndicator,
      ...TABS.map((t) => {
        const b = h('button', {
          type: 'button',
          class: `di-tab-btn ${t.id === this.activeTab ? 'active' : ''}`,
          onPointerdown: (e) => e.stopPropagation(),
          onClick: (e) => {
            e.stopPropagation();
            if (this.activeTab === t.id) return;
            this.activeTab = t.id;
            this._syncTabHeader();
            this._renderTabBody();
            this._patchExpandedLive();
          }
        }, iconEl(t.icon, 13), h('span', null, t.label));
        tabBtns.set(t.id, b);
        return b;
      })
    );

    const panelBody = h('div', { class: 'di-panel-body' });
    const expandedCard = h('div', {
      class: 'di-expanded-card hidden',
      onPointerdown: (e) => e.stopPropagation(),
      onClick: (e) => e.stopPropagation()
    },
      h('div', { class: 'di-exp-head' },
        h('span', { class: 'di-exp-brand' }, h('span', { class: 'di-lens sm' }), 'Dynamic Island • PixelPerch'),
        h('button', {
          type: 'button', class: 'di-mini-btn', title: 'Thu gọn (ESC)',
          onClick: (e) => { e.stopPropagation(); this.collapse(); }
        }, iconEl('x', 13))
      ),
      tabBar,
      panelBody
    );

    this.root.append(compactRow, expandedCard);
    this._refs = { compactRow, mainPill, pillContent, bubbleBtn, expandedCard, tabBar, tabBtns, panelBody, lastCompactKey: '' };
  }

  _syncExpandedState(justOpened) {
    const { compactRow, expandedCard } = this._refs;
    if (!compactRow || !expandedCard) return;
    this.root.classList.toggle('is-expanded', this.expanded);
    compactRow.classList.toggle('hidden', this.expanded);
    expandedCard.classList.toggle('hidden', !this.expanded);
    if (justOpened) {
      expandedCard.classList.remove('di-animate-in');
      void expandedCard.offsetWidth;
      expandedCard.classList.add('di-animate-in');
    }
    this._syncTabHeader();
  }

  _syncTabHeader() {
    const { tabBar, tabBtns } = this._refs;
    if (!tabBar) return;
    const idx = Math.max(0, TABS.findIndex((t) => t.id === this.activeTab));
    tabBar.style.setProperty('--di-tab-idx', String(idx));
    for (const [id, btn] of tabBtns.entries()) {
      btn.classList.toggle('active', id === this.activeTab);
    }
  }

  _bindDnD() {
    this.root.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.root.classList.add('di-drag-over');
    });
    this.root.addEventListener('dragleave', () => {
      this.root.classList.remove('di-drag-over');
    });
    this.root.addEventListener('drop', (e) => {
      e.preventDefault();
      this.root.classList.remove('di-drag-over');
      if (e.dataTransfer?.files?.length) {
        this.importHostFilesToShelf(e.dataTransfer.files);
      }
    });
  }

  // Updates compact pill & live numeric fields in-place (ZERO flicker!)
  patchLive() {
    if (!this.root || !this._mounted) return;
    const enabled = this.os.getSettings().showDynamicIsland !== false;
    this.root.classList.toggle('hidden', !enabled);
    if (!enabled) return;

    this._patchCompactPill();
    if (this.expanded) this._patchExpandedLive();
  }

  _patchCompactPill() {
    const sm = this.os.smooth;
    const { mainPill, pillContent, bubbleBtn } = this._refs;
    const isPlaying = Boolean(sm?.media?.playing);
    const hasTimer = Boolean(sm?.timer?.active);
    const hasShot = Boolean(sm?.lastShot && Date.now() < sm.lastShot.expiresAt);
    const hasFlash = Boolean(this.flash && Date.now() < this.flash.expiresAt);

    let mode = 'idle';
    let key = '';
    if (hasFlash) {
      mode = 'flash';
      key = `flash:${this.flash.title}:${this.flash.sub}`;
    } else if (hasTimer) {
      mode = 'timer';
      key = `timer:${sm.timer.isFocus}:${sm.timer.remainSec}`;
    } else if (isPlaying) {
      mode = 'music';
      const tr = sm.media.tracks[sm.media.idx] || sm.media.tracks[0];
      key = `music:${tr.id}`;
    } else {
      key = `idle:${formatTime(Date.now())}:${this.shelf.length}`;
    }

    mainPill.classList.toggle('is-active', mode === 'timer' || mode === 'music');
    mainPill.classList.toggle('is-flash', mode === 'flash');

    if (this._refs.lastCompactKey !== key) {
      this._refs.lastCompactKey = key;
      pillContent.innerHTML = '';
      if (mode === 'flash') {
        pillContent.append(
          h('span', { class: 'di-flash-dot', style: { color: this.flash.accent } }, iconEl(this.flash.icon || 'check', 14)),
          h('span', { class: 'di-flash-text' },
            h('strong', null, this.flash.title),
            this.flash.sub ? h('small', null, this.flash.sub) : null
          )
        );
      } else if (mode === 'timer') {
        pillContent.append(
          h('span', { class: 'di-act-badge di-orange' }, iconEl(sm.timer.isFocus ? 'target' : 'timer', 13)),
          h('span', { class: 'di-pill-label' }, sm.timer.isFocus ? 'Tập trung' : 'Hẹn giờ'),
          h('span', { class: 'di-lens', 'aria-hidden': 'true' }),
          h('strong', { class: 'mono di-timer-txt' }, formatCountdown(sm.timer.remainSec))
        );
      } else if (mode === 'music') {
        const tr = sm.media.tracks[sm.media.idx] || sm.media.tracks[0];
        pillContent.append(
          h('span', { class: 'di-album-dot', style: { background: tr.grad } }),
          h('span', { class: 'di-pill-label' }, tr.title.slice(0, 16)),
          h('span', { class: 'di-lens', 'aria-hidden': 'true' }),
          h('span', { class: 'sp-wave di-wave', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i'))
        );
      } else {
        pillContent.append(
          h('span', { class: 'di-save-dot', title: 'Đã tự động lưu vào IndexedDB' }),
          h('span', { class: 'di-idle-time mono' }, formatTime(Date.now())),
          h('span', { class: 'di-lens', 'aria-hidden': 'true' }),
          h('span', { class: 'di-idle-tag' }, this.shelf.length ? `${this.shelf.length} tệp` : 'Nova')
        );
      }
    }

    // Detached Secondary Circle Bubble (iPhone 16/17 Pro)
    let bubbleKey = 'none';
    if (hasShot) bubbleKey = `shot:${sm.lastShot.ts}`;
    else if (isPlaying && hasTimer) bubbleKey = 'music';
    else if (this.shelf.length > 0 && (isPlaying || hasTimer)) bubbleKey = `shelf:${this.shelf.length}`;

    if (this._refs.lastBubbleKey !== bubbleKey) {
      this._refs.lastBubbleKey = bubbleKey;
      bubbleBtn.innerHTML = '';
      if (bubbleKey === 'none') {
        bubbleBtn.classList.add('hidden');
      } else {
        bubbleBtn.classList.remove('hidden');
        if (hasShot) {
          bubbleBtn.dataset.tab = 'hw';
          bubbleBtn.title = 'Xem ảnh chụp màn hình vừa chụp';
          bubbleBtn.appendChild(h('img', { src: sm.lastShot.dataUrl, alt: 'Ảnh chụp', class: 'di-bubble-img' }));
        } else if (isPlaying && hasTimer) {
          bubbleBtn.dataset.tab = 'music';
          bubbleBtn.title = 'Mở trình phát nhạc';
          bubbleBtn.appendChild(h('span', { class: 'sp-wave di-wave', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')));
        } else {
          bubbleBtn.dataset.tab = 'shelf';
          bubbleBtn.title = `Khay tệp (${this.shelf.length} tệp)`;
          bubbleBtn.append(iconEl('archive', 14), h('span', { class: 'di-bubble-cnt' }, String(this.shelf.length)));
        }
      }
    }
  }

  // Only called when opening or switching tabs — NEVER on 1s timer!
  _renderTabBody() {
    const { panelBody } = this._refs;
    if (!panelBody) return;
    panelBody.innerHTML = '';
    this._tabNodes = {};

    const sm = this.os.smooth;
    const cfg = this.os.getSettings();

    if (this.activeTab === 'music') {
      const tr = sm?.media?.tracks?.[sm.media.idx] || { title: 'Northern Lights', artist: 'Lo-Fi', duration: 214, grad: 'linear-gradient(135deg,#6366f1,#ec4899)' };
      const art = h('div', { class: 'di-music-art', style: { background: tr.grad } }, iconEl('music', 20));
      const titleEl = h('strong', null, tr.title);
      const artistEl = h('small', null, tr.artist);
      const waveEl = h('span', { class: `sp-wave di-wave-lg ${sm?.media?.playing ? '' : 'paused'}` }, h('i'), h('i'), h('i'), h('i'));
      const curSpan = h('span', { class: 'mono' }, fmtSec(sm?.media?.elapsed || 0));
      const durSpan = h('span', { class: 'mono' }, fmtSec(tr.duration));
      const seekIn = h('input', {
        type: 'range', min: '0', max: String(tr.duration), value: String(sm?.media?.elapsed || 0), class: 'di-range',
        onInput: (e) => { sm?.seekTrack(Number(e.target.value)); curSpan.textContent = fmtSec(Number(e.target.value)); }
      });
      const playBtn = h('button', {
        type: 'button', class: 'di-circle-btn primary',
        onClick: () => { sm?.toggleMediaPlay(); this._patchExpandedLive(); this.patchLive(); }
      }, iconEl(sm?.media?.playing ? 'pause' : 'play', 17));
      const volIn = h('input', {
        type: 'range', min: '0', max: '100', value: String(cfg.volume ?? 65), class: 'di-range',
        onInput: (e) => this.os.updateSettings({ volume: Number(e.target.value) })
      });

      this._tabNodes = { art, titleEl, artistEl, waveEl, curSpan, durSpan, seekIn, playBtn };
      panelBody.append(
        h('div', { class: 'di-music-top' }, art, h('div', { class: 'di-music-meta' }, titleEl, artistEl), waveEl),
        h('div', { class: 'di-music-seek' }, curSpan, seekIn, durSpan),
        h('div', { class: 'di-music-ctrls' },
          h('button', { type: 'button', class: 'di-circle-btn', onClick: () => { sm?.prevTrack(); this._patchExpandedLive(); } }, iconEl('skipBack', 15)),
          playBtn,
          h('button', { type: 'button', class: 'di-circle-btn', onClick: () => { sm?.nextTrack(); this._patchExpandedLive(); } }, iconEl('skipFwd', 15)),
          h('div', { class: 'di-vol-mini' }, iconEl('volume', 13), volIn)
        )
      );
    } else if (this.activeTab === 'shelf') {
      const shelfUpload = h('input', {
        type: 'file', multiple: true, class: 'hidden',
        onChange: () => { if (shelfUpload.files?.length) this.importHostFilesToShelf(shelfUpload.files); shelfUpload.value = ''; }
      });

      const list = this.shelf.length
        ? h('div', { class: 'di-shelf-list' },
            ...this.shelf.map((item) => h('div', { class: 'di-shelf-item' },
              iconEl('file', 14),
              h('div', { class: 'di-shelf-meta' }, h('strong', null, item.name), h('small', null, formatBytes(item.size))),
              h('div', { class: 'di-shelf-acts' },
                h('button', { type: 'button', class: 'di-mini-btn', title: 'Xem nhanh (Quick Look)', onClick: () => { this.collapse(); openQuickLook(this.os, item.path); } }, iconEl('eye', 13)),
                h('button', { type: 'button', class: 'di-mini-btn', title: 'Mở tệp', onClick: () => { this.collapse(); this.os.openPath(item.path); } }, iconEl('external', 13)),
                h('button', { type: 'button', class: 'di-mini-btn danger', title: 'Bỏ khỏi khay', onClick: () => this.removeFileFromShelf(item.path) }, iconEl('x', 13))
              )
            ))
          )
        : h('div', { class: 'di-shelf-empty' }, 'Kéo thả tệp bất kỳ (PDF, PPTX, Code, Ảnh, EXE...) thẳng lên Dynamic Island hoặc bấm Thêm tệp bên dưới!');

      panelBody.append(
        list,
        h('div', { class: 'di-row-acts' },
          h('button', { type: 'button', class: 'di-pill-action primary', onClick: () => shelfUpload.click() }, iconEl('upload', 13), 'Thêm tệp từ máy'),
          h('button', { type: 'button', class: 'di-pill-action', onClick: () => { this.collapse(); this.os.openApp('filereader'); } }, iconEl('bookOpen', 13), 'Đọc Tệp Pro'),
          this.shelf.length ? h('button', { type: 'button', class: 'di-pill-action', onClick: () => { this.shelf = []; this._saveShelf(); this._renderTabBody(); this.patchLive(); } }, 'Dọn khay') : null,
          shelfUpload
        )
      );
    } else if (this.activeTab === 'hw') {
      const makeMeter = (lbl, col) => {
        const valEl = h('strong', { class: 'mono' }, '0%');
        const fillEl = h('div', { class: 'di-meter-fill', style: { width: '0%', background: col } });
        const box = h('div', { class: 'di-meter' },
          h('div', { class: 'di-meter-top' }, h('span', null, lbl), valEl),
          h('div', { class: 'di-meter-track' }, fillEl)
        );
        return { box, valEl, fillEl };
      };
      const mCpu = makeMeter('CPU', '#38bdf8');
      const mRam = makeMeter('RAM', '#a78bfa');
      const mGpu = makeMeter('GPU', '#f59e0b');
      const mSsd = makeMeter('Ổ đĩa (IDB)', '#10b981');
      const saveInfoEl = h('span', { class: 'di-save-info' });

      this._tabNodes = { mCpu, mRam, mGpu, mSsd, saveInfoEl };
      panelBody.append(
        h('div', { class: 'di-hw-grid' }, mCpu.box, mRam.box, mGpu.box, mSsd.box),
        sm?.lastShot ? h('div', { class: 'di-shot-row' },
          h('img', { src: sm.lastShot.dataUrl, alt: 'Screenshot', class: 'di-shot-thumb' }),
          h('div', null, h('strong', null, 'Ảnh chụp màn hình'), h('small', null, sm.lastShot.vfsPath || 'Sẵn sàng chỉnh sửa')),
          h('button', { type: 'button', class: 'di-pill-action', onClick: () => { this.collapse(); this.os.openApp('paint', { path: sm.lastShot.vfsPath }); } }, 'Sửa ảnh')
        ) : null,
        h('div', { class: 'di-save-bar' },
          saveInfoEl,
          h('button', {
            type: 'button', class: 'di-pill-action primary',
            onClick: async () => { await this.os.saveWorkspaceNow(true); this._patchExpandedLive(); }
          }, iconEl('save', 13), 'Lưu phiên ngay')
        )
      );
      this._patchExpandedLive();
    } else if (this.activeTab === 'cal') {
      const now = new Date();
      const lunar = solarToLunarVN(now.getDate(), now.getMonth() + 1, now.getFullYear());
      const dateStr = now.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
      const clockBadge = h('span', { class: 'di-time-big mono' }, formatTime(Date.now()));
      const quickIn = h('input', { type: 'text', class: 'di-input', placeholder: 'Thêm lịch nhanh (vd: Họp 15:00 ngày mai)...' });
      const stopBtn = h('button', {
        type: 'button', class: `di-pill-action danger ${sm?.timer?.active ? '' : 'hidden'}`,
        onClick: () => { sm?.stopTimer(); this._patchExpandedLive(); this.patchLive(); }
      }, 'Dừng');

      this._tabNodes = { clockBadge, stopBtn };
      panelBody.append(
        h('div', { class: 'di-cal-head' },
          h('div', null, h('strong', null, dateStr), h('small', null, `Âm lịch: ${lunar.label}`)),
          clockBadge
        ),
        h('form', {
          class: 'di-cal-form',
          onSubmit: (e) => {
            e.preventDefault();
            const v = quickIn.value.trim();
            if (!v) return;
            const parsed = parseQuickEvent(v, new Date());
            const list = sm?._loadCalendarEvents?.() || [];
            list.push({ id: `di-${Date.now()}`, ...parsed, category: 'work' });
            sm?._saveCalendarEvents?.(list);
            quickIn.value = '';
            this.os.toast(`Đã thêm lịch: ${parsed.title} (${parsed.time} ${parsed.date})`);
          }
        }, quickIn, h('button', { type: 'submit', class: 'di-pill-action primary' }, '+ Thêm')),
        h('div', { class: 'di-row-acts' },
          h('button', { type: 'button', class: 'di-pill-action', onClick: () => { sm?.startTimer(5 * 60, false); this._patchExpandedLive(); this.patchLive(); } }, 'Hẹn 5p'),
          h('button', { type: 'button', class: 'di-pill-action', onClick: () => { sm?.startTimer(15 * 60, false); this._patchExpandedLive(); this.patchLive(); } }, 'Hẹn 15p'),
          h('button', { type: 'button', class: 'di-pill-action primary', onClick: () => { sm?.startTimer(25 * 60, true); this._patchExpandedLive(); this.patchLive(); } }, 'Tập trung 25p'),
          stopBtn
        )
      );
      this._patchExpandedLive();
    } else if (this.activeTab === 'ctrl') {
      const brightVal = h('span', { class: 'mono' }, `${cfg.brightness ?? 100}%`);
      const volVal = h('span', { class: 'mono' }, `${cfg.volume ?? 65}%`);
      const btnNight = h('button', {
        type: 'button', class: `di-pill-action ${cfg.nightLight ? 'primary' : ''}`,
        onClick: () => {
          const next = !this.os.getSettings().nightLight;
          this.os.updateSettings({ nightLight: next });
          btnNight.classList.toggle('primary', next);
        }
      }, iconEl('moon', 13), 'Đêm');
      const btnQuiet = h('button', {
        type: 'button', class: `di-pill-action ${cfg.quietMode ? 'primary' : ''}`,
        onClick: () => {
          const next = !this.os.getSettings().quietMode;
          this.os.updateSettings({ quietMode: next });
          btnQuiet.classList.toggle('primary', next);
        }
      }, iconEl('bellOff', 13), 'Im lặng');

      panelBody.append(
        h('div', { class: 'di-ctrl-sliders' },
          h('label', { class: 'di-slider-row' },
            iconEl('sun', 14),
            h('input', {
              type: 'range', min: '40', max: '100', value: String(cfg.brightness ?? 100), class: 'di-range',
              onInput: (e) => { const v = Number(e.target.value); brightVal.textContent = `${v}%`; this.os.updateSettings({ brightness: v }); }
            }),
            brightVal
          ),
          h('label', { class: 'di-slider-row' },
            iconEl('volume', 14),
            h('input', {
              type: 'range', min: '0', max: '100', value: String(cfg.volume ?? 65), class: 'di-range',
              onInput: (e) => { const v = Number(e.target.value); volVal.textContent = `${v}%`; this.os.updateSettings({ volume: v }); }
            }),
            volVal
          )
        ),
        h('div', { class: 'di-ctrl-toggles' },
          btnNight,
          btnQuiet,
          h('button', {
            type: 'button', class: 'di-pill-action',
            onClick: () => { this.collapse(); sm?.captureDesktopScreenshot?.(); }
          }, iconEl('screenshot', 13), 'Chụp ảnh'),
          h('button', {
            type: 'button', class: 'di-pill-action',
            onClick: () => { this.collapse(); this.os.openSpotlight(); }
          }, iconEl('search', 13), 'Tìm kiếm')
        ),
        h('div', { class: 'di-quick-apps' },
          h('button', { type: 'button', class: 'di-app-chip', onClick: () => { this.collapse(); this.os.openApp('antigravity'); } }, iconEl('sparkles', 13), 'Antigravity'),
          h('button', { type: 'button', class: 'di-app-chip', onClick: () => { this.collapse(); this.os.openApp('filereader'); } }, iconEl('bookOpen', 13), 'Đọc Tệp'),
          h('button', { type: 'button', class: 'di-app-chip', onClick: () => { this.collapse(); this.os.openApp('keynote'); } }, iconEl('slide', 13), 'PPTX'),
          h('button', { type: 'button', class: 'di-app-chip', onClick: () => { this.collapse(); this.os.openApp('editor'); } }, iconEl('fileCode', 13), 'Code Pro'),
          h('button', { type: 'button', class: 'di-app-chip', onClick: () => { this.collapse(); this.os.openApp('exerunner'); } }, iconEl('package', 13), 'Cài EXE')
        )
      );
    }
  }

  // Patches live numbers inside the currently open expanded tab without recreating any DOM!
  _patchExpandedLive() {
    const sm = this.os.smooth;
    const n = this._tabNodes || {};

    if (this.activeTab === 'music' && n.titleEl) {
      const tr = sm?.media?.tracks?.[sm.media.idx] || sm?.media?.tracks?.[0];
      if (tr) {
        n.art.style.background = tr.grad;
        n.titleEl.textContent = tr.title;
        n.artistEl.textContent = tr.artist;
        n.waveEl.classList.toggle('paused', !sm.media.playing);
        n.curSpan.textContent = fmtSec(sm.media.elapsed || 0);
        n.durSpan.textContent = fmtSec(tr.duration);
        n.seekIn.max = String(tr.duration);
        if (document.activeElement !== n.seekIn) n.seekIn.value = String(sm.media.elapsed || 0);
        n.playBtn.innerHTML = '';
        n.playBtn.appendChild(iconEl(sm.media.playing ? 'pause' : 'play', 17));
      }
    } else if (this.activeTab === 'hw' && n.mCpu) {
      const tel = sm?.telemetry || { cpu: 14, ramPct: 38, gpu: 18, gpuTemp: 41 };
      const st = this.os.vfs.getUsageStats();
      const diskPct = Math.min(100, Math.max(1, Math.round((st.totalBytes / st.quotaBytes) * 100)));
      n.mCpu.valEl.textContent = `${tel.cpu}%`; n.mCpu.fillEl.style.width = `${tel.cpu}%`;
      n.mRam.valEl.textContent = `${tel.ramPct}%`; n.mRam.fillEl.style.width = `${tel.ramPct}%`;
      n.mGpu.valEl.textContent = `${tel.gpu}% • ${tel.gpuTemp}°C`; n.mGpu.fillEl.style.width = `${tel.gpu}%`;
      n.mSsd.valEl.textContent = formatBytes(st.totalBytes); n.mSsd.fillEl.style.width = `${diskPct}%`;
      n.saveInfoEl.textContent = `✓ Tự lưu ${formatTime(st.lastSavedAt || Date.now())} • ${st.files} tệp • ${this.os.wm.getAll().length} cửa sổ`;
    } else if (this.activeTab === 'cal' && n.clockBadge) {
      if (sm?.timer?.active) {
        n.clockBadge.className = 'di-timer-chip mono';
        n.clockBadge.textContent = formatCountdown(sm.timer.remainSec);
        n.stopBtn?.classList.remove('hidden');
      } else {
        n.clockBadge.className = 'di-time-big mono';
        n.clockBadge.textContent = formatTime(Date.now());
        n.stopBtn?.classList.add('hidden');
      }
    }
  }
}
