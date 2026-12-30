// Virtual Shell / Command Engine for NovaOS Terminal (supports quotes, pipes, and > / >> redirection)

import { normalizePath } from './vfs.js';
import { evalMath, formatBytes, formatDateTime, runSandboxedJS } from './utils.js';

export function tokenizeCommand(input) {
  const tokens = [];
  let cur = '';
  let quote = null;
  const s = String(input || '').trim();

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quote) {
      if (ch === '\\' && quote === '"' && i + 1 < s.length) {
        cur += s[++i];
      } else if (ch === quote) {
        quote = null;
      } else {
        cur += ch;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (cur) { tokens.push(cur); cur = ''; }
    } else if (ch === '|' || ch === '>') {
      if (cur) { tokens.push(cur); cur = ''; }
      if (ch === '>' && s[i + 1] === '>') {
        tokens.push('>>');
        i++;
      } else {
        tokens.push(ch);
      }
    } else {
      cur += ch;
    }
  }
  if (quote) throw new Error(`Thiếu dấu ngoặc đóng ${quote}`);
  if (cur) tokens.push(cur);
  return tokens;
}

export class ShellSession {
  constructor({ vfs, wm, os, onClose }) {
    this.vfs = vfs;
    this.wm = wm;
    this.os = os;
    this.onClose = onClose;
    this.cwd = '/Desktop';
    this.history = [];
  }

  getPrompt() {
    const user = (this.os?.getSettings?.().username || 'user').toLowerCase().replace(/\s+/g, '') || 'user';
    const host = this.os?.getSettings?.().hostname || 'novaos-pc';
    return `${user}@${host}:${this.cwd}$`;
  }

  complete(partial) {
    const parts = String(partial || '').split(/\s+/);
    const cmds = [
      'help', 'ls', 'cd', 'pwd', 'cat', 'echo', 'mkdir', 'touch', 'rm', 'cp', 'mv',
      'find', 'grep', 'head', 'tail', 'wc', 'tree', 'whoami', 'hostname', 'uname',
      'date', 'uptime', 'df', 'neofetch', 'ps', 'kill', 'open', 'edit', 'calc', 'js',
      'history', 'clear', 'exit'
    ];
    if (parts.length <= 1) {
      const m = cmds.filter((c) => c.startsWith(parts[0] || ''));
      return m.length === 1 ? m[0] + ' ' : m;
    }
    const last = parts[parts.length - 1];
    const slash = last.lastIndexOf('/');
    const dirRaw = slash >= 0 ? (last.slice(0, slash) || '/') : '.';
    const prefix = slash >= 0 ? last.slice(slash + 1) : last;
    try {
      const dirAbs = normalizePath(dirRaw, this.cwd);
      const entries = this.vfs.ls(dirAbs).filter((e) => e.name.toLowerCase().startsWith(prefix.toLowerCase()));
      if (entries.length === 1) {
        const suffix = entries[0].type === 'dir' ? '/' : '';
        const replaced = (slash >= 0 ? last.slice(0, slash + 1) : '') + entries[0].name + suffix;
        parts[parts.length - 1] = replaced;
        return parts.join(' ');
      }
      return entries.map((e) => e.name + (e.type === 'dir' ? '/' : ''));
    } catch {
      return [];
    }
  }

  async execute(rawLine) {
    const line = String(rawLine || '').trim();
    if (!line) return { output: '', clear: false };
    this.history.push(line);

    let tokens;
    try {
      tokens = tokenizeCommand(line);
    } catch (err) {
      return { error: err.message };
    }

    // Parse optional output redirection at the end (> or >>)
    let redirectMode = null;
    let redirectTarget = null;
    const redirIdx = tokens.findIndex((t) => t === '>' || t === '>>');
    if (redirIdx !== -1) {
      redirectMode = tokens[redirIdx];
      redirectTarget = tokens[redirIdx + 1];
      if (!redirectTarget) return { error: 'Thiếu đường dẫn tệp sau toán tử chuyển hướng' };
      tokens = tokens.slice(0, redirIdx);
    }

    // Split by pipe |
    const segments = [];
    let current = [];
    for (const tok of tokens) {
      if (tok === '|') {
        if (current.length) segments.push(current);
        current = [];
      } else {
        current.push(tok);
      }
    }
    if (current.length) segments.push(current);
    if (!segments.length) return { output: '' };

    let stdin = '';
    for (const seg of segments) {
      const res = await this._runSingle(seg[0], seg.slice(1), stdin);
      if (res.clear) return { output: '', clear: true };
      if (res.error) return { error: res.error };
      stdin = res.output ?? '';
    }

    if (redirectMode && redirectTarget) {
      try {
        const abs = normalizePath(redirectTarget, this.cwd);
        const existing = redirectMode === '>>' && this.vfs.exists(abs) ? this.vfs.readFile(abs) : '';
        const prefix = existing && !existing.endsWith('\n') ? '\n' : '';
        this.vfs.writeFile(abs, existing + prefix + stdin + '\n');
        return { output: '' };
      } catch (err) {
        return { error: err.message };
      }
    }

    return { output: stdin };
  }

  async _runSingle(cmd, args, stdin) {
    const resolve = (p) => normalizePath(p || '.', this.cwd);

    try {
      switch (cmd) {
        case 'help':
          return {
            output: [
              'Các lệnh hỗ trợ trên NovaOS Shell:',
              '  Tệp & Thư mục : ls [-l], cd, pwd, cat, echo, mkdir [-p], touch, rm [-r], cp, mv, find, tree',
              '  Xử lý văn bản : grep <từ> [tệp], head [tệp], tail [tệp], wc [tệp]  (hỗ trợ | và > / >>)',
              '  Hệ thống      : ps, kill <pid>, df, neofetch, whoami, hostname, uname, date, uptime',
              '  Tiện ích      : open <tệp>, edit <tệp>, calc <biểu_thức>, js <mã_js>, history, clear, exit'
            ].join('\n')
          };

        case 'clear':
          return { clear: true, output: '' };

        case 'exit':
          if (typeof this.onClose === 'function') this.onClose();
          return { output: 'Đã đóng phiên Terminal.' };

        case 'pwd':
          return { output: this.cwd };

        case 'echo':
          return { output: args.join(' ') };

        case 'whoami':
          return { output: this.os?.getSettings?.().username || 'Người dùng' };

        case 'hostname':
          return { output: this.os?.getSettings?.().hostname || 'novaos-pc' };

        case 'uname':
          return { output: 'NovaOS 2.0 WebKernel (x86_64-browser) HTML5/VFS' };

        case 'date':
          return { output: new Date().toLocaleString('vi-VN', { weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) };

        case 'uptime': {
          const secs = Math.floor((Date.now() - (this.os?.bootTime || Date.now())) / 1000);
          const mins = Math.floor(secs / 60);
          const hrs = Math.floor(mins / 60);
          return { output: `Hệ thống đã chạy: ${hrs} giờ ${mins % 60} phút ${secs % 60} giây` };
        }

        case 'history':
          return { output: this.history.map((h, i) => `${String(i + 1).padStart(3, ' ')}  ${h}`).join('\n') };

        case 'cd': {
          const target = args[0] ? resolve(args[0]) : '/Desktop';
          const st = this.vfs.stat(target);
          if (!st) return { error: `cd: Không tìm thấy đường dẫn: ${target}` };
          if (st.type !== 'dir') return { error: `cd: Không phải thư mục: ${target}` };
          this.cwd = target;
          return { output: '' };
        }

        case 'ls': {
          const longFmt = args.includes('-l') || args.includes('-la') || args.includes('-al');
          const pathArg = args.find((a) => !a.startsWith('-'));
          const target = resolve(pathArg || '.');
          const items = this.vfs.ls(target);
          if (!items.length) return { output: '(thư mục trống)' };
          if (longFmt) {
            return {
              output: items.map((it) => {
                const kind = it.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--';
                const size = (it.type === 'dir' ? `${it.size} mục` : formatBytes(it.size)).padStart(9, ' ');
                const dt = formatDateTime(it.modifiedAt);
                return `${kind}  ${size}  ${dt}  ${it.name}${it.type === 'dir' ? '/' : ''}`;
              }).join('\n')
            };
          }
          return { output: items.map((it) => it.type === 'dir' ? `${it.name}/` : it.name).join('   ') };
        }

        case 'cat': {
          if (!args.length && stdin) return { output: stdin };
          if (!args.length) return { error: 'cat: Thiếu tên tệp' };
          const parts = args.map((p) => this.vfs.readFile(resolve(p)));
          return { output: parts.join('\n') };
        }

        case 'mkdir': {
          const rec = args.includes('-p');
          const targets = args.filter((a) => !a.startsWith('-'));
          if (!targets.length) return { error: 'mkdir: Thiếu tên thư mục' };
          for (const t of targets) this.vfs.mkdir(resolve(t), rec);
          return { output: '' };
        }

        case 'touch': {
          if (!args.length) return { error: 'touch: Thiếu tên tệp' };
          for (const t of args) {
            const p = resolve(t);
            if (!this.vfs.exists(p)) this.vfs.writeFile(p, '');
          }
          return { output: '' };
        }

        case 'rm': {
          const perm = args.includes('-f') || args.includes('-rf') || args.includes('-fr');
          const targets = args.filter((a) => !a.startsWith('-'));
          if (!targets.length) return { error: 'rm: Thiếu đường dẫn cần xóa' };
          for (const t of targets) this.vfs.remove(resolve(t), perm);
          return { output: perm ? 'Đã xóa vĩnh viễn.' : 'Đã chuyển vào /Trash.' };
        }

        case 'cp': {
          if (args.length < 2) return { error: 'Cú pháp: cp <nguồn> <đích>' };
          const dest = this.vfs.copy(resolve(args[0]), resolve(args[1]));
          return { output: `Đã sao chép tới ${dest}` };
        }

        case 'mv': {
          if (args.length < 2) return { error: 'Cú pháp: mv <nguồn> <đích>' };
          const dest = this.vfs.move(resolve(args[0]), resolve(args[1]));
          return { output: `Đã di chuyển tới ${dest}` };
        }

        case 'find': {
          const base = args.length >= 2 ? resolve(args[0]) : this.cwd;
          const kw = args.length >= 2 ? args[1] : (args[0] || '');
          if (!kw) return { error: 'Cú pháp: find [thư_mục] <từ_khóa>' };
          const found = this.vfs.search(kw, base);
          return { output: found.length ? found.map((f) => f.path).join('\n') : 'Không tìm thấy kết quả phù hợp.' };
        }

        case 'grep': {
          const pat = args[0];
          if (!pat) return { error: 'Cú pháp: grep <từ_khóa> [tệp]' };
          const text = args[1] ? this.vfs.readFile(resolve(args[1])) : stdin;
          const lower = pat.toLowerCase();
          const matched = text.split('\n').filter((l) => l.toLowerCase().includes(lower));
          return { output: matched.join('\n') };
        }

        case 'head':
        case 'tail': {
          let count = 10;
          const filtered = [];
          for (let i = 0; i < args.length; i++) {
            if (args[i] === '-n' && args[i + 1]) {
              count = Math.max(1, parseInt(args[++i], 10) || 10);
            } else {
              filtered.push(args[i]);
            }
          }
          const text = filtered[0] ? this.vfs.readFile(resolve(filtered[0])) : stdin;
          const lines = text.split('\n');
          return { output: (cmd === 'head' ? lines.slice(0, count) : lines.slice(-count)).join('\n') };
        }

        case 'wc': {
          const text = args[0] ? this.vfs.readFile(resolve(args[0])) : stdin;
          const lines = text ? text.split('\n').length : 0;
          const words = text.trim() ? text.trim().split(/\s+/).length : 0;
          const chars = text.length;
          return { output: `Dòng: ${lines}  |  Từ: ${words}  |  Ký tự: ${chars}` };
        }

        case 'tree': {
          const start = resolve(args[0] || '.');
          const lines = [start];
          const walk = (dirPath, prefix) => {
            const items = this.vfs.ls(dirPath);
            items.forEach((it, idx) => {
              const last = idx === items.length - 1;
              lines.push(`${prefix}${last ? '└── ' : '├── '}${it.name}${it.type === 'dir' ? '/' : ''}`);
              if (it.type === 'dir') walk(it.path, prefix + (last ? '    ' : '│   '));
            });
          };
          walk(start, '');
          return { output: lines.join('\n') };
        }

        case 'df': {
          const st = this.vfs.getUsageStats();
          const pct = Math.min(100, ((st.totalBytes / st.quotaBytes) * 100)).toFixed(1);
          return {
            output: [
              'Ổ đĩa ảo        Đã dùng     Giới hạn    Tỷ lệ   Tệp / Thư mục',
              `/dev/vfs0       ${formatBytes(st.totalBytes).padEnd(11)} ${formatBytes(st.quotaBytes).padEnd(11)} ${String(pct + '%').padEnd(7)} ${st.files} tệp, ${st.dirs} thư mục`
            ].join('\n')
          };
        }

        case 'ps': {
          const wins = this.wm ? this.wm.getAll() : [];
          if (!wins.length) return { output: 'Không có tiến trình cửa sổ nào.' };
          const rows = ['PID    ỨNG DỤNG        RAM      TRẠNG THÁI     TIÊU ĐỀ'];
          for (const w of wins) {
            const status = w.minimized ? 'Thu nhỏ' : (this.wm.activePid === w.pid ? 'Đang dùng' : 'Chạy nền');
            rows.push(`${String(w.pid).padEnd(6)} ${w.appId.padEnd(15)} ${(w.memMb + ' MB').padEnd(8)} ${status.padEnd(14)} ${w.title}`);
          }
          return { output: rows.join('\n') };
        }

        case 'kill': {
          const pid = Number(args[0]);
          if (!pid) return { error: 'Cú pháp: kill <PID>  (dùng lệnh ps để xem PID)' };
          if (this.wm && this.wm.close(pid)) {
            return { output: `Đã kết thúc tiến trình PID ${pid}.` };
          }
          return { error: `Không tìm thấy tiến trình PID ${pid}.` };
        }

        case 'open':
        case 'edit': {
          if (!args[0]) return { error: `Cú pháp: ${cmd} <đường_dẫn_tệp>` };
          const target = resolve(args[0]);
          if (!this.vfs.exists(target)) {
            if (cmd === 'edit') this.vfs.writeFile(target, '');
            else return { error: `Không tìm thấy: ${target}` };
          }
          if (this.os?.openPath) {
            this.os.openPath(target, cmd === 'edit' ? 'editor' : null);
          }
          return { output: `Đã mở ${target}` };
        }

        case 'calc': {
          const expr = args.join(' ') || stdin;
          const val = evalMath(expr);
          return { output: String(val) };
        }

        case 'js': {
          const code = args.join(' ') || stdin;
          if (!code.trim()) return { error: 'Cú pháp: js <mã JavaScript>' };
          const wrapped = code.includes('return ') || code.includes('console.')
            ? code
            : `return (${code});`;
          const res = await runSandboxedJS(wrapped, 3000);
          const lines = (res.logs || []).map((l) => l.text);
          if (!res.ok) return { error: (lines.length ? lines.join('\n') + '\n' : '') + 'Lỗi: ' + res.error };
          if (res.result !== undefined) lines.push(`=> ${res.result}`);
          return { output: lines.join('\n') || '(đã chạy xong)' };
        }

        case 'node': {
          if (!args[0]) return { error: 'Cú pháp: node <tệp.js>  (vd: node /Projects/hello.js)' };
          const code = this.vfs.readFile(resolve(args[0]));
          const res = await runSandboxedJS(code, 3000);
          const lines = (res.logs || []).map((l) => l.text);
          if (!res.ok) return { error: (lines.length ? lines.join('\n') + '\n' : '') + 'Lỗi: ' + res.error };
          if (res.result !== undefined) lines.push(`=> ${res.result}`);
          return { output: lines.join('\n') || '(đã chạy xong)' };
        }

        case 'python':
        case 'python3': {
          let pyCode = '';
          if (args[0] === '-c') pyCode = args.slice(1).join(' ');
          else if (args[0]) pyCode = this.vfs.readFile(resolve(args[0]));
          else return { error: 'Cú pháp: python <tệp.py>  hoặc  python -c "print(2**10)"' };
          const { runPythonWasm } = await import('./apps-pro.js');
          const res = await runPythonWasm(pyCode);
          const lines = (res.logs || []).map((l) => l.text);
          if (!res.ok) return { error: (lines.length ? lines.join('\n') + '\n' : '') + 'Lỗi Python: ' + res.error };
          if (res.result !== undefined) lines.push(String(res.result));
          return { output: lines.join('\n') || '(đã chạy xong)' };
        }

        case 'curl': {
          const url = args[0];
          if (!url || !/^https?:\/\//i.test(url)) return { error: 'Cú pháp: curl https://...' };
          const resp = await fetch(url);
          const txt = await resp.text();
          return { output: `HTTP ${resp.status}\n${txt.slice(0, 1400)}${txt.length > 1400 ? '\n...(đã cắt gọn)' : ''}` };
        }

        case 'say': {
          const text = args.join(' ') || stdin;
          if (!text) return { error: 'Cú pháp: say <nội dung máy Mac sẽ đọc to>' };
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            const u = new SpeechSynthesisUtterance(text);
            u.lang = 'vi-VN';
            window.speechSynthesis.speak(u);
            return { output: `Đang đọc: "${text}"` };
          }
          return { error: 'Trình duyệt không hỗ trợ đọc giọng nói SpeechSynthesis.' };
        }

        case 'pcmode': {
          const val = (args[0] || '').toLowerCase();
          if (val !== 'on' && val !== 'off') return { error: 'Cú pháp: pcmode on | off' };
          this.os?.setPcDisplayMode?.(val === 'on' ? 'pc' : 'native');
          return { output: `Chế độ màn hình MacBook PC 1280px: ${val === 'on' ? 'BẬT' : 'TẮT'}.` };
        }

        case 'theme': {
          const val = (args[0] || '').toLowerCase();
          if (val !== 'dark' && val !== 'light') return { error: 'Cú pháp: theme dark | light' };
          this.os?.updateSettings?.({ theme: val });
          return { output: `Đã chuyển sang giao diện ${val === 'dark' ? 'Tối' : 'Sáng'}.` };
        }

        case 'layout': {
          const val = (args[0] || '').toLowerCase();
          if (!['win11', 'macos', 'smoothpro'].includes(val)) return { error: 'Cú pháp: layout smoothpro | macos | win11' };
          this.os?.updateSettings?.({ layout: val });
          const lbl = val === 'smoothpro' ? 'Smooth Pro (Đảo kính nổi)' : (val === 'macos' ? 'macOS Dock + Thanh Menu' : 'Windows 11 Glass');
          return { output: `Đã chuyển phong cách desktop sang ${lbl}.` };
        }

        case 'ai': {
          this.os?.smooth?.togglePanel?.('smooth-ai-panel');
          const sources = this.os?.smooth?.ai?.getEnabled?.() || [];
          if (!sources.length) return { output: 'Đã mở bảng Hạn mức AI.' };
          return {
            output: 'Hạn mức AI còn lại:\n' + sources.map((s) =>
              `  ${s.name.padEnd(18)} ` + s.windows.map((w) => `${w.label}: ${w.remainingPct}%`).join(' | ')
            ).join('\n')
          };
        }

        case 'bt':
        case 'bluetooth': {
          this.os?.smooth?.togglePanel?.('smooth-bt-panel');
          const devs = this.os?.smooth?.bt?.getAll?.() || [];
          if (!devs.length) return { output: 'Đã mở bảng Bluetooth.' };
          return {
            output: 'Thiết bị Bluetooth:\n' + devs.map((d) =>
              `  ${d.connected ? '●' : '○'} ${d.name.padEnd(24)} ${String(d.battery).padStart(3)}%`
            ).join('\n')
          };
        }

        case 'clip':
        case 'clipboard': {
          this.os?.smooth?.openClipboardModal?.();
          return { output: 'Đã mở Lịch sử Clipboard & Mã QR (Alt+V).' };
        }

        case 'timer':
        case 'focus': {
          const { parseTimerDuration } = await import('./smooth-core.js');
          const sec = parseTimerDuration(args.join(' ') || (cmd === 'focus' ? '25m' : '10m'));
          if (!sec) return { error: `Cú pháp: ${cmd} <thời_gian> (vd: ${cmd} 10p, ${cmd} 1h 30)` };
          this.os?.smooth?.startTimer?.(sec, cmd === 'focus');
          return { output: `Đã bật ${cmd === 'focus' ? 'Tập trung' : 'Hẹn giờ'} ${Math.round(sec / 60)} phút trên Ô Home.` };
        }

        case 'shot':
        case 'screenshot': {
          this.os?.smooth?.captureDesktopScreenshot?.();
          return { output: 'Đã chụp màn hình và đưa vào Ô Home + /Pictures + Clipboard.' };
        }

        case 'night': {
          const cur = Boolean(this.os?.getSettings?.().nightLight);
          const next = args[0] ? args[0].toLowerCase() === 'on' : !cur;
          this.os?.updateSettings?.({ nightLight: next });
          return { output: `Ánh sáng đêm (Night Light): ${next ? 'BẬT' : 'TẮT'}.` };
        }

        case 'widgets': {
          const val = (args[0] || '').toLowerCase();
          if (val !== 'on' && val !== 'off') return { error: 'Cú pháp: widgets on | off' };
          this.os?.updateSettings?.({ showWidgets: val === 'on' });
          return { output: `Đã ${val === 'on' ? 'bật' : 'tắt'} Desktop Widgets.` };
        }

        case 'skills': {
          const { SKILLS_AGENTS_CATALOG, routeSkillQuery } = await import('./skills-hub.js');
          const q = args.join(' ').trim();
          const list = q ? routeSkillQuery(q).matches : SKILLS_AGENTS_CATALOG;
          if (!list.length) return { output: `Không tìm thấy skill nào khớp "${q}".` };
          return {
            output: `Danh sách Skill (${list.length}/${SKILLS_AGENTS_CATALOG.length}):\n` +
              list.map((s) => `  ${s.id.padEnd(26)} [${s.hasAgent ? 'Agent' : 'Skill'}]  ${s.name}`).join('\n')
          };
        }

        case 'agents': {
          const { SKILLS_AGENTS_CATALOG } = await import('./skills-hub.js');
          const list = SKILLS_AGENTS_CATALOG.filter((s) => s.hasAgent);
          return {
            output: `Custom Agent (${list.length}):\n` +
              list.map((s) => `  ${s.id.padEnd(26)} ${s.name}${s.liveUrl ? '  [Web Live]' : ''}`).join('\n')
          };
        }

        case 'save': {
          await this.os?.saveWorkspaceNow?.(true);
          return { output: 'Đã lưu toàn bộ ổ đĩa IndexedDB và phiên làm việc hiện tại.' };
        }

        case 'island': {
          this.os?.dynamicIsland?.toggleExpand?.();
          return { output: 'Đã bật/tắt Dynamic Island.' };
        }

        case 'read': {
          if (!args[0]) { this.os?.openApp?.('filereader'); return { output: 'Đã mở Đọc Tệp Pro.' }; }
          const p = this._resolve(args[0]);
          this.os?.openApp?.('filereader', { path: p });
          return { output: `Đang mở ${p} bằng Đọc Tệp Pro.` };
        }

        case 'exe': {
          const p = args[0] ? this._resolve(args[0]) : undefined;
          this.os?.openApp?.('exerunner', p ? { path: p } : {});
          return { output: p ? `Đang mở ${p} trong Cài đặt EXE & x86.` : 'Đã mở Cài đặt EXE & x86/DOS.' };
        }

        case 'agy':
        case 'antigravity': {
          const prompt = args.join(' ').trim();
          this.os?.openApp?.('antigravity', prompt ? { prompt } : {});
          return { output: 'Đã mở Antigravity Agent Studio.' };
        }

        case 'apps': {
          return {
            output: 'Các ứng dụng (gõ openapp <mã>):\n  antigravity, explorer, filereader, exerunner, browser, word, sheet, keynote, editor, terminal, linuxvm, skillhub, appstore, music, paint, camera, viewer, notes, calendar, weather, calculator, tools, arcade, taskmgr, settings'
          };
        }

        case 'openapp': {
          const id = (args[0] || '').toLowerCase();
          if (!id) return { error: 'Cú pháp: openapp <mã_ứng_dụng> (gõ "apps" để xem danh sách)' };
          if (this.os?.openApp?.(id)) return { output: `Đã mở ứng dụng "${id}".` };
          return { error: `Không tìm thấy ứng dụng "${id}".` };
        }

        case 'neofetch': {
          const cfg = this.os?.getSettings?.() || {};
          const st = this.vfs.getUsageStats();
          const procs = this.wm ? this.wm.getAll().length : 0;
          const sz = this.os?.scaler?.getSize?.() || { w: 1280, h: 800 };
          return {
            output: [
              '       .:/:-.          ' + `${cfg.username || 'Người dùng'}@${cfg.hostname || 'macbook-nova'}`,
              '     .:++++++/         ' + '------------------------------',
              '   ./+++++++++/.       ' + 'OS       : macOS Nova 5.0 Smooth Pro × Dynamic Island',
              '  .+++++++++++++.      ' + 'Chip     : Nova Silicon M4 + DOSBox + v86 x86 VM',
              '  .++++++++++++/       ' + `Màn hình : ${sz.w}x${sz.h} Retina (${cfg.layout || 'smoothpro'})`,
              '   ./+++++++++/        ' + `Runtime  : Antigravity + Python 3.12 + DOSBox + JS`,
              '     .:/++/:.          ' + `Tiến trình: ${procs} cửa sổ • SSD: ${formatBytes(st.totalBytes)} (${st.backend || 'IndexedDB'})`
            ].join('\n')
          };
        }

        default:
          return { error: `Không tìm thấy lệnh "${cmd}". Gõ "help" để xem danh sách lệnh.` };
      }
    } catch (err) {
      return { error: err.message || String(err) };
    }
  }
}
