// Antigravity Agentic IDE + Dedicated AI Desktop Apps (ChatGPT, DeepSeek, Claude, Gemini, Grok)
// Zero Hardcoded Secrets! Zero Hang on Mobile!
// - Pre-loaded Puter.js v2 Cloud AI (1-tap synchronous sign-in -> ChatGPT, DeepSeek, Claude, Gemini, Grok, Llama, Qwen, Mistral)
// - Direct BYOK API support (DeepSeek, OpenAI, Google Gemini, OpenRouter, xAI Grok, Groq, Ollama)
// - Always-responsive Instant Engine (Real Workspace Tools + Live Translate + Live Wikipedia/GitHub/StackOverflow + 40 Skills)

import { h, iconEl, appIconEl, renderMarkdownSafe, formatTime, evalMath } from './utils.js?v=6.3';
import { splitPath } from './vfs.js?v=6.3';
import { routeSkillQuery, SKILLS_AGENTS_CATALOG, activateSkill } from './skills-hub.js?v=6.3';
import { buildPptx, buildDocx, buildXlsx, uint8ToDataUrl, guessMime } from './file-codecs.js?v=6.3';
import { ShellSession } from './shell.js?v=6.3';
import {
  callPuterAI, listPuterModels, isPuterSignedIn, signInPuter, loadPuterAI,
  searchLiveWeb, formatLiveWebAnswer, translateLive
} from './web-search.js?v=6.3';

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

export const AI_BRAND_PROFILES = {
  chatgpt: {
    appId: 'chatgpt',
    title: 'ChatGPT (OpenAI)',
    defaultModel: 'gpt-4o-mini',
    models: AI_MODEL_GROUPS[0].models,
    byokPreset: { provider: 'openai', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    intro: 'Xin chào! Mình là **ChatGPT (GPT-4o / GPT-4.1 / o3-mini)** ngay trên Windows 11 Pro.\n\nBạn có thể hỏi đáp, viết bài, dịch thuật, viết code hoặc ra lệnh tạo file Word/Excel/PowerPoint ngay tại đây!'
  },
  deepseek: {
    appId: 'deepseek',
    title: 'DeepSeek AI (V3 & R1)',
    defaultModel: 'deepseek-chat',
    models: AI_MODEL_GROUPS[1].models,
    byokPreset: { provider: 'openai', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    intro: 'Xin chào! Mình là **DeepSeek (V3 Chat & R1 Suy luận sâu)** — mạnh về lập trình, toán học và giải thích logic.\n\nNhập câu hỏi hoặc yêu cầu viết code ngay bên dưới!'
  },
  claude: {
    appId: 'claude',
    title: 'Claude AI (Anthropic)',
    defaultModel: 'claude-sonnet-4',
    models: AI_MODEL_GROUPS[2].models,
    byokPreset: { provider: 'openai', baseUrl: 'https://openrouter.ai/api/v1', model: 'anthropic/claude-sonnet-4' },
    intro: 'Xin chào! Mình là **Claude (Sonnet 4 / 3.7 Sonnet / 3.5 Haiku)** — nổi tiếng về viết lách tự nhiên, phân tích sâu và thiết kế code sạch.'
  },
  gemini: {
    appId: 'gemini',
    title: 'Google Gemini (2.5 Flash & Pro)',
    defaultModel: 'gemini-2.5-flash',
    models: AI_MODEL_GROUPS[3].models,
    byokPreset: { provider: 'gemini', baseUrl: '', model: 'gemini-2.5-flash' },
    intro: 'Xin chào! Mình là **Google Gemini (2.5 Flash & 2.5 Pro)** — hỗ trợ tiếng Việt mượt mà, tra cứu nhanh và xử lý tài liệu.'
  },
  grok: {
    appId: 'grok',
    title: 'Grok AI (xAI)',
    defaultModel: 'x-ai/grok-3-mini',
    models: AI_MODEL_GROUPS[4].models,
    byokPreset: { provider: 'openai', baseUrl: 'https://api.x.ai/v1', model: 'grok-3-mini' },
    intro: 'Xin chào! Mình là **Grok 3 (xAI)** — trả lời thẳng thắn, sắc bén và nhanh gọn.'
  }
};

const ALL_PRESET_MODELS = AI_MODEL_GROUPS.flatMap((g) => g.models);

const BYOK_PRESETS = [
  { name: 'Google Gemini (Free Key)', provider: 'gemini', baseUrl: '', model: 'gemini-2.5-flash' },
  { name: 'DeepSeek API', provider: 'openai', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { name: 'ChatGPT (OpenAI)', provider: 'openai', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { name: 'OpenRouter (Claude/Grok)', provider: 'openai', baseUrl: 'https://openrouter.ai/api/v1', model: 'anthropic/claude-sonnet-4' },
  { name: 'xAI Grok', provider: 'openai', baseUrl: 'https://api.x.ai/v1', model: 'grok-3-mini' },
  { name: 'Groq (Llama siêu tốc)', provider: 'openai', baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
  { name: 'Ollama Cục bộ', provider: 'openai', baseUrl: 'http://127.0.0.1:11434/v1', model: 'llama3.2' }
];

const DEFAULT_CFG = {
  provider: 'puter',
  apiKey: '',
  model: 'gemini-2.5-flash',
  baseUrl: 'https://api.openai.com/v1'
};

const APP_ALIASES = [
  { id: 'browser', name: 'Google Chrome', rx: /(chrome|google chrome|trình duyệt|safari|browser|google\.com)/i },
  { id: 'chatgpt', name: 'ChatGPT', rx: /\b(chatgpt|gpt-?4|openai)\b/i },
  { id: 'deepseek', name: 'DeepSeek AI', rx: /\b(deepseek|deepsik)\b/i },
  { id: 'claude', name: 'Claude AI', rx: /\b(claude)\b/i },
  { id: 'gemini', name: 'Google Gemini', rx: /\b(gemini)\b/i },
  { id: 'grok', name: 'Grok AI', rx: /\b(grok)\b/i },
  { id: 'filereader', name: 'Đọc Tệp Pro', rx: /(đọc tệp|đọc file|file reader|filereader|pdf|xem zip)/i },
  { id: 'exerunner', name: 'Cài đặt EXE & x86/DOS', rx: /(cài.*exe|chạy.*exe|exerunner|dosbox|wine)/i },
  { id: 'keynote', name: 'PowerPoint', rx: /(keynote|powerpoint|pptx|slide)/i },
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
  { id: 'appstore', name: 'App Store', rx: /(app store|microsoft store|kho ứng dụng|cửa hàng)/i },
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

function buildSysPrompt(vfsSummary, modelName, attachedFile = null) {
  let ctx =
    `Bạn là trợ lý AI (${modelName}) chạy trong máy tính ảo Windows 11 Pro × Antigravity. ` +
    'Trả lời tự nhiên, chính xác, đi thẳng vào vấn đề bằng tiếng Việt có dấu chuẩn Markdown. ' +
    'Khi viết code, hãy đặt trong khối ```ngôn_ngữ để người dùng bấm 1 chạm lưu thẳng vào Code Studio Pro. ' +
    `Tệp hiện có trên máy tính ảo: ${vfsSummary || '(trống)'}.`;
  if (attachedFile) {
    ctx += `\n\nNgữ cảnh tệp đang đính kèm (${attachedFile.path}):\n\`\`\`\n${String(attachedFile.content || '').slice(0, 4000)}\n\`\`\``;
  }
  return ctx;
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

async function callDirectKeyAI(cfg, history, userText, vfsSummary, attachedFile = null) {
  const sysPrompt = buildSysPrompt(vfsSummary, cfg.model, attachedFile);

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

// Step 1: Real Workspace Tool Execution (Runs in 0ms on VFS, Shell, Office, Code, Translate, Math, OS)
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
    const outText = String(out?.output || out?.error || '(Lệnh hoàn tất)').trim();
    actionSpecs.push({ label: 'Mở Terminal', type: 'openApp', appId: 'terminal' });
    return { toolStep: `⚡ Chạy lệnh Shell: ${cmdLine}`, text: `Đã thực thi \`${cmdLine}\`:\n\n\`\`\`text\n${outText}\n\`\`\``, actionSpecs };
  }

  // 2. Real Math Calculator
  const mathMatch = raw.match(/^(?:tính|calc|kết quả|=)\s+([0-9+\-*/().%\s^]+)$/i)
    || (/^[0-9\s()+\-*/.^%]+$/.test(raw) && /[+\-*/^]/.test(raw) ? [raw, raw] : null);
  if (mathMatch) {
    const expr = mathMatch[1].replace(/%/g, '/100').trim();
    try {
      const val = evalMath(expr);
      actionSpecs.push({ label: 'Mở Máy tính bỏ túi', type: 'openApp', appId: 'calculator' });
      return { toolStep: `⚡ Tính toán chính xác`, text: `\`${mathMatch[1].trim()}\` = **${Number(val).toLocaleString('vi-VN')}**`, actionSpecs };
    } catch { /* fall through */ }
  }

  // 3. Live Translation (Zero-login Google Translate CORS API!)
  const trMatch = raw.match(/^dịch\s+(.+?)\s+(?:sang|ra)\s+(tiếng\s+)?(anh|việt|hàn|nhật|trung|pháp|đức|tây ban nha)$/i)
    || raw.match(/^dịch\s*:\s*(.+)$/i);
  if (trMatch) {
    const langMap = { anh: 'en', việt: 'vi', hàn: 'ko', nhật: 'ja', trung: 'zh-CN', pháp: 'fr', đức: 'de', 'tây ban nha': 'es' };
    const srcText = trMatch[1].trim();
    const targetCode = trMatch[3] ? (langMap[trMatch[3].toLowerCase()] || 'vi') : 'vi';
    const tr = await translateLive(srcText, targetCode);
    if (tr) {
      return {
        toolStep: `⚡ Dịch trực tiếp (${tr.sourceLang} → ${tr.targetLang})`,
        text: `**Bản dịch (${tr.targetLang.toUpperCase()}):**\n\n> ${tr.translated}`,
        actionSpecs
      };
    }
  }

  // 4. Explicit Google / Web Search
  const webCmd = raw.match(/^(?:tìm kiếm|search|google|bing|tra cứu)\s*:?\s+(.+)$/i);
  if (webCmd) {
    const q = webCmd[1].trim();
    const res = await searchLiveWeb(q);
    actionSpecs.push({ label: `Tìm "${q.slice(0, 20)}" trên Google Chrome`, type: 'openBrowser', url: `https://www.google.com/search?igu=1&hl=vi&q=${encodeURIComponent(q)}` });
    if (res.summary) actionSpecs.push({ label: `Đọc bài "${res.summary.title.slice(0, 20)}"`, type: 'openBrowser', url: res.summary.novaUrl });
    return { toolStep: `⚡ Tra cứu Web trực tiếp`, text: formatLiveWebAnswer(res), actionSpecs };
  }

  // 5. Create real PPTX / XLSX / DOCX
  if (/(tạo|làm|viết).*(pptx|slide|powerpoint|thuyết trình)/i.test(raw)) {
    const topic = raw.replace(/^.*?(pptx|slide|powerpoint|thuyết trình)\s*(về|chủ đề|:)?\s*/i, '').trim() || 'Kế hoạch & Ý tưởng Mới';
    const bytes = await buildPptx({
      theme: 'sequoia',
      slides: [
        { title: topic, subtitle: 'Khởi tạo bởi Antigravity AI • Windows 11 Pro', bullets: 'Mục tiêu chính & bối cảnh thực tế\nGiải pháp đề xuất và giá trị nổi bật\nLộ trình hành động rõ ràng' },
        { title: 'Phân tích & Giải pháp', subtitle: 'Trọng tâm triển khai', bullets: 'Xác định bài toán cốt lõi cần giải quyết\nÁp dụng tự động hóa và tối ưu nguồn lực\nĐo lường kết quả theo mốc cụ thể' },
        { title: 'Kế hoạch hành động', subtitle: 'Bước tiếp theo', bullets: 'Tuần 1: Hoàn thiện đặc tả & bản mẫu\nTuần 2: Kiểm thử thực tế và tinh chỉnh\nTuần 3: Triển khai chính thức' }
      ]
    });
    const path = os.vfs.uniquePath('/Documents', `${slugify(topic, 'slide_moi')}.pptx`);
    os.vfs.writeFile(path, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.presentationml.presentation'), 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    actionSpecs.push({ label: `Mở ${splitPath(path).name} trong PowerPoint`, type: 'openApp', appId: 'keynote', opts: { path } });
    actionSpecs.push({ label: 'Đọc bằng Đọc Tệp Pro', type: 'openApp', appId: 'filereader', opts: { path } });
    return { toolStep: `⚡ Xuất PowerPoint OOXML (${path})`, text: `Đã tạo bài thuyết trình thật **${path}** (3 slide 16:9) về **${topic}** và lưu vào ổ đĩa IndexedDB.`, actionSpecs };
  }

  if (/(tạo|làm|viết).*(xlsx|excel|bảng tính)/i.test(raw)) {
    const topic = raw.replace(/^.*?(xlsx|excel|bảng tính)\s*(về|chủ đề|:)?\s*/i, '').trim() || 'Bang_tinh_AI';
    const bytes = await buildXlsx([
      ['Hạng mục', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Ghi chú'],
      ['Mục tiêu 1', '2', '150000', '300000', 'Ưu tiên cao'],
      ['Mục tiêu 2', '5', '80000', '400000', 'Đang triển khai'],
      ['Mục tiêu 3', '1', '250000', '250000', 'Dự phòng'],
      ['Tổng cộng', '', '', '950000', 'Tạo bởi Antigravity AI']
    ], 'DuLieu');
    const path = os.vfs.uniquePath('/Documents', `${slugify(topic, 'bang_tinh')}.xlsx`);
    os.vfs.writeFile(path, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    actionSpecs.push({ label: `Mở ${splitPath(path).name} trong Excel`, type: 'openApp', appId: 'sheet', opts: { path } });
    return { toolStep: `⚡ Xuất Excel OOXML (${path})`, text: `Đã tạo bảng tính Excel thật **${path}** và lưu bền vững vào IndexedDB!`, actionSpecs };
  }

  if (/(tạo|làm|viết).*(docx|word|tài liệu word)/i.test(raw)) {
    const topic = raw.replace(/^.*?(docx|word|tài liệu word)\s*(về|chủ đề|:)?\s*/i, '').trim() || 'Báo cáo tổng hợp';
    const bytes = await buildDocx(`<h1>${topic}</h1><p>Tài liệu được khởi tạo bởi <strong>Antigravity AI</strong> trên Windows 11 Pro.</p><h2>1. Trọng tâm</h2><ul><li>Mục tiêu rõ ràng, dễ chỉnh sửa.</li><li>Xuất chuẩn .DOCX mở trên Microsoft Word.</li></ul>`, topic);
    const path = os.vfs.uniquePath('/Documents', `${slugify(topic, 'tai_lieu')}.docx`);
    os.vfs.writeFile(path, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    actionSpecs.push({ label: `Mở ${splitPath(path).name} trong Word`, type: 'openApp', appId: 'word', opts: { path } });
    return { toolStep: `⚡ Xuất Word OOXML (${path})`, text: `Đã tạo tài liệu Word thật **${path}** về **${topic}**!`, actionSpecs };
  }

  // 6. Create coding project
  if (/^(tạo|lập trình)\s+(dự án|project|code\s+web|web|file\s+python|code\s+python)/i.test(raw)) {
    const isPy = /python|\.py\b/i.test(raw);
    const dir = `/Projects/agy_${Date.now().toString(36).slice(-4)}`;
    os.vfs.mkdir(dir, true);
    if (isPy) {
      const p = `${dir}/main.py`;
      const code = `# Khởi tạo bởi Antigravity Agent\n# Yêu cầu: ${raw}\nimport math, datetime\n\nprint("=== Antigravity Python 3.12 ===")\nprint("Thời gian:", datetime.datetime.now().strftime("%d/%m/%Y %H:%M"))\ndata = [i * i for i in range(1, 11)]\nprint("Dãy bình phương 1..10:", data)\nprint("Tổng:", sum(data))\n`;
      os.vfs.writeFile(p, code, 'text/x-python');
      actionSpecs.push({ label: `Mở ${p} trong Code Studio Pro`, type: 'openApp', appId: 'editor', opts: { path: p } });
      return { toolStep: `⚡ Ghi dự án Python (${p})`, text: `Đã tạo dự án Python 3.12 tại **${p}**:\n\n\`\`\`python\n${code}\`\`\``, actionSpecs };
    }
    const htmlPath = `${dir}/index.html`, cssPath = `${dir}/style.css`, jsPath = `${dir}/app.js`;
    os.vfs.writeFile(htmlPath, `<!DOCTYPE html>\n<html lang="vi">\n<head><meta charset="UTF-8"><title>Dự án Web</title><link rel="stylesheet" href="style.css"></head>\n<body><main class="card"><span class="tag">Windows 11 × Antigravity</span><h1>Dự án Web mới</h1><p>${raw.replace(/</g, '&lt;')}</p><button id="act">Chạy tương tác</button><div id="out"></div></main><script src="app.js"></script></body>\n</html>`, 'text/html');
    os.vfs.writeFile(cssPath, `body{margin:0;min-height:100vh;display:grid;place-items:center;background:linear-gradient(135deg,#071636,#1d4ed8);color:#f8fafc;font-family:system-ui,sans-serif}.card{background:rgba(15,23,42,.88);border:1px solid rgba(148,163,184,.28);border-radius:16px;padding:28px;max-width:400px;text-align:center}.tag{display:inline-block;padding:4px 10px;border-radius:99px;background:rgba(56,189,248,.18);color:#38bdf8;font-size:12px;font-weight:700}button{margin-top:14px;padding:10px 18px;border:0;border-radius:10px;background:#38bdf8;color:#060b16;font-weight:700;cursor:pointer}#out{margin-top:12px;color:#34d399;font-weight:600}`, 'text/css');
    os.vfs.writeFile(jsPath, `let n = 0;\ndocument.getElementById('act')?.addEventListener('click', () => { n++; document.getElementById('out').textContent = 'Chạy mượt lần #' + n; });\n`, 'application/javascript');
    actionSpecs.push({ label: 'Mở dự án trong Code Studio Pro', type: 'openApp', appId: 'editor', opts: { tabs: [{ path: htmlPath }, { path: cssPath }, { path: jsPath }], activeTab: htmlPath } });
    return { toolStep: `⚡ Tạo dự án Web 3 tệp (${dir})`, text: `Đã tạo trọn bộ dự án Web tại **${dir}** (\`index.html\`, \`style.css\`, \`app.js\`)!`, actionSpecs };
  }

  // 7. OS Controls (Save, Timer, Music, Screenshot, Theme/Layout, Find VFS, Open App)
  if (/^(lưu phiên|save|sao lưu)/i.test(low)) {
    await os.saveWorkspaceNow?.(true);
    actionSpecs.push({ label: 'Xem ổ đĩa & Sao lưu', type: 'openApp', appId: 'settings', opts: { tab: 'storage' } });
    return { toolStep: '⚡ Lưu IndexedDB & Phiên', text: 'Đã lưu toàn bộ ổ đĩa **IndexedDB**, cửa sổ đang mở và lịch sử chat!', actionSpecs };
  }

  const timerMatch = low.match(/^(?:hẹn giờ|tập trung|pomodoro|đếm ngược)\s*(\d+)\s*(phút|p|giây|s)?/i);
  if (timerMatch) {
    const num = Math.max(1, Math.min(180, Number(timerMatch[1]) || 25));
    const isSec = timerMatch[2] && /giây|s/i.test(timerMatch[2]);
    const isFocus = /tập trung|pomodoro/i.test(low);
    os.smooth?.startTimer(isSec ? num : num * 60, isFocus);
    os.dynamicIsland?.patchLive();
    actionSpecs.push({ label: 'Mở Dynamic Island', type: 'openIsland', tab: 'cal' });
    return { toolStep: `⚡ Kích hoạt bộ đếm ${num}${isSec ? 's' : 'p'}`, text: `Đã bắt đầu **${isFocus ? 'Phiên tập trung' : 'Hẹn giờ'} ${num} ${isSec ? 'giây' : 'phút'}** ngay trên Dynamic Island!`, actionSpecs };
  }

  if (/^(phát nhạc|bật nhạc|tắt nhạc|dừng nhạc|bài tiếp|chuyển bài)/i.test(low)) {
    if (/bài tiếp|chuyển bài/i.test(low)) os.smooth?.nextTrack();
    else if (/tắt nhạc|dừng nhạc/i.test(low)) { if (os.smooth?.media.playing) os.smooth.togglePlay(); }
    else if (!os.smooth?.media.playing) os.smooth?.togglePlay();
    os.dynamicIsland?.patchLive();
    const tr = os.smooth?.media.tracks[os.smooth.media.idx];
    actionSpecs.push({ label: 'Điều khiển nhạc trên Dynamic Island', type: 'openIsland', tab: 'music' });
    return { toolStep: '⚡ Điều khiển âm thanh', text: os.smooth?.media.playing ? `Đang phát Lo-Fi: **${tr?.title || 'Ambient'}**!` : 'Đã tạm dừng nhạc nền.', actionSpecs };
  }

  if (/^(chụp màn hình|screenshot)/i.test(low)) {
    os.smooth?.captureDesktopScreenshot();
    actionSpecs.push({ label: 'Xem ảnh trên Dynamic Island', type: 'openIsland', tab: 'hw' });
    return { toolStep: '⚡ Chụp màn hình Desktop', text: 'Đã chụp màn hình và lưu vào **Dynamic Island** & `/Pictures`!', actionSpecs };
  }

  if (/^(chế độ sáng|giao diện sáng|light mode)/i.test(low)) {
    os.updateSettings?.({ theme: 'light' });
    return { toolStep: '⚡ Đổi giao diện Light Mode', text: 'Đã chuyển Windows 11 sang **Chế độ Sáng**!', actionSpecs };
  }
  if (/^(chế độ tối|giao diện tối|dark mode)/i.test(low)) {
    os.updateSettings?.({ theme: 'dark' });
    return { toolStep: '⚡ Đổi giao diện Dark Mode', text: 'Đã chuyển Windows 11 sang **Chế độ Tối**!', actionSpecs };
  }
  if (/^(đổi.*giao diện|chuyển.*bố cục).*(macos|win11|windows|smooth)/i.test(low)) {
    const nextLayout = /macos/i.test(low) ? 'macos' : (/smooth/i.test(low) ? 'smoothpro' : 'win11');
    os.updateSettings?.({ layout: nextLayout });
    return { toolStep: `⚡ Chuyển OS -> ${nextLayout}`, text: `Đã chuyển hệ điều hành sang **${nextLayout === 'win11' ? 'Windows 11' : nextLayout}**!`, actionSpecs };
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
    return { toolStep: `⚡ Quét ổ đĩa VFS (${found.length} tệp)`, text: found.length ? `Tìm thấy **${found.length} tệp**:\n` + top.map((f) => `- \`${f.path}\``).join('\n') : `Không tìm thấy tệp khớp "${q}".`, actionSpecs };
  }

  if (/^(mở|chạy|vào|khởi chạy|bật)(?:\s|$)/i.test(low)) {
    for (const app of APP_ALIASES) {
      if (app.rx.test(raw)) {
        os.openApp?.(app.id);
        actionSpecs.push({ label: `Mở lại ${app.name}`, type: 'openApp', appId: app.id });
        return { toolStep: `⚡ Khởi chạy ${app.name}`, text: `Đã mở **${app.name}** ngay trên Windows 11!`, actionSpecs };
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
    actionSpecs.push({ label: 'Mở 40 Skill Hub', type: 'openApp', appId: 'skillhub', opts: { skillId: sk.id } });
    return {
      toolStep: `⚡ Điều phối Skill: ${sk.id}`,
      text: `**Điều phối Antigravity (${SKILLS_AGENTS_CATALOG.length} Skill):**\n- **Skill chính:** \`${sk.id}\` — *${sk.name}*\n- **Mô tả:** ${sk.desc}`,
      actionSpecs
    };
  }

  actionSpecs.push({ label: `Tìm "${raw.slice(0, 20)}" trên Google`, type: 'openBrowser', url: `https://www.google.com/search?igu=1&hl=vi&q=${encodeURIComponent(raw)}` });
  return { toolStep: '⚡ Chế độ Cục Bộ', text: 'Bấm nút **⚡ Kích hoạt AI Miễn Phí (Puter)** ngay trên thanh tiêu đề để trò chuyện tự do với ChatGPT, DeepSeek, Claude, Gemini, Grok!', actionSpecs };
}

// Shared Interactive AI Chat Window Builder (used by Antigravity IDE AND dedicated ChatGPT / DeepSeek / Claude / Gemini / Grok Desktop Apps!)
function createAiChatWindow(os, {
  appId = 'antigravity',
  title = 'Antigravity AI Agentic IDE',
  storageKey = AGY_CHAT_KEY,
  brandModels = null,
  defaultModel = null,
  introText = '',
  showIdeSidebar = false,
  byokDefault = null,
  initialPrompt = null
}) {
  // Preload Puter SDK quietly in background so clicking Send/SignIn is synchronous on mobile!
  loadPuterAI().catch(() => {});

  const savedCfg = loadJson(AGY_CFG_KEY, {});
  let cfg = { ...DEFAULT_CFG, ...savedCfg };
  if (defaultModel && (cfg.provider === 'puter' || !cfg.apiKey)) {
    cfg.model = defaultModel;
    if (!cfg.apiKey) cfg.provider = 'puter';
  }

  let messages = loadJson(storageKey, [
    {
      role: 'assistant',
      ts: Date.now(),
      modelTag: title,
      text: introText,
      actionSpecs: showIdeSidebar
        ? [
          { label: 'Mở Google Chrome', type: 'openApp', appId: 'browser' },
          { label: 'Mở Code Studio Pro', type: 'openApp', appId: 'editor' },
          { label: 'Mở 40 Skill & Agent', type: 'openApp', appId: 'skillhub' }
        ]
        : []
    }
  ]);

  let showConfig = false;
  let busy = false;
  let extraPuterModels = [];
  let attachedFile = null; // { path, content }

  const chatList = h('div', { class: 'agy-chat-list' });
  const cfgDrawer = h('div', { class: 'agy-cfg-drawer hidden' });
  const modeSel = h('select', { class: 'input word-select agy-model-sel', title: 'Chọn mô hình AI' });
  const aiChipsBar = h('div', { class: 'agy-ai-chips' });
  const connectBanner = h('div', { class: 'agy-connect-banner' });
  const ctxPill = h('div', { class: 'agy-ctx-pill hidden' });
  const inputEl = h('textarea', {
    class: 'agy-input',
    rows: '2',
    placeholder: showIdeSidebar
      ? 'Hỏi đáp AI, yêu cầu viết code, tạo .pptx/.docx/.xlsx, dịch thuật, chạy lệnh ls/tree hoặc mở ứng dụng...'
      : `Hỏi ${title} bất cứ điều gì (viết bài, lập trình, dịch thuật, giải thích)...`
  });

  function hasLiveKey() {
    return (cfg.provider === 'gemini' && Boolean(cfg.apiKey))
      || (cfg.provider === 'openai' && (Boolean(cfg.apiKey) || /127\.0\.0\.1|localhost/.test(cfg.baseUrl)));
  }

  function persistChat() {
    saveJson(
      storageKey,
      messages.slice(-40).map(({ role, text, ts, modelTag, toolStep, actionSpecs }) => ({
        role, text, ts, modelTag: modelTag || '', toolStep: toolStep || '',
        actionSpecs: Array.isArray(actionSpecs) ? actionSpecs : []
      }))
    );
  }

  function renderConnectBanner() {
    connectBanner.innerHTML = '';
    const liveKey = hasLiveKey();
    const puterOk = isPuterSignedIn();
    if (liveKey) {
      connectBanner.className = 'agy-connect-banner is-ok';
      connectBanner.append(
        h('span', null, `✅ Đang dùng API trực tiếp: ${cfg.model}`),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => toggleCfg() }, 'Đổi API')
      );
      return;
    }
    if (puterOk) {
      connectBanner.className = 'agy-connect-banner is-ok';
      connectBanner.append(
        h('span', null, `✅ Đã kết nối AI Cloud Miễn Phí (Puter) — Đang dùng: ${cfg.model}`),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => toggleCfg() }, 'Cài đặt')
      );
      return;
    }
    connectBanner.className = 'agy-connect-banner is-prompt';
    connectBanner.append(
      h('span', null, '⚡ Để chat AI thật không bị chặn popup trên điện thoại, bấm kết nối 1 lần (hoặc hỏi ngay vẫn có kết quả tức thì qua Tra cứu Web & Công cụ):'),
      h('div', { class: 'agy-banner-acts' },
        h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: async () => {
            try {
              const ok = await signInPuter();
              renderConnectBanner();
              os.toast(ok ? '✅ Đã mở khóa AI Miễn Phí (ChatGPT, DeepSeek, Claude, Gemini, Grok)!' : 'Hãy hoàn tất đăng nhập trên cửa sổ Puter vừa mở.');
            } catch (err) {
              os.toast(`Không mở được Puter: ${err.message}`, 'error');
            }
          }
        }, iconEl('zap', 13), 'Kích hoạt AI Miễn Phí (1 chạm)'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: () => toggleCfg(true)
        }, iconEl('sliders', 13), 'Dán API Key riêng')
      )
    );
  }

  function renderCtxPill() {
    ctxPill.innerHTML = '';
    if (!attachedFile) { ctxPill.classList.add('hidden'); return; }
    ctxPill.classList.remove('hidden');
    ctxPill.append(
      h('span', null, `📎 Đang đính kèm ngữ cảnh tệp: ${attachedFile.path}`),
      h('button', {
        type: 'button', class: 'btn btn-ghost btn-sm',
        onClick: () => { attachedFile = null; renderCtxPill(); }
      }, 'Gỡ')
    );
  }

  function applyQuickModel(provider, model, labelText = '') {
    cfg = { ...cfg, provider, model };
    if (appId === 'antigravity') saveJson(AGY_CFG_KEY, cfg);
    syncModeSelect();
    renderAiChips();
    renderConnectBanner();
    os.toast(`Đã chọn: ${labelText || model}`);
  }

  function syncModeSelect() {
    modeSel.innerHTML = '';
    let matched = false;
    if (brandModels) {
      for (const m of brandModels) {
        const sel = cfg.provider === m.provider && cfg.model === m.model;
        if (sel) matched = true;
        modeSel.appendChild(h('option', { value: m.key, selected: sel }, m.label));
      }
      modeSel.appendChild(h('option', { value: 'websearch:live', selected: cfg.provider === 'websearch' }, 'Tra cứu Web (Không cần đăng nhập)'));
      if (!matched && cfg.provider !== 'websearch') {
        modeSel.appendChild(h('option', { value: 'custom', selected: true }, `API Riêng: ${cfg.model}`));
      }
      return;
    }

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
    const chipItems = brandModels
      ? [
        ...brandModels.map((m) => ({ label: m.label.replace(/^[^—]+—\s*/, ''), provider: m.provider, model: m.model })),
        { label: 'Tra cứu Web', provider: 'websearch', model: 'live-web' }
      ]
      : [
        { label: 'ChatGPT 4o', provider: 'puter', model: 'gpt-4o-mini' },
        { label: 'DeepSeek V3', provider: 'puter', model: 'deepseek-chat' },
        { label: 'DeepSeek R1', provider: 'puter', model: 'deepseek-reasoner' },
        { label: 'Claude 4', provider: 'puter', model: 'claude-sonnet-4' },
        { label: 'Gemini 2.5', provider: 'puter', model: 'gemini-2.5-flash' },
        { label: 'Grok 3', provider: 'puter', model: 'x-ai/grok-3-mini' },
        { label: 'Llama 3.3', provider: 'puter', model: 'meta-llama/llama-3.3-70b-instruct' },
        { label: 'Qwen 2.5', provider: 'puter', model: 'qwen/qwen-2.5-72b-instruct' },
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

  function toggleCfg(forceOpen = null) {
    showConfig = forceOpen !== null ? forceOpen : !showConfig;
    cfgDrawer.classList.toggle('hidden', !showConfig);
    if (showConfig) renderConfig();
  }

  function renderConfig() {
    cfgDrawer.innerHTML = '';
    const initProv = cfg.apiKey ? cfg.provider : (byokDefault?.provider || cfg.provider);
    const initUrl = cfg.apiKey ? cfg.baseUrl : (byokDefault?.baseUrl || cfg.baseUrl);
    const initMod = cfg.apiKey ? cfg.model : (byokDefault?.model || cfg.model);

    const provSel = h('select', { class: 'input' },
      h('option', { value: 'puter', selected: initProv === 'puter' }, 'AI Cloud Miễn Phí (Puter — ChatGPT/DeepSeek/Claude/Gemini/Grok)'),
      h('option', { value: 'gemini', selected: initProv === 'gemini' }, 'Google Gemini API riêng (Lấy miễn phí tại aistudio.google.com)'),
      h('option', { value: 'openai', selected: initProv === 'openai' }, 'API chuẩn OpenAI riêng (DeepSeek / ChatGPT / OpenRouter / Grok / Groq / Ollama)'),
      h('option', { value: 'websearch', selected: initProv === 'websearch' }, 'Tra cứu Web Trực Tiếp (Không cần đăng nhập)'),
      h('option', { value: 'builtin', selected: initProv === 'builtin' }, 'Agent Cục Bộ (Offline)')
    );
    const keyIn = h('input', { type: 'password', class: 'input mono', value: cfg.apiKey || '', placeholder: 'Dán API Key cá nhân (chỉ lưu trong trình duyệt của bạn)...' });
    const modelIn = h('input', { type: 'text', class: 'input mono', value: initMod || 'gemini-2.5-flash', placeholder: 'gemini-2.5-flash / deepseek-chat / gpt-4o-mini / claude-sonnet-4' });
    const urlIn = h('input', { type: 'text', class: 'input mono', value: initUrl || 'https://api.openai.com/v1', placeholder: 'https://api.deepseek.com/v1 hoặc https://openrouter.ai/api/v1' });
    const testStatus = h('div', { class: 'settings-hint' }, 'Chọn nhanh nhà cung cấp bên dưới để điền sẵn Base URL & Model:');

    const readDraftCfg = () => ({
      provider: provSel.value,
      apiKey: keyIn.value.trim(),
      model: modelIn.value.trim() || 'gemini-2.5-flash',
      baseUrl: urlIn.value.trim() || 'https://api.openai.com/v1'
    });

    const presetRow = h('div', { class: 'agy-quick-strip', style: { padding: '4px 0 8px', borderBottom: '0' } },
      ...BYOK_PRESETS.map((pr) => h('button', {
        type: 'button', class: 'term-chip',
        onClick: () => {
          provSel.value = pr.provider;
          modelIn.value = pr.model;
          if (pr.baseUrl) urlIn.value = pr.baseUrl;
          testStatus.textContent = `Đã chọn mẫu ${pr.name} (model: ${pr.model}). Dán API Key của bạn rồi bấm Lưu!`;
        }
      }, pr.name))
    );

    cfgDrawer.append(
      presetRow,
      h('div', { class: 'agy-cfg-grid' },
        h('label', { class: 'settings-field' }, h('span', null, 'Động cơ AI'), provSel),
        h('label', { class: 'settings-field' }, h('span', null, 'Model'), modelIn),
        h('label', { class: 'settings-field' }, h('span', null, 'API Key cá nhân'), keyIn),
        h('label', { class: 'settings-field' }, h('span', null, 'Base URL'), urlIn)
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
            renderConnectBanner();
            toggleCfg(false);
            os.toast(`Đã lưu cấu hình AI (${cfg.model})`);
          }
        }, iconEl('save', 14), 'Lưu dùng ngay'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: async () => {
            const draft = readDraftCfg();
            testStatus.textContent = `⏳ Đang kiểm tra ${draft.model}...`;
            try {
              if (draft.provider === 'puter') {
                const out = await callPuterAI(draft.model, [], 'Trả lời 1 câu ngắn: Xin chào!', 'Trả lời tiếng Việt.');
                testStatus.textContent = `✅ Puter AI OK! "${out.slice(0, 60)}"`;
              } else if (draft.provider === 'websearch') {
                const res = await searchLiveWeb('Việt Nam');
                testStatus.textContent = res.wikiVi.length ? `✅ Tra cứu Web OK (${res.wikiVi.length} bài)!` : '⚠️ Lỗi mạng.';
              } else if (draft.provider === 'builtin') {
                testStatus.textContent = '✅ Chế độ cục bộ sẵn sàng.';
              } else {
                const out = await callDirectKeyAI(draft, [], 'Trả lời 1 từ: OK', '');
                testStatus.textContent = `✅ Kết nối thành công! "${out.slice(0, 48)}"`;
              }
              renderConnectBanner();
            } catch (err) {
              testStatus.textContent = `❌ Lỗi: ${err.message}`;
            }
          }
        }, iconEl('zap', 14), 'Kiểm tra kết nối'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: async () => {
            testStatus.textContent = '⏳ Đang nạp 500+ model từ Puter...';
            try {
              const list = await listPuterModels();
              extraPuterModels = list.slice(0, 80);
              syncModeSelect();
              testStatus.textContent = `✅ Đã nạp ${list.length} model sống!`;
            } catch (err) {
              testStatus.textContent = `❌ ${err.message}`;
            }
          }
        }, iconEl('refresh', 14), 'Nạp 500+ model'),
        h('a', { class: 'btn btn-ghost btn-sm', href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener noreferrer' }, iconEl('external', 14), 'Lấy Gemini Key miễn phí'),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => toggleCfg(false) }, 'Đóng')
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
              const p = os.vfs.uniquePath('/Projects', `ai_code_${idx + 1}.${ext}`);
              os.vfs.writeFile(p, blk.code, guessMime(p));
              os.openApp('editor', { path: p });
              os.toast(`Đã lưu mã vào ${p} và mở Code Studio Pro!`);
            }
          }, iconEl('fileCode', 13), `Lưu vào Code Studio (.${ext})`));
        });
      }

      chatList.appendChild(h('div', { class: `agy-msg agy-msg-${msg.role}` },
        h('div', { class: 'agy-msg-head' },
          h('strong', null, msg.role === 'user' ? (os.getSettings().username || 'Bạn') : (msg.modelTag || title)),
          h('span', { class: 'mono' }, formatTime(msg.ts || Date.now()))
        ),
        msg.toolStep ? h('div', { class: 'agy-tool-pill' }, msg.toolStep) : null,
        mdEl,
        actionBtns.length ? h('div', { class: 'agy-msg-acts' }, ...actionBtns) : null
      ));
    }
    requestAnimationFrame(() => { chatList.scrollTop = chatList.scrollHeight; });
  }

  async function sendPrompt(overrideText = null, forcePuter = false) {
    const text = String(overrideText ?? inputEl.value).trim();
    if (!text || busy) return;
    inputEl.value = '';
    messages.push({ role: 'user', text, ts: Date.now(), actionSpecs: [] });
    persistChat();
    renderMessages();

    busy = true;
    const tag = cfg.provider === 'websearch' ? 'Tra cứu Web' : (cfg.provider === 'builtin' ? 'Cục bộ' : cfg.model);
    messages.push({ role: 'assistant', modelTag: tag, toolStep: '⏳ Đang xử lý...', text: '*Đang phân tích yêu cầu...*', ts: Date.now(), actionSpecs: [] });
    renderMessages();

    try {
      // 1. Direct Workspace Tools ALWAYS run immediately!
      const cmdReply = await tryWorkspaceCommand(os, text);
      let reply = cmdReply;
      let usedTag = cmdReply ? 'Antigravity Agent' : tag;
      let toolStep = cmdReply?.toolStep || '';

      if (!reply) {
        const vfsFiles = [...os.vfs.ls('/Projects'), ...os.vfs.ls('/Documents')].map((f) => f.path).slice(0, 15).join(', ');
        const prior = messages.slice(0, -2);

        if (hasLiveKey()) {
          toolStep = `⚡ Gọi API trực tiếp (${cfg.model})`;
          const aiText = await callDirectKeyAI(cfg, prior, text, vfsFiles, attachedFile);
          reply = { text: aiText, actionSpecs: [] };
        } else if (cfg.provider === 'puter' && (isPuterSignedIn() || forcePuter)) {
          try {
            toolStep = `⚡ Gọi AI Cloud (${cfg.model})`;
            const aiText = await callPuterAI(cfg.model, prior, text, buildSysPrompt(vfsFiles, cfg.model, attachedFile));
            reply = {
              text: aiText,
              actionSpecs: [{ label: `Tìm thêm trên Google`, type: 'openBrowser', url: `https://www.google.com/search?igu=1&hl=vi&q=${encodeURIComponent(text)}` }]
            };
          } catch (puterErr) {
            const webRes = await searchLiveWeb(text);
            usedTag = `${title} • Tra cứu Web`;
            toolStep = '⚡ Tự động dự phòng Tra cứu Web';
            const fallbackSpecs = [{ label: `Tìm trên Google Chrome`, type: 'openBrowser', url: `https://www.google.com/search?igu=1&hl=vi&q=${encodeURIComponent(text)}` }];
            if (webRes.summary) fallbackSpecs.push({ label: `Đọc "${webRes.summary.title.slice(0, 20)}"`, type: 'openBrowser', url: webRes.summary.novaUrl });
            reply = {
              text: `*(Chưa kết nối được Puter: ${puterErr.message} — đã tự động tra cứu trực tiếp trên Web cho bạn)*\n\n${formatLiveWebAnswer(webRes)}`,
              actionSpecs: fallbackSpecs
            };
          }
        } else if (cfg.provider === 'builtin') {
          reply = await runBuiltinAgent(os, text);
          toolStep = reply.toolStep || '⚡ Chế độ Cục Bộ';
        } else {
          // Zero-hang Smart Live Engine when Puter isn't signed in yet:
          // Answers greetings naturally OR runs instant live web/Wikipedia/GitHub/StackOverflow search!
          const low = text.toLowerCase();
          if (/^(xin chào|chào|hello|hi|hey|alo|bạn là ai|bạn làm được gì)/i.test(low)) {
            toolStep = '⚡ Trợ lý sẵn sàng';
            usedTag = title;
            reply = {
              text: `Chào bạn! Mình là **${title}** chạy ngay trên **Windows 11 Pro**.\n\n- **Trò chuyện AI sâu không giới hạn (ChatGPT / DeepSeek / Claude / Gemini / Grok):** Bấm nút **⚡ Kích hoạt AI Miễn Phí (1 chạm)** màu xanh ở thanh phía trên (hoặc dán Gemini Key miễn phí trong **Cài đặt API**).\n- **Chạy ngay không cần đăng nhập:** Hỏi kiến thức, dịch thuật (*"dịch xin chào sang tiếng Anh"*), tính toán (*"tính 250000*12"*), tạo slide/word/excel (*"tạo slide pptx về..."*), tạo code web/python, chạy lệnh Terminal (*"ls /Projects"*), hoặc mở ứng dụng (*"mở chrome"*).`,
              actionSpecs: [{ label: 'Mở Google Chrome', type: 'openApp', appId: 'browser' }]
            };
          } else {
            toolStep = '⚡ Tra cứu trực tiếp (Wikipedia • GitHub • StackOverflow)';
            usedTag = `${title} • Trực tuyến`;
            const webRes = await searchLiveWeb(text);
            const webSpecs = [
              { label: `Tìm "${text.slice(0, 20)}" trên Google`, type: 'openBrowser', url: `https://www.google.com/search?igu=1&hl=vi&q=${encodeURIComponent(text)}` }
            ];
            if (webRes.summary) webSpecs.push({ label: `Đọc toàn bài "${webRes.summary.title.slice(0, 20)}"`, type: 'openBrowser', url: webRes.summary.novaUrl });
            reply = {
              text: `${formatLiveWebAnswer(webRes)}\n\n> 💡 *Muốn **${cfg.model}** trả lời hội thoại sâu, viết bài hoặc giải thích tự do? Bấm **⚡ Kích hoạt AI Miễn Phí (1 chạm)** ở thanh phía trên rồi hỏi lại nhé!*`,
              actionSpecs: webSpecs
            };
          }
        }
      }

      messages[messages.length - 1] = {
        role: 'assistant',
        modelTag: usedTag,
        toolStep,
        text: reply.text,
        actionSpecs: reply.actionSpecs || [],
        ts: Date.now()
      };
    } catch (err) {
      messages[messages.length - 1] = {
        role: 'assistant',
        modelTag: 'Lỗi kết nối',
        toolStep: '⚠️ Đã bắt lỗi an toàn',
        text: `**Lỗi xử lý AI:** ${err.message}\n\nBạn có thể bấm **Tìm trên Google** bên dưới hoặc kiểm tra lại trong **Cài đặt API**.`,
        actionSpecs: [{ label: `Tìm "${text.slice(0, 20)}" trên Google`, type: 'openBrowser', url: `https://www.google.com/search?igu=1&hl=vi&q=${encodeURIComponent(text)}` }],
        ts: Date.now()
      };
    } finally {
      busy = false;
      persistChat();
      renderMessages();
      renderConnectBanner();
      os.dynamicIsland?.notify('sparkles', `${title} đã trả lời`, text.slice(0, 32), '#38bdf8');
    }
  }

  // Optional Left Agentic IDE Workspace Sidebar (for Antigravity app!)
  let ideSidebar = null;
  if (showIdeSidebar) {
    const wsList = h('div', { class: 'agy-ws-list' });
    const refreshWs = () => {
      wsList.innerHTML = '';
      for (const dir of ['/Projects', '/Documents']) {
        wsList.appendChild(h('div', { class: 'agy-ws-dir' }, dir));
        try {
          for (const item of os.vfs.ls(dir).slice(0, 8)) {
            if (item.type === 'dir') continue;
            wsList.appendChild(h('button', {
              type: 'button', class: 'agy-ws-file', title: `Đính kèm ${item.path} làm ngữ cảnh cho Antigravity`,
              onClick: () => {
                try {
                  attachedFile = { path: item.path, content: String(os.vfs.readFile(item.path) || '').slice(0, 4000) };
                  renderCtxPill();
                  os.toast(`Đã đính kèm ${item.name} vào ngữ cảnh Antigravity`);
                } catch { os.openPath(item.path); }
              }
            }, iconEl('fileCode', 12), h('span', null, item.name)));
          }
        } catch { /* ignore */ }
      }
    };
    refreshWs();

    ideSidebar = h('aside', { class: 'agy-ide-side' },
      h('div', { class: 'agy-ws-head' },
        h('strong', null, 'WORKSPACE'),
        h('button', { type: 'button', class: 'icon-btn', title: 'Làm mới tệp', onClick: refreshWs }, iconEl('refresh', 13))
      ),
      wsList,
      h('div', { class: 'agy-ws-quick' },
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => sendPrompt('Tạo code web giới thiệu bản thân') }, '+ Tạo Web'),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => sendPrompt('Tạo code python phân tích dữ liệu') }, '+ Tạo Python'),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => sendPrompt('Tạo slide pptx về kế hoạch mới') }, '+ Tạo PPTX'),
        h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          title: 'Mở ứng dụng Antigravity gốc đang chạy trên điện thoại này (127.0.0.1:45157)',
          onClick: () => window.open('http://127.0.0.1:45157', '_blank', 'noopener,noreferrer')
        }, iconEl('external', 12), 'Antigravity Gốc')
      )
    );
  }

  const toolbar = h('div', { class: 'app-toolbar' },
    appIconEl(appId, 22),
    h('strong', null, title),
    modeSel,
    h('div', { class: 'toolbar-spacer' }),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => toggleCfg() }, iconEl('sliders', 14), 'Cài đặt API'),
    showIdeSidebar ? h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => os.openApp('skillhub') }, iconEl('sparkles', 14), '40 Skill') : null,
    h('button', {
      type: 'button', class: 'btn btn-ghost btn-sm',
      onClick: () => { messages = messages.slice(0, 1); persistChat(); renderMessages(); os.toast(`Đã làm mới chat ${title}`); }
    }, iconEl('trash', 14), 'Mới')
  );

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendPrompt(); }
  });

  const composer = h('div', { class: 'agy-composer' },
    inputEl,
    h('button', { type: 'button', class: 'btn btn-primary', onClick: () => sendPrompt() }, iconEl('play', 14), 'Gửi')
  );

  const mainCol = h('div', { class: 'agy-main-col' }, connectBanner, aiChipsBar, cfgDrawer, ctxPill, chatList, composer);
  const bodyWrap = ideSidebar ? h('div', { class: 'agy-ide-split' }, ideSidebar, mainCol) : mainCol;
  const root = h('div', { class: 'app-antigravity' }, toolbar, bodyWrap);

  syncModeSelect();
  renderAiChips();
  renderConnectBanner();
  renderMessages();

  const win = os.wm.open({
    appId,
    title,
    icon: 'sparkles',
    width: showIdeSidebar ? 940 : 800,
    height: showIdeSidebar ? 620 : 580,
    content: root
  });

  if (initialPrompt) setTimeout(() => sendPrompt(initialPrompt), 120);
  return win;
}

export function openAntigravity(os, opts = {}) {
  return createAiChatWindow(os, {
    appId: 'antigravity',
    title: 'Antigravity Agentic IDE',
    storageKey: AGY_CHAT_KEY,
    showIdeSidebar: true,
    introText:
      'Xin chào! **Antigravity Agentic IDE** đã sẵn sàng ngay trên **Windows 11 Pro**:\n\n' +
      '- **Sidebar Workspace bên trái:** Bấm vào bất kỳ tệp nào trong `/Projects` hoặc `/Documents` để đính kèm làm ngữ cảnh cho AI, hoặc bấm nút **Antigravity Gốc** để mở trực tiếp AGY Native trên máy (`127.0.0.1:45157`).\n' +
      '- **Chạy lệnh & công cụ thật ngay lập tức:** Tạo Web/Python, xuất `.pptx`/`.docx`/`.xlsx`, dịch thuật (*"dịch hello sang tiếng Việt"*), chạy lệnh Terminal (`ls /Projects`), tính toán, điều phối **40 Skill**.\n' +
      '- **Chat tự do với mọi AI (ChatGPT, DeepSeek, Claude, Gemini, Grok):** Bấm nút **⚡ Kích hoạt AI Miễn Phí (1 chạm)** phía trên hoặc dán **Gemini/DeepSeek Key** trong **Cài đặt API**.',
    initialPrompt: opts.prompt || null
  });
}

export function openAiApp(os, brandKey, opts = {}) {
  const prof = AI_BRAND_PROFILES[brandKey] || AI_BRAND_PROFILES.chatgpt;
  return createAiChatWindow(os, {
    appId: prof.appId,
    title: prof.title,
    storageKey: `novaos_ai_chat_${prof.appId}_v1`,
    brandModels: prof.models,
    defaultModel: prof.defaultModel,
    introText: prof.intro,
    showIdeSidebar: false,
    byokDefault: prof.byokPreset,
    initialPrompt: opts.prompt || null
  });
}
