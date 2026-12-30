// Antigravity Agent Studio inside macOS Nova 5.0
// Modes:
// 1. Built-in Real Workspace Agent (Zero API Key):
//    - Direct OS control (open any of 29 apps, start focus/timer on Dynamic Island, play/pause music,
//      take screenshots, switch theme/layout, save IndexedDB session)
//    - Direct file creation (.pptx, .docx, .xlsx, Web HTML/CSS/JS, Python 3.12)
//    - Real Terminal command execution (ShellSession), recursive VFS search, safe math evaluator (evalMath)
//    - Automatic routing & activation across all 40 Antigravity Skills & 19 Custom Agents
// 2. Live AI API Mode (BYOK: Google Gemini API / OpenAI / OpenRouter / Local Ollama — stored only in browser localStorage)
// 3. Persistent Chat History + Serializable Action Buttons (actions keep working after reload!)

import { h, iconEl, appIconEl, renderMarkdownSafe, formatTime, evalMath } from './utils.js';
import { splitPath } from './vfs.js';
import { routeSkillQuery, SKILLS_AGENTS_CATALOG, activateSkill } from './skills-hub.js';
import { buildPptx, buildDocx, buildXlsx, uint8ToDataUrl, guessMime } from './file-codecs.js';
import { ShellSession } from './shell.js';

export const AGY_CHAT_KEY = 'novaos_agy_chat_v2';
export const AGY_CFG_KEY = 'novaos_agy_cfg_v1';

const DEFAULT_CFG = {
  provider: 'builtin', // 'builtin' | 'gemini' | 'openai'
  apiKey: '',
  model: 'gemini-2.5-flash',
  baseUrl: 'https://api.openai.com/v1'
};

const APP_ALIASES = [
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
  { id: 'browser', name: 'Safari Trình duyệt', rx: /(safari|trình duyệt|browser|chrome)/i },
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

function executeActionSpec(os, spec) {
  if (!spec || !os) return;
  if (spec.type === 'openApp') {
    os.openApp(spec.appId, spec.opts || {});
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

async function callLiveAI(cfg, history, userText, vfsSummary) {
  const sysPrompt =
    'Bạn là Antigravity Agent chạy trực tiếp bên trong máy tính ảo macOS Nova 5.0. ' +
    'Trả lời ngắn gọn, thực chiến bằng tiếng Việt có dấu chuẩn Markdown. ' +
    'Khi viết code, hãy đặt trong khối ```ngôn_ngữ để người dùng bấm 1 chạm lưu thẳng vào Code Studio Pro. ' +
    `Tệp hiện có trong máy tính ảo: ${vfsSummary}`;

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

// Built-in Offline Antigravity Workspace Agent (executes REAL OS, VFS, Shell & Skill actions!)
export async function runBuiltinAgent(os, promptText) {
  const raw = String(promptText || '').trim();
  const low = raw.toLowerCase();
  const actionSpecs = [];

  // 1. Direct Terminal / Shell execution ("/sh ls /Projects", "chạy lệnh tree", "ls /Documents")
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

  // 2. Real Math Calculator ("tính 125*48+300", "250000 * 12", "(12+8)/4")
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

  // 3. Create real PPTX presentation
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
      text: `Đã tạo bài thuyết trình PowerPoint thật **${path}** (3 slide chuẩn 16:9 OOXML) về **${topic}** và lưu vào IndexedDB.\n\nBấm nút bên dưới để mở trình chiếu, chỉnh sửa hoặc xuất file \`.pptx\` về máy thật!`,
      actionSpecs
    };
  }

  // 4. Create real XLSX spreadsheet
  if (/(tạo|làm|viết).*(xlsx|excel|bảng tính|chi tiêu|kế hoạch tuần)/i.test(raw)) {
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

  // 5. Create real DOCX document
  if (/(tạo|làm|viết).*(docx|word|báo cáo|tài liệu)/i.test(raw)) {
    const topic = raw.replace(/^.*?(docx|word|báo cáo|tài liệu)\s*(về|chủ đề|:)?\s*/i, '').trim() || 'Báo cáo tổng hợp';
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

  // 6. Create coding project (Web HTML/CSS/JS or Python)
  if (/(tạo|viết|làm).*(code|web|html|python|py|script|ứng dụng|app|trang)/i.test(raw)) {
    const isPy = /python|\.py\b/i.test(raw);
    const dir = `/Projects/agy_${Date.now().toString(36).slice(-4)}`;
    os.vfs.mkdir(dir, true);
    if (isPy) {
      const p = `${dir}/main.py`;
      const code = `# Khởi tạo bởi Antigravity Agent\n# Yêu cầu: ${raw}\nimport math, datetime\n\nprint("=== Antigravity Python 3.12 ===")\nprint("Thời gian:", datetime.datetime.now().strftime("%d/%m/%Y %H:%M"))\ndata = [i * i for i in range(1, 11)]\nprint("Dãy bình phương 1..10:", data)\nprint("Tổng:", sum(data))\n`;
      os.vfs.writeFile(p, code, 'text/x-python');
      actionSpecs.push({ label: `Mở ${p} trong Code Studio Pro`, type: 'openApp', appId: 'editor', opts: { path: p } });
      return {
        text: `Đã tạo dự án Python 3.12 tại **${p}**:\n\n\`\`\`python\n${code}\`\`\`\nBấm nút bên dưới để mở trong **Code Studio Pro** và bấm **Python 3** để chạy thật bằng WebAssembly!`,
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
      text: `Đã tạo trọn bộ dự án Web 3 tệp tại **${dir}** (\`index.html\`, \`style.css\`, \`app.js\`)!\n\nMở trong **Code Studio Pro** rồi bấm **Xem trước** để chạy live ngay (tự động nạp CSS & JS cùng thư mục).`,
      actionSpecs
    };
  }

  // 7. Live OS Controls (Timer, Music, Screenshot, Theme/Layout, Save Session, Search VFS)
  if (/(lưu phiên|save|sao lưu)/i.test(low)) {
    await os.saveWorkspaceNow?.(true);
    actionSpecs.push({ label: 'Xem ổ đĩa & Sao lưu', type: 'openApp', appId: 'settings', opts: { tab: 'storage' } });
    return {
      text: 'Đã **lưu toàn bộ ổ đĩa IndexedDB**, các cửa sổ đang mở và trạng thái phiên làm việc ngay lập tức! Lần sau bạn mở lại web sẽ tiếp tục đúng chỗ đang làm.',
      actionSpecs
    };
  }

  const timerMatch = low.match(/(?:hẹn giờ|tập trung|pomodoro|đếm ngược)\s*(\d+)\s*(phút|p|giây|s)?/i);
  if (timerMatch) {
    const num = Math.max(1, Math.min(180, Number(timerMatch[1]) || 25));
    const isSec = timerMatch[2] && /giây|s/i.test(timerMatch[2]);
    const isFocus = /tập trung|pomodoro/i.test(low);
    os.smooth?.startTimer(isSec ? num : num * 60, isFocus);
    os.dynamicIsland?.patchLive();
    actionSpecs.push({ label: 'Mở Dynamic Island (Lịch & Hẹn giờ)', type: 'openIsland', tab: 'cal' });
    return {
      text: `Đã bắt đầu **${isFocus ? 'Phiên tập trung' : 'Hẹn giờ'} ${num} ${isSec ? 'giây' : 'phút'}** ngay trên Dynamic Island & thanh trạng thái!`,
      actionSpecs
    };
  }

  if (/(phát nhạc|bật nhạc|tắt nhạc|dừng nhạc|bài tiếp|chuyển bài)/i.test(low)) {
    if (/bài tiếp|chuyển bài/i.test(low)) os.smooth?.nextTrack();
    else if (/tắt nhạc|dừng nhạc/i.test(low)) { if (os.smooth?.media.playing) os.smooth.togglePlay(); }
    else if (!os.smooth?.media.playing) os.smooth?.togglePlay();
    os.dynamicIsland?.patchLive();
    const tr = os.smooth?.media.tracks[os.smooth.media.idx];
    actionSpecs.push({ label: 'Điều khiển nhạc trên Dynamic Island', type: 'openIsland', tab: 'music' });
    return {
      text: os.smooth?.media.playing
        ? `Đang phát nhạc Lo-Fi: **${tr?.title || 'Ambient'}** — hiển thị sóng nhạc trực tiếp trên Dynamic Island!`
        : 'Đã tạm dừng nhạc nền.',
      actionSpecs
    };
  }

  if (/(chụp màn hình|screenshot)/i.test(low)) {
    os.smooth?.captureDesktopScreenshot();
    actionSpecs.push({ label: 'Xem ảnh trên Dynamic Island', type: 'openIsland', tab: 'hw' });
    return { text: 'Đã **chụp màn hình desktop** và đưa thẳng vào **Dynamic Island** & `/Pictures`!', actionSpecs };
  }

  if (/(chế độ sáng|giao diện sáng|light mode)/i.test(low)) {
    os.updateSettings?.({ theme: 'light' });
    return { text: 'Đã chuyển máy tính ảo sang **Chế độ Sáng (Light Mode)**!', actionSpecs };
  }
  if (/(chế độ tối|giao diện tối|dark mode)/i.test(low)) {
    os.updateSettings?.({ theme: 'dark' });
    return { text: 'Đã chuyển máy tính ảo sang **Chế độ Tối (Dark Mode)**!', actionSpecs };
  }
  if (/(đổi.*giao diện|chuyển.*bố cục).*(macos|win11|windows|smooth)/i.test(low)) {
    const nextLayout = /win11|windows/i.test(low) ? 'win11' : (/macos/i.test(low) ? 'macos' : 'smoothpro');
    os.updateSettings?.({ layout: nextLayout });
    return { text: `Đã chuyển giao diện máy tính ảo sang **${nextLayout}**!`, actionSpecs };
  }

  // 8. Search files in VFS
  const findMatch = raw.match(/^(?:tìm tệp|tìm file|liệt kê tệp|xem tệp)\s*(.*)$/i);
  if (findMatch) {
    const q = (findMatch[1] || '').trim().toLowerCase();
    const found = [];
    const walk = (dir) => {
      try {
        for (const item of os.vfs.ls(dir)) {
          if (item.type === 'dir') {
            if (item.path !== '/Trash') walk(item.path);
          } else if (!q || item.name.toLowerCase().includes(q) || item.path.toLowerCase().includes(q)) {
            found.push(item);
          }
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

  // 9. Open any app directly by Vietnamese/English name!
  if (/^(mở|chạy|vào|khởi chạy|bật)(?:\s|$)/i.test(low)) {
    for (const app of APP_ALIASES) {
      if (app.rx.test(raw)) {
        os.openApp?.(app.id);
        actionSpecs.push({ label: `Mở lại ${app.name}`, type: 'openApp', appId: app.id });
        return {
          text: `Đã mở ứng dụng **${app.name}** ngay trên màn hình máy tính ảo!`,
          actionSpecs
        };
      }
    }
  }

  // 10. Auto-route across all 40 Antigravity Skills & 19 Custom Agents!
  const routed = routeSkillQuery(raw);
  if (routed?.primary) {
    const sk = routed.primary;
    actionSpecs.push({ label: `Kích hoạt Skill: ${sk.name}`, type: 'skill', skillId: sk.id });
    if (routed.secondary) {
      actionSpecs.push({ label: `Bổ trợ: ${routed.secondary.name}`, type: 'skill', skillId: routed.secondary.id });
    }
    actionSpecs.push({ label: 'Mở Skill & Agent Hub (40 Skill)', type: 'openApp', appId: 'skillhub', opts: { skillId: sk.id } });
    return {
      text: `**Điều phối Antigravity tự động (${SKILLS_AGENTS_CATALOG.length} Skill):**\n\n` +
        `- **Skill chính:** \`${sk.id}\` — *${sk.name}*\n` +
        (routed.secondary ? `- **Skill bổ trợ:** \`${routed.secondary.id}\` — *${routed.secondary.name}*\n` : '') +
        `- **Mô tả:** ${sk.desc}\n\n` +
        `> Bấm nút **Kích hoạt Skill** bên dưới để mở đúng công cụ ngay. Muốn chat AI tự do như Gemini/ChatGPT? Bấm **Cài đặt AI** góc trên để dán Gemini API Key miễn phí!`,
      actionSpecs
    };
  }

  // Default helpful command guide with clickable actions
  actionSpecs.push({ label: 'Mở Đọc Tệp Pro', type: 'openApp', appId: 'filereader' });
  actionSpecs.push({ label: 'Mở Code Studio Pro', type: 'openApp', appId: 'editor' });
  actionSpecs.push({ label: 'Mở Cài đặt EXE', type: 'openApp', appId: 'exerunner' });
  actionSpecs.push({ label: 'Mở 40 Skill & Agent', type: 'openApp', appId: 'skillhub' });
  return {
    text: `Mình là **Antigravity Agent** đang chạy trực tiếp trong macOS Nova 5.0!\n\nBạn có thể sai mình làm thật ngay (không cần API key):\n- **Tạo tệp thật:** *"Tạo slide pptx về kế hoạch tuần"*, *"Tạo tài liệu docx báo cáo"*, *"Tạo excel chi tiêu"*\n- **Tạo dự án code:** *"Tạo code web giới thiệu bản thân"*, *"Viết code python phân tích"*\n- **Điều khiển PC:** *"Mở đọc tệp"*, *"Mở cài exe"*, *"Tập trung 25 phút"*, *"Phát nhạc"*, *"Chụp màn hình"*, *"Lưu phiên ngay"*\n- **Lệnh & Toán:** *"ls /Projects"*, *"tính 125*48+300"*, *"tìm tệp pptx"*\n- **40 Skill:** *"Ôn thi TOPIK"*, *"Học tiếng Anh"*, *"Sổ tuyến shipper"*, *"Quản lý thu chi"*\n\nHoặc bấm **Cài đặt AI** để gắn **Google Gemini API / OpenAI / Ollama thật**!`,
    actionSpecs
  };
}

export function openAntigravity(os, opts = {}) {
  let cfg = { ...DEFAULT_CFG, ...loadJson(AGY_CFG_KEY, {}) };
  let messages = loadJson(AGY_CHAT_KEY, [
    {
      role: 'assistant',
      ts: Date.now(),
      text: 'Xin chào! **Antigravity Agent Studio** đã sẵn sàng hoạt động thật trên **macOS Nova 5.0**.\n\n- **Chế độ Cục Bộ (chạy ngay không cần Key)**: Sai mình tạo `.pptx`, `.docx`, `.xlsx`, dự án Web/Python, mở bất kỳ ứng dụng nào, chạy lệnh Terminal (`ls`, `tree`), tính toán, bật hẹn giờ/nhạc trên Dynamic Island hoặc điều phối **40 Skill**.\n- **Chế độ AI Live (API Key)**: Bấm **Cài đặt AI** để kết nối trực tiếp **Google Gemini API** (có nút kiểm tra kết nối thật) hoặc **OpenAI / Ollama**.',
      actionSpecs: [
        { label: 'Mở 40 Skill & Agent', type: 'openApp', appId: 'skillhub' },
        { label: 'Mở Code Studio Pro', type: 'openApp', appId: 'editor' },
        { label: 'Mở Đọc Tệp Pro', type: 'openApp', appId: 'filereader' }
      ]
    }
  ]);
  let showConfig = false;
  let busy = false;
  let win = null;

  const chatList = h('div', { class: 'agy-chat-list' });
  const cfgDrawer = h('div', { class: 'agy-cfg-drawer hidden' });
  const modeBadge = h('span', { class: 'agy-mode-badge mono' });
  const inputEl = h('textarea', {
    class: 'agy-input',
    rows: '2',
    placeholder: 'Nhập lệnh cho Antigravity (vd: "Tạo slide pptx về AI", "Mở cài exe", "Tập trung 25 phút", "tính 125*48", "ls /Projects")...'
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

  function updateModeBadge() {
    if (cfg.provider === 'gemini' && cfg.apiKey) modeBadge.textContent = `Gemini Live (${cfg.model})`;
    else if (cfg.provider === 'openai' && (cfg.apiKey || /127\.0\.0\.1|localhost/.test(cfg.baseUrl))) modeBadge.textContent = `AI Live (${cfg.model})`;
    else modeBadge.textContent = 'Agent Cục Bộ (Hoạt động ngay)';
  }

  function renderConfig() {
    cfgDrawer.innerHTML = '';
    const provSel = h('select', { class: 'input' },
      h('option', { value: 'builtin', selected: cfg.provider === 'builtin' }, 'Antigravity Cục Bộ (Không cần API Key — Thực thi lệnh OS & 40 Skill)'),
      h('option', { value: 'gemini', selected: cfg.provider === 'gemini' }, 'Google Gemini API trực tiếp (BYOK — Lưu cục bộ)'),
      h('option', { value: 'openai', selected: cfg.provider === 'openai' }, 'OpenAI / OpenRouter / Ollama tương thích (BYOK)')
    );
    const keyIn = h('input', { type: 'password', class: 'input mono', value: cfg.apiKey || '', placeholder: 'Dán API Key (chỉ lưu localStorage trình duyệt)...' });
    const modelIn = h('input', { type: 'text', class: 'input mono', value: cfg.model || 'gemini-2.5-flash', placeholder: 'vd: gemini-2.5-flash hoặc gpt-4o-mini' });
    const urlIn = h('input', { type: 'text', class: 'input mono', value: cfg.baseUrl || 'https://api.openai.com/v1', placeholder: 'https://api.openai.com/v1 hoặc http://127.0.0.1:11434/v1' });
    const testStatus = h('div', { class: 'settings-hint' }, '');

    const readDraftCfg = () => ({
      provider: provSel.value,
      apiKey: keyIn.value.trim(),
      model: modelIn.value.trim() || (provSel.value === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'),
      baseUrl: urlIn.value.trim() || 'https://api.openai.com/v1'
    });

    cfgDrawer.append(
      h('div', { class: 'agy-cfg-grid' },
        h('label', { class: 'settings-field' }, h('span', null, 'Chế độ động cơ AI'), provSel),
        h('label', { class: 'settings-field' }, h('span', null, 'Tên Model'), modelIn),
        h('label', { class: 'settings-field' }, h('span', null, 'API Key cá nhân (tùy chọn)'), keyIn),
        h('label', { class: 'settings-field' }, h('span', null, 'Base URL (OpenAI / OpenRouter / Ollama)'), urlIn)
      ),
      testStatus,
      h('div', { class: 'settings-row', style: { marginTop: '8px', flexWrap: 'wrap' } },
        h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: () => {
            cfg = readDraftCfg();
            saveJson(AGY_CFG_KEY, cfg);
            updateModeBadge();
            showConfig = false;
            cfgDrawer.classList.add('hidden');
            os.toast(`Đã lưu cấu hình Antigravity (${modeBadge.textContent})`);
          }
        }, iconEl('save', 14), 'Lưu cấu hình'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: async () => {
            const draft = readDraftCfg();
            if (draft.provider === 'builtin') {
              testStatus.textContent = '✅ Agent Cục Bộ đang sẵn sàng (không cần mạng hay API key).';
              return;
            }
            if (draft.provider === 'gemini' && !draft.apiKey) {
              testStatus.textContent = '⚠️ Vui lòng dán Gemini API Key trước khi kiểm tra.';
              return;
            }
            testStatus.textContent = '⏳ Đang gửi yêu cầu kiểm tra kết nối AI...';
            try {
              const out = await callLiveAI(draft, [], 'Trả lời đúng 1 từ: OK', '');
              testStatus.textContent = `✅ Kết nối thành công! Phản hồi: "${out.slice(0, 48)}"`;
            } catch (err) {
              testStatus.textContent = `❌ Lỗi kết nối: ${err.message}`;
            }
          }
        }, iconEl('zap', 14), 'Kiểm tra kết nối AI'),
        h('a', {
          class: 'btn btn-ghost btn-sm',
          href: 'https://aistudio.google.com/apikey',
          target: '_blank',
          rel: 'noopener noreferrer'
        }, iconEl('external', 14), 'Lấy Gemini Key miễn phí'),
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

      // Extract code blocks from AI replies so user can save & open in Code Studio Pro with 1 click!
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
    messages.push({ role: 'assistant', text: '*Antigravity đang xử lý & thực thi...*', ts: Date.now(), actionSpecs: [] });
    renderMessages();

    try {
      let reply;
      const useLive = (cfg.provider === 'gemini' && cfg.apiKey) || (cfg.provider === 'openai' && (cfg.apiKey || /127\.0\.0\.1|localhost/.test(cfg.baseUrl)));
      if (useLive) {
        const vfsFiles = [...os.vfs.ls('/Projects'), ...os.vfs.ls('/Documents')].map((f) => f.path).slice(0, 15).join(', ');
        const aiText = await callLiveAI(cfg, messages.slice(0, -2), text, vfsFiles);
        reply = { text: aiText, actionSpecs: [] };
      } else {
        reply = await runBuiltinAgent(os, text);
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
        text: `**Lỗi kết nối AI:** ${err.message}\n\nBạn có thể kiểm tra lại API Key trong **Cài đặt AI** hoặc chuyển về chế độ **Antigravity Cục Bộ**.`,
        actionSpecs: [],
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
    'Tạo slide pptx về kế hoạch học tập',
    'Tạo code web giới thiệu bản thân',
    'Tạo excel quản lý chi tiêu',
    'Tập trung 25 phút',
    'Mở cài đặt exe',
    'ls /Projects',
    'Lưu phiên ngay'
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
    h('strong', null, 'Antigravity Studio'),
    modeBadge,
    h('div', { class: 'toolbar-spacer' }),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => { showConfig = !showConfig; cfgDrawer.classList.toggle('hidden', !showConfig); if (showConfig) renderConfig(); }
    }, iconEl('sliders', 14), 'Cài đặt AI'),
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
  updateModeBadge();
  renderMessages();

  win = os.wm.open({
    appId: 'antigravity',
    title: 'Antigravity Agent Studio',
    icon: 'sparkles',
    width: 860,
    height: 600,
    content: root
  });

  if (opts.prompt) setTimeout(() => sendPrompt(opts.prompt), 120);
  return win;
}
