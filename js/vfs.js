// Persistent Virtual File System (VFS) for NovaOS

const VFS_STORAGE_KEY = 'novaos_vfs_v1';
const PROTECTED_ROOTS = new Set(['/', '/Desktop', '/Documents', '/Downloads', '/Pictures', '/Music', '/Projects', '/Trash']);

const SAMPLE_SVG_DATA = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#09111f"/>
        <stop offset="55%" stop-color="#132642"/>
        <stop offset="100%" stop-color="#1e1b2e"/>
      </linearGradient>
      <radialGradient id="sun" cx="72%" cy="28%" r="36%">
        <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.85"/>
        <stop offset="45%" stop-color="#f59e0b" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="960" height="540" fill="url(#sky)"/>
    <rect width="960" height="540" fill="url(#sun)"/>
    <path d="M0 390 L190 280 L340 350 L540 230 L740 340 L960 250 L960 540 L0 540 Z" fill="#0f172a" opacity="0.82"/>
    <path d="M0 440 L240 340 L430 415 L680 310 L960 405 L960 540 L0 540 Z" fill="#090d16"/>
    <circle cx="690" cy="150" r="34" fill="#fde68a"/>
    <text x="48" y="492" fill="#94a3b8" font-family="sans-serif" font-size="22" font-weight="600">NovaOS — Ảnh mẫu Hoàng hôn</text>
  </svg>`
);

export function normalizePath(inputPath, cwd = '/') {
  const raw = String(inputPath || '/').trim().replace(/\\/g, '/');
  const combined = raw.startsWith('/') ? raw : `${cwd.replace(/\/+$/, '')}/${raw}`;
  const parts = combined.split('/');
  const stack = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (stack.length > 0) stack.pop();
    } else {
      stack.push(part);
    }
  }
  return '/' + stack.join('/');
}

export function splitPath(fullPath) {
  const norm = normalizePath(fullPath);
  if (norm === '/') return { dir: '/', name: '' };
  const idx = norm.lastIndexOf('/');
  return {
    dir: idx === 0 ? '/' : norm.slice(0, idx),
    name: norm.slice(idx + 1)
  };
}

export function isValidName(name) {
  if (!name || typeof name !== 'string') return false;
  const trimmed = name.trim();
  if (!trimmed || trimmed === '.' || trimmed === '..') return false;
  if (/[\/\\\0<>:"|?*]/.test(trimmed)) return false;
  return trimmed.length <= 120;
}

function makeDir(name, children = {}) {
  const now = Date.now();
  return { type: 'dir', name, createdAt: now, modifiedAt: now, children };
}

function makeFile(name, content = '', mime = 'text/plain') {
  const now = Date.now();
  return { type: 'file', name, createdAt: now, modifiedAt: now, content, mime };
}

export function createDefaultTree() {
  const defaultNotes = JSON.stringify([
    {
      id: 'note-1',
      title: 'Mẹo dùng NovaOS 2.5 nhanh',
      body: '- Nhấn Ctrl+K (hoặc nút Tìm kiếm) để mở Spotlight: tìm ứng dụng, tệp hoặc gõ "= 125000 * 12" để tính ngay.\n- Đổi qua lại giữa giao diện Windows 11 và macOS Dock trong Cài đặt hoặc Cài đặt nhanh.\n- Rê chuột vào nút Phóng to cửa sổ để chọn chia đôi / chia tư màn hình (Snap Layout).\n- Kéo thả tệp từ máy thật vào Quản lý tệp hoặc màn hình chính để tải lên tức thì.',
      pinned: true,
      todos: [
        { text: 'Mở Nova Word soạn thử tài liệu & xuất bản in PDF', done: false },
        { text: 'Mở Nova Sheet thử bảng tính có sẵn công thức =SUM()', done: false },
        { text: 'Bật Trình phát Nhạc hoặc chơi Dò Mìn / 2048 trong Kho Trò chơi', done: false }
      ],
      updatedAt: Date.now()
    }
  ], null, 2);

  const sampleDocHtml = `<h1>Kế hoạch làm việc — NovaOS</h1>
<p>Chào mừng bạn đến với <b>Nova Word</b> — trình soạn thảo văn bản giàu định dạng ngay trên máy tính ảo.</p>
<h2>1. Tính năng văn phòng đầy đủ</h2>
<ul>
  <li>Định dạng <b>in đậm</b>, <i>in nghiêng</i>, <u>gạch chân</u>, màu chữ, căn lề và tiêu đề.</li>
  <li>Chèn bảng biểu, danh sách và <b>In / Xuất PDF</b> trực tiếp từ thanh công cụ.</li>
</ul>
<blockquote>Mẹo: Mọi tệp <code>.ndoc</code> đều lưu bền vững trong thư mục <code>/Documents</code> của bạn.</blockquote>`;

  const sampleSheetCsv = [
    'Hạng mục,Số lượng,Đơn giá,Thành tiền',
    'Ăn uống,30,45000,=B2*C2',
    'Xăng xe & Đi lại,12,80000,=B3*C3',
    'Điện nước & Internet,1,950000,=B4*C4',
    'Thể thao & Sức khỏe,1,500000,=B5*C5',
    'Tổng cộng,=SUM(B2:B5),,=SUM(D2:D5)',
    'Trung bình / mục,,,=AVG(D2:D5)',
    'Lớn nhất,,,=MAX(D2:D5)'
  ].join('\n');

  const todayKey = new Date().toISOString().slice(0, 10);
  const sampleEvents = JSON.stringify([
    { id: 'ev-1', date: todayKey, time: '09:00', title: 'Khám phá máy tính ảo NovaOS', category: 'work' },
    { id: 'ev-2', date: todayKey, time: '18:00', title: 'Tập luyện & nghỉ ngơi', category: 'personal' }
  ], null, 2);

  return makeDir('', {
    Desktop: makeDir('Desktop', {
      'Huong_dan.txt': makeFile(
        'Huong_dan.txt',
        `CHÀO MỪNG ĐẾN VỚI NOVAOS 2.5 — MÁY TÍNH ẢO TOÀN DIỆN\n` +
        `===================================================\n\n` +
        `Bộ 18 ứng dụng như máy tính thật:\n` +
        `• Văn phòng : Nova Word (.ndoc), Nova Sheet (.csv có công thức Excel), Ghi chú, Lịch.\n` +
        `• Lập trình : Code Studio (chạy JS hộp cát, xem trước HTML/MD), Terminal (hỗ trợ |, >, ps, kill, matrix).\n` +
        `• Đa phương tiện : Paint Studio, Trình phát Nhạc + Visualizer, Camera & Ghi âm, Xem ảnh.\n` +
        `• Tiện ích & Giải trí : Trình duyệt đa tab, Thời tiết thật + Bấm giờ, Máy tính khoa học, Bộ tiện ích PC, Kho trò chơi (Dò Mìn, Rắn, 2048, Cờ Caro), Quản lý tác vụ.\n`
      )
    }),
    Documents: makeDir('Documents', {
      'Bao_cao_mau.ndoc': makeFile('Bao_cao_mau.ndoc', sampleDocHtml, 'text/html'),
      'Chi_tieu_thang.csv': makeFile('Chi_tieu_thang.csv', sampleSheetCsv, 'text/csv'),
      'Chao_mung.md': makeFile(
        'Chao_mung.md',
        `# Xin chào từ NovaOS 2.5\n\nĐây là tài liệu Markdown mẫu trong thư mục \`/Documents\`.\n\n## Điểm nâng cấp mới\n- **2 chế độ giao diện PC thật**: Chuyển 1 chạm giữa **Windows 11** và **macOS Dock + Thanh Menu**.\n- **18 ứng dụng hoạt động thật**: Văn phòng (Word, Sheet), Giải trí (Nhạc, 4 Game kinh điển), Camera/Ghi âm, Thời tiết trực tiếp và Bộ tiện ích PC.\n- **Desktop Widgets trực tiếp**: Đồng hồ, Thời tiết, Hiệu năng hệ thống và Ghi chú nhanh.\n`,
        'text/markdown'
      ),
      'notes.json': makeFile('notes.json', defaultNotes, 'application/json'),
      'events.json': makeFile('events.json', sampleEvents, 'application/json')
    }),
    Downloads: makeDir('Downloads', {}),
    Pictures: makeDir('Pictures', {
      'hoang_hon_novaos.svg': makeFile('hoang_hon_novaos.svg', SAMPLE_SVG_DATA, 'image/svg+xml')
    }),
    Music: makeDir('Music', {
      'Huong_dan_nhac.txt': makeFile('Huong_dan_nhac.txt', 'Bạn có thể tải tệp .mp3/.wav từ thiết bị thật vào thư mục /Music này hoặc mở Trình phát Nhạc để nghe 4 bản nhạc tổng hợp có sẵn.')
    }),
    Projects: makeDir('Projects', {
      'hello.py': makeFile(
        'hello.py',
        `# Bấm "Chạy mã" trong Code Studio hoặc gõ "python /Projects/hello.py" ở Terminal!\n` +
        `import math, sys\n\n` +
        `print("Xin chào từ Python thật trên macOS Nova!")\n` +
        `print("Phiên bản:", sys.version.split()[0])\n` +
        `nums = [x**2 for x in range(1, 8)]\n` +
        `print("Bình phương 1..7:", nums)\n` +
        `print("Căn bậc hai của 2026 =", round(math.sqrt(2026), 4))\n`,
        'text/x-python'
      ),
      'hello.js': makeFile(
        'hello.js',
        `// Bấm nút "Chạy mã" ở thanh công cụ phía trên để thực thi trong Sandbox!\n` +
        `const ten = "macOS Nova";\n` +
        `const ngay = new Date().toLocaleDateString("vi-VN");\n` +
        `console.log("Xin chào từ " + ten + " ngày " + ngay);\n\n` +
        `const so = [2, 4, 6, 8, 10];\n` +
        `const tong = so.reduce((a, b) => a + b, 0);\n` +
        `console.log("Tổng dãy số:", tong);\n` +
        `return "Hoàn tất thành công!";\n`,
        'application/javascript'
      ),
      'trang_mau.html': makeFile(
        'trang_mau.html',
        `<!DOCTYPE html>\n<html lang="vi">\n<head>\n  <meta charset="UTF-8">\n  <style>\n    body { margin: 0; font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; display: grid; place-items: center; min-height: 100vh; }\n    .card { background: #1e293b; border: 1px solid #334155; padding: 28px; border-radius: 16px; text-align: center; max-width: 360px; }\n    h1 { margin: 0 0 8px; color: #38bdf8; font-size: 22px; }\n    p { color: #cbd5e1; line-height: 1.6; }\n    button { margin-top: 12px; background: #0a84ff; color: #ffffff; border: 0; padding: 10px 18px; border-radius: 10px; font-weight: 700; cursor: pointer; }\n  </style>\n</head>\n<body>\n  <div class="card">\n    <h1>Trang Web Nội Bộ</h1>\n    <p>Tệp này nằm tại <strong>/Projects/trang_mau.html</strong> trong máy Mac ảo của bạn.</p>\n    <button onclick="document.getElementById('out').textContent = 'Đã bấm lúc ' + new Date().toLocaleTimeString('vi-VN')">Thử tương tác</button>\n    <p id="out"></p>\n  </div>\n</body>\n</html>`,
        'text/html'
      )
    }),
    Trash: makeDir('Trash', {})
  });
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export class VirtualFS {
  constructor(storage = null) {
    this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    this.listeners = new Set();
    this.root = this._load();
  }

  _load() {
    if (this.storage) {
      try {
        const raw = this.storage.getItem(VFS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.type === 'dir' && parsed.children) {
            const defaults = createDefaultTree();
            for (const key of Object.keys(defaults.children)) {
              if (!parsed.children[key]) parsed.children[key] = defaults.children[key];
            }
            const docs = parsed.children.Documents?.children;
            const defDocs = defaults.children.Documents.children;
            if (docs) {
              for (const fname of ['Bao_cao_mau.ndoc', 'Chi_tieu_thang.csv', 'events.json']) {
                if (!docs[fname]) docs[fname] = defDocs[fname];
              }
            }
            const projs = parsed.children.Projects?.children;
            const defProjs = defaults.children.Projects.children;
            if (projs && !projs['hello.py']) projs['hello.py'] = defProjs['hello.py'];
            return parsed;
          }
        }
      } catch {
        // Corrupted data falls back to clean default tree
      }
    }
    return createDefaultTree();
  }

  _persist() {
    if (this.storage) {
      try {
        this.storage.setItem(VFS_STORAGE_KEY, JSON.stringify(this.root));
      } catch (err) {
        throw new Error('Bộ nhớ trình duyệt đã đầy — hãy xóa bớt ảnh hoặc dọn Thùng rác.');
      }
    }
    this._emit();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    for (const fn of this.listeners) {
      try { fn(); } catch { /* ignore subscriber errors */ }
    }
  }

  _getNode(path) {
    const norm = normalizePath(path);
    if (norm === '/') return this.root;
    const parts = norm.slice(1).split('/');
    let cur = this.root;
    for (const part of parts) {
      if (!cur || cur.type !== 'dir' || !cur.children || !Object.prototype.hasOwnProperty.call(cur.children, part)) {
        return null;
      }
      cur = cur.children[part];
    }
    return cur;
  }

  exists(path) {
    return this._getNode(path) !== null;
  }

  stat(path) {
    const norm = normalizePath(path);
    const node = this._getNode(norm);
    if (!node) return null;
    const size = node.type === 'file'
      ? (node.content ? node.content.length : 0)
      : Object.keys(node.children || {}).length;
    return {
      path: norm,
      name: node.name || '/',
      type: node.type,
      mime: node.mime || (node.type === 'dir' ? 'inode/directory' : 'text/plain'),
      size,
      createdAt: node.createdAt,
      modifiedAt: node.modifiedAt,
      origPath: node.origPath || null
    };
  }

  ls(path = '/') {
    const norm = normalizePath(path);
    const node = this._getNode(norm);
    if (!node) throw new Error(`Không tìm thấy thư mục: ${norm}`);
    if (node.type !== 'dir') throw new Error(`Không phải thư mục: ${norm}`);
    return Object.keys(node.children)
      .map((name) => {
        const child = node.children[name];
        const childPath = norm === '/' ? `/${name}` : `${norm}/${name}`;
        return {
          path: childPath,
          name: child.name,
          type: child.type,
          mime: child.mime || (child.type === 'dir' ? 'inode/directory' : 'text/plain'),
          size: child.type === 'file' ? (child.content?.length || 0) : Object.keys(child.children || {}).length,
          createdAt: child.createdAt,
          modifiedAt: child.modifiedAt,
          origPath: child.origPath || null
        };
      })
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
        return a.name.localeCompare(b.name, 'vi');
      });
  }

  readFile(path) {
    const norm = normalizePath(path);
    const node = this._getNode(norm);
    if (!node) throw new Error(`Không tìm thấy tệp: ${norm}`);
    if (node.type !== 'file') throw new Error(`"${norm}" là một thư mục`);
    return node.content;
  }

  writeFile(path, content = '', mime = 'text/plain') {
    const norm = normalizePath(path);
    const { dir, name } = splitPath(norm);
    if (!isValidName(name)) throw new Error('Tên tệp không hợp lệ');
    const parent = this._getNode(dir);
    if (!parent || parent.type !== 'dir') throw new Error(`Thư mục cha không tồn tại: ${dir}`);
    const existing = parent.children[name];
    if (existing && existing.type === 'dir') throw new Error(`"${norm}" đang là một thư mục`);
    const now = Date.now();
    if (existing) {
      existing.content = String(content);
      existing.modifiedAt = now;
      if (mime) existing.mime = mime;
    } else {
      parent.children[name] = makeFile(name, String(content), mime);
    }
    parent.modifiedAt = now;
    this._persist();
    return norm;
  }

  mkdir(path, recursive = false) {
    const norm = normalizePath(path);
    if (norm === '/') return '/';
    const parts = norm.slice(1).split('/');
    let cur = this.root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (!isValidName(part)) throw new Error(`Tên thư mục không hợp lệ: ${part}`);
      const isLast = i === parts.length - 1;
      if (!cur.children[part]) {
        if (!isLast && !recursive) throw new Error(`Thư mục cha chưa tồn tại cho ${norm}`);
        cur.children[part] = makeDir(part, {});
        cur.modifiedAt = Date.now();
      } else if (cur.children[part].type !== 'dir') {
        throw new Error(`Đã tồn tại tệp cùng tên: ${part}`);
      } else if (isLast && !recursive) {
        throw new Error(`Thư mục đã tồn tại: ${norm}`);
      }
      cur = cur.children[part];
    }
    this._persist();
    return norm;
  }

  uniquePath(dirPath, desiredName) {
    const dir = normalizePath(dirPath);
    let candidate = `${dir === '/' ? '' : dir}/${desiredName}`;
    if (!this.exists(candidate)) return candidate;
    const dot = desiredName.lastIndexOf('.');
    const base = dot > 0 ? desiredName.slice(0, dot) : desiredName;
    const ext = dot > 0 ? desiredName.slice(dot) : '';
    let n = 1;
    while (n < 500) {
      candidate = `${dir === '/' ? '' : dir}/${base} (${n})${ext}`;
      if (!this.exists(candidate)) return candidate;
      n++;
    }
    throw new Error('Không thể tạo tên tệp duy nhất');
  }

  rename(path, newName) {
    const norm = normalizePath(path);
    if (PROTECTED_ROOTS.has(norm)) throw new Error('Không thể đổi tên thư mục hệ thống');
    if (!isValidName(newName)) throw new Error('Tên mới không hợp lệ');
    const { dir, name } = splitPath(norm);
    const cleanNew = newName.trim();
    if (name === cleanNew) return norm;
    const parent = this._getNode(dir);
    if (!parent || !parent.children[name]) throw new Error('Không tìm thấy mục cần đổi tên');
    if (parent.children[cleanNew]) throw new Error(`Đã tồn tại "${cleanNew}" trong thư mục này`);
    const node = parent.children[name];
    delete parent.children[name];
    node.name = cleanNew;
    node.modifiedAt = Date.now();
    parent.children[cleanNew] = node;
    parent.modifiedAt = Date.now();
    this._persist();
    return dir === '/' ? `/${cleanNew}` : `${dir}/${cleanNew}`;
  }

  move(srcPath, destPath) {
    const src = normalizePath(srcPath);
    let dest = normalizePath(destPath);
    if (PROTECTED_ROOTS.has(src)) throw new Error('Không thể di chuyển thư mục hệ thống');
    const srcNode = this._getNode(src);
    if (!srcNode) throw new Error(`Không tìm thấy: ${src}`);

    // If dest is an existing directory, move inside it
    const destExisting = this._getNode(dest);
    if (destExisting && destExisting.type === 'dir') {
      dest = dest === '/' ? `/${srcNode.name}` : `${dest}/${srcNode.name}`;
    }
    if (src === dest) return dest;
    if (srcNode.type === 'dir' && (dest === src || dest.startsWith(src + '/'))) {
      throw new Error('Không thể di chuyển thư mục vào chính nó');
    }

    const { dir: srcDir, name: srcName } = splitPath(src);
    const { dir: destDir, name: destName } = splitPath(dest);
    if (!isValidName(destName)) throw new Error('Tên đích không hợp lệ');
    const srcParent = this._getNode(srcDir);
    const destParent = this._getNode(destDir);
    if (!destParent || destParent.type !== 'dir') throw new Error(`Thư mục đích không tồn tại: ${destDir}`);

    delete srcParent.children[srcName];
    srcNode.name = destName;
    srcNode.modifiedAt = Date.now();
    destParent.children[destName] = srcNode;
    srcParent.modifiedAt = Date.now();
    destParent.modifiedAt = Date.now();
    this._persist();
    return dest;
  }

  copy(srcPath, destPath) {
    const src = normalizePath(srcPath);
    let dest = normalizePath(destPath);
    const srcNode = this._getNode(src);
    if (!srcNode) throw new Error(`Không tìm thấy: ${src}`);

    const destExisting = this._getNode(dest);
    if (destExisting && destExisting.type === 'dir') {
      dest = this.uniquePath(dest, srcNode.name);
    }
    if (srcNode.type === 'dir' && (dest === src || dest.startsWith(src + '/'))) {
      throw new Error('Không thể sao chép thư mục vào chính nó');
    }

    const { dir: destDir, name: destName } = splitPath(dest);
    if (!isValidName(destName)) throw new Error('Tên đích không hợp lệ');
    const destParent = this._getNode(destDir);
    if (!destParent || destParent.type !== 'dir') throw new Error(`Thư mục đích không tồn tại: ${destDir}`);

    const cloned = deepClone(srcNode);
    cloned.name = destName;
    cloned.createdAt = Date.now();
    cloned.modifiedAt = Date.now();
    destParent.children[destName] = cloned;
    destParent.modifiedAt = Date.now();
    this._persist();
    return dest;
  }

  remove(path, permanent = false) {
    const norm = normalizePath(path);
    if (PROTECTED_ROOTS.has(norm)) throw new Error('Không thể xóa thư mục hệ thống');
    const node = this._getNode(norm);
    if (!node) throw new Error(`Không tìm thấy: ${norm}`);
    const { dir, name } = splitPath(norm);
    const parent = this._getNode(dir);

    if (permanent || norm.startsWith('/Trash/')) {
      delete parent.children[name];
      parent.modifiedAt = Date.now();
      this._persist();
      return { permanent: true };
    }

    // Move to /Trash with original path remembered for Restore
    const trashPath = this.uniquePath('/Trash', name);
    const { name: trashName } = splitPath(trashPath);
    delete parent.children[name];
    node.origPath = norm;
    node.name = trashName;
    node.modifiedAt = Date.now();
    this.root.children.Trash.children[trashName] = node;
    this._persist();
    return { permanent: false, trashPath };
  }

  restore(trashItemPath) {
    const norm = normalizePath(trashItemPath);
    if (!norm.startsWith('/Trash/')) throw new Error('Mục không nằm trong Thùng rác');
    const node = this._getNode(norm);
    if (!node) throw new Error('Không tìm thấy mục trong Thùng rác');
    const target = node.origPath || `/Desktop/${node.name}`;
    const { dir, name } = splitPath(target);
    const targetDir = this.exists(dir) ? dir : '/Desktop';
    const finalPath = this.uniquePath(targetDir, name);
    const { name: finalName } = splitPath(finalPath);
    const { name: trashName } = splitPath(norm);

    delete this.root.children.Trash.children[trashName];
    delete node.origPath;
    node.name = finalName;
    node.modifiedAt = Date.now();
    this._getNode(targetDir).children[finalName] = node;
    this._persist();
    return finalPath;
  }

  emptyTrash() {
    this.root.children.Trash.children = {};
    this.root.children.Trash.modifiedAt = Date.now();
    this._persist();
  }

  search(query, basePath = '/') {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return [];
    const results = [];
    const walk = (node, curPath) => {
      if (curPath !== '/' && node.name.toLowerCase().includes(q)) {
        results.push({
          path: curPath,
          name: node.name,
          type: node.type,
          size: node.type === 'file' ? (node.content?.length || 0) : Object.keys(node.children || {}).length
        });
      }
      if (node.type === 'dir') {
        for (const [k, child] of Object.entries(node.children || {})) {
          walk(child, curPath === '/' ? `/${k}` : `${curPath}/${k}`);
        }
      }
    };
    const start = this._getNode(normalizePath(basePath));
    if (start) walk(start, normalizePath(basePath));
    return results.slice(0, 60);
  }

  getUsageStats() {
    let files = 0;
    let dirs = 0;
    let bytes = 0;
    const walk = (node) => {
      if (node.type === 'dir') {
        dirs++;
        for (const child of Object.values(node.children || {})) walk(child);
      } else {
        files++;
        bytes += (node.content || '').length;
      }
    };
    walk(this.root);
    const serializedBytes = JSON.stringify(this.root).length;
    return { files, dirs, contentBytes: bytes, totalBytes: serializedBytes, quotaBytes: 4.5 * 1024 * 1024 };
  }

  exportJSON() {
    return JSON.stringify({ version: 1, exportedAt: Date.now(), root: this.root }, null, 2);
  }

  importJSON(rawJson) {
    const parsed = JSON.parse(rawJson);
    const tree = parsed?.root || parsed;
    if (!tree || tree.type !== 'dir' || !tree.children) {
      throw new Error('Tệp sao lưu NovaOS không hợp lệ');
    }
    const defaults = createDefaultTree();
    for (const key of Object.keys(defaults.children)) {
      if (!tree.children[key]) tree.children[key] = defaults.children[key];
    }
    this.root = tree;
    this._persist();
  }

  reset() {
    this.root = createDefaultTree();
    this._persist();
  }
}
