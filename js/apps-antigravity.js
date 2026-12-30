// Antigravity All-in-One AI Hub inside Windows 11 Pro / macOS Nova Virtual PC
// Supports ALL major modern AIs (Zero Hardcoded Secrets!):
// - ChatGPT (OpenAI: GPT-4o, GPT-4o Mini, GPT-4.1, o3-mini)
// - DeepSeek (DeepSeek V3 Chat, DeepSeek R1 Reasoner)
// - Claude (Anthropic: Claude Sonnet 4, Claude 3.7 Sonnet, Claude 3.5 Haiku)
// - Google Gemini (Gemini 2.5 Flash, Gemini 2.5 Pro)
// - xAI Grok (Grok 3 Mini, Grok 3)
// - Meta Llama 3.3 70B, Alibaba Qwen 2.5 72B, Mistral Large
// - Live 500+ Puter.js Model Browser + Automatic Live Web Search Fallback + BYOK API Presets

import { h, iconEl, appIconEl, renderMarkdownSafe, formatTime, evalMath } from './utils.js';
import { splitPath } from './vfs.js';
import { routeSkillQuery, SKILLS_AGENTS_CATALOG, activateSkill } from './skills-hub.js';
import { buildPptx, buildDocx, buildXlsx, uint8ToDataUrl, guessMime } from './file-codecs.js';
import { ShellSession } from './shell.js';
import { callPuterAI, listPuterModels, searchLiveWeb, formatLiveWebAnswer } from './web-search.js?v=6.0';

export const AGY_CHAT_KEY = 'novaos_agy_chat_v4';
export const AGY_CFG_KEY = 'novaos_agy_cfg_v3';

export const AI_MODEL_GROUPS = [
  {
    group: 'ChatGPT (OpenAI)',
    chip: 'ChatGPT',
    models: [
      { key: 'puter:gpt-4o-mini', label: 'ChatGPT — GPT-4o Mini (Nhanh)', provider: 'puter', model: 'gpt-4o-mini' },
      { key: 'puter:gpt-4o', label: 'ChatGPT — GPT-4o (Toàn năng)', provider: 'puter', model: 'gpt-4o' },
      { key: 'puter:gpt-4.1', label: 'ChatGPT — GPT-4.1 (Code & Văn bản)', provider: 'puter', model: 'gpt-4.1' },
      { key: 'puter:o3-mini', label: 'OpenAI — o3-mini (Suy luận)', provider: 'puter', model: 'o3-mini' }
    ]
  },
  {
    group: 'DeepSeek',
    chip: 'DeepSeek',
    models: [
      { key: 'puter:deepseek-chat', label: 'DeepSeek V3 (Chat & Code)', provider: 'puter', model: 'deepseek-chat' },
      { key: 'puter:deepseek-reasoner', label: 'DeepSeek R1 (Suy luận sâu)', provider: 'puter', model: 'deepseek-reasoner' }
    ]
  },
  {
    group: 'Claude (Anthropic)',
    chip: 'Claude',
    models: [
      { key: 'puter:claude-sonnet-4', label: 'Claude Sonnet 4 (Đỉnh nhất)', provider: 'puter', model: 'claude-sonnet-4' },
      { key: 'puter:claude-3-7-sonnet', label: 'Claude 3.7 Sonnet (Suy luận)', provider: 'puter', model: 'claude-3-7-sonnet' },
      { key: 'puter:claude-3-5-haiku', label: 'Claude 3.5 Haiku (Siêu nhanh)', provider: 'puter', model: 'claude-3-5-haiku' }
    ]
  },
  {
    group: 'Google Gemini',
    chip: 'Gemini',
    models: [
      { key: 'puter:gemini-2.5-flash', label: 'Gemini 2.5 Flash (Tiếng Việt mượt)', provider: 'puter', model: 'gemini-2.5-flash' },
      { key: 'puter:gemini-2.5-pro', label: 'Gemini 2.5 Pro (Chuyên sâu)', provider: 'puter', model: 'gemini-2.5-pro' }
    ]
  },
  {
    group: 'xAI Grok',
    chip: 'Grok',
    models: [
      { key: 'puter:x-ai/grok-3-mini', label: 'Grok 3 Mini (Sắc bén)', provider: 'puter', model: 'x-ai/grok-3-mini' },
      { key: 'puter:x-ai/grok-3', label: 'Grok 3 (Toàn diện)', provider: 'puter', model: 'x-ai/grok-3' }
    ]
  },
  {
    group: 'Llama • Qwen • Mistral',
    chip: 'Llama/Qwen',
    models: [
      { key: 'puter:meta-llama/llama-3.3-70b-instruct', label: 'Meta Llama 3.3 70B', provider: 'puter', model: 'meta-llama/llama-3.3-70b-instruct' },
      { key: 'puter:qwen/qwen-2.5-72b-instruct', label: 'Alibaba Qwen 2.5 72B', provider: 'puter', model: 'qwen/qwen-2.5-72b-instruct' },
      { key: 'puter:mistralai/mistral-large', label: 'Mistral Large', provider: 'puter', model: 'mistralai/mistral-large' }
    ]
  },
  {
    group: 'Không cần đăng nhập / Offline',
    chip: 'Tra cứu Web',
    models: [
      { key: 'websearch:live', label: 'Tra cứu Web Trực Tiếp (Không login)', provider: 'websearch', model: 'live-web' },
      { key: 'builtin:local', label: 'Agent Cục Bộ (Lệnh Win 11 & 40 Skill)', provider: 'builtin', model: 'local' }
    ]
  }
];

const ALL_PRESET_MODELS = AI_MODEL_GROUPS.flatMap((g) => g.models);

const BYOK_PRESETS = [
  { name: 'DeepSeek API', provider: 'openai', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat', keyUrl: 'https://platform.deepseek.com/api_keys' },
  { name: 'ChatGPT (OpenAI)', provider: 'openai', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', keyUrl: 'https://platform.openai.com/api-keys' },
  { name: 'Google Gemini', provider: 'gemini', baseUrl: '', model: 'gemini-2.5-flash', keyUrl: 'https://aistudio.google.com/apikey' },
  { name: 'OpenRouter (Claude/Grok)', provider: 'openai', baseUrl: 'https://openrouter.ai/api/v1', model: 'anthropic/claude-sonnet-4', keyUrl: 'https://openrouter.ai/keys' },
  { name: 'xAI Grok', provider: 'openai', baseUrl: 'https://api.x.ai/v1', model: 'grok-3-mini', keyUrl: 'https://console.x.ai/' },
  { name: 'Groq (Llama siêu tốc)', provider: 'openai', baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile', keyUrl: 'https://console.groq.com/keys' },
  { name: 'Ollama Cục bộ', provider: 'openai', baseUrl: 'http://127.0.0.1:11434/v1', model: 'llama3.2', keyUrl: 'https://ollama.com/' }
];

const DEFAULT_CFG = {
  provider: 'puter',
  apiKey: '',
  model: 'gpt-4o-mini',
  baseUrl: 'https://api.openai.com/v1'
};

const APP_ALIASES = [
  { id: 'browser', name: 'Google Chrome', rx: /(chrome|google chrome|trình duyệt|safari|browser|tìm kiếm web)/i },
  { id: 'filereader', name: 'Đọc Tệp Pro', rx: /(đọc tệp|đọc file|file reader|filereader|pdf|xem zip)/i },
  { id: 'exerunner', name: 'Cài đặt EXE & x86/DOS', rx: /(cài.*exe|chạy.*exe|exerunner|dosbox|wine)/i },
  { id: 'keynote', name: 'PowerPoint (Keynote)', rx: /(keynote|powerpoint|pptx|slide)/i },
  { id: 'word', name: 'Word (Pages)', rx: /(pages|nova word|\bword\b|docx)/i },
  { id: 'sheet', name: 'Excel (Numbers)', rx: /(numbers|nova sheet|\bexcel\b|xlsx|bảng tính)/i },
  { id: 'editor', name: 'Code Studio Pro', rx: /(code studio|lập trình|\bide\b|vscode|trình sửa code)/i },
  { id: 'explorer', name: 'File Explorer', rx: /(file explorer|finder|explorer|quản lý tệp|thư mục|ổ đĩa)/i },
  { id: 'terminal', name: 'Terminal', rx: /(terminal|dòng lệnh|\bcmd\b|bash|powershell)/i },
  { id: 'linuxvm', name: 'Linux VM x86', rx: /(linux|máy ảo|v86|\bvm\b)/i },
  { id: 'skillhub', name: 'Skill & Agent Hub', rx: /(skill hub|40 skill|agent hub|kỹ năng)/i },
  { id: 'music', name: 'Nhạc & Lo-Fi', rx: /(ứng dụng nhạc|app nhạc|nghe nhạc|\bmusic\b)/i },
  { id: 'paint', name: 'Paint Studio', rx: /(\bpaint\b|vẽ tranh|bảng vẽ)/i },
  { id: 'notes', name: 'Ghi chú', rx: /(ghi chú|\bnotes\b|notepad)/i },
  { id: 'calendar', name: 'Lịch', rx: /(ứng dụng lịch|mở lịch|\bcalendar\b)/i },
  { id: 'weather', name: 'Thời tiết', rx: /(thời tiết|weather)/i },
  { id: 'calculator', name: 'Máy tính bỏ túi', rx: /(máy tính bỏ túi|calculator|app máy tính)/i },
  { id: 'camera', name: 'Camera', rx: /(camera|máy ảnh)/i },
  { id: 'taskmgr', name: 'Task Manager', rx: /(task manager|giám sát|tiến trình)/i },
  { id: 'appstore', name: 'Microsoft Store / App Store', rx: /(app store|microsoft store|kho ứng dụng|cửa hàng)/i },
  { id: 'settings', name: 'Cài đặt Windows 11', rx: /(cài đặt|settings|tùy chỉnh)/i },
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

function buildSysPrompt(vfsSummary, modelName) {
  return (
    `Bạn là trợ lý AI (${modelName}) chạy trong Antigravity AI Hub trên máy tính ảo Windows 11 Pro. ` +
    'Trả lời tự nhiên, chính xác, hữu ích bằng tiếng Việt có dấu chuẩn Markdown. ' +
    'Khi viết code, hãy đặt trong khối ```ngôn_ngữ để người dùng bấm 1 chạm lưu vào Code Studio Pro. ' +
    `Các tệp hiện có trên máy tính ảo: ${vfsSummary || '(trống)'}`
  );
}

function executeActionSpec(os, spec) {
  if (!spec || !os) return;
  if (spec.type === 'openApp') os.openApp(spec.appId, spec.opts || {});
  else if (spec.type === 'openBrowser') os.openApp('browser', { url: spec.url });
  else if (spec.type === 'openPath') os.openPath(spec.path);
  else if (spec.type === 'skill') activateSkill(os, spec.skillId);
  else if (spec.type === 'saveSession') os.saveWorkspaceNow?.(true);
  else if (spec.type === 'openIsland') os.dynamicIsland?.openTab(spec.tab || 'ctrl');
}

async function callDirectKeyAI(cfg, history, userText, vfsSummary) {
  const sysPrompt = buildSysPrompt(vfsSummary, cfg.model);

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
      body: JSON.stringify({ systemInstruction: { parts: [{ text: sysPrompt }] }, contents })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
    const out = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    if (!out) throw new Error('Gemini không trả về nội dung');
    return out;
  }

  // OpenAI / DeepSeek / OpenRouter (Claude/Grok) / Groq / Ollama compatible endpoint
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

// Step 1 of Hybrid Engine: direct PC / VFS / Office / Shell / Math commands run locally in 0ms;
// returns null for general Q&A so ChatGPT / DeepSeek / Claude / Gemini / Grok / Llama handle it!
export async function tryWorkspaceCommand(os, promptText) {
  const raw = String(promptText || '').trim();
  const low = raw.toLowerCase();
  const actionSpecs = [];

  const shMatch = raw.match(/^(?:\/sh|chạy lệnh|terminal:)\s+(.+)$/i)
    || raw.match(/^((?:ls|dir|pwd|tree|cat|mkdir|touch|echo|whoami|date|uname|df|neofetch|help)(?:\s+.*)?)$/i);
  if (shMatch) {
    const cmdLine = shMatch[1].trim();
    const shell = new ShellSession({ vfs: os.vfs, wm: os.wm, os });
    const out = await shell.execute(cmdLine);
    const outText = String(out?.output || out?.error || '(Lệnh hoàn tất, không có đầu ra)').trim();
    actionSpecs.push({ label: 'Mở Terminal', type: 'openApp', appId: 'terminal' });
    return { text: `Đã thực thi lệnh \`${cmdLine}\` trực tiếp trên ổ đĩa ảo:\n\n\`\`\`text\n${outText}\n\`\`\``, actionSpecs };
  }

  const mathMatch = raw.match(/^(?:tính|calc|kết quả|=)\s+([0-9+\-*/().%\s^]+)$/i)
    || (/^[0-9\s()+\-*/.^%]+$/.test(raw) && /[+\-*/^]/.test(raw) ? [raw, raw] : null);
  if (mathMatch) {
    const expr = mathMatch[1].replace(/%/g, '/100').trim();
    try {
      const val = evalMath(expr);
      actionSpecs.push({ label: 'Mở Máy tính bỏ túi', type: 'openApp', appId: 'calculator' });
      return { text: `**Kết quả tính toán:**\n\n\`${mathMatch[1].trim()}\` = **${Number(val).toLocaleString('vi-VN')}**`, actionSpecs };
    } catch { /* fall through */ }
  }

  const webCmd = raw.match(/^(?:tìm kiếm|search|google|bing|tra cứu)\s*:?\s+(.+)$/i);
  if (webCmd) {
    const q = webCmd[1].trim();
    const res = await searchLiveWeb(q);
    actionSpecs.push({ label: `Mở "${q.slice(0, 22)}" trong Chrome`, type: 'openBrowser', url: `nova://search?q=${encodeURIComponent(q)}` });
    if (res.summary) actionSpecs.push({ label: `Đọc bài "${res.summary.title.slice(0, 22)}"`, type: 'openBrowser', url: res.summary.novaUrl });
    return { text: formatLiveWebAnswer(res), actionSpecs };
  }

  if (/(tạo|làm|viết).*(pptx|slide|powerpoint|thuyết trình)/i.test(raw)) {
    const topic = raw.replace(/^.*?(pptx|slide|powerpoint|thuyết trình)\s*(về|chủ đề|:)?\s*/i, '').trim() || 'Kế hoạch & Ý tưởng Mới';
    const deck = {
      theme: 'sequoia',
      slides: [
        { title: topic, subtitle: 'Khởi tạo bởi Antigravity AI • Windows 11 Pro', bullets: 'Mục tiêu chính & bối cảnh thực tế\nGiải pháp đề xuất và giá trị nổi bật\nLộ trình hành động rõ ràng' },
        { title: 'Phân tích & Giải pháp', subtitle: 'Trọng tâm triển khai', bullets: 'Xác định bài toán cốt lõi cần giải quyết\nÁp dụng công cụ tự động hóa và tối ưu nguồn lực\nĐo lường kết quả theo mốc cụ thể' },
        { title: 'Kế hoạch hành động', subtitle: 'Bước tiếp theo', bullets: 'Tuần 1: Hoàn thiện đặc tả và bản mẫu thử nghiệm\nTuần 2: Kiểm thử thực tế và tinh chỉnh\nTuần 3: Triển khai chính thức và tổng kết' }
      ]
    };
    const bytes = await buildPptx(deck);
    const path = os.vfs.uniquePath('/Documents', `${slugify(topic, 'slide_moi')}.pptx`);
    os.vfs.writeFile(path, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.presentationml.presentation'), 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    actionSpecs.push({ label: `Mở ${splitPath(path).name} trong PowerPoint`, type: 'openApp', appId: 'keynote', opts: { path } });
    actionSpecs.push({ label: 'Đọc bằng Đọc Tệp Pro', type: 'openApp', appId: 'filereader', opts: { path } });
    return { text: `Đã tạo bài thuyết trình PowerPoint thật **${path}** (3 slide chuẩn 16:9 OOXML) về **${topic}** và lưu vào IndexedDB.`, actionSpecs };
  }

  if (/(tạo|làm|viết).*(xlsx|excel|bảng tính)/i.test(raw)) {
    const topic = raw.replace(/^.*?(xlsx|excel|bảng tính)\s*(về|chủ đề|:)?\s*/i, '').trim() || 'Bang_tinh_AI';
    const rows = [
      ['Hạng mục', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Ghi chú'],
      ['Mục tiêu 1', '2', '150000', '300000', 'Ưu tiên cao'],
      ['Mục tiêu 2', '5', '80000', '400000', 'Đang triển khai'],
      ['Mục tiêu 3', '1', '250000', '250000', 'Dự phòng'],
      ['Tổng cộng', '', '', '950000', 'Tạo bởi Antigravity AI']
    ];
    const bytes = await buildXlsx(rows, 'DuLieu');
    const path = os.vfs.uniquePath('/Documents', `${slugify(topic, 'bang_tinh')}.xlsx`);
    os.vfs.writeFile(path, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    actionSpecs.push({ label: `Mở ${splitPath(path).name} trong Excel`, type: 'openApp', appId: 'sheet', opts: { path } });
    return { text: `Đã tạo bảng tính Excel thật **${path}** (định dạng \`.xlsx\` chuẩn OOXML) và lưu vào IndexedDB!`, actionSpecs };
  }

  if (/(tạo|làm|viết).*(docx|word|tài liệu word)/i.test(raw)) {
    const topic = raw.replace(/^.*?(docx|word|tài liệu word)\s*(về|chủ đề|:)?\s*/i, '').trim() || 'Báo cáo tổng hợp';
    const html = `<h1>${topic}</h1><p>Tài liệu được khởi tạo nhanh bởi <strong>Antigravity AI</strong> trên Windows 11 Pro.</p><h2>1. Tóm tắt mục tiêu</h2><ul><li>Nội dung cốt lõi rõ ràng, mạch lạc.</li><li>Sẵn sàng chỉnh sửa và xuất file .DOCX thật mở bằng Microsoft Word.</li></ul>`;
    const bytes = await buildDocx(html, topic);
    const path = os.vfs.uniquePath('/Documents', `${slugify(topic, 'tai_lieu')}.docx`);
    os.vfs.writeFile(path, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    actionSpecs.push({ label: `Mở ${splitPath(path).name} trong Word`, type: 'openApp', appId: 'word', opts: { path } });
    return { text: `Đã tạo tài liệu Word thật **${path}** về **${topic}** và lưu bền vững vào IndexedDB.`, actionSpecs };
  }

  if (/^(tạo|lập trình)\s+(dự án|project|code\s+web|web|file\s+python|code\s+python)/i.test(raw)) {
    const isPy = /python|\.py\b/i.test(raw);
    const dir = `/Projects/agy_${Date.now().toString(36).slice(-4)}`;
    os.vfs.mkdir(dir, true);
    if (isPy) {
      const p = `${dir}/main.py`;
      const code = `# Khởi tạo bởi Antigravity AI\n# Yêu cầu: ${raw}\nimport math, datetime\n\nprint("=== Antigravity Python 3.12 ===")\nprint("Thời gian:", datetime.datetime.now().strftime("%d/%m/%Y %H:%M"))\ndata = [i * i for i in range(1, 11)]\nprint("Dãy bình phương 1..10:", data)\nprint("Tổng:", sum(data))\n`;
      os.vfs.writeFile(p, code, 'text/x-python');
      actionSpecs.push({ label: `Mở ${p} trong Code Studio Pro`, type: 'openApp', appId: 'editor', opts: { path: p } });
      return { text: `Đã tạo dự án Python 3.12 tại **${p}**:\n\n\`\`\`python\n${code}\`\`\``, actionSpecs };
    }
    const htmlPath = `${dir}/index.html`, cssPath = `${dir}/style.css`, jsPath = `${dir}/app.js`;
    os.vfs.writeFile(htmlPath, `<!DOCTYPE html>\n<html lang="vi">\n<head><meta charset="UTF-8"><title>Dự án Web</title><link rel="stylesheet" href="style.css"></head>\n<body><main class="card"><span class="tag">Windows 11 × AI Studio</span><h1>Dự án Web mới</h1><p>${raw.replace(/</g, '&lt;')}</p><button id="act">Chạy tương tác</button><div id="out"></div></main><script src="app.js"></script></body>\n</html>`, 'text/html');
    os.vfs.writeFile(cssPath, `body{margin:0;min-height:100vh;display:grid;place-items:center;background:linear-gradient(135deg,#071636,#1d4ed8);color:#f8fafc;font-family:system-ui,sans-serif}.card{background:rgba(15,23,42,.88);border:1px solid rgba(148,163,184,.28);border-radius:16px;padding:28px;max-width:400px;text-align:center}.tag{display:inline-block;padding:4px 10px;border-radius:99px;background:rgba(56,189,248,.18);color:#38bdf8;font-size:12px;font-weight:700}button{margin-top:14px;padding:10px 18px;border:0;border-radius:10px;background:#38bdf8;color:#060b16;font-weight:700;cursor:pointer}#out{margin-top:12px;color:#34d399;font-weight:600}`, 'text/css');
    os.vfs.writeFile(jsPath, `let n = 0;\ndocument.getElementById('act')?.addEventListener('click', () => { n++; document.getElementById('out').textContent = 'Chạy mượt lần #' + n; });\n`, 'application/javascript');
    actionSpecs.push({ label: 'Mở dự án trong Code Studio Pro', type: 'openApp', appId: 'editor', opts: { tabs: [{ path: htmlPath }, { path: cssPath }, { path: jsPath }], activeTab: htmlPath } });
    return { text: `Đã tạo trọn bộ dự án Web 3 tệp tại **${dir}** (\`index.html\`, \`style.css\`, \`app.js\`)!`, actionSpecs };
  }

  if (/^(lưu phiên|save|sao lưu)/i.test(low)) {
    await os.saveWorkspaceNow?.(true);
    actionSpecs.push({ label: 'Xem ổ đĩa & Sao lưu', type: 'openApp', appId: 'settings', opts: { tab: 'storage' } });
    return { text: 'Đã **lưu toàn bộ ổ đĩa IndexedDB**, cửa sổ đang mở và trạng thái phiên làm việc!', actionSpecs };
  }

  const timerMatch = low.match(/^(?:hẹn giờ|tập trung|pomodoro|đếm ngược)\s*(\d+)\s*(phút|p|giây|s)?/i);
  if (timerMatch) {
    const num = Math.max(1, Math.min(180, Number(timerMatch[1]) || 25));
    const isSec = timerMatch[2] && /giây|s/i.test(timerMatch[2]);
    const isFocus = /tập trung|pomodoro/i.test(low);
    os.smooth?.startTimer(isSec ? num : num * 60, isFocus);
    os.dynamicIsland?.patchLive();
    actionSpecs.push({ label: 'Mở Dynamic Island', type: 'openIsland', tab: 'cal' });
    return { text: `Đã bắt đầu **${isFocus ? 'Phiên tập trung' : 'Hẹn giờ'} ${num} ${isSec ? 'giây' : 'phút'}** ngay trên Dynamic Island!`, actionSpecs };
  }

  if (/^(phát nhạc|bật nhạc|tắt nhạc|dừng nhạc|bài tiếp|chuyển bài)/i.test(low)) {
    if (/bài tiếp|chuyển bài/i.test(low)) os.smooth?.nextTrack();
    else if (/tắt nhạc|dừng nhạc/i.test(low)) { if (os.smooth?.media.playing) os.smooth.togglePlay(); }
    else if (!os.smooth?.media.playing) os.smooth?.togglePlay();
    os.dynamicIsland?.patchLive();
    const tr = os.smooth?.media.tracks[os.smooth.media.idx];
    actionSpecs.push({ label: 'Điều khiển nhạc trên Dynamic Island', type: 'openIsland', tab: 'music' });
    return { text: os.smooth?.media.playing ? `Đang phát nhạc Lo-Fi: **${tr?.title || 'Ambient'}**!` : 'Đã tạm dừng nhạc nền.', actionSpecs };
  }

  if (/^(chụp màn hình|screenshot)/i.test(low)) {
    os.smooth?.captureDesktopScreenshot();
    actionSpecs.push({ label: 'Xem ảnh trên Dynamic Island', type: 'openIsland', tab: 'hw' });
    return { text: 'Đã **chụp màn hình** và đưa thẳng vào **Dynamic Island** & `/Pictures`!', actionSpecs };
  }

  if (/^(chế độ sáng|giao diện sáng|light mode)/i.test(low)) {
    os.updateSettings?.({ theme: 'light' });
    return { text: 'Đã chuyển sang **Chế độ Sáng (Light Mode)**!', actionSpecs };
  }
  if (/^(chế độ tối|giao diện tối|dark mode)/i.test(low)) {
    os.updateSettings?.({ theme: 'dark' });
    return { text: 'Đã chuyển sang **Chế độ Tối (Dark Mode)**!', actionSpecs };
  }
  if (/^(đổi.*giao diện|chuyển.*bố cục).*(macos|win11|windows|smooth)/i.test(low)) {
    const nextLayout = /macos/i.test(low) ? 'macos' : (/smooth/i.test(low) ? 'smoothpro' : 'win11');
    os.updateSettings?.({ layout: nextLayout });
    return { text: `Đã chuyển giao diện hệ điều hành sang **${nextLayout === 'win11' ? 'Windows 11' : nextLayout}**!`, actionSpecs };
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
      text: found.length ? `Tìm thấy **${found.length} tệp**:\n` + top.map((f) => `- \`${f.path}\``).join('\n') : `Không tìm thấy tệp nào khớp "${q}".`,
      actionSpecs
    };
  }

  if (/^(mở|chạy|vào|khởi chạy|bật)(?:\s|$)/i.test(low)) {
    for (const app of APP_ALIASES) {
      if (app.rx.test(raw)) {
        os.openApp?.(app.id);
        actionSpecs.push({ label: `Mở lại ${app.name}`, type: 'openApp', appId: app.id });
        return { text: `Đã mở **${app.name}** ngay trên màn hình Windows 11!`, actionSpecs };
      }
    }
  }

  return null;
}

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
      text: `**Điều phối Antigravity (${SKILLS_AGENTS_CATALOG.length} Skill):**\n- **Chính:** \`${sk.id}\` — *${sk.name}*\n- **Mô tả:** ${sk.desc}`,
      actionSpecs
    };
  }

  actionSpecs.push({ label: `Tìm "${raw.slice(0, 20)}" trên Chrome`, type: 'openBrowser', url: `nova://search?q=${encodeURIComponent(raw)}` });
  return { text: 'Đang ở chế độ **Offline**. Bấm chọn **ChatGPT / DeepSeek / Claude / Gemini / Grok** ở thanh trên để hỏi đáp AI trực tuyến!', actionSpecs };
}

export function openAntigravity(os, opts = {}) {
  let cfg = { ...DEFAULT_CFG, ...loadJson(AGY_CFG_KEY, {}) };
  let messages = loadJson(AGY_CHAT_KEY, [
    {
      role: 'assistant',
      ts: Date.now(),
      text: 'Xin chào! **Antigravity All-in-One AI Hub** đã gom đủ **mọi AI hàng đầu hiện nay** ngay trên **Windows 11 Pro**:\n\n- **ChatGPT (GPT-4o / GPT-4.1 / o3-mini)** · **DeepSeek (V3 & R1)** · **Claude (Sonnet 4 / 3.7 / Haiku)** · **Google Gemini (2.5 Flash & Pro)** · **xAI Grok 3** · **Meta Llama 3.3** · **Qwen 2.5** · **Mistral Large**.\n- Bấm 1 chạm vào các thẻ AI ngay phía trên để đổi mô hình tức thì (chạy qua Puter AI Cloud không cần tạo key nhà phát triển, tự động dự phòng **Tra cứu Web trực tiếp** nếu mạng chặn popup).\n- Cũng hỗ trợ dán **API Key riêng** (DeepSeek / OpenAI / Gemini / OpenRouter / Grok / Groq / Ollama) trong nút **Cài đặt API**.',
      actionSpecs: [
        { label: 'Mở Google Chrome', type: 'openApp', appId: 'browser' },
        { label: 'Mở Code Studio Pro', type: 'openApp', appId: 'editor' },
        { label: 'Mở 40 Skill & Agent', type: 'openApp', appId: 'skillhub' }
      ]
    }
  ]);
  let showConfig = false;
  let busy = false;
  let extraPuterModels = [];

  const chatList = h('div', { class: 'agy-chat-list' });
  const cfgDrawer = h('div', { class: 'agy-cfg-drawer hidden' });
  const modeSel = h('select', { class: 'input word-select agy-model-sel', title: 'Chọn mô hình AI (ChatGPT, DeepSeek, Claude, Gemini, Grok, Llama...)' });
  const aiChipsBar = h('div', { class: 'agy-ai-chips' });
  const inputEl = h('textarea', {
    class: 'agy-input',
    rows: '2',
    placeholder: 'Hỏi ChatGPT / DeepSeek / Claude / Gemini / Grok hoặc ra lệnh cho Windows 11...'
  });

  function persistChat() {
    saveJson(
      AGY_CHAT_KEY,
      messages.slice(-40).map(({ role, text, ts, modelTag, actionSpecs }) => ({
        role, text, ts, modelTag: modelTag || '', actionSpecs: Array.isArray(actionSpecs) ? actionSpecs : []
      }))
    );
  }

  function applyQuickModel(provider, model, labelText = '') {
    cfg = { ...cfg, provider, model };
    saveJson(AGY_CFG_KEY, cfg);
    syncModeSelect();
    renderAiChips();
    os.toast(`Đã chọn AI: ${labelText || model}`);
  }

  function syncModeSelect() {
    modeSel.innerHTML = '';
    let matched = false;
    for (const grp of AI_MODEL_GROUPS) {
      const og = h('optgroup', { label: grp.group });
      for (const m of grp.models) {
        const sel = cfg.provider === m.provider && (m.provider !== 'puter' || cfg.model === m.model);
        if (sel) matched = true;
        og.appendChild(h('option', { value: m.key, selected: sel }, m.label));
      }
      modeSel.appendChild(og);
    }
    if (extraPuterModels.length) {
      const og = h('optgroup', { label: `Model Puter bổ sung (${extraPuterModels.length})` });
      for (const em of extraPuterModels) {
        const k = `puter:${em.id}`;
        const sel = cfg.provider === 'puter' && cfg.model === em.id;
        if (sel) matched = true;
        og.appendChild(h('option', { value: k, selected: sel }, em.name));
      }
      modeSel.appendChild(og);
    }
    if (!matched) {
      modeSel.appendChild(h('option', { value: 'custom', selected: true }, `API Riêng (${cfg.provider}): ${cfg.model}`));
    }
  }

  function renderAiChips() {
    aiChipsBar.innerHTML = '';
    const chipItems = [
      { label: 'ChatGPT 4o', provider: 'puter', model: 'gpt-4o-mini' },
      { label: 'DeepSeek V3', provider: 'puter', model: 'deepseek-chat' },
      { label: 'DeepSeek R1', provider: 'puter', model: 'deepseek-reasoner' },
      { label: 'Claude 4', provider: 'puter', model: 'claude-sonnet-4' },
      { label: 'Gemini 2.5', provider: 'puter', model: 'gemini-2.5-flash' },
      { label: 'Grok 3', provider: 'puter', model: 'x-ai/grok-3-mini' },
      { label: 'Llama 3.3', provider: 'puter', model: 'meta-llama/llama-3.3-70b-instruct' },
      { label: 'Qwen 2.5', provider: 'puter', model: 'qwen/qwen-2.5-72b-instruct' },
      { label: 'Mistral', provider: 'puter', model: 'mistralai/mistral-large' },
      { label: 'Tra cứu Web', provider: 'websearch', model: 'live-web' }
    ];
    for (const c of chipItems) {
      const active = cfg.provider === c.provider && (c.provider !== 'puter' || cfg.model === c.model);
      aiChipsBar.appendChild(h('button', {
        type: 'button',
        class: `term-chip ${active ? 'active' : ''}`,
        onClick: () => applyQuickModel(c.provider, c.model, c.label)
      }, c.label));
    }
  }

  modeSel.addEventListener('change', () => {
    const val = modeSel.value;
    const preset = ALL_PRESET_MODELS.find((m) => m.key === val);
    if (preset) { applyQuickModel(preset.provider, preset.model, preset.label); return; }
    if (val.startsWith('puter:')) applyQuickModel('puter', val.slice(6), val.slice(6));
  });

  function renderConfig() {
    cfgDrawer.innerHTML = '';
    const provSel = h('select', { class: 'input' },
      h('option', { value: 'puter', selected: cfg.provider === 'puter' }, 'AI Cloud Miễn Phí (Puter — ChatGPT / DeepSeek / Claude / Gemini / Grok / Llama)'),
      h('option', { value: 'websearch', selected: cfg.provider === 'websearch' }, 'Tra cứu Web Trực Tiếp (Wikipedia VI/EN + GitHub + StackOverflow, không login)'),
      h('option', { value: 'gemini', selected: cfg.provider === 'gemini' }, 'Google Gemini API riêng (BYOK)'),
      h('option', { value: 'openai', selected: cfg.provider === 'openai' }, 'API chuẩn OpenAI riêng (DeepSeek / OpenAI / OpenRouter / Grok / Groq / Ollama)'),
      h('option', { value: 'builtin', selected: cfg.provider === 'builtin' }, 'Agent Cục Bộ (Offline — Lệnh Win 11 & 40 Skill)')
    );
    const keyIn = h('input', { type: 'password', class: 'input mono', value: cfg.apiKey || '', placeholder: 'Chỉ cần khi dùng API Key riêng (lưu localStorage trình duyệt)...' });
    const modelIn = h('input', { type: 'text', class: 'input mono', value: cfg.model || 'gpt-4o-mini', placeholder: 'gpt-4o-mini / deepseek-chat / claude-sonnet-4 / gemini-2.5-flash...' });
    const urlIn = h('input', { type: 'text', class: 'input mono', value: cfg.baseUrl || 'https://api.openai.com/v1', placeholder: 'https://api.deepseek.com/v1 hoặc https://openrouter.ai/api/v1' });
    const testStatus = h('div', { class: 'settings-hint' }, 'Bấm chọn nhanh nhà cung cấp bên dưới để tự điền sẵn cấu hình API chuẩn:');

    const readDraftCfg = () => ({
      provider: provSel.value,
      apiKey: keyIn.value.trim(),
      model: modelIn.value.trim() || 'gpt-4o-mini',
      baseUrl: urlIn.value.trim() || 'https://api.openai.com/v1'
    });

    const presetRow = h('div', { class: 'agy-quick-strip', style: { padding: '4px 0 8px', borderBottom: '0' } },
      ...BYOK_PRESETS.map((pr) => h('button', {
        type: 'button', class: 'term-chip',
        onClick: () => {
          provSel.value = pr.provider;
          modelIn.value = pr.model;
          if (pr.baseUrl) urlIn.value = pr.baseUrl;
          testStatus.textContent = `Đã điền sẵn mẫu ${pr.name} (model: ${pr.model}). Dán API key của bạn rồi bấm Lưu!`;
        }
      }, pr.name))
    );

    cfgDrawer.append(
      presetRow,
      h('div', { class: 'agy-cfg-grid' },
        h('label', { class: 'settings-field' }, h('span', null, 'Động cơ AI'), provSel),
        h('label', { class: 'settings-field' }, h('span', null, 'Tên Model'), modelIn),
        h('label', { class: 'settings-field' }, h('span', null, 'API Key cá nhân (BYOK)'), keyIn),
        h('label', { class: 'settings-field' }, h('span', null, 'Base URL (DeepSeek/OpenAI/OpenRouter/Grok/Ollama)'), urlIn)
      ),
      testStatus,
      h('div', { class: 'settings-row', style: { marginTop: '8px', flexWrap: 'wrap' } },
        h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: () => {
            cfg = readDraftCfg();
            saveJson(AGY_CFG_KEY, cfg);
            syncModeSelect();
            renderAiChips();
            showConfig = false;
            cfgDrawer.classList.add('hidden');
            os.toast(`Đã lưu AI: ${cfg.model}`);
          }
        }, iconEl('save', 14), 'Lưu cấu hình'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: async () => {
            const draft = readDraftCfg();
            testStatus.textContent = `⏳ Đang kiểm tra ${draft.model}...`;
            try {
              if (draft.provider === 'puter') {
                const out = await callPuterAI(draft.model, [], 'Trả lời đúng 1 câu ngắn: Xin chào!', 'Trả lời ngắn tiếng Việt.');
                testStatus.textContent = `✅ ${draft.model} hoạt động! "${out.slice(0, 60)}"`;
              } else if (draft.provider === 'websearch') {
                const res = await searchLiveWeb('Việt Nam');
                testStatus.textContent = res.wikiVi.length ? `✅ Tra cứu Web OK (${res.wikiVi.length} kết quả Wikipedia)!` : '⚠️ Kiểm tra kết nối mạng.';
              } else if (draft.provider === 'builtin') {
                testStatus.textContent = '✅ Agent Cục Bộ sẵn sàng (Offline).';
              } else {
                const out = await callDirectKeyAI(draft, [], 'Trả lời đúng 1 từ: OK', '');
                testStatus.textContent = `✅ API riêng OK! "${out.slice(0, 48)}"`;
              }
            } catch (err) {
              testStatus.textContent = `❌ Lỗi: ${err.message}`;
            }
          }
        }, iconEl('zap', 14), 'Kiểm tra'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: async () => {
            testStatus.textContent = '⏳ Đang nạp danh sách 500+ model trực tiếp từ Puter.js...';
            try {
              const list = await listPuterModels();
              extraPuterModels = list.slice(0, 80);
              syncModeSelect();
              testStatus.textContent = `✅ Đã nạp ${list.length} model sống (hiển thị 80 model mới trong hộp chọn phía trên)!`;
            } catch (err) {
              testStatus.textContent = `❌ Không nạp được danh sách: ${err.message}`;
            }
          }
        }, iconEl('refresh', 14), 'Nạp 500+ model Puter'),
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
          type: 'button', class: 'btn btn-primary btn-sm',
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
          h('strong', null, msg.role === 'user' ? (os.getSettings().username || 'Bạn') : `AI • ${msg.modelTag || 'Antigravity'}`),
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
    const tag = cfg.provider === 'websearch' ? 'Tra cứu Web' : (cfg.provider === 'builtin' ? 'Cục bộ' : cfg.model);
    messages.push({ role: 'assistant', modelTag: tag, text: `*${tag} đang trả lời...*`, ts: Date.now(), actionSpecs: [] });
    renderMessages();

    try {
      const cmdReply = await tryWorkspaceCommand(os, text);
      let reply = cmdReply;
      let usedTag = cmdReply ? 'Windows 11 Agent' : tag;

      if (!reply) {
        const vfsFiles = [...os.vfs.ls('/Projects'), ...os.vfs.ls('/Documents')].map((f) => f.path).slice(0, 15).join(', ');
        const prior = messages.slice(0, -2);

        if ((cfg.provider === 'gemini' && cfg.apiKey) || (cfg.provider === 'openai' && (cfg.apiKey || /127\.0\.0\.1|localhost/.test(cfg.baseUrl)))) {
          const aiText = await callDirectKeyAI(cfg, prior, text, vfsFiles);
          reply = { text: aiText, actionSpecs: [] };
        } else if (cfg.provider === 'puter') {
          try {
            const aiText = await callPuterAI(cfg.model, prior, text, buildSysPrompt(vfsFiles, cfg.model));
            reply = {
              text: aiText,
              actionSpecs: [{ label: `Tìm thêm "${text.slice(0, 20)}" trên Chrome`, type: 'openBrowser', url: `nova://search?q=${encodeURIComponent(text)}` }]
            };
          } catch (puterErr) {
            const webRes = await searchLiveWeb(text);
            usedTag = 'Tra cứu Web (Dự phòng)';
            const fallbackSpecs = [{ label: `Mở "${text.slice(0, 22)}" trên Chrome`, type: 'openBrowser', url: `nova://search?q=${encodeURIComponent(text)}` }];
            if (webRes.summary) fallbackSpecs.push({ label: `Đọc "${webRes.summary.title.slice(0, 22)}"`, type: 'openBrowser', url: webRes.summary.novaUrl });
            reply = {
              text: `*(Model \`${cfg.model}\` trên Puter chưa kết nối được: ${puterErr.message} — đã tự động tra cứu trực tiếp từ Web cho bạn)*\n\n${formatLiveWebAnswer(webRes)}`,
              actionSpecs: fallbackSpecs
            };
          }
        } else if (cfg.provider === 'websearch') {
          const webRes = await searchLiveWeb(text);
          const webSpecs = [{ label: `Mở "${text.slice(0, 22)}" trên Chrome`, type: 'openBrowser', url: `nova://search?q=${encodeURIComponent(text)}` }];
          if (webRes.summary) webSpecs.push({ label: `Đọc bài "${webRes.summary.title.slice(0, 22)}"`, type: 'openBrowser', url: webRes.summary.novaUrl });
          reply = { text: formatLiveWebAnswer(webRes), actionSpecs: webSpecs };
        } else {
          reply = await runBuiltinAgent(os, text);
        }
      }

      messages[messages.length - 1] = {
        role: 'assistant',
        modelTag: usedTag,
        text: reply.text,
        actionSpecs: reply.actionSpecs || [],
        ts: Date.now()
      };
    } catch (err) {
      messages[messages.length - 1] = {
        role: 'assistant',
        modelTag: 'Lỗi kết nối',
        text: `**Lỗi xử lý AI:** ${err.message}\n\nBạn có thể bấm chọn nhanh **ChatGPT / DeepSeek / Claude / Gemini** khác hoặc **Tra cứu Web** ngay phía trên.`,
        actionSpecs: [{ label: `Tìm "${text.slice(0, 22)}" trên Chrome`, type: 'openBrowser', url: `nova://search?q=${encodeURIComponent(text)}` }],
        ts: Date.now()
      };
    } finally {
      busy = false;
      persistChat();
      renderMessages();
      os.dynamicIsland?.notify('sparkles', `${tag} đã phản hồi`, text.slice(0, 32), '#38bdf8');
    }
  }

  const toolbar = h('div', { class: 'app-toolbar' },
    appIconEl('antigravity', 22),
    h('strong', null, 'AI Hub'),
    modeSel,
    h('div', { class: 'toolbar-spacer' }),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => { showConfig = !showConfig; cfgDrawer.classList.toggle('hidden', !showConfig); if (showConfig) renderConfig(); }
    }, iconEl('sliders', 14), 'Cài đặt API'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => os.openApp('skillhub') }, iconEl('sparkles', 14), '40 Skill'),
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => { messages = messages.slice(0, 1); persistChat(); renderMessages(); os.toast('Đã làm mới đoạn chat AI'); }
    }, iconEl('trash', 14), 'Chat mới')
  );

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendPrompt(); }
  });

  const composer = h('div', { class: 'agy-composer' },
    inputEl,
    h('button', { type: 'button', class: 'btn btn-primary', onClick: () => sendPrompt() }, iconEl('play', 14), 'Gửi')
  );

  const root = h('div', { class: 'app-antigravity' }, toolbar, aiChipsBar, cfgDrawer, chatList, composer);
  syncModeSelect();
  renderAiChips();
  renderMessages();

  const win = os.wm.open({
    appId: 'antigravity',
    title: 'Antigravity AI Hub (ChatGPT • DeepSeek • Claude • Gemini • Grok)',
    icon: 'sparkles',
    width: 900,
    height: 620,
    content: root
  });

  if (opts.prompt) setTimeout(() => sendPrompt(opts.prompt), 120);
  return win;
}
