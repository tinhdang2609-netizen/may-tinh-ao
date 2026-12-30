// Authentic iPhone 16/17 Pro × PixelPerch Dynamic Island Controller
// Pitch-black OLED pill with TrueDepth lens, elastic spring morphing, Dual Detached Bubble,
// 5 smooth modular tabs (Nhạc, Khay Tệp kéo-thả, Phần cứng & Lưu phiên, Lịch & Hẹn giờ, Điều khiển),
// live toast/activity flashes, screenshot preview, and persistent File Shelf.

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

export class DynamicIslandController {
  constructor(os) {
    this.os = os;
    this.root = document.getElementById('iphone-dynamic-island');
    this.expanded = false;
    this.activeTab = 'music';
    this.flash = null; // { icon, title, sub, accent, expiresAt }
    this.flashTimer = null;
    this.shelf = this._loadShelf();

    if (this.root) {
      this._bindDnD();
      this.render();
      setInterval(() => this._tick(), 1000);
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
    this.notify('archive', 'Đã thêm vào Khay Tệp', st.name, '#38bdf8');
    this.render();
  }

  removeFileFromShelf(vfsPath) {
    this.shelf = this.shelf.filter((x) => x.path !== vfsPath);
    this._saveShelf();
    this.render();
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
    this.activeTab = 'shelf';
    this.expanded = true;
    this.render();
  }

  notify(icon, title, sub = '', accent = '#10b981', ms = 2900) {
    if (!this.root || this.os.getSettings().showDynamicIsland === false) return;
    this.flash = { icon, title, sub, accent, expiresAt: Date.now() + ms };
    if (this.flashTimer) clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => {
      this.flash = null;
      this.render();
    }, ms);
    this.render();
  }

  toggleExpand(tab = null) {
    if (tab) {
      this.activeTab = tab;
      this.expanded = true;
    } else {
      this.expanded = !this.expanded;
    }
    playTone('click', (this.os.getSettings().volume ?? 65) / 100, this.os.getSettings().soundEnabled !== false);
    this.render();
  }

  collapse() {
    if (!this.expanded) return;
    this.expanded = false;
    this.render();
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

  _tick() {
    if (!this.root) return;
    // Refresh live clock, timer, music progress, or hardware tab smoothly without clobbering focused inputs
    if (this.expanded && document.activeElement && this.root.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') {
      return;
    }
    const sm = this.os.smooth;
    if (this.expanded || sm?.media?.playing || sm?.timer?.active || this.flash) {
      this.render();
    } else {
      const clk = this.root.querySelector('.di-idle-time');
      if (clk) clk.textContent = formatTime(Date.now());
    }
  }

  _buildCompactPill() {
    const sm = this.os.smooth;
    const isPlaying = Boolean(sm?.media?.playing);
    const hasTimer = Boolean(sm?.timer?.active);
    const hasShot = Boolean(sm?.lastShot && Date.now() < sm.lastShot.expiresAt);
    const hasFlash = Boolean(this.flash && Date.now() < this.flash.expiresAt);

    // Primary pill body
    let pillClass = 'di-pill';
    let primaryChildren;

    if (hasFlash) {
      pillClass += ' is-flash';
      primaryChildren = [
        h('span', { class: 'di-flash-dot', style: { color: this.flash.accent } }, iconEl(this.flash.icon || 'check', 14)),
        h('div', { class: 'di-flash-text' },
          h('strong', null, this.flash.title),
          this.flash.sub ? h('small', null, this.flash.sub) : null
        )
      ];
    } else if (hasTimer) {
      pillClass += ' is-active';
      primaryChildren = [
        h('span', { class: 'di-act-badge di-orange' }, iconEl(sm.timer.isFocus ? 'target' : 'timer', 13)),
        h('span', { class: 'di-pill-label' }, sm.timer.isFocus ? 'Tập trung' : 'Hẹn giờ'),
        h('span', { class: 'di-lens', 'aria-hidden': 'true' }),
        h('strong', { class: 'mono di-timer-txt' }, formatCountdown(sm.timer.remainSec))
      ];
    } else if (isPlaying) {
      pillClass += ' is-active';
      const tr = sm.media.tracks[sm.media.idx] || sm.media.tracks[0];
      primaryChildren = [
        h('span', { class: 'di-album-dot', style: { background: tr.grad } }),
        h('span', { class: 'di-pill-label' }, tr.title.slice(0, 16)),
        h('span', { class: 'di-lens', 'aria-hidden': 'true' }),
        h('span', { class: 'sp-wave di-wave', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i'))
      ];
    } else {
      primaryChildren = [
        h('span', { class: 'di-save-dot', title: 'Đã tự động lưu vào IndexedDB' }),
        h('span', { class: 'di-idle-time mono' }, formatTime(Date.now())),
        h('span', { class: 'di-lens', 'aria-hidden': 'true' }),
        h('span', { class: 'di-idle-tag' }, this.shelf.length ? `${this.shelf.length} tệp` : 'Nova')
      ];
    }

    const mainPill = h('button', {
      type: 'button',
      class: pillClass,
      title: 'Dynamic Island (Chạm để mở • Kéo thả tệp vào đây • Alt+Space)',
      onClick: (e) => { e.stopPropagation(); this.toggleExpand(); }
    }, ...primaryChildren);

    // Secondary Detached Circle Bubble (authentic iPhone 16/17 Pro split-activity look!)
    let bubble = null;
    if (hasShot) {
      bubble = h('button', {
        type: 'button', class: 'di-bubble', title: 'Xem ảnh chụp màn hình vừa chụp',
        onClick: (e) => { e.stopPropagation(); this.toggleExpand('hw'); }
      }, h('img', { src: sm.lastShot.dataUrl, alt: 'Ảnh chụp', class: 'di-bubble-img' }));
    } else if (isPlaying && hasTimer) {
      const tr = sm.media.tracks[sm.media.idx] || sm.media.tracks[0];
      bubble = h('button', {
        type: 'button', class: 'di-bubble', title: `Đang phát: ${tr.title}`,
        onClick: (e) => { e.stopPropagation(); this.toggleExpand('music'); }
      }, h('span', { class: 'sp-wave di-wave', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')));
    } else if (this.shelf.length > 0 && (isPlaying || hasTimer)) {
      bubble = h('button', {
        type: 'button', class: 'di-bubble di-bubble-shelf', title: `Khay tệp (${this.shelf.length} tệp)`,
        onClick: (e) => { e.stopPropagation(); this.toggleExpand('shelf'); }
      }, iconEl('archive', 14), h('span', { class: 'di-bubble-cnt' }, String(this.shelf.length)));
    }

    return h('div', { class: 'di-compact-row' }, mainPill, bubble);
  }

  _buildExpandedCard() {
    const sm = this.os.smooth;
    const cfg = this.os.getSettings();
    const tabIdx = Math.max(0, TABS.findIndex((t) => t.id === this.activeTab));

    const tabNav = h('div', { class: 'di-tabbar', style: { '--di-tab-idx': String(tabIdx) } },
      h('span', { class: 'di-tab-indicator', 'aria-hidden': 'true' }),
      ...TABS.map((t) => h('button', {
        type: 'button',
        class: `di-tab-btn ${this.activeTab === t.id ? 'active' : ''}`,
        onClick: (e) => { e.stopPropagation(); this.activeTab = t.id; this.render(); }
      }, iconEl(t.icon, 13), h('span', null, t.label)))
    );

    const content = h('div', { class: 'di-panel-body' });

    if (this.activeTab === 'music') {
      const tr = sm?.media?.tracks?.[sm.media.idx] || { title: 'Northern Lights', artist: 'Lo-Fi', duration: 214, grad: 'linear-gradient(135deg,#6366f1,#ec4899)' };
      const elapsed = sm?.media?.elapsed || 0;
      const pct = Math.min(100, Math.round((elapsed / Math.max(1, tr.duration)) * 100));
      const fmtSec = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

      content.append(
        h('div', { class: 'di-music-top' },
          h('div', { class: 'di-music-art', style: { background: tr.grad } }, iconEl('music', 20)),
          h('div', { class: 'di-music-meta' },
            h('strong', null, tr.title),
            h('small', null, tr.artist)
          ),
          h('span', { class: `sp-wave di-wave-lg ${sm?.media?.playing ? '' : 'paused'}` }, h('i'), h('i'), h('i'), h('i'))
        ),
        h('div', { class: 'di-music-seek' },
          h('span', { class: 'mono' }, fmtSec(elapsed)),
          h('input', {
            type: 'range', min: '0', max: String(tr.duration), value: String(elapsed), class: 'di-range',
            onInput: (e) => sm?.seekTrack(Number(e.target.value))
          }),
          h('span', { class: 'mono' }, fmtSec(tr.duration))
        ),
        h('div', { class: 'di-music-ctrls' },
          h('button', { type: 'button', class: 'di-circle-btn', onClick: () => { sm?.prevTrack(); this.render(); } }, iconEl('skipBack', 15)),
          h('button', { type: 'button', class: 'di-circle-btn primary', onClick: () => { sm?.toggleMediaPlay(); this.render(); } }, iconEl(sm?.media?.playing ? 'pause' : 'play', 17)),
          h('button', { type: 'button', class: 'di-circle-btn', onClick: () => { sm?.nextTrack(); this.render(); } }, iconEl('skipFwd', 15)),
          h('div', { class: 'di-vol-mini' },
            iconEl('volume', 13),
            h('input', {
              type: 'range', min: '0', max: '100', value: String(cfg.volume ?? 65), class: 'di-range',
              onInput: (e) => { this.os.updateSettings({ volume: Number(e.target.value) }); }
            })
          )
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
        : h('div', { class: 'di-shelf-empty' }, 'Kéo thả tệp bất kỳ (PDF, PPTX, Code, Ảnh, EXE...) thẳng lên Dynamic Island hoặc bấm nút Thêm tệp bên dưới!');

      content.append(
        list,
        h('div', { class: 'di-row-acts' },
          h('button', { type: 'button', class: 'di-pill-action primary', onClick: () => shelfUpload.click() }, iconEl('upload', 13), 'Thêm tệp từ máy'),
          h('button', { type: 'button', class: 'di-pill-action', onClick: () => { this.collapse(); this.os.openApp('filereader'); } }, iconEl('bookOpen', 13), 'Đọc Tệp Pro'),
          this.shelf.length ? h('button', { type: 'button', class: 'di-pill-action', onClick: () => { this.shelf = []; this._saveShelf(); this.render(); } }, 'Dọn khay') : null,
          shelfUpload
        )
      );
    } else if (this.activeTab === 'hw') {
      const tel = sm?.telemetry || { cpu: 14, ramPct: 38, gpu: 18, gpuTemp: 41 };
      const vfsStat = this.os.vfs.getUsageStats();
      const diskPct = Math.min(100, Math.max(1, Math.round((vfsStat.totalBytes / vfsStat.quotaBytes) * 100)));
      const savedStr = formatTime(vfsStat.lastSavedAt || Date.now());

      const meter = (lbl, val, pct, col) => h('div', { class: 'di-meter' },
        h('div', { class: 'di-meter-top' }, h('span', null, lbl), h('strong', { class: 'mono' }, val)),
        h('div', { class: 'di-meter-track' }, h('div', { class: 'di-meter-fill', style: { width: `${pct}%`, background: col } }))
      );

      content.append(
        h('div', { class: 'di-hw-grid' },
          meter('CPU', `${tel.cpu}%`, tel.cpu, '#38bdf8'),
          meter('RAM', `${tel.ramPct}%`, tel.ramPct, '#a78bfa'),
          meter('GPU', `${tel.gpu}% • ${tel.gpuTemp}°C`, tel.gpu, '#f59e0b'),
          meter('Ổ đĩa (IDB)', `${formatBytes(vfsStat.totalBytes)}`, diskPct, '#10b981')
        ),
        sm?.lastShot ? h('div', { class: 'di-shot-row' },
          h('img', { src: sm.lastShot.dataUrl, alt: 'Screenshot', class: 'di-shot-thumb' }),
          h('div', null, h('strong', null, 'Ảnh chụp màn hình'), h('small', null, sm.lastShot.vfsPath || 'Sẵn sàng chỉnh sửa')),
          h('button', { type: 'button', class: 'di-pill-action', onClick: () => { this.collapse(); this.os.openApp('paint', { path: sm.lastShot.vfsPath }); } }, 'Sửa ảnh')
        ) : null,
        h('div', { class: 'di-save-bar' },
          h('span', { class: 'di-save-info' }, iconEl('check', 13), `Đã tự lưu ${savedStr} • ${vfsStat.files} tệp • ${this.os.wm.getAll().length} cửa sổ`),
          h('button', {
            type: 'button', class: 'di-pill-action primary',
            onClick: async () => {
              await this.os.saveWorkspaceNow(true);
              this.render();
            }
          }, iconEl('save', 13), 'Lưu phiên ngay')
        )
      );
    } else if (this.activeTab === 'cal') {
      const now = new Date();
      const lunar = solarToLunarVN(now.getDate(), now.getMonth() + 1, now.getFullYear());
      const dateStr = now.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
      const quickIn = h('input', { type: 'text', class: 'di-input', placeholder: 'Thêm lịch nhanh (vd: Họp 15:00 ngày mai)...' });

      content.append(
        h('div', { class: 'di-cal-head' },
          h('div', null, h('strong', null, dateStr), h('small', null, `Âm lịch: ${lunar.label}`)),
          sm?.timer?.active
            ? h('span', { class: 'di-timer-chip mono' }, formatCountdown(sm.timer.remainSec))
            : h('span', { class: 'di-time-big mono' }, formatTime(Date.now()))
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
            this.notify('calendar', 'Đã thêm vào Lịch', `${parsed.title} (${parsed.time} ${parsed.date})`, '#38bdf8');
          }
        }, quickIn, h('button', { type: 'submit', class: 'di-pill-action primary' }, '+ Thêm')),
        h('div', { class: 'di-row-acts' },
          h('button', { type: 'button', class: 'di-pill-action', onClick: () => { sm?.startTimer(5 * 60, false); this.render(); } }, 'Hẹn 5p'),
          h('button', { type: 'button', class: 'di-pill-action', onClick: () => { sm?.startTimer(15 * 60, false); this.render(); } }, 'Hẹn 15p'),
          h('button', { type: 'button', class: 'di-pill-action primary', onClick: () => { sm?.startTimer(25 * 60, true); this.render(); } }, 'Tập trung 25p'),
          sm?.timer?.active ? h('button', { type: 'button', class: 'di-pill-action danger', onClick: () => { sm?.stopTimer(); this.render(); } }, 'Dừng') : null
        )
      );
    } else if (this.activeTab === 'ctrl') {
      content.append(
        h('div', { class: 'di-ctrl-sliders' },
          h('label', { class: 'di-slider-row' },
            iconEl('sun', 14),
            h('input', {
              type: 'range', min: '40', max: '100', value: String(cfg.brightness ?? 100), class: 'di-range',
              onInput: (e) => this.os.updateSettings({ brightness: Number(e.target.value) })
            }),
            h('span', { class: 'mono' }, `${cfg.brightness ?? 100}%`)
          ),
          h('label', { class: 'di-slider-row' },
            iconEl('volume', 14),
            h('input', {
              type: 'range', min: '0', max: '100', value: String(cfg.volume ?? 65), class: 'di-range',
              onInput: (e) => this.os.updateSettings({ volume: Number(e.target.value) })
            }),
            h('span', { class: 'mono' }, `${cfg.volume ?? 65}%`)
          )
        ),
        h('div', { class: 'di-ctrl-toggles' },
          h('button', {
            type: 'button', class: `di-pill-action ${cfg.nightLight ? 'primary' : ''}`,
            onClick: () => { this.os.updateSettings({ nightLight: !cfg.nightLight }); this.render(); }
          }, iconEl('moon', 13), 'Đêm'),
          h('button', {
            type: 'button', class: `di-pill-action ${cfg.quietMode ? 'primary' : ''}`,
            onClick: () => { this.os.updateSettings({ quietMode: !cfg.quietMode }); this.render(); }
          }, iconEl('bellOff', 13), 'Im lặng'),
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

    return h('div', {
      class: 'di-expanded-card',
      onClick: (e) => e.stopPropagation()
    },
      h('div', { class: 'di-exp-head' },
        h('span', { class: 'di-exp-brand' }, h('span', { class: 'di-lens sm' }), 'Dynamic Island'),
        h('button', { type: 'button', class: 'di-mini-btn', title: 'Thu gọn (ESC)', onClick: () => this.collapse() }, iconEl('x', 13))
      ),
      tabNav,
      content
    );
  }

  render() {
    if (!this.root) return;
    const enabled = this.os.getSettings().showDynamicIsland !== false;
    this.root.classList.toggle('hidden', !enabled);
    if (!enabled) return;
    this.root.classList.toggle('is-expanded', this.expanded);
    this.root.innerHTML = '';
    this.root.appendChild(this.expanded ? this._buildExpandedCard() : this._buildCompactPill());
  }
}
