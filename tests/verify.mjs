import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VirtualFS, normalizePath } from '../js/vfs.js';
import {
  evalMath, renderMarkdownSafe, sha256Hex,
  evaluateSheetCell, parseCSV, toCSV, sanitizeRichHtml
} from '../js/utils.js';
import { APP_ICON_KEYS, STROKE_ICON_KEYS } from '../js/icons.js';
import { ShellSession, tokenizeCommand } from '../js/shell.js';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

// 1. VFS Tests (including /Music and Office starter files)
assert.equal(normalizePath('/Desktop/../Documents/./a.txt'), '/Documents/a.txt');
assert.equal(normalizePath('../../etc/passwd', '/Desktop'), '/etc/passwd');

const vfs = new VirtualFS(makeMemoryStorage());
assert.ok(vfs.exists('/Projects/hello.js'));
assert.ok(vfs.exists('/Projects/hello.py'));
assert.ok(vfs.exists('/Documents/Bao_cao_mau.ndoc'));
assert.ok(vfs.exists('/Documents/Chi_tieu_thang.csv'));
assert.ok(vfs.exists('/Music'));
assert.throws(() => vfs.remove('/Music'), /thư mục hệ thống/);

vfs.mkdir('/Projects/demo');
vfs.writeFile('/Projects/demo/note.txt', 'Xin chào macOS Nova 3.0');
assert.equal(vfs.readFile('/Projects/demo/note.txt'), 'Xin chào macOS Nova 3.0');
assert.throws(() => vfs.move('/Projects/demo', '/Projects/demo/sub'), /chính nó/);

const rmRes = vfs.remove('/Projects/demo/note.txt');
assert.equal(rmRes.permanent, false);
const restored = vfs.restore(rmRes.trashPath);
assert.equal(restored, '/Projects/demo/note.txt');

// 2. Safe Math Evaluator Tests
assert.equal(evalMath('2 + 3 * 4'), 14);
assert.equal(evalMath('(2 + 3) * 4^2'), 80);
assert.equal(evalMath('sin(90)', true), 1);
assert.equal(evalMath('sqrt(144) + log(100)'), 14);
assert.equal(evalMath('50% + 0.5'), 1);
assert.throws(() => evalMath('10 / 0'), /chia cho 0/);
assert.throws(() => evalMath('process.exit(1)'), /Ký tự|Hàm không hỗ trợ/);

// 3. Spreadsheet Formula Engine Tests
const sheetData = new Map([
  ['A1', '10'], ['B1', '25'], ['C1', '=A1*B1'],
  ['A2', '20'], ['B2', '5'], ['C2', '=A2+B2'],
  ['D1', '=SUM(C1:C2)'], ['D2', '=AVG(C1:C2)'],
  ['D3', '=MAX(C1:C2)'], ['D4', '=MIN(C1:C2)'],
  ['D5', '=COUNT(C1:C2)'], ['D6', '=IF(D1>200, "Lớn", "Nhỏ")'],
  ['E1', '=E2'], ['E2', '=E1']
]);
const getCell = (k) => sheetData.get(k) ?? '';
assert.equal(evaluateSheetCell('C1', getCell), 250);
assert.equal(evaluateSheetCell('C2', getCell), 25);
assert.equal(evaluateSheetCell('D1', getCell), 275);
assert.equal(evaluateSheetCell('D2', getCell), 137.5);
assert.equal(evaluateSheetCell('D3', getCell), 250);
assert.equal(evaluateSheetCell('D4', getCell), 25);
assert.equal(evaluateSheetCell('D5', getCell), 2);
assert.equal(evaluateSheetCell('D6', getCell), 'Lớn');
assert.equal(evaluateSheetCell('E1', getCell), '#VÒNG!');

// CSV roundtrip
const csvStr = toCSV([['Tên, ghi chú', '1000'], ['Ăn uống', '=SUM(B1:B1)']]);
assert.deepEqual(parseCSV(csvStr), [['Tên, ghi chú', '1000'], ['Ăn uống', '=SUM(B1:B1)']]);

// 4. XSS Sanitization (Markdown + Rich Word HTML)
const xssMd = renderMarkdownSafe('# Tiêu đề\n<script>alert(1)</script>\n[bad](javascript:alert(1))\n[good](https://example.com)');
assert.ok(!xssMd.includes('<script>') && !xssMd.includes('javascript:') && xssMd.includes('https://example.com'));

const xssWord = sanitizeRichHtml('<h1>Báo cáo</h1><script>evil()</script><p onclick="alert(1)">An toàn</p><a href="javascript:evil()">x</a>');
assert.ok(!xssWord.includes('<script>') && !xssWord.includes('onclick') && !xssWord.includes('javascript:') && xssWord.includes('Báo cáo'));

// 5. SHA-256 PIN Hash
assert.equal(await sha256Hex('2026'), await sha256Hex('2026'));

// 6. Shell Engine Tests
let layoutState = 'macos';
let pcModeState = 'pc';
assert.deepEqual(tokenizeCommand('echo "xin chao" | grep chao > out.txt'), ['echo', 'xin chao', '|', 'grep', 'chao', '>', 'out.txt']);
const sh = new ShellSession({
  vfs,
  wm: { getAll: () => [], close: () => false },
  os: {
    getSettings: () => ({ username: 'Tester', hostname: 'macbook-nova', layout: layoutState, pcMode: pcModeState }),
    updateSettings: (p) => { if (p.layout) layoutState = p.layout; },
    setPcDisplayMode: (m) => { pcModeState = m; },
    bootTime: Date.now()
  }
});
assert.equal((await sh.execute('layout smoothpro')).error, undefined);
assert.equal(layoutState, 'smoothpro');
assert.equal((await sh.execute('layout win11')).error, undefined);
assert.equal(layoutState, 'win11');
assert.equal((await sh.execute('layout macos')).error, undefined);
assert.equal(layoutState, 'macos');
assert.equal((await sh.execute('pcmode off')).error, undefined);
assert.equal(pcModeState, 'native');
assert.equal((await sh.execute('pcmode on')).error, undefined);
assert.equal(pcModeState, 'pc');
assert.equal((await sh.execute('calc 2^10')).output, '1024');
assert.ok((await sh.execute('ls /Documents | grep .csv')).output.includes('Chi_tieu_thang.csv'));
assert.ok((await sh.execute('neofetch')).output.includes('macOS Nova 5.0'));
assert.ok((await sh.execute('skills topik')).output.includes('so-tay-topik'));
assert.ok((await sh.execute('agents')).output.includes('virtual-pc-builder'));
assert.equal((await sh.execute('timer 10p')).error, undefined);
assert.equal((await sh.execute('focus 25')).error, undefined);
assert.equal((await sh.execute('save')).error, undefined);
assert.equal((await sh.execute('island')).error, undefined);
assert.equal((await sh.execute('agy')).error, undefined);
assert.ok(vfs.exists('/Applications'));
assert.ok(vfs.exists('/Projects/web_demo/index.html'));
assert.throws(() => vfs.remove('/Applications'), /thư mục hệ thống/);

// 7. Skill & Agent Hub Parity Check (40 Skills + 19 Custom Agents + Auto-Router + 1-Tap Pin/Activate)
const {
  SKILLS_AGENTS_CATALOG, LIVE_WEB_APPS, routeSkillQuery,
  getPinnedSkills, togglePinnedSkill, activateSkill
} = await import('../js/skills-hub.js');
assert.equal(SKILLS_AGENTS_CATALOG.length, 40, 'Expected 40 skills in SKILLS_AGENTS_CATALOG');
assert.equal(new Set(SKILLS_AGENTS_CATALOG.map((s) => s.id)).size, 40, 'Duplicate skill slug detected');
assert.equal(SKILLS_AGENTS_CATALOG.filter((s) => s.hasAgent).length, 19, 'Expected 19 custom agents');
assert.equal(LIVE_WEB_APPS.length, 6, 'Expected 6 live GitHub Pages web apps');
assert.equal(routeSkillQuery('ôn thi topik').primary?.id, 'so-tay-topik');
assert.equal(routeSkillQuery('tạo web máy tính ảo').primary?.id, 'virtual-pc-builder');

const pinStore = makeMemoryStorage();
assert.ok(getPinnedSkills(pinStore).includes('so-tay-topik'));
assert.equal(togglePinnedSkill('ponytail', pinStore).pinned, true);
assert.ok(getPinnedSkills(pinStore).includes('ponytail'));
assert.equal(togglePinnedSkill('ponytail', pinStore).pinned, false);
let openedApp = null;
const actLocal = activateSkill({ openApp: (id) => { openedApp = id; }, toast: () => {} }, 'ponytail', { mode: 'local' });
assert.equal(actLocal.action, 'local');
assert.equal(openedApp, 'editor');
let fallbackHub = null;
const actHub = activateSkill({ openApp: (id, o) => { fallbackHub = `${id}:${o?.skillId}`; }, toast: () => {} }, 'ponytail');
assert.equal(actHub.action, 'hub');
assert.equal(fallbackHub, 'skillhub:ponytail');

// 8. Smooth Pro 4.0 Core Engine Unit Tests
const {
  parseTimerDuration, parseQuickEvent, extractOtpCode, hexToColorInfo,
  solarToLunarVN, generateQrMatrix, qrToSvg,
  ClipboardStore, AIQuotaStore, BluetoothStore, HomeTodoStore, normalizeCustomQuota
} = await import('../js/smooth-core.js');

assert.equal(parseTimerDuration('10'), 600);
assert.equal(parseTimerDuration('1h 30'), 5400);
assert.equal(parseTimerDuration('timer 15p'), 900);
assert.equal(parseTimerDuration('45s'), 45);
assert.equal(parseTimerDuration('01:30'), 90);

const evVn = parseQuickEvent('Khám răng 15:00 ngày mai', new Date(2026, 11, 30));
assert.equal(evVn.title, 'Khám răng');
assert.equal(evVn.date, '2026-12-31');
assert.equal(evVn.time, '15:00');
const evEn = parseQuickEvent('Dentist at 3 pm tomorrow', new Date(2026, 11, 30));
assert.equal(evEn.time, '15:00');

assert.equal(extractOtpCode('Mã xác thực của bạn là 482 913'), '482 913');
assert.equal(extractOtpCode('https://example.com/123456'), null);

const cInfo = hexToColorInfo('#38bdf8');
assert.equal(cInfo.hex, '#38bdf8');
assert.equal(cInfo.rgb, 'rgb(56, 189, 248)');

assert.equal(solarToLunarVN(17, 2, 2026).label, '1/1 ÂL');
assert.equal(solarToLunarVN(30, 12, 2026).label, '22/11 ÂL');

const qr = generateQrMatrix('https://tinhdang2609-netizen.github.io/may-tinh-ao/');
assert.equal(qr.size, 29);
assert.equal(qr.modules[0][0], 1);
assert.equal(qr.modules[qr.size - 8][8], 1);
assert.ok(qrToSvg('https://example.com').includes('<svg'));

const clipStore = new ClipboardStore(makeMemoryStorage());
const addedColor = clipStore.add({ content: '#f59e0b' });
assert.equal(addedColor.type, 'color');
assert.equal(clipStore.togglePin(addedColor.id), true);
assert.ok(clipStore.filter('#f59e0b', 'color').length === 1);

const aiStore = new AIQuotaStore(makeMemoryStorage());
assert.equal(aiStore.getEnabled().length, 3);
const agyTight = aiStore.getPrimaryWindow(aiStore.getAll()[0], 'auto');
assert.equal(agyTight.group, 'claude_gpt');
const agyGem = aiStore.getPrimaryWindow(aiStore.getAll()[0], 'gemini');
assert.equal(agyGem.group, 'gemini');
const normQ = normalizeCustomQuota({ name: 'Budget', windows: [{ label: 'Tokens', used: 40, of: 200 }] });
assert.equal(normQ[0].windows[0].remainingPct, 80);

const btStore = new BluetoothStore(makeMemoryStorage());
assert.ok(btStore.getConnected().length >= 2);
btStore.setEnabled(false);
assert.equal(btStore.getConnected().length, 0);
btStore.setEnabled(true);

const tdStore = new HomeTodoStore(makeMemoryStorage());
const td = tdStore.add('Kiểm thử Smooth Pro');
assert.ok(tdStore.getAll().some((x) => x.id === td.id));

// 9. Universal File Codecs Tests (ZIP, PPTX, DOCX, XLSX, PE/EXE, FAT12, Syntax Highlighter XSS)
const {
  createZip, readZip, buildPptx, parsePptx, buildDocx, parseDocx,
  buildXlsx, parseXlsx, parsePEHeader, buildDemoDosComBytes,
  buildFat12Floppy, highlightCodeHtml
} = await import('../js/file-codecs.js');

const zipBytes = await createZip([
  { name: 'xin_chao.txt', text: 'Tiếng Việt UTF-8 đầy đủ dấu 2026!'.repeat(20) },
  { name: 'sub/data.json', text: '{"ok":true}' }
]);
const parsedZip = await readZip(zipBytes);
assert.equal(parsedZip.list.length, 2);
assert.ok(parsedZip.getText('xin_chao.txt').includes('Tiếng Việt UTF-8'));
assert.equal(parsedZip.getText('sub/data.json'), '{"ok":true}');

const pptxBytes = await buildPptx({
  theme: 'sequoia',
  slides: [
    { title: 'Kế hoạch 2026', subtitle: 'macOS Nova 5.0', bullets: 'Đọc file PPTX thật\nXuất file PPTX thật' },
    { title: 'Trang hai', subtitle: '', bullets: 'Kiểm thử thành công' }
  ]
});
const parsedPptx = await parsePptx(pptxBytes);
assert.equal(parsedPptx.slides.length, 2);
assert.equal(parsedPptx.slides[0].title, 'Kế hoạch 2026');
assert.ok(parsedPptx.slides[0].bullets.includes('Xuất file PPTX thật'));

const docxBytes = await buildDocx('<h1>Báo cáo tháng</h1><p>Tiếng Việt chuẩn xác</p>', 'Bao cao');
const parsedDocx = await parseDocx(docxBytes);
assert.ok(parsedDocx.includes('Báo cáo tháng') && parsedDocx.includes('Tiếng Việt chuẩn xác'));

const xlsxBytes = await buildXlsx([['Tên', 'Giá'], ['Cà phê', '35000'], ['Tổng', '=SUM(B2:B2)']], 'ThuChi');
const parsedXlsx = await parseXlsx(xlsxBytes);
assert.equal(parsedXlsx[0].name, 'ThuChi');
assert.equal(parsedXlsx[0].rows[1][0], 'Cà phê');
assert.equal(parsedXlsx[0].rows[2][1], '=SUM(B2:B2)');

const demoCom = buildDemoDosComBytes();
const comInfo = parsePEHeader(demoCom, 'HELLO.COM');
assert.equal(comInfo.kind, 'dos-com');
assert.equal(comInfo.canRunDosBox, true);

const floppy = buildFat12Floppy([{ name: 'HELLO.COM', bytes: demoCom }]);
assert.equal(floppy.length, 1474560);
assert.equal(floppy[510], 0x55);
assert.equal(floppy[511], 0xaa);

const safeHi = highlightCodeHtml('<script>alert(1)</script>', 'html');
assert.ok(!safeHi.includes('<script>') && safeHi.includes('&lt;'));

// 10. Static Integrity Check (DOM IDs + Stroke Icons + All 29 App Icons + Linux ISO + Dynamic Island)
assert.ok(fs.existsSync('images/linux4.iso') && fs.statSync('images/linux4.iso').size > 1_000_000, 'Expected images/linux4.iso (>1MB)');
const html = fs.readFileSync('index.html', 'utf8');
const domIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
assert.ok(domIds.has('iphone-dynamic-island'), 'Missing #iphone-dynamic-island in index.html');
const mainJs = fs.readFileSync('js/main.js', 'utf8');
const smoothUiJs = fs.readFileSync('js/smooth-ui.js', 'utf8');
const refs = [...mainJs.matchAll(/getElementById\(["']([^"']+)["']\)|put\(["']([^"']+)["']/g)].map((m) => m[1] || m[2]);
const missingIds = refs.filter((r) => !domIds.has(r));
assert.deepEqual(missingIds, [], `Missing DOM IDs in main.js: ${missingIds.join(', ')}`);

const strokeSet = new Set(STROKE_ICON_KEYS);
const jsFiles = [
  'js/main.js', 'js/wm.js', 'js/trackpad.js', 'js/apps-core.js', 'js/apps-office.js',
  'js/apps-media.js', 'js/apps-tools.js', 'js/apps-pro.js', 'js/apps-essential.js',
  'js/apps-antigravity.js', 'js/apps-google.js', 'js/apps-google-more.js', 'js/apps-stores.js', 'js/web-search.js', 'js/dynamic-island.js',
  'js/file-codecs.js', 'js/skills-hub.js', 'js/smooth-core.js', 'js/smooth-ui.js'
];
const allJs = jsFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const usedStroke = [...allJs.matchAll(/iconEl\(["']([^"']+)["']/g)].map((m) => m[1]);
const missingStroke = [...new Set(usedStroke.filter((k) => !strokeSet.has(k)))];
assert.deepEqual(missingStroke, [], `Missing stroke icons: ${missingStroke.join(', ')}`);

const coreCatalogSrc = fs.readFileSync('js/apps-core.js', 'utf8');
const appIds = [...coreCatalogSrc.matchAll(/\{\s*id:\s*'([a-z]+)'/g)].map((m) => m[1]);
assert.equal(appIds.length, 49, 'Expected 49 apps in APP_CATALOG');
for (const id of appIds) {
  assert.ok(APP_ICON_KEYS.includes(id), `Missing rich color icon for app: ${id}`);
}
for (const gId of ['browser', 'youtube', 'chplay', 'appstore', 'gdrive', 'gmail', 'gtranslate', 'gmaps', 'gemini', 'gdocs', 'gsheets', 'gslides', 'gphotos', 'gcalendar', 'gkeep', 'gmeet', 'gforms', 'gnotebook']) {
  const rx = new RegExp(`id:\\s*'${gId}'[^}]+desktop:\\s*true`);
  assert.ok(rx.test(coreCatalogSrc), `Service ${gId} must be shown on Desktop home screen (desktop: true)`);
}
assert.ok(smoothUiJs.includes('SmoothProController'));

// 11. Antigravity Built-in Agent Real Action Tests & Interactivity Regression Guards
const { runBuiltinAgent, tryWorkspaceCommand, AI_MODEL_GROUPS, AI_BRAND_PROFILES } = await import('../js/apps-antigravity.js');
const {
  stripSearchSnippet, extractPuterText, formatLiveWebAnswer,
  decodeBingUrl, parseYouTubeJinaMarkdown, parseBingJinaMarkdown,
  prepareRenderedWebHtml
} = await import('../js/web-search.js');
const { extractYoutubeId, buildGoogleMapsEmbedUrl, GOOGLE_SERVICES } = await import('../js/apps-google.js');
const { STORE_CATALOG, openChPlay, openAppleAppStore } = await import('../js/apps-stores.js');

assert.equal(extractYoutubeId('https://www.youtube.com/watch?v=jfKfPfyJRdk'), 'jfKfPfyJRdk');
assert.equal(extractYoutubeId('https://youtu.be/4xDzrJKXOOY?si=abc'), '4xDzrJKXOOY');
assert.equal(extractYoutubeId('https://youtube.com/shorts/DWcJFNfaw9c'), 'DWcJFNfaw9c');
assert.ok(buildGoogleMapsEmbedUrl('Hà Nội', 14).includes('google.com/maps/embed?origin=mfe'));
assert.ok(GOOGLE_SERVICES.length >= 17, 'Expected at least 17 Google services');
assert.equal(Object.keys(AI_BRAND_PROFILES).length, 5, 'Expected 5 dedicated AI desktop apps');
assert.ok(STORE_CATALOG.length >= 30, 'Expected at least 30 apps & games in CH Play / App Store catalog');
assert.equal(typeof openChPlay, 'function');
assert.equal(typeof openAppleAppStore, 'function');

// Live YouTube & Web search parsers + Bing redirect decoder + Full-HTML Chrome sanitizer + XSS safety
const bingEnc = 'a1' + Buffer.from('https://vnexpress.net/tin-tuc-moi').toString('base64url');
assert.equal(decodeBingUrl(`https://www.bing.com/ck/a?u=${bingEnc}`), 'https://vnexpress.net/tin-tuc-moi');
const parsedYt = parseYouTubeJinaMarkdown(`### [Sơn Tùng M-TP - Lạc Trôi](https://www.youtube.com/watch?v=Llw9Q6akRo4&pp=ygU)\n### [Mix - Nhạc hay](https://www.youtube.com/watch?v=abc12345678)`);
assert.equal(parsedYt.length, 1);
assert.equal(parsedYt[0].id, 'Llw9Q6akRo4');
assert.equal(parsedYt[0].thumb, 'https://i.ytimg.com/vi/Llw9Q6akRo4/hqdefault.jpg');
const parsedBing = parseBingJinaMarkdown(`1. ## [VnExpress Tin Mới](https://www.bing.com/ck/a?u=${bingEnc})\nTin tức mới nhất Việt Nam và thế giới hôm nay.`);
assert.equal(parsedBing.length, 1);
assert.equal(parsedBing[0].url, 'https://vnexpress.net/tin-tuc-moi');
assert.equal(parsedBing[0].host, 'vnexpress.net');
assert.ok(renderMarkdownSafe('![Ảnh](https://example.com/a.jpg)').includes('<img src="https://example.com/a.jpg"'));
assert.ok(!renderMarkdownSafe('![Bad](javascript:alert(1))').includes('javascript:'));

const renderedHtml = prepareRenderedWebHtml(
  '<html><head><script>alert(1)</script></head><body><img src="data:image/gif;base64,R0l" data-src="https://img.vn/a.jpg" onclick="evil()"><a href="/bai-viet">Đọc</a></body></html>',
  'https://vnexpress.net/'
);
assert.ok(renderedHtml.includes('<base href="https://vnexpress.net/">'), 'Missing <base href>');
assert.ok(renderedHtml.includes('src="https://img.vn/a.jpg"'), 'Lazy image data-src was not promoted');
assert.ok(!renderedHtml.includes('alert(1)'), 'External script tag was not stripped');
assert.ok(!renderedHtml.includes('onclick='), 'Inline event handler was not stripped');
assert.ok(renderedHtml.includes('win11-chrome-nav'), 'Navigation postMessage bridge missing');

assert.equal(stripSearchSnippet('<span class="searchmatch">Việt Nam</span> &amp; &quot;AI&quot;'), 'Việt Nam & "AI"');
assert.equal(extractPuterText({ message: { content: 'Xin chào' } }), 'Xin chào');
assert.equal(extractPuterText({ message: { content: [{ text: 'Phần 1 ' }, { text: 'Phần 2' }] } }), 'Phần 1 Phần 2');
assert.ok(formatLiveWebAnswer({
  query: 'AI',
  summary: { title: 'Trí tuệ nhân tạo', description: 'Khoa học máy tính', extract: 'AI là mô phỏng trí tuệ.', lang: 'vi' },
  wikiVi: [], wikiEn: [], github: [], stackoverflow: [], hn: []
}).includes('Trí tuệ nhân tạo'));

const agyOpened = [];
let agyTimerSec = 0;
let agyTheme = 'dark';
const mockOs = {
  vfs,
  wm: { getAll: () => [], close: () => false },
  bootTime: Date.now(),
  getSettings: () => ({ username: 'Tester', hostname: 'windows11-pro', layout: 'win11', theme: agyTheme }),
  updateSettings: (p) => { if (p.theme) agyTheme = p.theme; },
  openApp: (id, opts) => agyOpened.push({ id, opts }),
  openPath: () => {},
  saveWorkspaceNow: async () => true,
  smooth: {
    media: { playing: false, idx: 0, tracks: [{ title: 'Lo-Fi' }] },
    startTimer: (sec) => { agyTimerSec = sec; },
    togglePlay: () => { mockOs.smooth.media.playing = !mockOs.smooth.media.playing; },
    captureDesktopScreenshot: () => {}
  },
  dynamicIsland: { patchLive: () => {}, notify: () => {} }
};

assert.equal(await tryWorkspaceCommand(mockOs, 'Giải thích lỗ đen vũ trụ là gì?'), null);

const resSh = await runBuiltinAgent(mockOs, 'ls /Projects');
assert.ok(resSh.text.includes('hello.js'), 'Antigravity shell ls /Projects failed');

const resMath = await runBuiltinAgent(mockOs, 'tính 125*48+300');
assert.ok(resMath.text.includes('6.300') || resMath.text.includes('6,300') || resMath.text.includes('6300'), 'Antigravity math failed');

const resPptx = await runBuiltinAgent(mockOs, 'Tạo slide pptx về kế hoạch học tập');
assert.ok(resPptx.actionSpecs?.some((a) => a.appId === 'keynote' && a.opts?.path?.endsWith('.pptx')), 'Antigravity PPTX creation failed');
assert.ok(vfs.exists(resPptx.actionSpecs[0].opts.path), 'Antigravity PPTX file not written to VFS');

const resXlsx = await runBuiltinAgent(mockOs, 'Tạo excel chi tiêu tháng');
assert.ok(resXlsx.actionSpecs?.some((a) => a.appId === 'sheet' && a.opts?.path?.endsWith('.xlsx')), 'Antigravity XLSX creation failed');
assert.ok(vfs.exists(resXlsx.actionSpecs[0].opts.path), 'Antigravity XLSX file not written to VFS');

const resOpen = await runBuiltinAgent(mockOs, 'Mở cài đặt exe');
assert.ok(agyOpened.some((x) => x.id === 'exerunner'), 'Antigravity openApp exerunner failed');

const resTimer = await runBuiltinAgent(mockOs, 'Tập trung 25 phút');
assert.equal(agyTimerSec, 1500, 'Antigravity focus timer failed');

const resTheme = await runBuiltinAgent(mockOs, 'chế độ sáng');
assert.equal(agyTheme, 'light', 'Antigravity theme switch failed');

// Zero-flicker, zero-reload, and authentic PC Chrome/YouTube/AI regression guards
const diJs = fs.readFileSync('js/dynamic-island.js', 'utf8');
const wmJs = fs.readFileSync('js/wm.js', 'utf8');
const osCss = fs.readFileSync('css/os.css', 'utf8');
const coreJs = fs.readFileSync('js/apps-core.js', 'utf8');
const googleJs = fs.readFileSync('js/apps-google.js', 'utf8');
const agyJs = fs.readFileSync('js/apps-antigravity.js', 'utf8');
assert.ok(diJs.includes('setInterval(() => this.patchLive(), 1000)'), 'Dynamic Island must patchLive on 1s interval (no full rebuild)');
assert.ok(smoothUiJs.includes('this._patchTelemetryInBar()'), 'SmoothUI must patch telemetry in-place (no Dock wipe)');
assert.ok(wmJs.includes('if (this.activePid === pid && !win.minimized) return;'), 'WM.focus must skip redundant emit');
assert.ok(osCss.includes('.di-expanded-card.di-animate-in'), 'Dynamic Island CSS must animate only on explicit open class');
assert.ok(osCss.includes('.win-controls { position: relative; z-index: 35;'), 'Window controls must sit above resize handles');
assert.ok(!osCss.includes('.os-window.is-minimized { opacity: 0; pointer-events: none; visibility: hidden; }'), 'Minimized windows must not use visibility:hidden (prevents YouTube/Chrome reload)');
assert.ok(coreJs.includes("https://www.google.com/webhp?igu=1&hl=vi"), 'Chrome must keep Google.com direct link');
assert.ok(coreJs.includes("renderRealHtmlPage"), 'Chrome must render full styled HTML websites');
assert.ok(!coreJs.includes("Wikipedia & Code"), 'Chrome must not show Wikipedia & GitHub clutter');
assert.ok(coreJs.includes("singleton: true"), 'Chrome must be singleton so minimizing never reloads tabs');
assert.ok(googleJs.includes("singleton: true") && googleJs.includes("yt-watch-split"), 'YouTube must be singleton with Desktop PC Watch layout');
assert.ok(buildGoogleMapsEmbedUrl('Hà Nội', 14, 'satellite').includes('!5e1!'), 'Google Maps must support Satellite layer');
assert.ok(googleJs.includes('openDesktopGoogleDrive') && googleJs.includes('openDesktopGmail'), 'Drive and Gmail must be full Desktop PC apps');
assert.ok(googleJs.includes('createGoogleWaffle') && googleJs.includes('gt-pc-langbar') && googleJs.includes('gm-side-panel'), 'All Google apps must share PC layouts & 9-dots Waffle switcher');
assert.ok(!agyJs.includes("searchLiveWeb"), 'AI apps must never fall back to Wikipedia search');
assert.ok(agyJs.includes("novaos_ai_cfg_"), 'Each AI app must persist its own API key & brain config');
assert.ok(coreJs.includes("title: 'Google Chrome'"), 'Browser must be Google Chrome');
assert.ok(mainJs.includes("layout: 'win11'"), 'Default OS layout must be Windows 11');
const allAiIds = AI_MODEL_GROUPS.flatMap((g) => g.models.map((m) => m.model));
for (const reqModel of ['gpt-4o-mini', 'deepseek-chat', 'deepseek-reasoner', 'claude-sonnet-4', 'gemini-2.5-flash', 'x-ai/grok-3-mini', 'meta-llama/llama-3.3-70b-instruct', 'qwen/qwen-2.5-72b-instruct', 'mistralai/mistral-large']) {
  assert.ok(allAiIds.includes(reqModel), `Missing AI model in Antigravity AI Hub: ${reqModel}`);
}

// CH Play & Apple App Store install/uninstall + security checks
const storesJs = fs.readFileSync('js/apps-stores.js', 'utf8');
assert.ok(storesJs.includes("appId: 'chplay'") && storesJs.includes("appId: 'appstore'"), 'Both stores must open with proper appId');
assert.ok(!storesJs.includes("type: 'password'") && !storesJs.includes('type="password"'), 'Stores must never collect real Google/Apple passwords');
const { installCatalogItem, uninstallCatalogItem, isStoreItemInstalled } = await import('../js/apps-stores.js');
const memStore = makeMemoryStorage();
globalThis.localStorage = memStore;
const storeMockOs = {
  vfs,
  installed: [],
  getInstalledStoreApps() { return this.installed; },
  installStoreApp(id) { if (!this.installed.includes(id)) this.installed.push(id); },
  uninstallStoreApp(id) { this.installed = this.installed.filter((x) => x !== id); },
  _renderDesktop() {}, _renderLaunchpad() {}, _renderStartMenu() {}, toast() {},
  dynamicIsland: { notify() {} }
};
const sampleWebApp = STORE_CATALOG.find((x) => x.id === 'so-tay-topik');
assert.equal(isStoreItemInstalled(storeMockOs, sampleWebApp), false);
installCatalogItem(storeMockOs, sampleWebApp, 'chplay');
assert.equal(isStoreItemInstalled(storeMockOs, sampleWebApp), true);
assert.ok(vfs.exists('/Applications/so-tay-topik.napp'), 'Installed CH Play app must write manifest to /Applications');
uninstallCatalogItem(storeMockOs, sampleWebApp);
assert.equal(isStoreItemInstalled(storeMockOs, sampleWebApp), false);

// Regression: createGoogleWaffle() returns { el, destroy } — appending it directly crashed CH Play (v6.7).
for (const f of fs.readdirSync('js').filter((n) => n.endsWith('.js'))) {
  assert.ok(!/append(Child)?\(\s*createGoogleWaffle\(/.test(fs.readFileSync(`js/${f}`, 'utf8')), `${f}: append waffle.el, not the waffle object`);
}

console.log(`ALL VERIFICATION CHECKS PASSED: Windows 11 Pro v6.7 + CH Play & Apple App Store (${STORE_CATALOG.length} apps/games) + 17 Google PC Services + Full-HTML Chrome + Real 5-AI Brains (${allAiIds.length} models), ${refs.length} DOM refs, ${usedStroke.length} icon calls.`);

