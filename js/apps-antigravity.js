// Antigravity Agent Studio inside macOS Nova 5.0
// Modes:
// 1. Built-in Offline Agent & Workspace Controller (40 Skills Auto-Router, direct VFS file/project/PPTX/DOCX creation, OS commands)
// 2. Real Live AI API Mode (Bring Your Own Key: Google Gemini API / OpenAI / OpenRouter / Local Ollama — stored only in browser localStorage)
// 3. Persistent Chat History (saved automatically so next session continues seamlessly)

import { h, iconEl, appIconEl, renderMarkdownSafe, formatTime } from './utils.js';
import { normalizePath, splitPath } from './vfs.js';
import { routeSkillQuery, SKILLS_AGENTS_CATALOG, activateSkill } from './skills-hub.js';
import { buildPptx, buildDocx, uint8ToDataUrl, guessMime } from './file-codecs.js';

export const AGY_CHAT_KEY = 'novaos_agy_chat_v1';
export const AGY_CFG_KEY = 'novaos_agy_cfg_v1';

const DEFAULT_CFG = {
  provider: 'builtin', // 'builtin' | 'gemini' | 'openai'
  apiKey: '',
  model: 'gemini-2.5-flash',
  baseUrl: 'https://api.openai.com/v1'
};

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

function extractCodeBlocks(md) {
  const blocks = [];
  for (const m of String(md || '').matchAll(/```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/g)) {
    blocks.push({ lang: (m[1] || 'txt').toLowerCase(), code: m[2] });
  }
  return blocks;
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

// Built-in Offline Antigravity Workspace Agent (executes real OS & VFS actions with zero API key!)
async function runBuiltinAgent(os, promptText) {
  const raw = String(promptText || '').trim();
  const low = raw.toLowerCase();
  const actions = [];

  // 1. Create real PPTX presentation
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
    const slug = topic.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28) || 'slide_moi';
    const path = os.vfs.uniquePath('/Documents', `${slug}.pptx`);
    os.vfs.writeFile(path, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.presentationml.presentation'), 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    actions.push({ label: `Mở ${splitPath(path).name} trong Keynote`, run: () => os.openApp('keynote', { path }) });
    actions.push({ label: 'Đọc bằng Đọc Tệp Pro', run: () => os.openApp('filereader', { path }) });
    return {
      text: `Đã tạo bài thuyết trình PowerPoint thật **${path}** (3 slide chuẩn 16:9 OOXML) về chủ đề **${topic}**.\n\nBạn có thể bấm nút bên dưới để chỉnh sửa, trình chiếu toàn màn hình hoặc xuất file \`.pptx\` về máy thật!`,
      actions
    };
  }

  // 2. Create real DOCX document
  if (/(tạo|làm|viết).*(docx|word|báo cáo|tài liệu)/i.test(raw)) {
    const topic = raw.replace(/^.*?(docx|word|báo cáo|tài liệu)\s*(về|chủ đề|:)?\s*/i, '').trim() || 'Báo cáo tổng hợp';
    const html = `<h1>${topic}</h1><p>Tài liệu được khởi tạo nhanh bởi <strong>Antigravity Agent</strong> trên macOS Nova 5.0.</p><h2>1. Tóm tắt mục tiêu</h2><ul><li>Nội dung cốt lõi rõ ràng, mạch lạc.</li><li>Sẵn sàng chỉnh sửa và xuất file .DOCX thật mở bằng Microsoft Word.</li></ul><h2>2. Kết luận & Đề xuất</h2><p>Tiếp tục bổ sung số liệu thực tế của bạn trực tiếp trong Pages.</p>`;
    const bytes = await buildDocx(html, topic);
    const slug = topic.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28) || 'tai_lieu';
    const path = os.vfs.uniquePath('/Documents', `${slug}.docx`);
    os.vfs.writeFile(path, uint8ToDataUrl(bytes, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    actions.push({ label: `Mở ${splitPath(path).name} trong Pages`, run: () => os.openApp('word', { path }) });
    return {
      text: `Đã tạo tài liệu Word thật **${path}** về **${topic}** và lưu vào ổ đĩa IndexedDB.`,
      actions
    };
  }

  // 3. Create coding project (Web HTML/CSS/JS or Python)
  if (/(tạo|viết|làm).*(code|web|html|python|py|script|ứng dụng|app|trang)/i.test(raw)) {
    const isPy = /python|\.py\b/i.test(raw);
    const dir = `/Projects/agy_${Date.now().toString(36).slice(-4)}`;
    os.vfs.mkdir(dir, true);
    if (isPy) {
      const p = `${dir}/main.py`;
      const code = `# Khởi tạo bởi Antigravity Agent\n# Yêu cầu: ${raw}\nimport math, datetime\n\nprint("=== Antigravity Python 3.12 ===")\nprint("Thời gian:", datetime.datetime.now().strftime("%d/%m/%Y %H:%M"))\ndata = [i * i for i in range(1, 11)]\nprint("Dãy bình phương 1..10:", data)\nprint("Tổng:", sum(data))\n`;
      os.vfs.writeFile(p, code, 'text/x-python');
      actions.push({ label: `Mở ${p} trong Code Studio Pro`, run: () => os.openApp('editor', { path: p }) });
      return {
        text: `Đã tạo dự án Python 3.12 tại **${p}**:\n\n\`\`\`python\n${code}\`\`\`\nBấm nút bên dưới để mở trong **Code Studio Pro** và bấm **Python 3** để chạy thật bằng WebAssembly!`,
        actions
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
    actions.push({ label: 'Mở dự án trong Code Studio Pro', run: () => os.openApp('editor', { tabs: [{ path: htmlPath }, { path: cssPath }, { path: jsPath }], activeTab: htmlPath }) });
    return {
      text: `Đã tạo trọn bộ dự án Web 3 tệp tại **${dir}** (\`index.html\`, \`style.css\`, \`app.js\`)!\n\nMở trong **Code Studio Pro** rồi bấm **Xem trước** để chạy live ngay (tự động nạp CSS & JS cùng thư mục).`,
      actions
    };
  }

  // 4. OS Control Commands
  if (/(lưu phiên|save|sao lưu)/i.test(low)) {
    await os.saveWorkspaceNow?.(true);
    return { text: 'Đã lưu toàn bộ ổ đĩa **IndexedDB**, cửa sổ đang mở và trạng thái phiên làm việc! Lần sau bạn mở lại web sẽ tiếp tục đúng chỗ đang làm.', actions };
  }
  if (/(cài|mở).*(exe|dos|wine)/i.test(low)) {
    actions.push({ label: 'Mở Cài đặt EXE & x86/DOS', run: () => os.openApp('exerunner') });
    return { text: 'Mở **Cài đặt EXE & x86/DOS** để phân tích PE/MZ, chạy file `.exe`/`.com` 16-bit bằng DOSBox WASM, tạo đĩa mềm FAT12 cho v86 VM hoặc cài gói ứng dụng vào `/Applications`.', actions };
  }
  if (/(đọc file|đọc tệp|pdf|zip)/i.test(low)) {
    actions.push({ label: 'Mở Đọc Tệp Pro', run: () => os.openApp('filereader') });
    return { text: 'Mở **Đọc Tệp Pro** để đọc PDF, PPTX, DOCX, XLSX, ZIP (có giải nén), Markdown, JSON, Video/Audio và Hex. Mẹo: trong **Finder**, chọn tệp rồi bấm phím `Space` để Xem nhanh!', actions };
  }

  // 5. Auto-route across all 40 Antigravity Skills & 19 Custom Agents!
  const routed = routeSkillQuery(raw);
  if (routed?.primary) {
    const sk = routed.primary;
    actions.push({ label: `Kích hoạt Skill: ${sk.name}`, run: () => activateSkill(os, sk.id) });
    if (routed.secondary) {
      actions.push({ label: `Bổ trợ: ${routed.secondary.name}`, run: () => activateSkill(os, routed.secondary.id) });
    }
    actions.push({ label: 'Mở Skill & Agent Hub (40 Skill)', run: () => os.openApp('skillhub', { skillId: sk.id }) });
    return {
      text: `**Điều phối Antigravity tự động (` + SKILLS_AGENTS_CATALOG.length + ` Skill):**\n\n` +
        `- **Skill chính:** \`${sk.id}\` — *${sk.name}*\n` +
        (routed.secondary ? `- **Skill bổ trợ:** \`${routed.secondary.id}\` — *${routed.secondary.name}*\n` : '') +
        `- **Mô tả:** ${sk.desc}\n\n` +
        `> Mẹo: Nếu bạn muốn trò chuyện AI tự do như Gemini/ChatGPT ngay tại đây, bấm nút **Cài đặt AI** phía trên và dán **Gemini API Key** (miễn phí từ Google AI Studio) hoặc endpoint Ollama/OpenAI của bạn!`,
      actions
    };
  }

  // Default helpful menu
  actions.push({ label: 'Tạo Slide .PPTX mẫu', run: () => os.openApp('keynote') });
  actions.push({ label: 'Mở Code Studio Pro', run: () => os.openApp('editor') });
  actions.push({ label: 'Mở Skill & Agent Hub', run: () => os.openApp('skillhub') });
  return {
    text: `Mình là **Antigravity Studio** chạy ngay trên macOS Nova 5.0!\n\nBạn có thể yêu cầu mình làm ngay (không cần API key):\n- *"Tạo slide pptx về kế hoạch kinh doanh"*\n- *"Tạo tài liệu docx báo cáo tháng"*\n- *"Tạo web HTML giới thiệu bản thân"* hoặc *"Viết code python tính toán"*\n- *"Ôn thi TOPIK"* / *"Học tiếng Anh"* / *"Sổ tuyến shipper"* / *"Quản lý thu chi"*\n- *"Lưu phiên ngay"* / *"Đọc file PDF"* / *"Cài file exe"*\n\nHoặc bấm **Cài đặt AI** ở góc trên để kết nối **Gemini API / OpenAI / Ollama thật**!`,
    actions
  };
}

export function openAntigravity(os, opts = {}) {
  let cfg = { ...DEFAULT_CFG, ...loadJson(AGY_CFG_KEY, {}) };
  let messages = loadJson(AGY_CHAT_KEY, [
    {
      role: 'assistant',
      ts: Date.now(),
      text: 'Xin chào! **Antigravity Studio** đã sẵn sàng ngay trên máy tính ảo **macOS Nova 5.0**.\n\n- **Chế độ Offline tích hợp**: Tự tạo dự án Web/Python trong `/Projects`, xuất `.pptx`/`.docx` thật, điều phối **40 Skill & 19 Agent** và điều khiển máy tính ảo.\n- **Chế độ AI Thật (API Key)**: Bấm **Cài đặt AI** để kết nối trực tiếp **Google Gemini API**, **OpenAI/OpenRouter** hoặc **Ollama cục bộ** (khóa chỉ lưu tại trình duyệt của bạn).'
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
    placeholder: 'Nhập yêu cầu cho Antigravity (vd: "Tạo slide pptx về AI", "Tạo code web bán hàng", "Ôn TOPIK", hoặc hỏi AI thật)...'
  });

  function persistChat() {
    saveJson(AGY_CHAT_KEY, messages.slice(-40).map(({ role, text, ts }) => ({ role, text, ts })));
  }

  function updateModeBadge() {
    if (cfg.provider === 'gemini' && cfg.apiKey) modeBadge.textContent = `Gemini Live (${cfg.model})`;
    else if (cfg.provider === 'openai' && (cfg.apiKey || /127\.0\.0\.1|localhost/.test(cfg.baseUrl))) modeBadge.textContent = `AI Live (${cfg.model})`;
    else modeBadge.textContent = 'Agent Cục Bộ (40 Skill + VFS)';
  }

  function renderConfig() {
    cfgDrawer.innerHTML = '';
    const provSel = h('select', { class: 'input' },
      h('option', { value: 'builtin', selected: cfg.provider === 'builtin' }, 'Antigravity Cục Bộ (Không cần API Key — Điều phối 40 Skill & VFS)'),
      h('option', { value: 'gemini', selected: cfg.provider === 'gemini' }, 'Google Gemini API trực tiếp (BYOK — Lưu cục bộ)'),
      h('option', { value: 'openai', selected: cfg.provider === 'openai' }, 'OpenAI / OpenRouter / Ollama tương thích (BYOK)')
    );
    const keyIn = h('input', { type: 'password', class: 'input mono', value: cfg.apiKey || '', placeholder: 'Dán API Key của bạn (chỉ lưu localStorage trình duyệt, không gửi đi đâu khác)...' });
    const modelIn = h('input', { type: 'text', class: 'input mono', value: cfg.model || 'gemini-2.5-flash', placeholder: 'vd: gemini-2.5-flash hoặc gpt-4o-mini' });
    const urlIn = h('input', { type: 'text', class: 'input mono', value: cfg.baseUrl || 'https://api.openai.com/v1', placeholder: 'https://api.openai.com/v1 hoặc http://127.0.0.1:11434/v1' });

    cfgDrawer.append(
      h('div', { class: 'agy-cfg-grid' },
        h('label', { class: 'settings-field' }, h('span', null, 'Chế độ động cơ AI'), provSel),
        h('label', { class: 'settings-field' }, h('span', null, 'Tên Model'), modelIn),
        h('label', { class: 'settings-field' }, h('span', null, 'API Key cá nhân (tùy chọn)'), keyIn),
        h('label', { class: 'settings-field' }, h('span', null, 'Base URL (cho OpenAI / OpenRouter / Ollama)'), urlIn)
      ),
      h('div', { class: 'settings-row', style: { marginTop: '8px' } },
        h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: () => {
            cfg = {
              provider: provSel.value,
              apiKey: keyIn.value.trim(),
              model: modelIn.value.trim() || (provSel.value === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'),
              baseUrl: urlIn.value.trim() || 'https://api.openai.com/v1'
            };
            saveJson(AGY_CFG_KEY, cfg);
            updateModeBadge();
            showConfig = false;
            cfgDrawer.classList.add('hidden');
            os.toast(`Đã cập nhật cấu hình Antigravity (${modeBadge.textContent})`);
          }
        }, iconEl('save', 14), 'Lưu cấu hình'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: () => {
            window.open('http://127.0.0.1:45157', '_blank', 'noopener,noreferrer');
            os.toast('Đang thử mở Antigravity cục bộ trên thiết bị (127.0.0.1:45157)');
          }
        }, iconEl('external', 14), 'Mở Antigravity Local (45157)'),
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
      for (const act of (msg.actions || [])) {
        actionBtns.push(h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: act.run }, iconEl('zap', 13), act.label));
      }

      // Extract code blocks from AI replies so user can save & open in Code Studio Pro with 1 click!
      if (msg.role === 'assistant') {
        const blocks = extractCodeBlocks(msg.text);
        blocks.slice(0, 2).forEach((blk, idx) => {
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
    chatList.scrollTop = chatList.scrollHeight;
  }

  async function sendPrompt(overrideText = null) {
    const text = (overrideText ?? inputEl.value).trim();
    if (!text || busy) return;
    inputEl.value = '';
    messages.push({ role: 'user', text, ts: Date.now() });
    persistChat();
    renderMessages();

    busy = true;
    const thinkingMsg = { role: 'assistant', text: '*Antigravity đang xử lý yêu cầu...*', ts: Date.now() };
    messages.push(thinkingMsg);
    renderMessages();

    try {
      let reply;
      const useLive = (cfg.provider === 'gemini' && cfg.apiKey) || (cfg.provider === 'openai' && (cfg.apiKey || /127\.0\.0\.1|localhost/.test(cfg.baseUrl)));
      if (useLive) {
        const vfsFiles = [...os.vfs.ls('/Projects'), ...os.vfs.ls('/Documents')].map((f) => f.path).slice(0, 15).join(', ');
        const aiText = await callLiveAI(cfg, messages.slice(0, -2), text, vfsFiles);
        reply = { text: aiText, actions: [] };
      } else {
        reply = await runBuiltinAgent(os, text);
      }
      messages[messages.length - 1] = { role: 'assistant', text: reply.text, actions: reply.actions, ts: Date.now() };
    } catch (err) {
      messages[messages.length - 1] = { role: 'assistant', text: `**Lỗi kết nối AI:** ${err.message}\n\nBạn có thể kiểm tra lại API Key trong **Cài đặt AI** hoặc chuyển về chế độ **Antigravity Cục Bộ**.`, ts: Date.now() };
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
    'Viết code python phân tích số liệu',
    'Tạo tài liệu docx báo cáo tuần',
    'Mở Skill học TOPIK',
    'Lưu phiên ngay'
  ];

  const quickStrip = h('div', { class: 'agy-quick-strip' },
    ...quickPrompts.map((p) => h('button', { type: 'button', class: 'term-chip', onClick: () => sendPrompt(p) }, p))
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
