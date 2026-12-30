// Antigravity Agent Studio inside macOS Nova 5.0
// Hybrid Multi-Engine Architecture (Zero Hardcoded Secrets!):
// 1. Instant Workspace Controller: executes real PC/VFS/Office/Code/Shell/Math/OS commands in 0ms
// 2. Built-in Free Keyless AI Cloud (Puter.js v2 SDK): Gemini 2.5 Flash / GPT-4o Mini / Claude Sonnet
//    directly in the browser without needing a developer API key
// 3. Instant Zero-Login Live Web Knowledge Search fallback (Wikipedia VI/EN, GitHub, StackOverflow, HN)
// 4. BYOK Direct API Mode: personal Google Gemini API / OpenAI / OpenRouter / Local Ollama (localStorage only)

import { h, iconEl, appIconEl, renderMarkdownSafe, formatTime, evalMath } from './utils.js';
import { splitPath } from './vfs.js';
import { routeSkillQuery, SKILLS_AGENTS_CATALOG, activateSkill } from './skills-hub.js';
import { buildPptx, buildDocx, buildXlsx, uint8ToDataUrl, guessMime } from './file-codecs.js';
import { ShellSession } from './shell.js';
import { callPuterAI, searchLiveWeb, formatLiveWebAnswer } from './web-search.js';

export const AGY_CHAT_KEY = 'novaos_agy_chat_v3';
export const AGY_CFG_KEY = 'novaos_agy_cfg_v2';

const DEFAULT_CFG = {
  provider: 'puter', // 'puter' | 'websearch' | 'gemini' | 'openai' | 'builtin'
  apiKey: '',
  model: 'gemini-2.5-flash',
  baseUrl: 'https://api.openai.com/v1'
};

const QUICK_PRESETS = [
  { key: 'puter:gemini-2.5-flash', label: 'AI Free: Gemini 2.5 Flash', provider: 'puter', model: 'gemini-2.5-flash' },
  { key: 'puter:gpt-4o-mini', label: 'AI Free: GPT-4o Mini', provider: 'puter', model: 'gpt-4o-mini' },
  { key: 'puter:claude-sonnet-4', label: 'AI Free: Claude Sonnet 4', provider: 'puter', model: 'claude-sonnet-4' },
  { key: 'websearch:live', label: 'Tra cứu Web (Không cần đăng nhập)', provider: 'websearch', model: 'live-web' },
  { key: 'builtin:local', label: 'Agent Cục Bộ (Offline + 40 Skill)', provider: 'builtin', model: 'local' }
];

const APP_ALIASES = [
  { id: 'browser', name: 'Nova Browser (Trình duyệt)', rx: /(trình duyệt|safari|browser|chrome|tìm kiếm web)/i },
  { id: 'filereader', name: 'Đọc Tệp Pro', rx: /(đọc tệp|đọc file|file reader|filereader|pdf|xem zip)/i },
  { id: 'exerunner', name: 'Cài đặt EXE & x86/DOS', rx: /(cài.*exe|chạy.*exe|exerunner|dosbox|wine)/i },
  { id: 'keynote', name: 'Keynote Slide', rx: /(keynote|powerpoint|pptx|slide)/i },
  { id: 'word', name: 'Pages (Word)', rx: /(pages|nova word|\bword\b|docx)/i },
  { id: 'sheet', name: 'Numbers (Excel)', rx: /(numbers|nova sheet|\bexcel\b|xlsx|bảng tính)/i },
  { id: 'editor', name: 'Code Studio Pro', rx: /(code studio|lập trình|\bide\b|vscode|trình sửa code)/i },
  { id: 'explorer', name: 'Finder', rx: /(finder|explorer|quản lý tệp|thư mục|ổ đĩa)/i },
  { id: 'terminal', name: 'Terminal', rx: /(terminal|dòng lệnh|\bcmd\b|bash)/i },
  { id: 'linuxvm', name: 'Linux VM x86', rx: /(linux|máy ảo|v86|\bvm\b)/i },
  { id: 'skillhub', name: 'Skill & Agent Hub', rx: /(skill hub|40 skill|agent hub|kỹ năng)/i },
  { id: 'music', name: 'Nhạc & Lo-Fi', rx: /(ứng dụng nhạc|app nhạc|nghe nhạc|\bmusic\b)/i },
  { id: 'paint', name: 'Vẽ Paint', rx: /(\bpaint\b|vẽ tranh|bảng vẽ)/i },
  { id: 'notes', name: 'Ghi chú', rx: /(ghi chú|\bnotes\b)/i },
  { id: 'calendar', name: 'Lịch', rx: /(ứng dụng lịch|mở lịch|\bcalendar\b)/i },
  { id: 'weather', name: 'Thời tiết', rx: /(thời tiết|weather)/i },
  { id: 'calculator', name: 'Máy tính bỏ túi', rx: /(máy tính bỏ túi|calculator|app máy tính)/i },
  { id: 'camera', name: 'Camera', rx: /(camera|máy ảnh)/i },
  { id: 'taskmgr', name: 'Giám sát hoạt động', rx: /(task manager|giám sát|tiến trình)/i },
  { id: 'appstore', name: 'App Store', rx: /(app store|kho ứng dụng|cửa hàng)/i },
  { id: 'settings', name: 'Cài đặt hệ thống', rx: /(cài đặt|settings|tùy chỉnh)/i },
  { id: 'arcade', name: 'Game Arcade', rx: /(arcade|chơi game|trò chơi)/i },
  { id: 'tools', name: 'Công cụ tiện ích', rx: /(toolbox|tiện ích)/i }
];

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return fallback;
}

function saveJson(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* ignore */ }
}

function slugify(str, fallback = 'tai_lieu') {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 28) || fallback;
}

function extractCodeBlocks(md) {
  const blocks = [];
  for (const m of String(md || '').matchAll(/```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/g)) {
    blocks.push({ lang: (m[1] || 'txt').toLowerCase(), code: m[2] });
  }
  return blocks;
}

function buildSysPrompt(vfsSummary) {
  return (
    'Bạn là Antigravity Agent chạy trực tiếp bên trong máy tính ảo macOS Nova 5.0. ' +
    'Trả lời tự nhiên, rõ ràng, thực chiến bằng tiếng Việt có dấu chuẩn Markdown. ' +
    'Khi viết code, hãy đặt trong khối ```ngôn_ngữ để người dùng bấm 1 chạm lưu thẳng vào Code Studio Pro. ' +
    `Các tệp hiện có trên máy tính ảo: ${vfsSummary || '(trống)'}`
  );
}

function executeActionSpec(os, spec) {
  if (!spec || !os) return;
  if (spec.type === 'openApp') {
    os.openApp(spec.appId, spec.opts || {});
  } else if (spec.type === 'openBrowser') {
    os.openApp('browser', { url: spec.url });
  } else if (spec.type === 'openPath') {
    os.openPath(spec.path);
  } else if (spec.type === 'skill') {
    activateSkill(os, spec.skillId);
  } else if (spec.type === 'saveSession') {
    os.saveWorkspaceNow?.(true);
  } else if (spec.type === 'openIsland') {
    os.dynamicIsland?.openTab(spec.tab || 'ctrl');
  }
}

async function callDirectKeyAI(cfg, history, userText, vfsSummary) {
  const sysPrompt = buildSysPrompt(vfsSummary);

  if (cfg.provider === 'gemini') {
    const model = (cfg.model || 'gemini-2.5-flash').trim();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey.trim())}`;
    const contents = history.slice(-10).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    }));
    contents.push({ role: 'user', parts: [{ text: userText }] });

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sysPrompt }] },
        contents
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
    const out = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    if (!out) throw new Error('Gemini không trả về nội dung');
    return out;
  }

  // OpenAI / OpenRouter / Local Ollama compatible endpoint
  const base = (cfg.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = (cfg.model || 'gpt-4o-mini').trim();
  const headers = { 'Content-Type': 'application/json' };
  if (cfg.apiKey.trim()) headers.Authorization = `Bearer ${cfg.apiKey.trim()}`;

  const messages = [
    { role: 'system', content: sysPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text })),
    { role: 'user', content: userText }
  ];

  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ model, messages })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `API HTTP ${res.status}`);
  const out = data?.choices?.[0]?.message?.content || '';
  if (!out) throw new Error('API không trả về nội dung');
  return out;
}

// Step 1 of Hybrid Engine: returns a real result if prompt is a direct Virtual PC / File / OS command,
// or null so freeform Q&A prompts pass straight through to Live Cloud AI / Live Web Search!
export async function tryWorkspaceCommand(os, promptText) {
  const raw = String(promptText || '').trim();
  const low = raw.toLowerCase();
  const actionSpecs = [];

  // 1. Direct Terminal / Shell execution
  const shMatch = raw.match(/^(?:\/sh|chạy lệnh|terminal:)\s+(.+)$/i)
    || raw.match(/^((?:ls|dir|pwd|tree|cat|mkdir|touch|echo|whoami|date|uname|df|neofetch|help)(?:\s+.*)?)$/i);
  if (shMatch) {
    const cmdLine = shMatch[1].trim();
    const shell = new ShellSession({ vfs: os.vfs, wm: os.wm, os });
    const out = await shell.execute(cmdLine);
    const outText = String(out?.output || out?.error || '(Lệnh hoàn tất, không có đầu ra)').trim();
    actionSpecs.push({ label: 'Mở Terminal', type: 'openApp', appId: 'terminal' });
    return {
      text: `Đã thực thi lệnh \`${cmdLine}\` trực tiếp trên ổ đĩa ảo:\n\n\`\`\`text\n${outText}\n\`\`\``,
      actionSpecs
    };
  }

  // 2. Real Math Calculator
  const mathMatch = raw.match(/^(?:tính|calc|kết quả|=)\s+([0-9+\-*/().%\s^]+)$/i)
    || (/^[0-9\s()+\-*/.^%]+$/.test(raw) && /[+\-*/^]/.test(raw) ? [raw, raw] : null);
  if (mathMatch) {
    const expr = mathMatch[1].replace(/%/g, '/100').trim();
    try {
      const val = evalMath(expr);
      actionSpecs.push({ label: 'Mở Máy tính bỏ túi', type: 'openApp', appId: 'calculator' });
      return {
        text: `**Kết quả tính toán:**\n\n\`${mathMatch[1].trim()}\` = **${Number(val).toLocaleString('vi-VN')}**`,
        actionSpecs
      };
    } catch { /* fall through */ }
  }

  // 3. Explicit Web Search command ("tìm kiếm ...", "search ...", "google ...", "tra cứu ...")
  const webCmd = raw.match(/^(?:tìm kiếm|search|google|bing|tra cứu)\s*:?\s+(.+)$/i);
  if (webCmd) {
    const q = webCmd[1].trim();
    const res = await searchLiveWeb(q);
    actionSpecs.push({ label: `Mở kết quả "${q.slice(0, 22)}" trong Nova Browser`, type: 'openBrowser', url: `nova://search?q=${encodeURIComponent(q)}` });
    if (res.summary) {
      actionSpecs.push({ label: `Đọc bài "${res.summary.title.slice(0, 22)}"`, type: 'openBrowser', url: res.summary.novaUrl });
    }
    return { text: formatLiveWebAnswer(res), actionSpecs };
  }

  // 4. Create real PPTX presentation
  if (/(tạo|làm|viết).*(pptx|slide|powerpoint|thuyết trình)/i.test(raw)) {
    const topic = raw.replace(/^.*?(pptx|slide|powerpoint|thuyết trình)\s*(về|chủ đề|:)?\s*/i, '').trim() || 'Kế hoạch & Ý tưởng Mới';
    const deck = {
      theme: 'sequoia',
      slides: [
        { title: topic, subtitle: 'Khởi tạo bởi Antigravity Agent • macOS Nova', bullets: 'Mục tiêu chính & bối cảnh thực tế\nGiải pháp đề xuất và giá trị nổi bật\nLộ trình hành động rõ ràng' },
        { title: 'Phân tích & Giải pháp', subtitle: 'Trọng tâm triển khai', bullets: 'Xác định bài toán cốt lõi cần giải quyết\nÁp dụng công cụ tự động hóa và tối ưu nguồn lực\nĐo lường kết quả theo mốc cụ thể' },
        { title: 'Kế hoạch hành động', subtitle: 'Bước tiếp theo', bullets: 'Tuần 1: Hoàn thiện đặc tả và bản mẫu thử nghiệm\nTuần 2: Kiểm thử thực tế và tinh chỉnh\nTuần 3: Triển khai chính thức và tổng kết' }
      ]
    };
    const bytes = await buildPptx(deck);
    const path = os.vfs.uniquePath('/Documents', `${slugify(topic, 'slide_moi')}.pptx`);
    os.vfs.writeFile(path, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.presentationml.presentation'), 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    actionSpecs.push({ label: `Mở ${splitPath(path).name} trong Keynote`, type: 'openApp', appId: 'keynote', opts: { path } });
    actionSpecs.push({ label: 'Đọc bằng Đọc Tệp Pro', type: 'openApp', appId: 'filereader', opts: { path } });
    return {
      text: `Đã tạo bài thuyết trình PowerPoint thật **${path}** (3 slide chuẩn 16:9 OOXML) về **${topic}** và lưu vào IndexedDB.`,
      actionSpecs
    };
  }

  // 5. Create real XLSX spreadsheet
  if (/(tạo|làm|viết).*(xlsx|excel|bảng tính)/i.test(raw)) {
    const topic = raw.replace(/^.*?(xlsx|excel|bảng tính)\s*(về|chủ đề|:)?\s*/i, '').trim() || 'Bang_tinh_Antigravity';
    const rows = [
      ['Hạng mục', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Ghi chú'],
      ['Mục tiêu 1', '2', '150000', '300000', 'Ưu tiên cao'],
      ['Mục tiêu 2', '5', '80000', '400000', 'Đang triển khai'],
      ['Mục tiêu 3', '1', '250000', '250000', 'Dự phòng'],
      ['Tổng cộng', '', '', '950000', 'Tạo bởi Antigravity']
    ];
    const bytes = await buildXlsx(rows, 'DuLieu');
    const path = os.vfs.uniquePath('/Documents', `${slugify(topic, 'bang_tinh')}.xlsx`);
    os.vfs.writeFile(path, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    actionSpecs.push({ label: `Mở ${splitPath(path).name} trong Numbers`, type: 'openApp', appId: 'sheet', opts: { path } });
    actionSpecs.push({ label: 'Xem bằng Đọc Tệp Pro', type: 'openApp', appId: 'filereader', opts: { path } });
    return {
      text: `Đã tạo bảng tính Excel thật **${path}** (định dạng \`.xlsx\` chuẩn OOXML) và lưu vào IndexedDB!`,
      actionSpecs
    };
  }

  // 6. Create real DOCX document
  if (/(tạo|làm|viết).*(docx|word|tài liệu word)/i.test(raw)) {
    const topic = raw.replace(/^.*?(docx|word|tài liệu word)\s*(về|chủ đề|:)?\s*/i, '').trim() || 'Báo cáo tổng hợp';
    const html = `<h1>${topic}</h1><p>Tài liệu được khởi tạo nhanh bởi <strong>Antigravity Agent</strong> trên macOS Nova 5.0.</p><h2>1. Tóm tắt mục tiêu</h2><ul><li>Nội dung cốt lõi rõ ràng, mạch lạc.</li><li>Sẵn sàng chỉnh sửa và xuất file .DOCX thật mở bằng Microsoft Word.</li></ul><h2>2. Kết luận & Đề xuất</h2><p>Tiếp tục bổ sung số liệu thực tế của bạn trực tiếp trong Pages.</p>`;
    const bytes = await buildDocx(html, topic);
    const path = os.vfs.uniquePath('/Documents', `${slugify(topic, 'tai_lieu')}.docx`);
    os.vfs.writeFile(path, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    actionSpecs.push({ label: `Mở ${splitPath(path).name} trong Pages`, type: 'openApp', appId: 'word', opts: { path } });
    return {
      text: `Đã tạo tài liệu Word thật **${path}** về **${topic}** và lưu bền vững vào ổ đĩa IndexedDB.`,
      actionSpecs
    };
  }

  // 7. Create coding project (explicit "tạo dự án / tạo code web / tạo file python")
  if (/^(tạo|lập trình)\s+(dự án|project|code\s+web|web|file\s+python|code\s+python)/i.test(raw)) {
    const isPy = /python|\.py\b/i.test(raw);
    const dir = `/Projects/agy_${Date.now().toString(36).slice(-4)}`;
    os.vfs.mkdir(dir, true);
    if (isPy) {
      const p = `${dir}/main.py`;
      const code = `# Khởi tạo bởi Antigravity Agent\n# Yêu cầu: ${raw}\nimport math, datetime\n\nprint("=== Antigravity Python 3.12 ===")\nprint("Thời gian:", datetime.datetime.now().strftime("%d/%m/%Y %H:%M"))\ndata = [i * i for i in range(1, 11)]\nprint("Dãy bình phương 1..10:", data)\nprint("Tổng:", sum(data))\n`;
      os.vfs.writeFile(p, code, 'text/x-python');
      actionSpecs.push({ label: `Mở ${p} trong Code Studio Pro`, type: 'openApp', appId: 'editor', opts: { path: p } });
      return {
        text: `Đã tạo dự án Python 3.12 tại **${p}**:\n\n\`\`\`python\n${code}\`\`\`\nBấm nút bên dưới để mở trong **Code Studio Pro** và bấm **Python 3** để chạy thật!`,
        actionSpecs
      };
    }
    const htmlPath = `${dir}/index.html`;
    const cssPath = `${dir}/style.css`;
    const jsPath = `${dir}/app.js`;
    const htmlCode = `<!DOCTYPE html>\n<html lang="vi">\n<head>\n  <meta charset="UTF-8">\n  <title>Dự án Antigravity</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <main class="card">\n    <span class="tag">Antigravity Studio</span>\n    <h1>Dự án Web mới</h1>\n    <p>${raw.replace(/</g, '&lt;')}</p>\n    <button id="act">Chạy tương tác</button>\n    <div id="out"></div>\n  </main>\n  <script src="app.js"></script>\n</body>\n</html>`;
    const cssCode = `body{margin:0;min-height:100vh;display:grid;place-items:center;background:linear-gradient(135deg,#090d16,#1e1b4b);color:#f8fafc;font-family:system-ui,sans-serif}.card{background:rgba(30,41,59,.85);border:1px solid rgba(148,163,184,.28);border-radius:18px;padding:28px;max-width:400px;text-align:center}.tag{display:inline-block;padding:4px 10px;border-radius:99px;background:rgba(56,189,248,.18);color:#38bdf8;font-size:12px;font-weight:700}button{margin-top:14px;padding:10px 18px;border:0;border-radius:10px;background:#8b5cf6;color:#fff;font-weight:700;cursor:pointer}#out{margin-top:12px;color:#34d399;font-weight:600}`;
    const jsCode = `let n = 0;\ndocument.getElementById('act')?.addEventListener('click', () => {\n  n++;\n  document.getElementById('out').textContent = 'Antigravity chạy mượt lần #' + n;\n});\n`;
    os.vfs.writeFile(htmlPath, htmlCode, 'text/html');
    os.vfs.writeFile(cssPath, cssCode, 'text/css');
    os.vfs.writeFile(jsPath, jsCode, 'application/javascript');
    actionSpecs.push({
      label: 'Mở dự án trong Code Studio Pro',
      type: 'openApp',
      appId: 'editor',
      opts: { tabs: [{ path: htmlPath }, { path: cssPath }, { path: jsPath }], activeTab: htmlPath }
    });
    return {
      text: `Đã tạo trọn bộ dự án Web 3 tệp tại **${dir}** (\`index.html\`, \`style.css\`, \`app.js\`)!\n\nMở trong **Code Studio Pro** rồi bấm **Xem trước** để chạy live ngay.`,
      actionSpecs
    };
  }

  // 8. Live OS Controls (Save, Timer, Music, Screenshot, Theme/Layout, Find VFS files, Open App)
  if (/^(lưu phiên|save|sao lưu)/i.test(low)) {
    await os.saveWorkspaceNow?.(true);
    actionSpecs.push({ label: 'Xem ổ đĩa & Sao lưu', type: 'openApp', appId: 'settings', opts: { tab: 'storage' } });
    return {
      text: 'Đã **lưu toàn bộ ổ đĩa IndexedDB**, các cửa sổ đang mở và trạng thái phiên làm việc ngay lập tức!',
      actionSpecs
    };
  }

  const timerMatch = low.match(/^(?:hẹn giờ|tập trung|pomodoro|đếm ngược)\s*(\d+)\s*(phút|p|giây|s)?/i);
  if (timerMatch) {
    const num = Math.max(1, Math.min(180, Number(timerMatch[1]) || 25));
    const isSec = timerMatch[2] && /giây|s/i.test(timerMatch[2]);
    const isFocus = /tập trung|pomodoro/i.test(low);
    os.smooth?.startTimer(isSec ? num : num * 60, isFocus);
    os.dynamicIsland?.patchLive();
    actionSpecs.push({ label: 'Mở Dynamic Island (Lịch & Hẹn giờ)', type: 'openIsland', tab: 'cal' });
    return {
      text: `Đã bắt đầu **${isFocus ? 'Phiên tập trung' : 'Hẹn giờ'} ${num} ${isSec ? 'giây' : 'phút'}** ngay trên Dynamic Island!`,
      actionSpecs
    };
  }

  if (/^(phát nhạc|bật nhạc|tắt nhạc|dừng nhạc|bài tiếp|chuyển bài)/i.test(low)) {
    if (/bài tiếp|chuyển bài/i.test(low)) os.smooth?.nextTrack();
    else if (/tắt nhạc|dừng nhạc/i.test(low)) { if (os.smooth?.media.playing) os.smooth.togglePlay(); }
    else if (!os.smooth?.media.playing) os.smooth?.togglePlay();
    os.dynamicIsland?.patchLive();
    const tr = os.smooth?.media.tracks[os.smooth.media.idx];
    actionSpecs.push({ label: 'Điều khiển nhạc trên Dynamic Island', type: 'openIsland', tab: 'music' });
    return {
      text: os.smooth?.media.playing
        ? `Đang phát nhạc Lo-Fi: **${tr?.title || 'Ambient'}** — hiển thị sóng nhạc trên Dynamic Island!`
        : 'Đã tạm dừng nhạc nền.',
      actionSpecs
    };
  }

  if (/^(chụp màn hình|screenshot)/i.test(low)) {
    os.smooth?.captureDesktopScreenshot();
    actionSpecs.push({ label: 'Xem ảnh trên Dynamic Island', type: 'openIsland', tab: 'hw' });
    return { text: 'Đã **chụp màn hình desktop** và đưa thẳng vào **Dynamic Island** & `/Pictures`!', actionSpecs };
  }

  if (/^(chế độ sáng|giao diện sáng|light mode)/i.test(low)) {
    os.updateSettings?.({ theme: 'light' });
    return { text: 'Đã chuyển máy tính ảo sang **Chế độ Sáng (Light Mode)**!', actionSpecs };
  }
  if (/^(chế độ tối|giao diện tối|dark mode)/i.test(low)) {
    os.updateSettings?.({ theme: 'dark' });
    return { text: 'Đã chuyển máy tính ảo sang **Chế độ Tối (Dark Mode)**!', actionSpecs };
  }
  if (/^(đổi.*giao diện|chuyển.*bố cục).*(macos|win11|windows|smooth)/i.test(low)) {
    const nextLayout = /win11|windows/i.test(low) ? 'win11' : (/macos/i.test(low) ? 'macos' : 'smoothpro');
    os.updateSettings?.({ layout: nextLayout });
    return { text: `Đã chuyển giao diện máy tính ảo sang **${nextLayout}**!`, actionSpecs };
  }

  const findMatch = raw.match(/^(?:tìm tệp|tìm file|liệt kê tệp|xem tệp)\s*(.*)$/i);
  if (findMatch) {
    const q = (findMatch[1] || '').trim().toLowerCase();
    const found = [];
    const walk = (dir) => {
      try {
        for (const item of os.vfs.ls(dir)) {
          if (item.type === 'dir') { if (item.path !== '/Trash') walk(item.path); }
          else if (!q || item.name.toLowerCase().includes(q) || item.path.toLowerCase().includes(q)) found.push(item);
        }
      } catch { /* ignore */ }
    };
    walk('/');
    const top = found.slice(0, 6);
    top.forEach((f) => actionSpecs.push({ label: `Mở ${f.name}`, type: 'openPath', path: f.path }));
    return {
      text: found.length
        ? `Tìm thấy **${found.length} tệp**${q ? ` khớp "${q}"` : ''} trong ổ đĩa ảo:\n` + top.map((f) => `- \`${f.path}\``).join('\n')
        : `Không tìm thấy tệp nào khớp "${q}" trong ổ đĩa ảo.`,
      actionSpecs
    };
  }

  if (/^(mở|chạy|vào|khởi chạy|bật)(?:\s|$)/i.test(low)) {
    for (const app of APP_ALIASES) {
      if (app.rx.test(raw)) {
        os.openApp?.(app.id);
        actionSpecs.push({ label: `Mở lại ${app.name}`, type: 'openApp', appId: app.id });
        return { text: `Đã mở ứng dụng **${app.name}** ngay trên màn hình máy tính ảo!`, actionSpecs };
      }
    }
  }

  return null;
}

// Offline Builtin Fallback (40 Skill Router + Help)
export async function runBuiltinAgent(os, promptText) {
  const cmdRes = await tryWorkspaceCommand(os, promptText);
  if (cmdRes) return cmdRes;

  const raw = String(promptText || '').trim();
  const actionSpecs = [];
  const routed = routeSkillQuery(raw);
  if (routed?.primary) {
    const sk = routed.primary;
    actionSpecs.push({ label: `Kích hoạt Skill: ${sk.name}`, type: 'skill', skillId: sk.id });
    if (routed.secondary) actionSpecs.push({ label: `Bổ trợ: ${routed.secondary.name}`, type: 'skill', skillId: routed.secondary.id });
    actionSpecs.push({ label: 'Mở Skill & Agent Hub (40 Skill)', type: 'openApp', appId: 'skillhub', opts: { skillId: sk.id } });
    return {
      text: `**Điều phối Antigravity tự động (${SKILLS_AGENTS_CATALOG.length} Skill):**\n\n` +
        `- **Skill chính:** \`${sk.id}\` — *${sk.name}*\n` +
        (routed.secondary ? `- **Skill bổ trợ:** \`${routed.secondary.id}\` — *${routed.secondary.name}*\n` : '') +
        `- **Mô tả:** ${sk.desc}`,
      actionSpecs
    };
  }

  actionSpecs.push({ label: `Tìm "${raw.slice(0, 20)}" trên Nova Browser`, type: 'openBrowser', url: `nova://search?q=${encodeURIComponent(raw)}` });
  actionSpecs.push({ label: 'Mở 40 Skill & Agent', type: 'openApp', appId: 'skillhub' });
  return {
    text: `Đang ở chế độ **Offline Cục Bộ**. Chọn **AI Free (Gemini 2.5 Flash / GPT-4o Mini)** hoặc **Tra cứu Web** ngay trên thanh công cụ để hỏi đáp tự do!`,
    actionSpecs
  };
}

export function openAntigravity(os, opts = {}) {
  let cfg = { ...DEFAULT_CFG, ...loadJson(AGY_CFG_KEY, {}) };
  let messages = loadJson(AGY_CHAT_KEY, [
    {
      role: 'assistant',
      ts: Date.now(),
      text: 'Xin chào! **Antigravity AI Studio** đã tích hợp sẵn **API Hỏi Đáp Trực Tiếp** ngay trên máy tính ảo **macOS Nova 5.0**!\n\n- **Hỏi đáp AI tự do ngay lập tức (AI Cloud Miễn Phí — Gemini 2.5 Flash / GPT-4o Mini / Claude Sonnet qua Puter.js):** Gõ bất kỳ câu hỏi nào (viết bài, dịch thuật, giải thích kiến thức, viết code) và gửi ngay — **không cần tạo API key**!\n- **Tự động dự phòng Tra cứu Web Trực Tiếp:** Nếu mạng chặn cửa sổ đăng nhập nhanh của Puter, Antigravity tự động tra cứu trực tiếp **Wikipedia VI/EN + GitHub + StackOverflow** để trả lời ngay.\n- **Điều khiển máy tính ảo tức thì:** Sai mình *"Tạo slide pptx..."*, *"Tạo excel..."*, *"Tạo code web..."*, *"Mở trình duyệt"*, *"Tập trung 25 phút"*, *"ls /Projects"*, *"tính 125*48"*!',
      actionSpecs: [
        { label: 'Mở Nova Browser (Tìm kiếm Web)', type: 'openApp', appId: 'browser' },
        { label: 'Mở Code Studio Pro', type: 'openApp', appId: 'editor' },
        { label: 'Mở 40 Skill & Agent', type: 'openApp', appId: 'skillhub' }
      ]
    }
  ]);
  let showConfig = false;
  let busy = false;
  let win = null;

  const chatList = h('div', { class: 'agy-chat-list' });
  const cfgDrawer = h('div', { class: 'agy-cfg-drawer hidden' });
  const modeSel = h('select', { class: 'input word-select', title: 'Chọn động cơ AI nhanh' });
  const inputEl = h('textarea', {
    class: 'agy-input',
    rows: '2',
    placeholder: 'Hỏi bất cứ điều gì (vd: "Giải thích AI dễ hiểu", "Viết code Python lọc số nguyên tố", "Tạo slide pptx...", "Tra cứu: Việt Nam")...'
  });

  function persistChat() {
    saveJson(
      AGY_CHAT_KEY,
      messages.slice(-40).map(({ role, text, ts, actionSpecs }) => ({
        role,
        text,
        ts,
        actionSpecs: Array.isArray(actionSpecs) ? actionSpecs : []
      }))
    );
  }

  function syncModeSelect() {
    modeSel.innerHTML = '';
    for (const p of QUICK_PRESETS) {
      const selected = cfg.provider === p.provider && (p.provider !== 'puter' || cfg.model === p.model);
      modeSel.appendChild(h('option', { value: p.key, selected }, p.label));
    }
    if (cfg.provider === 'gemini' || cfg.provider === 'openai') {
      modeSel.appendChild(h('option', { value: 'custom', selected: true }, `API Riêng: ${cfg.model}`));
    }
  }

  modeSel.addEventListener('change', () => {
    const pick = QUICK_PRESETS.find((p) => p.key === modeSel.value);
    if (pick) {
      cfg = { ...cfg, provider: pick.provider, model: pick.model };
      saveJson(AGY_CFG_KEY, cfg);
      os.toast(`Đã chuyển Antigravity sang: ${pick.label}`);
    }
  });

  function renderConfig() {
    cfgDrawer.innerHTML = '';
    const provSel = h('select', { class: 'input' },
      h('option', { value: 'puter', selected: cfg.provider === 'puter' }, 'AI Cloud Miễn Phí (Puter.js — Gemini 2.5 / GPT-4o / Claude, không cần Key)'),
      h('option', { value: 'websearch', selected: cfg.provider === 'websearch' }, 'Tra cứu Web Trực Tiếp (Wikipedia VI/EN + GitHub + StackOverflow, không login)'),
      h('option', { value: 'gemini', selected: cfg.provider === 'gemini' }, 'Google Gemini API riêng (BYOK — Lưu cục bộ trình duyệt)'),
      h('option', { value: 'openai', selected: cfg.provider === 'openai' }, 'OpenAI / OpenRouter / Ollama riêng (BYOK)'),
      h('option', { value: 'builtin', selected: cfg.provider === 'builtin' }, 'Agent Cục Bộ (Offline — Lệnh PC & 40 Skill)')
    );
    const keyIn = h('input', { type: 'password', class: 'input mono', value: cfg.apiKey || '', placeholder: 'Chỉ cần khi chọn Gemini/OpenAI riêng (lưu localStorage)...' });
    const modelIn = h('input', { type: 'text', class: 'input mono', value: cfg.model || 'gemini-2.5-flash', placeholder: 'gemini-2.5-flash / gpt-4o-mini / claude-sonnet-4' });
    const urlIn = h('input', { type: 'text', class: 'input mono', value: cfg.baseUrl || 'https://api.openai.com/v1', placeholder: 'https://api.openai.com/v1 hoặc http://127.0.0.1:11434/v1' });
    const testStatus = h('div', { class: 'settings-hint' }, 'Mặc định dùng AI Cloud Miễn Phí (Puter.js): lần hỏi đầu trình duyệt có thể hiện cửa sổ xác nhận nhanh của Puter, sau đó hỏi đáp không giới hạn API key nhà phát triển.');

    const readDraftCfg = () => ({
      provider: provSel.value,
      apiKey: keyIn.value.trim(),
      model: modelIn.value.trim() || (provSel.value === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash'),
      baseUrl: urlIn.value.trim() || 'https://api.openai.com/v1'
    });

    cfgDrawer.append(
      h('div', { class: 'agy-cfg-grid' },
        h('label', { class: 'settings-field' }, h('span', null, 'Động cơ AI'), provSel),
        h('label', { class: 'settings-field' }, h('span', null, 'Model'), modelIn),
        h('label', { class: 'settings-field' }, h('span', null, 'API Key riêng (chỉ dùng cho BYOK)'), keyIn),
        h('label', { class: 'settings-field' }, h('span', null, 'Base URL (OpenAI / OpenRouter / Ollama)'), urlIn)
      ),
      testStatus,
      h('div', { class: 'settings-row', style: { marginTop: '8px', flexWrap: 'wrap' } },
        h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: () => {
            cfg = readDraftCfg();
            saveJson(AGY_CFG_KEY, cfg);
            syncModeSelect();
            showConfig = false;
            cfgDrawer.classList.add('hidden');
            os.toast(`Đã lưu cấu hình Antigravity (${cfg.provider}: ${cfg.model})`);
          }
        }, iconEl('save', 14), 'Lưu cấu hình'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: async () => {
            const draft = readDraftCfg();
            testStatus.textContent = '⏳ Đang kiểm tra kết nối AI...';
            try {
              if (draft.provider === 'puter') {
                const out = await callPuterAI(draft.model, [], 'Trả lời đúng 1 câu ngắn: Xin chào từ macOS Nova!', 'Trả lời ngắn tiếng Việt.');
                testStatus.textContent = `✅ AI Cloud Puter hoạt động! "${out.slice(0, 60)}"`;
              } else if (draft.provider === 'websearch') {
                const res = await searchLiveWeb('Việt Nam');
                testStatus.textContent = res.wikiVi.length ? `✅ Tra cứu Web trực tiếp OK (${res.wikiVi.length} bài Wikipedia)!` : '⚠️ Không kết nối được mạng.';
              } else if (draft.provider === 'builtin') {
                testStatus.textContent = '✅ Agent Cục Bộ đang sẵn sàng (Offline).';
              } else {
                const out = await callDirectKeyAI(draft, [], 'Trả lời đúng 1 từ: OK', '');
                testStatus.textContent = `✅ API riêng kết nối thành công! "${out.slice(0, 48)}"`;
              }
            } catch (err) {
              testStatus.textContent = `❌ Lỗi kết nối: ${err.message}`;
            }
          }
        }, iconEl('zap', 14), 'Kiểm tra kết nối'),
        h('a', {
          class: 'btn btn-ghost btn-sm',
          href: 'https://aistudio.google.com/apikey',
          target: '_blank',
          rel: 'noopener noreferrer'
        }, iconEl('external', 14), 'Lấy Gemini Key riêng'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: () => { showConfig = false; cfgDrawer.classList.add('hidden'); }
        }, 'Đóng')
      )
    );
  }

  function renderMessages() {
    chatList.innerHTML = '';
    for (const msg of messages) {
      const mdEl = h('div', { class: 'agy-msg-md md-preview' });
      mdEl.innerHTML = renderMarkdownSafe(msg.text || '');

      const actionBtns = [];
      for (const spec of (msg.actionSpecs || [])) {
        actionBtns.push(h('button', {
          type: 'button',
          class: 'btn btn-primary btn-sm',
          onClick: () => executeActionSpec(os, spec)
        }, iconEl('zap', 13), spec.label));
      }

      if (msg.role === 'assistant') {
        const blocks = extractCodeBlocks(msg.text);
        blocks.slice(0, 2).forEach((blk, idx) => {
          if (blk.lang === 'text' || blk.lang === 'txt') return;
          const ext = blk.lang === 'python' || blk.lang === 'py' ? 'py' : (['html', 'css', 'js', 'json', 'sql', 'md'].includes(blk.lang) ? blk.lang : 'js');
          actionBtns.push(h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => {
              const p = os.vfs.uniquePath('/Projects', `agy_code_${idx + 1}.${ext}`);
              os.vfs.writeFile(p, blk.code, guessMime(p));
              os.openApp('editor', { path: p });
              os.toast(`Đã lưu mã vào ${p} và mở Code Studio Pro!`);
            }
          }, iconEl('fileCode', 13), `Lưu vào Code Studio (.${ext})`));
        });
      }

      chatList.appendChild(h('div', { class: `agy-msg agy-msg-${msg.role}` },
        h('div', { class: 'agy-msg-head' },
          h('strong', null, msg.role === 'user' ? (os.getSettings().username || 'Bạn') : 'Antigravity'),
          h('span', { class: 'mono' }, formatTime(msg.ts || Date.now()))
        ),
        mdEl,
        actionBtns.length ? h('div', { class: 'agy-msg-acts' }, ...actionBtns) : null
      ));
    }
    requestAnimationFrame(() => { chatList.scrollTop = chatList.scrollHeight; });
  }

  async function sendPrompt(overrideText = null) {
    const text = String(overrideText ?? inputEl.value).trim();
    if (!text || busy) return;
    inputEl.value = '';
    messages.push({ role: 'user', text, ts: Date.now(), actionSpecs: [] });
    persistChat();
    renderMessages();

    busy = true;
    const waitLabel = cfg.provider === 'puter'
      ? `*Antigravity (${cfg.model}) đang suy nghĩ & trả lời...*`
      : (cfg.provider === 'websearch' ? '*Đang tra cứu trực tiếp trên Web (Wikipedia, GitHub, StackOverflow)...*' : '*Antigravity đang xử lý...*');
    messages.push({ role: 'assistant', text: waitLabel, ts: Date.now(), actionSpecs: [] });
    renderMessages();

    try {
      // 1. Always check direct Virtual PC / Office / Shell / Math commands first!
      const cmdReply = await tryWorkspaceCommand(os, text);
      let reply = cmdReply;

      if (!reply) {
        const vfsFiles = [...os.vfs.ls('/Projects'), ...os.vfs.ls('/Documents')].map((f) => f.path).slice(0, 15).join(', ');
        const prior = messages.slice(0, -2);

        if ((cfg.provider === 'gemini' && cfg.apiKey) || (cfg.provider === 'openai' && (cfg.apiKey || /127\.0\.0\.1|localhost/.test(cfg.baseUrl)))) {
          const aiText = await callDirectKeyAI(cfg, prior, text, vfsFiles);
          reply = { text: aiText, actionSpecs: [] };
        } else if (cfg.provider === 'puter') {
          try {
            const aiText = await callPuterAI(cfg.model, prior, text, buildSysPrompt(vfsFiles));
            reply = {
              text: aiText,
              actionSpecs: [{ label: `Tìm thêm "${text.slice(0, 20)}" trên Nova Browser`, type: 'openBrowser', url: `nova://search?q=${encodeURIComponent(text)}` }]
            };
          } catch (puterErr) {
            // Seamless automatic fallback to Live Web Search (Wikipedia + GitHub + StackOverflow)!
            const webRes = await searchLiveWeb(text);
            const fallbackSpecs = [
              { label: `Tìm "${text.slice(0, 22)}" trên Nova Browser`, type: 'openBrowser', url: `nova://search?q=${encodeURIComponent(text)}` }
            ];
            if (webRes.summary) fallbackSpecs.push({ label: `Đọc "${webRes.summary.title.slice(0, 22)}"`, type: 'openBrowser', url: webRes.summary.novaUrl });
            reply = {
              text: `*(AI Cloud Puter chưa kết nối được: ${puterErr.message} — đã tự động tra cứu trực tiếp từ Web cho bạn)*\n\n${formatLiveWebAnswer(webRes)}`,
              actionSpecs: fallbackSpecs
            };
          }
        } else if (cfg.provider === 'websearch') {
          const webRes = await searchLiveWeb(text);
          const webSpecs = [
            { label: `Mở kết quả "${text.slice(0, 22)}" trong Nova Browser`, type: 'openBrowser', url: `nova://search?q=${encodeURIComponent(text)}` }
          ];
          if (webRes.summary) webSpecs.push({ label: `Đọc bài "${webRes.summary.title.slice(0, 22)}"`, type: 'openBrowser', url: webRes.summary.novaUrl });
          reply = { text: formatLiveWebAnswer(webRes), actionSpecs: webSpecs };
        } else {
          reply = await runBuiltinAgent(os, text);
        }
      }

      messages[messages.length - 1] = {
        role: 'assistant',
        text: reply.text,
        actionSpecs: reply.actionSpecs || [],
        ts: Date.now()
      };
    } catch (err) {
      messages[messages.length - 1] = {
        role: 'assistant',
        text: `**Lỗi xử lý AI:** ${err.message}\n\nBạn có thể đổi sang **Tra cứu Web (Không cần đăng nhập)** ở góc trên hoặc kiểm tra lại API Key trong **Cài đặt AI**.`,
        actionSpecs: [{ label: `Tìm "${text.slice(0, 22)}" trên Nova Browser`, type: 'openBrowser', url: `nova://search?q=${encodeURIComponent(text)}` }],
        ts: Date.now()
      };
    } finally {
      busy = false;
      persistChat();
      renderMessages();
      os.dynamicIsland?.notify('sparkles', 'Antigravity đã phản hồi', text.slice(0, 32), '#a78bfa');
    }
  }

  const quickPrompts = [
    'Giải thích AI hoạt động thế nào dễ hiểu nhất',
    'Viết code Python kiểm tra số nguyên tố',
    'Tra cứu: Việt Nam',
    'Tạo slide pptx về kế hoạch học tập',
    'Tạo code web giới thiệu bản thân',
    'Mở trình duyệt',
    'ls /Projects'
  ];

  const quickStrip = h('div', { class: 'agy-quick-strip' },
    ...quickPrompts.map((p) => h('button', {
      type: 'button',
      class: 'term-chip',
      onClick: () => sendPrompt(p)
    }, p))
  );

  const toolbar = h('div', { class: 'app-toolbar' },
    appIconEl('antigravity', 22),
    h('strong', null, 'Antigravity AI'),
    modeSel,
    h('div', { class: 'toolbar-spacer' }),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => { showConfig = !showConfig; cfgDrawer.classList.toggle('hidden', !showConfig); if (showConfig) renderConfig(); }
    }, iconEl('sliders', 14), 'Cài đặt API'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => os.openApp('skillhub') }, iconEl('sparkles', 14), '40 Skill'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => { messages = messages.slice(0, 1); persistChat(); renderMessages(); os.toast('Đã làm mới đoạn chat Antigravity'); }
    }, iconEl('trash', 14), 'Chat mới')
  );

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendPrompt(); }
  });

  const composer = h('div', { class: 'agy-composer' },
    inputEl,
    h('button', { type: 'button', class: 'btn btn-primary', onClick: () => sendPrompt() }, iconEl('play', 14), 'Gửi')
  );

  const root = h('div', { class: 'app-antigravity' }, toolbar, cfgDrawer, quickStrip, chatList, composer);
  syncModeSelect();
  renderMessages();

  win = os.wm.open({
    appId: 'antigravity',
    title: 'Antigravity AI Studio',
    icon: 'sparkles',
    width: 880,
    height: 610,
    content: root
  });

  if (opts.prompt) setTimeout(() => sendPrompt(opts.prompt), 120);
  return win;
}
