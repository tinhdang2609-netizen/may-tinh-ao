import assert from 'node:assert/strict';
import { VirtualFS, normalizePath } from '../js/vfs.js';
import { evalMath, renderMarkdownSafe, sha256Hex } from '../js/utils.js';
import { ShellSession, tokenizeCommand } from '../js/shell.js';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

// 1. VFS Tests
assert.equal(normalizePath('/Desktop/../Documents/./a.txt'), '/Documents/a.txt');
assert.equal(normalizePath('../../etc/passwd', '/Desktop'), '/etc/passwd');

const store = makeMemoryStorage();
const vfs = new VirtualFS(store);
assert.ok(vfs.exists('/Projects/hello.js'));
assert.throws(() => vfs.remove('/Desktop'), /thư mục hệ thống/);

vfs.mkdir('/Projects/demo');
vfs.writeFile('/Projects/demo/note.txt', 'Xin chào NovaOS');
assert.equal(vfs.readFile('/Projects/demo/note.txt'), 'Xin chào NovaOS');

// Cannot move directory into itself
assert.throws(() => vfs.move('/Projects/demo', '/Projects/demo/sub'), /chính nó/);

// Trash + restore roundtrip
const rmRes = vfs.remove('/Projects/demo/note.txt');
assert.equal(rmRes.permanent, false);
assert.equal(vfs.exists('/Projects/demo/note.txt'), false);
assert.equal(vfs.exists(rmRes.trashPath), true);

const restored = vfs.restore(rmRes.trashPath);
assert.equal(restored, '/Projects/demo/note.txt');
assert.equal(vfs.readFile('/Projects/demo/note.txt'), 'Xin chào NovaOS');

// Export / Import roundtrip
const backup = vfs.exportJSON();
const vfs2 = new VirtualFS(makeMemoryStorage());
vfs2.importJSON(backup);
assert.equal(vfs2.readFile('/Projects/demo/note.txt'), 'Xin chào NovaOS');

// 2. Safe Math Evaluator Tests
assert.equal(evalMath('2 + 3 * 4'), 14);
assert.equal(evalMath('(2 + 3) * 4^2'), 80);
assert.equal(evalMath('sin(90)', true), 1);
assert.equal(evalMath('sqrt(144) + log(100)'), 14);
assert.equal(evalMath('50% + 0.5'), 1);
assert.throws(() => evalMath('10 / 0'), /chia cho 0/);
assert.throws(() => evalMath('process.exit(1)'), /Ký tự|Hàm không hỗ trợ/);
assert.throws(() => evalMath('alert(1)'), /Hàm không hỗ trợ/);

// 3. XSS-Safe Markdown Tests
const xssHtml = renderMarkdownSafe('# Tiêu đề\n<script>alert(1)</script>\n[bad](javascript:alert(1))\n[good](https://example.com)');
assert.ok(!xssHtml.includes('<script>'), 'Raw <script> must be escaped');
assert.ok(!xssHtml.includes('javascript:'), 'javascript: URLs must be blocked');
assert.ok(xssHtml.includes('https://example.com'), 'Safe https links must remain');

// 4. SHA-256 PIN Hash Test
const h1 = await sha256Hex('1234');
const h2 = await sha256Hex('1234');
assert.equal(h1, h2);
assert.ok(h1.length >= 16);

// 5. Shell Engine Tests
assert.deepEqual(tokenizeCommand('echo "xin chao" | grep chao > out.txt'), ['echo', 'xin chao', '|', 'grep', 'chao', '>', 'out.txt']);
const sh = new ShellSession({ vfs, wm: { getAll: () => [], close: () => false }, os: { getSettings: () => ({ username: 'Tester', hostname: 'pc' }), bootTime: Date.now() } });
let r = await sh.execute('cd /Projects');
assert.equal(r.error, undefined);
assert.equal((await sh.execute('pwd')).output, '/Projects');
r = await sh.execute('ls | grep .js');
assert.ok(r.output.includes('hello.js'));
r = await sh.execute('echo "Dòng thử nghiệm" > test_sh.txt');
assert.equal(r.error, undefined);
assert.equal((await sh.execute('cat test_sh.txt')).output.trim(), 'Dòng thử nghiệm');
assert.equal((await sh.execute('calc 2^10')).output, '1024');

console.log('ALL VERIFICATION CHECKS PASSED (VFS, Safe Math, Markdown XSS, SHA-256, Shell)');
