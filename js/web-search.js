// Live CORS-Verified Web Search Engine + Free Keyless Puter.js AI Loader
// Used by both Nova Browser (nova://search & nova://wiki) and Antigravity Agent Studio.
// Zero hardcoded secrets or API keys — all search APIs are public CORS-enabled endpoints,
// and Puter.js uses the official client-side User-Pays SDK (https://js.puter.com/v2/).

let puterLoadPromise = null;

export function stripSearchSnippet(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractPuterText(resp) {
  if (typeof resp === 'string') return resp;
  if (!resp || typeof resp !== 'object') return '';
  if (typeof resp.text === 'string') return resp.text;
  const content = resp?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((p) => (typeof p === 'string' ? p : (p?.text || ''))).join('');
  }
  if (typeof resp.content === 'string') return resp.content;
  return '';
}

export function loadPuterAI() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Không có môi trường trình duyệt'));
  if (window.puter?.ai?.chat) return Promise.resolve(window.puter);
  if (puterLoadPromise) return puterLoadPromise;

  puterLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-puter-sdk="1"]');
    if (existing) {
      const wait = setInterval(() => {
        if (window.puter?.ai?.chat) { clearInterval(wait); resolve(window.puter); }
      }, 150);
      setTimeout(() => { clearInterval(wait); reject(new Error('Hết thời gian nạp Puter AI SDK')); }, 12000);
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://js.puter.com/v2/';
    s.async = true;
    s.dataset.puterSdk = '1';
    s.onload = () => {
      if (window.puter?.ai?.chat) resolve(window.puter);
      else reject(new Error('Puter SDK đã tải nhưng không tìm thấy puter.ai.chat'));
    };
    s.onerror = () => {
      puterLoadPromise = null;
      reject(new Error('Không thể tải Puter AI SDK (kiểm tra kết nối mạng)'));
    };
    document.head.appendChild(s);
  });
  return puterLoadPromise;
}

export function isPuterSignedIn() {
  try { return Boolean(window.puter?.auth?.isSignedIn?.()); } catch { return false; }
}

export function signInPuter() {
  if (typeof window !== 'undefined' && typeof window.puter?.auth?.signIn === 'function') {
    return window.puter.auth.signIn().then(() => isPuterSignedIn());
  }
  return loadPuterAI()
    .then((puter) => (typeof puter.auth?.signIn === 'function' ? puter.auth.signIn() : null))
    .then(() => isPuterSignedIn());
}

export async function callPuterAI(model, history, userText, sysPrompt, timeoutMs = 35000) {
  const puter = await loadPuterAI();
  const messages = [
    { role: 'system', content: sysPrompt },
    ...history.slice(-12).map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: String(m.text || '')
    })),
    { role: 'user', content: String(userText || '') }
  ];
  const chatPromise = puter.ai.chat(messages, { model: model || 'gpt-4o-mini' });
  const timeoutPromise = new Promise((_, rej) =>
    setTimeout(() => rej(new Error('Quá thời gian chờ Puter (hãy bấm Kích hoạt AI Miễn Phí để mở khóa 1 lần)')), timeoutMs)
  );
  const resp = await Promise.race([chatPromise, timeoutPromise]);
  const text = extractPuterText(resp).trim();
  if (!text) throw new Error('AI không trả về nội dung');
  return text;
}

export async function translateLive(text, targetLang = 'vi') {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(text)}`;
  const data = await fetchJsonSafe(url, 6500);
  if (!Array.isArray(data?.[0])) return null;
  const translated = data[0].map((seg) => seg?.[0] || '').join('').trim();
  return translated ? { translated, sourceLang: data[2] || 'auto', targetLang } : null;
}

export async function listPuterModels() {
  const puter = await loadPuterAI();
  if (typeof puter.ai.listModels !== 'function') return [];
  const raw = await puter.ai.listModels();
  if (!Array.isArray(raw)) return [];
  return raw
    .map((m) => (typeof m === 'string' ? { id: m, name: m } : { id: m?.id || m?.puterId || '', name: m?.name || m?.id || '' }))
    .filter((m) => m.id);
}

async function fetchJsonSafe(url, timeoutMs = 7500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchWikiArticle(lang, title) {
  const safeLang = lang === 'en' ? 'en' : 'vi';
  const url = `https://${safeLang}.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages|info&inprop=url&titles=${encodeURIComponent(title)}&explaintext=1&exsectionformat=wiki&pithumbsize=420&redirects=1&format=json&origin=*`;
  const data = await fetchJsonSafe(url, 8500);
  const pages = data?.query?.pages || {};
  const page = Object.values(pages)[0];
  if (!page || page.missing !== undefined) return null;
  return {
    lang: safeLang,
    title: page.title || title,
    extract: page.extract || '',
    thumb: page.thumbnail?.source || null,
    url: page.fullurl || `https://${safeLang}.wikipedia.org/wiki/${encodeURIComponent(title)}`
  };
}

export async function searchLiveWeb(rawQuery) {
  const q = String(rawQuery || '').trim();
  if (!q) return { query: '', summary: null, wikiVi: [], wikiEn: [], github: [], stackoverflow: [], hn: [] };

  const enc = encodeURIComponent(q);
  const [viSearch, enSearch, ghSearch, soSearch, hnSearch] = await Promise.all([
    fetchJsonSafe(`https://vi.wikipedia.org/w/api.php?action=query&list=search&srsearch=${enc}&srlimit=6&format=json&origin=*`),
    fetchJsonSafe(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${enc}&srlimit=4&format=json&origin=*`),
    fetchJsonSafe(`https://api.github.com/search/repositories?q=${enc}&per_page=5`),
    fetchJsonSafe(`https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=${enc}&site=stackoverflow&pagesize=5`),
    fetchJsonSafe(`https://hn.algolia.com/api/v1/search?query=${enc}&hitsPerPage=5`)
  ]);

  const wikiVi = (viSearch?.query?.search || []).map((item) => ({
    lang: 'vi',
    title: item.title,
    snippet: stripSearchSnippet(item.snippet),
    url: `https://vi.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`,
    novaUrl: `nova://wiki/vi/${encodeURIComponent(item.title)}`
  }));

  const wikiEn = (enSearch?.query?.search || []).map((item) => ({
    lang: 'en',
    title: item.title,
    snippet: stripSearchSnippet(item.snippet),
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`,
    novaUrl: `nova://wiki/en/${encodeURIComponent(item.title)}`
  }));

  // Fetch rich knowledge card summary for the top Wikipedia hit (prefer VI, fallback EN)
  let summary = null;
  const topHit = wikiVi[0] || wikiEn[0];
  if (topHit) {
    const sumData = await fetchJsonSafe(
      `https://${topHit.lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topHit.title.replace(/ /g, '_'))}`,
      5500
    );
    if (sumData?.extract) {
      summary = {
        lang: topHit.lang,
        title: sumData.title || topHit.title,
        description: sumData.description || '',
        extract: sumData.extract,
        thumb: sumData.thumbnail?.source || null,
        url: sumData.content_urls?.desktop?.page || topHit.url,
        novaUrl: topHit.novaUrl
      };
    }
  }

  const github = (ghSearch?.items || []).map((r) => ({
    title: r.full_name,
    snippet: r.description || 'Kho mã nguồn GitHub',
    stars: r.stargazers_count || 0,
    language: r.language || '',
    url: r.html_url
  }));

  const stackoverflow = (soSearch?.items || []).map((it) => ({
    title: stripSearchSnippet(it.title),
    score: it.score ?? 0,
    answered: Boolean(it.is_answered),
    tags: Array.isArray(it.tags) ? it.tags.slice(0, 4) : [],
    url: it.link
  }));

  const hn = (hnSearch?.hits || [])
    .filter((h) => h.title && (h.url || h.objectID))
    .map((h) => ({
      title: h.title,
      points: h.points || 0,
      comments: h.num_comments || 0,
      url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`
    }));

  return { query: q, summary, wikiVi, wikiEn, github, stackoverflow, hn };
}

export function formatLiveWebAnswer(res) {
  const parts = [];
  if (res.summary) {
    parts.push(`### ${res.summary.title}${res.summary.description ? ` — *${res.summary.description}*` : ''}\n${res.summary.extract}`);
  }
  const extraWiki = [...res.wikiVi.slice(res.summary?.lang === 'vi' ? 1 : 0, 4), ...res.wikiEn.slice(res.summary?.lang === 'en' ? 1 : 0, 2)];
  if (extraWiki.length) {
    parts.push('**Bài viết liên quan:**\n' + extraWiki.map((w) => `- **${w.title}**: ${w.snippet}`).join('\n'));
  }
  if (res.stackoverflow.length) {
    parts.push('**Hỏi đáp lập trình (StackOverflow):**\n' + res.stackoverflow.slice(0, 3).map((s) => `- [${s.title}](${s.url}) (${s.score} điểm)`).join('\n'));
  }
  if (res.github.length) {
    parts.push('**Dự án GitHub nổi bật:**\n' + res.github.slice(0, 3).map((g) => `- [${g.title}](${g.url}) ★${g.stars} — ${g.snippet}`).join('\n'));
  }
  if (!parts.length) {
    return `Chưa tìm thấy kết quả trực tiếp trên Wikipedia/GitHub/StackOverflow cho **"${res.query}"**.\n\nBạn có thể bấm nút bên dưới để mở **Tìm kiếm trên Chrome** hoặc kích hoạt **AI Cloud (Puter)**!`;
  }
  return parts.join('\n\n');
}

async function fetchTextSafe(url, timeoutMs = 11000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function decodeBingUrl(href) {
  try {
    const u = new URL(href);
    if (u.hostname.includes('bing.com') && u.pathname.startsWith('/ck/')) {
      const enc = u.searchParams.get('u') || '';
      if (enc.startsWith('a1')) {
        let b64 = enc.slice(2).replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        const decoded = atob(b64);
        if (/^https?:\/\//i.test(decoded)) return decoded;
      }
    }
  } catch { /* ignore */ }
  return href;
}

export function parseYouTubeJinaMarkdown(md) {
  const out = [];
  const seen = new Set();
  const lines = String(md || '').split('\n');
  for (const line of lines) {
    // Match heading video entries: ### [Title](https://www.youtube.com/watch?v=VIDEO_ID...)
    const m = line.match(/^#{2,4}\s+\[([^\]]+)\]\((https?:\/\/(?:www\.)?youtube\.com\/watch\?[^)]+)\)/);
    if (!m) continue;
    const rawTitle = m[1].replace(/\s+/g, ' ').trim();
    const vidMatch = m[2].match(/[?&]v=([A-Za-z0-9_-]{11})/);
    if (!vidMatch) continue;
    const id = vidMatch[1];
    if (seen.has(id) || /^mix\b/i.test(rawTitle) || rawTitle.length < 3) continue;
    seen.add(id);
    out.push({
      id,
      title: rawTitle,
      thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      url: `https://www.youtube.com/watch?v=${id}`
    });
    if (out.length >= 18) break;
  }
  return out;
}

export async function searchYouTubeLive(query) {
  const q = String(query || '').trim();
  if (!q) return [];
  const target = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
  const md = await fetchTextSafe(`https://r.jina.ai/${target}`, 12000);
  return md ? parseYouTubeJinaMarkdown(md) : [];
}

export function parseBingJinaMarkdown(md) {
  const out = [];
  const seen = new Set();
  const lines = String(md || '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*(?:\d+\.\s*)?##\s+\[([^\]]+)\]\((https?:\/\/[^)]+)\)/);
    if (!m) continue;
    const title = m[1].replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
    const url = decodeBingUrl(m[2]);
    if (!/^https?:\/\//i.test(url) || url.includes('bing.com/search') || seen.has(url)) continue;
    seen.add(url);
    let snippet = '';
    for (let j = i + 1; j < Math.min(lines.length, i + 6); j++) {
      const l = lines[j].trim();
      if (!l || l.startsWith('#') || l.startsWith('![') || /^\d+\.\s+##/.test(l)) continue;
      if (l.startsWith('[') && l.endsWith(')')) continue;
      snippet = l.replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').slice(0, 220);
      break;
    }
    let host = '';
    try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { host = url; }
    out.push({ title, url, host, snippet });
    if (out.length >= 14) break;
  }
  return out;
}

export async function searchWebResultsLive(query) {
  const q = String(query || '').trim();
  if (!q) return [];
  const target = `https://www.bing.com/search?q=${encodeURIComponent(q)}&setlang=vi`;
  const md = await fetchTextSafe(`https://r.jina.ai/${target}`, 12000);
  return md ? parseBingJinaMarkdown(md) : [];
}

export async function fetchWebPageReader(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!/^https?:\/\//i.test(url)) return null;
  const text = await fetchTextSafe(`https://r.jina.ai/${url}`, 14000);
  if (!text) return null;
  const titleMatch = text.match(/^Title:\s*(.+)$/m);
  const srcMatch = text.match(/^URL Source:\s*(.+)$/m);
  const bodyIdx = text.indexOf('Markdown Content:');
  const markdown = (bodyIdx >= 0 ? text.slice(bodyIdx + 'Markdown Content:'.length) : text).trim();
  return {
    title: titleMatch ? titleMatch[1].trim() : url,
    url: srcMatch ? srcMatch[1].trim() : url,
    markdown
  };
}

export function prepareRenderedWebHtml(rawHtml, pageUrl) {
  let html = String(rawHtml || '');
  const safeBase = String(pageUrl || '').replace(/"/g, '&quot;');

  // Remove external scripts, CSP/refresh metas, and inline JS handlers for sandboxed safety
  html = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<meta\b[^>]*http-equiv=["']?(?:Content-Security-Policy|refresh|X-Frame-Options)[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/href\s*=\s*(["'])\s*javascript:[^"']*\1/gi, 'href="#"');

  // Promote lazy-loaded image attributes so news/blog photos render crisply without JS
  html = html.replace(/<img\b([^>]*?)>/gi, (tag, attrs) => {
    const lazy = attrs.match(/\b(?:data-src|data-original|data-lazy-src)\s*=\s*(["'])(https?:\/\/[^"']+|\/\/[^"']+|\/[^"']+)\1/i);
    if (!lazy) return tag;
    const realUrl = lazy[2];
    if (/\bsrc\s*=/i.test(attrs)) {
      const updated = attrs.replace(/\bsrc\s*=\s*(["'])[^"']*\1/i, `src="${realUrl}"`);
      return `<img${updated}>`;
    }
    return `<img src="${realUrl}"${attrs}>`;
  });

  const headInject =
    `<base href="${safeBase}">` +
    `<meta name="referrer" content="no-referrer">` +
    `<style>html,body{overflow-x:hidden!important;max-width:100%!important;}img,video{max-width:100%!important;height:auto!important;}a{cursor:pointer!important;}</style>`;

  const navBridge = `<script>(function(){
document.addEventListener('click',function(e){
  var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;
  if(!a)return;
  var raw=a.getAttribute('href')||'';
  if(!raw||raw.charAt(0)==='#'||/^javascript:/i.test(raw))return;
  try{
    var abs=new URL(raw,document.baseURI).href;
    if(/^https?:\\/\\//i.test(abs)){
      e.preventDefault();
      window.parent.postMessage({type:'win11-chrome-nav',url:abs},'*');
    }
  }catch(_){}
},true);
document.addEventListener('submit',function(e){
  var f=e.target;
  if(!f)return;
  try{
    var act=f.getAttribute('action')||document.baseURI;
    var u=new URL(act,document.baseURI);
    var fd=new FormData(f);
    fd.forEach(function(v,k){u.searchParams.set(k,String(v));});
    if(/^https?:\\/\\//i.test(u.href)){
      e.preventDefault();
      window.parent.postMessage({type:'win11-chrome-nav',url:u.href},'*');
    }
  }catch(_){}
},true);
})();</script>`;

  if (/<head\b[^>]*>/i.test(html)) {
    html = html.replace(/<head\b[^>]*>/i, (m) => `${m}\n${headInject}`);
  } else {
    html = `<!doctype html><html><head>${headInject}</head><body>${html}</body></html>`;
  }

  if (/<\/body>/i.test(html)) {
    html = html.replace(/<\/body>/i, `${navBridge}</body>`);
  } else {
    html += navBridge;
  }
  return html;
}

export async function fetchWebPageHtml(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!/^https?:\/\//i.test(url)) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 16000);
  try {
    const res = await fetch(`https://r.jina.ai/${url}`, {
      headers: { 'X-Return-Format': 'html' },
      signal: ctrl.signal
    });
    if (!res.ok) return null;
    const html = await res.text();
    if (!html || html.length < 180) return null;
    if (/Warning:\s*Target URL returned error 4(?:01|03|29)/i.test(html.slice(0, 600))) return null;
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    return {
      title: titleMatch ? stripSearchSnippet(titleMatch[1]) : url,
      url,
      srcdoc: prepareRenderedWebHtml(html, url)
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
