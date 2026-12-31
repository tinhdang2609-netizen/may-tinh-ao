// CH Play (Google Play Store) & Apple App Store — Authentic PC Storefronts
// Features: Safe Account Sign-In (Google Profile / Apple ID + Puter Cloud Auth),
// Real Download/Install/Launch/Uninstall onto Desktop & Start Menu,
// 32 Curated Apps & Games, Star Reviews, Custom Web App URL Installer & .APK Importer.

import { h, iconEl, appIconEl, formatBytes } from './utils.js?v=6.7.1';
import {
  loadCustomApps, saveCustomApps, launchCustomApp, makeCustomAppIcon
} from './apps-essential.js?v=6.7.1';
import { createGoogleWaffle } from './apps-google.js?v=6.7.1';

export const PLAY_ACCOUNT_KEY = 'novaos_play_account_v1';
export const APPLE_ACCOUNT_KEY = 'novaos_apple_account_v1';
export const STORE_REVIEWS_KEY = 'novaos_store_reviews_v1';
export const STORE_WISHLIST_KEY = 'novaos_store_wishlist_v1';
export const STORE_HISTORY_KEY = 'novaos_store_history_v1';

const AVATAR_COLORS = ['#1a73e8', '#01875f', '#d93025', '#f29900', '#7c3aed', '#0ea5e9', '#ec4899'];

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

function slugId(name) {
  return String(name || 'app')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28) || 'custom-app';
}

export const STORE_CATALOG = [
  // === Live Interactive Web Apps (run natively in standalone Windows 11 window!) ===
  {
    id: 'so-tay-topik',
    name: 'Sổ Tay TOPIK',
    developer: 'Nova Education Lab',
    category: 'Học tập',
    type: 'app',
    rating: 4.9,
    ratingsCount: '12,4 N',
    size: '4,8 MB',
    age: '3+',
    featured: true,
    desc: '1.599 mục Từ vựng & Ngữ pháp TOPIK I–II + KIIP Trung cấp 1, ôn tập SRS thông minh và bài tập trắc nghiệm.',
    highlights: ['Chạy trực tiếp mượt mà trong cửa sổ Windows 11', 'Hỗ trợ phát âm tiếng Hàn & lưu tiến độ học', 'Đầy đủ 22 nhóm từ vựng & ngữ pháp'],
    iconColor: '#2563eb',
    iconBg: 'linear-gradient(135deg,#2563eb,#0ea5e9)',
    iconGlyph: '한',
    kind: 'webapp',
    embeddable: true,
    url: 'https://tinhdang2609-netizen.github.io/so-tay-topik/',
    playUrl: 'https://play.google.com/store/search?q=TOPIK+Korean&c=apps',
    appleUrl: 'https://apps.apple.com/search?term=TOPIK+Korean'
  },
  {
    id: 'tieng-anh-so-0',
    name: 'Tiếng Anh Từ Số 0 → C1',
    developer: 'Nova Education Lab',
    category: 'Học tập',
    type: 'app',
    rating: 4.9,
    ratingsCount: '18,2 N',
    size: '5,2 MB',
    age: '3+',
    featured: true,
    desc: 'Lộ trình học tiếng Anh giao tiếp 440 mục 7 chặng từ con số 0 tuyệt đối, 14 hội thoại thực tế và mic chấm phát âm.',
    highlights: ['88 bài ngắn 5 phút cực dễ theo sát', 'Xưởng ghép câu 3 chạm + đọc tách từng từ', 'Ôn tập lặp lại ngắt quãng (SRS)'],
    iconColor: '#059669',
    iconBg: 'linear-gradient(135deg,#10b981,#047857)',
    iconGlyph: 'EN',
    kind: 'webapp',
    embeddable: true,
    url: 'https://tinhdang2609-netizen.github.io/tieng-anh-tu-so-0/',
    playUrl: 'https://play.google.com/store/search?q=Learn+English&c=apps',
    appleUrl: 'https://apps.apple.com/search?term=Learn+English'
  },
  {
    id: 'photopea',
    name: 'Photopea Studio',
    developer: 'Photopea s.r.o.',
    category: 'Sáng tạo',
    type: 'app',
    rating: 4.8,
    ratingsCount: '410 N',
    size: '14 MB',
    age: '4+',
    featured: true,
    desc: 'Trình chỉnh sửa ảnh chuyên nghiệp kiểu Photoshop chạy trực tiếp: hỗ trợ PSD, AI, Sketch, PDF, Layer & Mask.',
    highlights: ['Mở & sửa tệp PSD/PNG/JPG trực tiếp', 'Đầy đủ công cụ Layer, Brush, Filter chuyên nghiệp', 'Chạy 100% trong cửa sổ Windows 11'],
    iconColor: '#0d9488',
    iconBg: 'linear-gradient(135deg,#14b8a6,#0f766e)',
    iconGlyph: 'Ps',
    kind: 'webapp',
    embeddable: true,
    url: 'https://www.photopea.com/',
    playUrl: 'https://play.google.com/store/search?q=Photopea&c=apps',
    appleUrl: 'https://apps.apple.com/search?term=Photopea'
  },
  {
    id: 'excalidraw',
    name: 'Excalidraw Bảng trắng',
    developer: 'Excalidraw Inc.',
    category: 'Sáng tạo',
    type: 'app',
    rating: 4.8,
    ratingsCount: '95 N',
    size: '6,4 MB',
    age: '4+',
    desc: 'Bảng trắng vẽ sơ đồ tư duy, kiến trúc hệ thống, wireframe UI phong cách vẽ tay cực mượt.',
    highlights: ['Vẽ sơ đồ, flowchart, kiến trúc phần mềm nhanh', 'Xuất ảnh PNG/SVG sắc nét', 'Tự lưu bản vẽ trên trình duyệt'],
    iconColor: '#6366f1',
    iconBg: 'linear-gradient(135deg,#818cf8,#4f46e5)',
    iconGlyph: '✎',
    kind: 'webapp',
    embeddable: true,
    url: 'https://excalidraw.com/',
    playUrl: 'https://play.google.com/store/search?q=Excalidraw&c=apps',
    appleUrl: 'https://apps.apple.com/search?term=Excalidraw'
  },
  {
    id: 'desmos',
    name: 'Desmos Đồ thị Toán',
    developer: 'Desmos Studio PBC',
    category: 'Học tập',
    type: 'app',
    rating: 4.9,
    ratingsCount: '230 N',
    size: '8,1 MB',
    age: '4+',
    desc: 'Máy tính vẽ đồ thị hàm số 2D/3D, phương trình, tham số trượt trực quan cho học sinh & kỹ sư.',
    highlights: ['Vẽ đồ thị tức thì theo thời gian thực', 'Hỗ trợ lượng giác, tích phân, ma trận', 'Chạy siêu mượt ngay trên máy tính ảo'],
    iconColor: '#16a34a',
    iconBg: 'linear-gradient(135deg,#22c55e,#15803d)',
    iconGlyph: 'ƒx',
    kind: 'webapp',
    embeddable: true,
    url: 'https://www.desmos.com/calculator?lang=vi',
    playUrl: 'https://play.google.com/store/apps/details?id=com.desmos.calculator',
    appleUrl: 'https://apps.apple.com/app/desmos-graphing-calculator/id653517540'
  },
  {
    id: 'so-tuyen-shipper',
    name: 'Sổ Tuyến Shipper COD',
    developer: 'Nova Tools VN',
    category: 'Công việc',
    type: 'app',
    rating: 4.9,
    ratingsCount: '8,6 N',
    size: '3,9 MB',
    age: '4+',
    desc: 'Quản lý tuyến giao SPX/J&T/GHTK/GHN, đối soát COD cuối ca, VietQR động, cảnh báo bom hàng & dùng offline.',
    highlights: ['Tạo mã VietQR động gửi khách 1 chạm', 'Đánh dấu hẹn lại, lý do hoàn & đối soát COD', 'Lưu dữ liệu ngay trên máy'],
    iconColor: '#ea580c',
    iconBg: 'linear-gradient(135deg,#f97316,#c2410c)',
    iconGlyph: '📦',
    kind: 'webapp',
    embeddable: true,
    url: 'https://tinhdang2609-netizen.github.io/so-tuyen-shipper/',
    playUrl: 'https://play.google.com/store/search?q=shipper+COD&c=apps',
    appleUrl: 'https://apps.apple.com/search?term=shipper+COD'
  },
  {
    id: 'quan-ly-thu-chi',
    name: 'Quản lý Thu Chi Thông minh',
    developer: 'Nova Finance Lab',
    category: 'Công việc',
    type: 'app',
    rating: 4.8,
    ratingsCount: '15,1 N',
    size: '3,5 MB',
    age: '4+',
    desc: 'Ghi chép thu chi hằng ngày bằng tiếng Việt tự nhiên (hỗ trợ VND & KRW), biểu đồ báo cáo tuần/tháng.',
    highlights: ['Phân loại 7 danh mục tự động', 'Theo dõi số dư VND & KRW tách bạch', 'Báo cáo tuần T4–T3 & báo cáo tháng'],
    iconColor: '#0284c7',
    iconBg: 'linear-gradient(135deg,#38bdf8,#0284c7)',
    iconGlyph: '₫',
    kind: 'webapp',
    embeddable: true,
    url: 'https://tinhdang2609-netizen.github.io/quan-ly-thu-chi/',
    playUrl: 'https://play.google.com/store/search?q=quan+ly+chi+tieu&c=apps',
    appleUrl: 'https://apps.apple.com/search?term=expense+tracker'
  },
  {
    id: 'quizflash',
    name: 'QuizFlash Ôn thi',
    developer: 'Nova Education Lab',
    category: 'Học tập',
    type: 'app',
    rating: 4.8,
    ratingsCount: '6,3 N',
    size: '3,1 MB',
    age: '4+',
    desc: 'Học thẻ ghi nhớ Flashcard & trắc nghiệm nhanh, luyện trí nhớ hiệu quả cho ngoại ngữ và chuyên ngành.',
    highlights: ['Tạo bộ thẻ Flashcard không giới hạn', 'Chế độ kiểm tra nhanh tính điểm', 'Chạy trực tiếp trong cửa sổ PC'],
    iconColor: '#7c3aed',
    iconBg: 'linear-gradient(135deg,#a855f7,#6d28d9)',
    iconGlyph: 'Q',
    kind: 'webapp',
    embeddable: true,
    url: 'https://tinhdang2609-netizen.github.io/quizflash/',
    playUrl: 'https://play.google.com/store/search?q=Quizlet+flashcards&c=apps',
    appleUrl: 'https://apps.apple.com/search?term=flashcards'
  },
  {
    id: 'bau-troi-sao',
    name: 'Bầu Trời Sao 3D',
    developer: 'Nova Event Studio',
    category: 'Trò chơi',
    type: 'game',
    rating: 4.9,
    ratingsCount: '9,8 N',
    size: '4,2 MB',
    age: '4+',
    desc: 'Khám phá bầu trời sao tương tác 3D, chòm sao dịp lễ, pháo hoa rực rỡ và trộn ảnh thành tinh tú.',
    highlights: ['Hiệu ứng bầu trời sao & pháo hoa 60fps', 'Tùy biến lời nhắn & chia sẻ link QR', 'Tương tác mượt bằng chuột hoặc cảm ứng'],
    iconColor: '#312e81',
    iconBg: 'linear-gradient(135deg,#4338ca,#0f172a)',
    iconGlyph: '✦',
    kind: 'webapp',
    embeddable: true,
    url: 'https://tinhdang2609-netizen.github.io/bau-troi-sao/',
    playUrl: 'https://play.google.com/store/search?q=star+sky+3d&c=apps',
    appleUrl: 'https://apps.apple.com/search?term=star+sky'
  },

  // === Native Installable Windows 11 Store Apps ===
  {
    id: 'pomodoro',
    name: 'Pomodoro Tập trung',
    developer: 'Nova Productivity',
    category: 'Công việc',
    type: 'app',
    rating: 4.8,
    ratingsCount: '42 N',
    size: '2,1 MB',
    age: '4+',
    desc: 'Đồng hồ tập trung 25/5 phút chuẩn kỹ thuật Pomodoro kèm thống kê phiên làm việc và âm báo nhẹ nhàng.',
    highlights: ['Chạy native siêu nhẹ trên Windows 11', 'Tự đếm số phiên hoàn thành', 'Ghim nhanh ra Start Menu & Launchpad'],
    kind: 'storeOnly',
    mappedAppId: 'pomodoro',
    playUrl: 'https://play.google.com/store/search?q=Pomodoro+timer&c=apps',
    appleUrl: 'https://apps.apple.com/search?term=Pomodoro+timer'
  },
  {
    id: 'kanban',
    name: 'Kanban Dự án',
    developer: 'Nova Productivity',
    category: 'Công việc',
    type: 'app',
    rating: 4.7,
    ratingsCount: '31 N',
    size: '2,8 MB',
    age: '4+',
    desc: 'Bảng quản lý công việc 3 cột Cần làm / Đang làm / Hoàn thành kiểu Trello & Jira, tự lưu vào máy tính ảo.',
    highlights: ['Thêm/di chuyển thẻ tác vụ mượt mà', 'Lưu bền vững trên trình duyệt', 'Gọn gàng cho học tập & dự án cá nhân'],
    kind: 'storeOnly',
    mappedAppId: 'kanban',
    playUrl: 'https://play.google.com/store/search?q=Trello+Kanban&c=apps',
    appleUrl: 'https://apps.apple.com/search?term=Kanban'
  },
  {
    id: 'typing',
    name: 'Luyện gõ 10 ngón',
    developer: 'Nova Education Lab',
    category: 'Học tập',
    type: 'app',
    rating: 4.8,
    ratingsCount: '54 N',
    size: '1,9 MB',
    age: '4+',
    desc: 'Đo tốc độ gõ phím WPM & độ chính xác tiếng Việt và tiếng Anh ngay trên máy tính ảo.',
    highlights: ['Tính WPM và tỷ lệ chính xác theo thời gian thực', 'Bài luyện tiếng Việt có dấu & code', 'Chạy offline không cần mạng'],
    kind: 'storeOnly',
    mappedAppId: 'typing',
    playUrl: 'https://play.google.com/store/search?q=Typing+practice&c=apps',
    appleUrl: 'https://apps.apple.com/search?term=Typing+tutor'
  },
  {
    id: 'diff',
    name: 'So sánh Mã (Diff Pro)',
    developer: 'Nova Dev Tools',
    category: 'Công việc',
    type: 'app',
    rating: 4.9,
    ratingsCount: '28 N',
    size: '2,4 MB',
    age: '4+',
    desc: 'So sánh khác biệt từng dòng giữa 2 tệp mã nguồn hoặc văn bản với màu xanh/đỏ rõ ràng cho lập trình viên.',
    highlights: ['Đánh dấu dòng thêm/xóa tức thì', 'Hỗ trợ sao chép & đối chiếu code nhanh', 'Tích hợp sẵn với Code Studio Pro'],
    kind: 'storeOnly',
    mappedAppId: 'diff',
    playUrl: 'https://play.google.com/store/search?q=code+diff&c=apps',
    appleUrl: 'https://apps.apple.com/search?term=diff+merge'
  },

  // === Popular Social, Entertainment, Shopping & Games (Install to Desktop + Full-HTML / Direct Web + Official Store Link) ===
  {
    id: 'tiktok',
    name: 'TikTok',
    developer: 'TikTok Pte. Ltd.',
    category: 'Giải trí',
    type: 'app',
    rating: 4.6,
    ratingsCount: '64 Tr',
    size: '118 MB',
    age: '12+',
    featured: true,
    desc: 'Mạng xã hội video ngắn xu hướng toàn cầu: xem video giải trí, sáng tạo nội dung & livestream.',
    highlights: ['Ghim biểu tượng TikTok trực tiếp ra Desktop', 'Mở trang TikTok Web trực tiếp hoặc trên Chrome PC', 'Nút 1 chạm cài bản gốc trên CH Play / App Store'],
    iconColor: '#0f172a',
    iconBg: 'linear-gradient(135deg,#09090b,#18181b)',
    iconGlyph: '♪',
    iconFg: '#22d3ee',
    kind: 'webapp',
    embeddable: false,
    url: 'https://www.tiktok.com/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.ss.android.ugc.trill',
    appleUrl: 'https://apps.apple.com/app/tiktok/id835599320'
  },
  {
    id: 'zalo',
    name: 'Zalo',
    developer: 'VNG Corporation',
    category: 'Mạng xã hội',
    type: 'app',
    rating: 4.5,
    ratingsCount: '12 Tr',
    size: '84 MB',
    age: '12+',
    featured: true,
    desc: 'Ứng dụng nhắn tin, gọi thoại/video HD và làm việc nhóm phổ biến số 1 tại Việt Nam.',
    highlights: ['Mở nhanh Zalo Web (chat.zalo.me) ngay từ Desktop', 'Hỗ trợ quét mã QR đăng nhập an toàn', 'Truy cập bản chính thức trên CH Play / App Store'],
    iconColor: '#0068ff',
    iconBg: 'linear-gradient(135deg,#0084ff,#0052cc)',
    iconGlyph: 'Zalo',
    kind: 'webapp',
    embeddable: false,
    url: 'https://chat.zalo.me/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.zing.zalo',
    appleUrl: 'https://apps.apple.com/app/zalo/id579523206'
  },
  {
    id: 'facebook',
    name: 'Facebook',
    developer: 'Meta Platforms, Inc.',
    category: 'Mạng xã hội',
    type: 'app',
    rating: 4.4,
    ratingsCount: '148 Tr',
    size: '96 MB',
    age: '12+',
    desc: 'Kết nối bạn bè, gia đình, cộng đồng, xem Reels và cập nhật tin tức mỗi ngày.',
    highlights: ['Cài biểu tượng Facebook lên màn hình Windows 11', 'Mở giao diện Facebook Web hoặc tab chính thức', 'Link tải trực tiếp từ Google Play & App Store'],
    iconColor: '#1877f2',
    iconBg: 'linear-gradient(135deg,#2563eb,#1d4ed8)',
    iconGlyph: 'f',
    kind: 'webapp',
    embeddable: false,
    url: 'https://www.facebook.com/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.facebook.katana',
    appleUrl: 'https://apps.apple.com/app/facebook/id284882215'
  },
  {
    id: 'messenger',
    name: 'Messenger',
    developer: 'Meta Platforms, Inc.',
    category: 'Mạng xã hội',
    type: 'app',
    rating: 4.3,
    ratingsCount: '91 Tr',
    size: '68 MB',
    age: '12+',
    desc: 'Nhắn tin miễn phí, gọi video nhóm, gửi ảnh/tệp nhanh chóng với bạn bè trên Facebook.',
    highlights: ['Truy cập Messenger Web ngay từ màn hình chính', 'Gửi tệp & trò chuyện nhanh', 'Tải bản gốc trên điện thoại 1 chạm'],
    iconColor: '#8b5cf6',
    iconBg: 'linear-gradient(135deg,#00b2ff,#006aff,#a033ff,#ff5280)',
    iconGlyph: '⚡',
    kind: 'webapp',
    embeddable: false,
    url: 'https://www.messenger.com/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.facebook.orca',
    appleUrl: 'https://apps.apple.com/app/messenger/id454638411'
  },
  {
    id: 'instagram',
    name: 'Instagram',
    developer: 'Instagram / Meta',
    category: 'Mạng xã hội',
    type: 'app',
    rating: 4.5,
    ratingsCount: '155 Tr',
    size: '74 MB',
    age: '12+',
    desc: 'Chia sẻ khoảnh khắc ảnh đẹp, Stories, Reels và nhắn tin với cộng đồng sáng tạo.',
    highlights: ['Tạo ứng dụng Instagram ngay trên Desktop', 'Xem & mở Instagram Web nhanh chóng', 'Liên kết cài bản chính thức Android/iOS'],
    iconColor: '#e1306c',
    iconBg: 'linear-gradient(135deg,#f58529,#dd2a7b,#8134af,#515bd4)',
    iconGlyph: 'IG',
    kind: 'webapp',
    embeddable: false,
    url: 'https://www.instagram.com/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.instagram.android',
    appleUrl: 'https://apps.apple.com/app/instagram/id389801252'
  },
  {
    id: 'telegram',
    name: 'Telegram',
    developer: 'Telegram FZ-LLC',
    category: 'Mạng xã hội',
    type: 'app',
    rating: 4.6,
    ratingsCount: '16 Tr',
    size: '48 MB',
    age: '12+',
    desc: 'Nhắn tin đám mây siêu tốc, đồng bộ đa thiết bị, gửi tệp tới 2GB và hỗ trợ Bot mạnh mẽ.',
    highlights: ['Mở Telegram Web (web.telegram.org) trên PC ảo', 'Đồng bộ tin nhắn tức thời', 'Hỗ trợ cài bản di động chính thức'],
    iconColor: '#229ed9',
    iconBg: 'linear-gradient(135deg,#38bdf8,#0284c7)',
    iconGlyph: '✈',
    kind: 'webapp',
    embeddable: false,
    url: 'https://web.telegram.org/',
    playUrl: 'https://play.google.com/store/apps/details?id=org.telegram.messenger',
    appleUrl: 'https://apps.apple.com/app/telegram-messenger/id686449807'
  },
  {
    id: 'discord',
    name: 'Discord',
    developer: 'Discord Inc.',
    category: 'Mạng xã hội',
    type: 'app',
    rating: 4.6,
    ratingsCount: '6,8 Tr',
    size: '92 MB',
    age: '12+',
    desc: 'Trò chuyện thoại, chia sẻ màn hình và kết nối cộng đồng game thủ, học tập & lập trình.',
    highlights: ['Mở Discord Web trực tiếp từ màn hình PC', 'Tối ưu cho máy chủ cộng đồng & voice chat', 'Liên kết cài chính thức Android/iOS'],
    iconColor: '#5865f2',
    iconBg: 'linear-gradient(135deg,#6366f1,#4f46e5)',
    iconGlyph: 'D',
    kind: 'webapp',
    embeddable: false,
    url: 'https://discord.com/app',
    playUrl: 'https://play.google.com/store/apps/details?id=com.discord',
    appleUrl: 'https://apps.apple.com/app/discord-talk-play-hang-out/id985746746'
  },
  {
    id: 'spotify',
    name: 'Spotify: Nhạc & Podcast',
    developer: 'Spotify AB',
    category: 'Giải trí',
    type: 'app',
    rating: 4.6,
    ratingsCount: '33 Tr',
    size: '54 MB',
    age: '12+',
    featured: true,
    desc: 'Nghe hàng triệu bài hát, playlist cá nhân hóa và podcast miễn phí trên mọi thiết bị.',
    highlights: ['Mở Spotify Web Player ngay từ Desktop', 'Hỗ trợ tìm bài hát & playlist nhanh', 'Cài bản gốc trên CH Play / App Store 1 chạm'],
    iconColor: '#1db954',
    iconBg: 'linear-gradient(135deg,#22c55e,#15803d)',
    iconGlyph: '♫',
    kind: 'webapp',
    embeddable: false,
    url: 'https://open.spotify.com/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.spotify.music',
    appleUrl: 'https://apps.apple.com/app/spotify-music-and-podcasts/id324684580'
  },
  {
    id: 'capcut',
    name: 'CapCut — Chỉnh sửa Video',
    developer: 'Bytedance Pte. Ltd.',
    category: 'Sáng tạo',
    type: 'app',
    rating: 4.5,
    ratingsCount: '11 Tr',
    size: '132 MB',
    age: '12+',
    desc: 'Biên tập video TikTok/Reels chuyên nghiệp: phụ đề tự động, hiệu ứng AI, mẫu có sẵn cực nhanh.',
    highlights: ['Mở CapCut Web Editor trên máy tính ảo', 'Xuất video sắc nét, nhiều mẫu hot trend', 'Link cài bản chính thức trên điện thoại'],
    iconColor: '#111827',
    iconBg: 'linear-gradient(135deg,#1e293b,#09090b)',
    iconGlyph: '✂',
    kind: 'webapp',
    embeddable: false,
    url: 'https://www.capcut.com/editor',
    playUrl: 'https://play.google.com/store/apps/details?id=com.lemon.lvoverseas',
    appleUrl: 'https://apps.apple.com/app/capcut-video-editor/id1500855883'
  },
  {
    id: 'canva',
    name: 'Canva: Thiết kế & Video',
    developer: 'Canva',
    category: 'Sáng tạo',
    type: 'app',
    rating: 4.8,
    ratingsCount: '19 Tr',
    size: '46 MB',
    age: '4+',
    desc: 'Thiết kế poster, slide thuyết trình, thumbnail YouTube, CV và bài đăng mạng xã hội cực dễ.',
    highlights: ['Hàng ngàn mẫu thiết kế miễn phí', 'Mở Canva trực tiếp trên Chrome/Web', 'Cài biểu tượng nhanh lên màn hình chính'],
    iconColor: '#00c4cc',
    iconBg: 'linear-gradient(135deg,#06b6d4,#6366f1)',
    iconGlyph: 'Ca',
    kind: 'webapp',
    embeddable: false,
    url: 'https://www.canva.com/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.canva.editor',
    appleUrl: 'https://apps.apple.com/app/canva-design-art-ai-editor/id897446215'
  },
  {
    id: 'netflix',
    name: 'Netflix',
    developer: 'Netflix, Inc.',
    category: 'Giải trí',
    type: 'app',
    rating: 4.5,
    ratingsCount: '15 Tr',
    size: '44 MB',
    age: '16+',
    desc: 'Xem phim điện ảnh, series độc quyền, anime và chương trình truyền hình chất lượng 4K HDR.',
    highlights: ['Mở nhanh Netflix trên màn hình PC', 'Hỗ trợ xem lịch phim & tìm kiếm', 'Tải bản chính thức trên điện thoại'],
    iconColor: '#e50914',
    iconBg: 'linear-gradient(135deg,#dc2626,#7f1d1d)',
    iconGlyph: 'N',
    kind: 'webapp',
    embeddable: false,
    url: 'https://www.netflix.com/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.netflix.mediaclient',
    appleUrl: 'https://apps.apple.com/app/netflix/id363590051'
  },
  {
    id: 'duolingo',
    name: 'Duolingo: Học ngoại ngữ',
    developer: 'Duolingo',
    category: 'Học tập',
    type: 'app',
    rating: 4.7,
    ratingsCount: '28 Tr',
    size: '52 MB',
    age: '4+',
    desc: 'Học tiếng Anh, tiếng Hàn, tiếng Nhật, tiếng Trung miễn phí qua trò chơi ngắn vui nhộn mỗi ngày.',
    highlights: ['Mở Duolingo Web học trực tiếp trên PC', 'Theo dõi chuỗi ngày học (Streak)', 'Link tải trực tiếp CH Play & App Store'],
    iconColor: '#58cc02',
    iconBg: 'linear-gradient(135deg,#84cc16,#16a34a)',
    iconGlyph: '🦉',
    kind: 'webapp',
    embeddable: false,
    url: 'https://www.duolingo.com/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.duolingo',
    appleUrl: 'https://apps.apple.com/app/duolingo-language-lessons/id570060128'
  },
  {
    id: 'shopee',
    name: 'Shopee — Mua sắm Online',
    developer: 'Shopee',
    category: 'Công việc',
    type: 'app',
    rating: 4.6,
    ratingsCount: '14 Tr',
    size: '88 MB',
    age: '12+',
    desc: 'Sàn thương mại điện tử hàng đầu: săn deal, miễn phí vận chuyển, Shopee Live & ShopeeFood.',
    highlights: ['Truy cập Shopee Việt Nam trực tiếp từ Desktop', 'Tra cứu đơn hàng & sản phẩm nhanh', 'Link cài ứng dụng chính thức Android/iOS'],
    iconColor: '#ee4d2d',
    iconBg: 'linear-gradient(135deg,#f97316,#dc2626)',
    iconGlyph: 'S',
    kind: 'webapp',
    embeddable: false,
    url: 'https://shopee.vn/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.shopee.vn',
    appleUrl: 'https://apps.apple.com/app/shopee-mua-s%E1%BA%AFm-online/id959841449'
  },
  {
    id: 'grab',
    name: 'Grab — Đặt xe & Giao đồ ăn',
    developer: 'Grab Holdings',
    category: 'Công việc',
    type: 'app',
    rating: 4.7,
    ratingsCount: '11 Tr',
    size: '95 MB',
    age: '4+',
    desc: 'Siêu ứng dụng đặt xe GrabBike/GrabCar, giao đồ ăn GrabFood và giao hàng siêu tốc GrabExpress.',
    highlights: ['Đặt món & tra cứu dịch vụ Grab Web', 'Tạo phím tắt ngay trên màn hình PC', 'Link cài bản chính thức trên điện thoại'],
    iconColor: '#00b14f',
    iconBg: 'linear-gradient(135deg,#22c55e,#059669)',
    iconGlyph: 'Gr',
    kind: 'webapp',
    embeddable: false,
    url: 'https://www.grab.com/vn/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.grabtaxi.passenger',
    appleUrl: 'https://apps.apple.com/app/grab-taxi-ride-food-delivery/id647268330'
  },
  {
    id: 'notion',
    name: 'Notion: Ghi chú & Dự án',
    developer: 'Notion Labs, Inc.',
    category: 'Công việc',
    type: 'app',
    rating: 4.7,
    ratingsCount: '1,2 Tr',
    size: '61 MB',
    age: '4+',
    desc: 'Không gian làm việc tất-cả-trong-một: wiki, tài liệu, cơ sở dữ liệu, quản lý dự án & Notion AI.',
    highlights: ['Mở Notion Web mượt mà từ Desktop', 'Đồng bộ đa nền tảng', 'Cài ứng dụng gốc trên CH Play / App Store'],
    iconColor: '#1f2937',
    iconBg: 'linear-gradient(135deg,#334155,#0f172a)',
    iconGlyph: 'N',
    kind: 'webapp',
    embeddable: false,
    url: 'https://www.notion.so/',
    playUrl: 'https://play.google.com/store/apps/details?id=notion.id',
    appleUrl: 'https://apps.apple.com/app/notion-notes-tasks-ai/id1232780281'
  },

  // === Games ===
  {
    id: 'arcade-pc',
    name: 'Arcade 2048 • Rắn • Cờ',
    developer: 'Nova Games Studio',
    category: 'Trò chơi',
    type: 'game',
    rating: 4.9,
    ratingsCount: '82 N',
    size: '3,4 MB',
    age: '3+',
    featured: true,
    desc: 'Bộ trò chơi kinh điển chơi ngay trên Windows 11 không cần mạng: Rắn săn mồi, 2048, Dò mìn & Phản xạ.',
    highlights: ['Chơi ngay 60fps 100% trong máy tính ảo', 'Hỗ trợ cả phím mũi tên và chạm cảm ứng', 'Lưu điểm cao tự động'],
    kind: 'builtin',
    mappedAppId: 'arcade',
    playUrl: 'https://play.google.com/store/search?q=2048+snake+arcade&c=apps',
    appleUrl: 'https://apps.apple.com/search?term=arcade+games'
  },
  {
    id: 'lien-quan',
    name: 'Garena Liên Quân Mobile',
    developer: 'Garena Mobile Private',
    category: 'Trò chơi',
    type: 'game',
    rating: 4.4,
    ratingsCount: '9,4 Tr',
    size: '1,4 GB',
    age: '12+',
    desc: 'Đấu trường MOBA 5v5 quốc dân: thắng bại tại kỹ năng, hàng trăm tướng và giải đấu đỉnh cao.',
    highlights: ['Mở trang chủ & sự kiện Liên Quân ngay trên PC', 'Ghim biểu tượng game lên Desktop', '1 chạm mở trang tải chính thức CH Play / App Store'],
    iconColor: '#b45309',
    iconBg: 'linear-gradient(135deg,#f59e0b,#b45309,#1e293b)',
    iconGlyph: 'LQ',
    kind: 'webapp',
    embeddable: false,
    url: 'https://lienquan.garena.vn/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.garena.game.kgvn',
    appleUrl: 'https://apps.apple.com/app/garena-li%C3%AAn-qu%C3%A2n-mobile/id1150288115'
  },
  {
    id: 'roblox',
    name: 'Roblox',
    developer: 'Roblox Corporation',
    category: 'Trò chơi',
    type: 'game',
    rating: 4.5,
    ratingsCount: '42 Tr',
    size: '165 MB',
    age: '9+',
    desc: 'Vũ trụ trò chơi & sáng tạo 3D hàng triệu trải nghiệm cộng đồng cùng bạn bè khắp thế giới.',
    highlights: ['Mở nhanh Roblox Web để quản lý tài khoản & game', 'Ghim biểu tượng trực tiếp lên Desktop', '1 chạm tải bản chính thức Android / iOS'],
    iconColor: '#334155',
    iconBg: 'linear-gradient(135deg,#475569,#0f172a)',
    iconGlyph: '▣',
    kind: 'webapp',
    embeddable: false,
    url: 'https://www.roblox.com/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.roblox.client',
    appleUrl: 'https://apps.apple.com/app/roblox/id431946152'
  },
  {
    id: 'free-fire',
    name: 'Garena Free Fire',
    developer: 'Garena International I',
    category: 'Trò chơi',
    type: 'game',
    rating: 4.4,
    ratingsCount: '120 Tr',
    size: '620 MB',
    age: '12+',
    desc: 'Game bắn súng sinh tồn 10 phút tốc độ cao trên đảo hoang, chế độ Tử Chiến 4v4 kịch tính.',
    highlights: ['Cập nhật sự kiện & cổng thông tin Free Fire', 'Ghim biểu tượng ngay trên màn hình Windows 11', 'Nút cài đặt bản gốc chính thức Android / iOS'],
    iconColor: '#dc2626',
    iconBg: 'linear-gradient(135deg,#f97316,#b91c1c)',
    iconGlyph: 'FF',
    kind: 'webapp',
    embeddable: false,
    url: 'https://ff.garena.com/vn/',
    playUrl: 'https://play.google.com/store/apps/details?id=com.dts.freefireth',
    appleUrl: 'https://apps.apple.com/app/free-fire/id1300146617'
  }
];

function renderCatalogIcon(item, size = 48) {
  if (item.mappedAppId && !item.iconColor) return appIconEl(item.mappedAppId, size);
  return makeCustomAppIcon(item, size);
}

export function isStoreItemInstalled(os, item) {
  if (!item) return false;
  if (item.kind === 'storeOnly') return os.getInstalledStoreApps().includes(item.id);
  const custom = loadCustomApps();
  return custom.some((a) => a.id === item.id || a.storeId === item.id);
}

function recordHistory(item, sourceStore) {
  const hist = loadJson(STORE_HISTORY_KEY, []);
  const next = [
    { id: item.id, name: item.name, store: sourceStore, at: Date.now() },
    ...hist.filter((x) => x.id !== item.id)
  ].slice(0, 40);
  saveJson(STORE_HISTORY_KEY, next);
}

export function installCatalogItem(os, item, sourceStore = 'chplay') {
  if (!item) return false;
  if (item.kind === 'storeOnly') {
    os.installStoreApp(item.id);
    os._renderDesktop?.();
    recordHistory(item, sourceStore);
    os.dynamicIsland?.notify('download', `Đã cài ${item.name}`, sourceStore === 'appstore' ? 'App Store' : 'CH Play', '#10b981');
    return true;
  }

  const custom = loadCustomApps().filter((a) => a.id !== item.id);
  const storeUrl = sourceStore === 'appstore' ? (item.appleUrl || item.playUrl) : (item.playUrl || item.appleUrl);
  const entryPath = `/Applications/${slugId(item.id)}.napp`;
  const appRecord = {
    id: item.id,
    storeId: item.id,
    name: item.name,
    developer: item.developer || '',
    kind: item.kind === 'builtin' ? 'mapped' : (item.kind || 'webapp'),
    mappedAppId: item.mappedAppId || null,
    url: item.url || '',
    embeddable: Boolean(item.embeddable),
    storeUrl: storeUrl || '',
    sourceStore,
    iconColor: item.iconColor || '',
    iconBg: item.iconBg || '',
    iconGlyph: item.iconGlyph || '',
    iconFg: item.iconFg || '#ffffff',
    entryPath,
    desktop: true,
    installedAt: Date.now()
  };
  custom.push(appRecord);
  saveCustomApps(custom);
  try {
    os.vfs.writeFile(entryPath, JSON.stringify(appRecord, null, 2));
  } catch { /* ignore */ }
  os._renderDesktop?.();
  os._renderLaunchpad?.('');
  os._renderStartMenu?.('');
  recordHistory(item, sourceStore);
  os.dynamicIsland?.notify('download', `Đã cài ${item.name}`, 'Đã thêm biểu tượng ra màn hình chính', '#10b981');
  os.toast(`Đã cài đặt ${item.name} lên màn hình chính & Start Menu!`);
  return true;
}

export function uninstallCatalogItem(os, item) {
  if (!item) return false;
  if (item.kind === 'storeOnly') {
    os.uninstallStoreApp(item.id);
    os._renderDesktop?.();
    return true;
  }
  const existing = loadCustomApps().find((a) => a.id === item.id || a.storeId === item.id);
  const next = loadCustomApps().filter((a) => a.id !== item.id && a.storeId !== item.id);
  saveCustomApps(next);
  if (existing?.entryPath && os.vfs.exists(existing.entryPath)) {
    try { os.vfs.remove(existing.entryPath, true); } catch { /* ignore */ }
  }
  os._renderDesktop?.();
  os._renderLaunchpad?.('');
  os._renderStartMenu?.('');
  os.toast(`Đã gỡ cài đặt ${item.name}.`);
  return true;
}

export function launchCatalogItem(os, item) {
  if (!item) return;
  if (item.kind === 'storeOnly' || item.kind === 'builtin') {
    os.openApp(item.mappedAppId || item.id);
    return;
  }
  const installed = loadCustomApps().find((a) => a.id === item.id || a.storeId === item.id);
  launchCustomApp(os, installed || {
    ...item,
    storeUrl: item.playUrl || item.appleUrl || ''
  });
}

// ============================================================================
// SAFE ACCOUNT SIGN-IN MODAL (GOOGLE PLAY ACCOUNT / APPLE ID — ZERO PASSWORDS!)
// ============================================================================
function openAccountSignInOverlay(container, os, { store, account, onSave, onSignOut }) {
  const isPlay = store === 'chplay';
  const overlay = h('div', {
    class: 'st-modal-backdrop',
    onClick: (e) => { if (e.target === overlay) overlay.remove(); }
  });

  const nameIn = h('input', {
    class: 'input',
    type: 'text',
    placeholder: isPlay ? 'VD: Nguyễn Văn Tình' : 'VD: Tình Đặng',
    value: account?.name || os.getSettings().username || ''
  });
  const emailIn = h('input', {
    class: 'input',
    type: 'email',
    placeholder: isPlay ? 'tenban@gmail.com' : 'tenban@icloud.com',
    value: account?.email || ''
  });
  let pickedColor = account?.color || (isPlay ? '#1a73e8' : '#0a84ff');
  const syncOsChk = h('input', { type: 'checkbox', checked: true });
  const errEl = h('div', { class: 'st-form-err hidden' });

  const colorRow = h('div', { class: 'st-color-row' });
  const renderColors = () => {
    colorRow.innerHTML = '';
    for (const c of AVATAR_COLORS) {
      colorRow.appendChild(h('button', {
        type: 'button',
        class: `st-color-dot ${pickedColor === c ? 'active' : ''}`,
        style: { background: c },
        'aria-label': `Chọn màu ${c}`,
        onClick: () => { pickedColor = c; renderColors(); }
      }));
    }
  };
  renderColors();

  const card = h('div', { class: `st-modal-card ${isPlay ? 'is-play' : 'is-apple'}` },
    h('div', { class: 'st-modal-head' },
      h('div', { class: 'st-modal-brand' },
        appIconEl(isPlay ? 'chplay' : 'appstore', 32),
        h('div', null,
          h('strong', null, isPlay ? 'Đăng nhập Tài khoản Google (CH Play)' : 'Đăng nhập Apple ID (App Store)'),
          h('small', null, 'Đồng bộ thư viện ứng dụng, danh sách yêu thích & đánh giá')
        )
      ),
      h('button', { type: 'button', class: 'icon-btn', onClick: () => overlay.remove() }, iconEl('x', 16))
    ),
    h('div', { class: 'st-modal-body' },
      h('div', { class: 'st-safe-note' },
        iconEl('shield', 15),
        h('span', null, isPlay
          ? 'Đăng nhập an toàn không cần mật khẩu Google thật — thông tin chỉ lưu cục bộ trên máy tính ảo này.'
          : 'Đăng nhập an toàn không cần mật khẩu Apple ID thật — hồ sơ lưu cục bộ trên máy tính ảo này.')
      ),
      h('label', { class: 'st-field' },
        h('span', null, 'Tên hiển thị'),
        nameIn
      ),
      h('label', { class: 'st-field' },
        h('span', null, isPlay ? 'Email Google (Gmail)' : 'Email Apple ID (iCloud / Email)'),
        emailIn
      ),
      h('div', { class: 'st-field' },
        h('span', null, 'Màu ảnh đại diện'),
        colorRow
      ),
      h('label', { class: 'st-check-row' },
        syncOsChk,
        h('span', null, 'Đồng bộ tên tài khoản với Windows 11')
      ),
      errEl
    ),
    h('div', { class: 'st-modal-foot' },
      h('div', { class: 'st-modal-foot-left' },
        isPlay && window.puter?.auth ? h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-sm',
          onClick: async () => {
            try {
              await window.puter.auth.signIn();
              const u = await window.puter.auth.getUser?.();
              const acc = {
                name: u?.username || nameIn.value.trim() || 'Người dùng Puter',
                email: u?.email || `${u?.username || 'user'}@puter.cloud`,
                color: '#01875f',
                provider: 'puter',
                signedInAt: Date.now()
              };
              onSave(acc, syncOsChk.checked);
              overlay.remove();
            } catch {
              errEl.textContent = 'Cửa sổ đăng nhập Puter đã đóng hoặc chưa hoàn tất.';
              errEl.classList.remove('hidden');
            }
          }
        }, iconEl('cloud', 14), ' Puter Cloud') : null,
        h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-sm',
          onClick: () => window.open(isPlay ? 'https://accounts.google.com/' : 'https://account.apple.com/', '_blank', 'noopener')
        }, iconEl('external', 14), isPlay ? ' Google gốc ↗' : ' Apple ID gốc ↗')
      ),
      h('div', { class: 'st-modal-foot-right' },
        account ? h('button', {
          type: 'button',
          class: 'btn btn-danger btn-sm',
          onClick: () => { onSignOut(); overlay.remove(); }
        }, 'Đăng xuất') : null,
        h('button', {
          type: 'button',
          class: `btn btn-sm ${isPlay ? 'gp-btn-primary' : 'as-btn-primary'}`,
          onClick: () => {
            const nm = nameIn.value.trim();
            const em = emailIn.value.trim();
            if (!nm) {
              errEl.textContent = 'Vui lòng nhập tên hiển thị.';
              errEl.classList.remove('hidden');
              nameIn.focus();
              return;
            }
            if (!em || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
              errEl.textContent = isPlay ? 'Vui lòng nhập địa chỉ email hợp lệ (VD: ban@gmail.com).' : 'Vui lòng nhập Apple ID hợp lệ (VD: ban@icloud.com).';
              errEl.classList.remove('hidden');
              emailIn.focus();
              return;
            }
            onSave({
              name: nm,
              email: em,
              color: pickedColor,
              provider: isPlay ? 'google-profile' : 'apple-profile',
              signedInAt: Date.now()
            }, syncOsChk.checked);
            overlay.remove();
          }
        }, iconEl('check', 14), account ? ' Lưu tài khoản' : ' Đăng nhập')
      )
    )
  );

  overlay.appendChild(card);
  container.appendChild(overlay);
  setTimeout(() => (emailIn.value ? nameIn : emailIn).focus(), 20);
}

// ============================================================================
// INSTALL CUSTOM WEB APP MODAL (ANY URL -> DESKTOP APP)
// ============================================================================
function openCustomWebAppModal(container, os, sourceStore, prefillName = '', onInstalled) {
  const isPlay = sourceStore === 'chplay';
  const overlay = h('div', {
    class: 'st-modal-backdrop',
    onClick: (e) => { if (e.target === overlay) overlay.remove(); }
  });
  const nameIn = h('input', { class: 'input', type: 'text', placeholder: 'VD: VnExpress, ChatGPT, MoMo...', value: prefillName });
  const urlIn = h('input', {
    class: 'input',
    type: 'url',
    placeholder: 'https://...',
    value: prefillName ? `https://www.google.com/search?q=${encodeURIComponent(prefillName)}` : ''
  });
  const embedChk = h('input', { type: 'checkbox', checked: false });
  const errEl = h('div', { class: 'st-form-err hidden' });

  const card = h('div', { class: `st-modal-card ${isPlay ? 'is-play' : 'is-apple'}` },
    h('div', { class: 'st-modal-head' },
      h('div', { class: 'st-modal-brand' },
        iconEl('plus', 20),
        h('div', null,
          h('strong', null, 'Cài đặt Ứng dụng Web bất kỳ lên Desktop'),
          h('small', null, 'Tạo biểu tượng ứng dụng riêng trên màn hình chính & Start Menu')
        )
      ),
      h('button', { type: 'button', class: 'icon-btn', onClick: () => overlay.remove() }, iconEl('x', 16))
    ),
    h('div', { class: 'st-modal-body' },
      h('label', { class: 'st-field' }, h('span', null, 'Tên ứng dụng'), nameIn),
      h('label', { class: 'st-field' }, h('span', null, 'Địa chỉ Web (URL)'), urlIn),
      h('label', { class: 'st-check-row' },
        embedChk,
        h('span', null, 'Nhúng trực tiếp iframe (bật nếu trang web cho phép nhúng)')
      ),
      errEl
    ),
    h('div', { class: 'st-modal-foot' },
      h('div', { class: 'st-modal-foot-left' }),
      h('div', { class: 'st-modal-foot-right' },
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => overlay.remove() }, 'Hủy'),
        h('button', {
          type: 'button',
          class: `btn btn-sm ${isPlay ? 'gp-btn-primary' : 'as-btn-primary'}`,
          onClick: () => {
            const name = nameIn.value.trim();
            let rawUrl = urlIn.value.trim();
            if (!name) {
              errEl.textContent = 'Vui lòng nhập tên ứng dụng.';
              errEl.classList.remove('hidden');
              return;
            }
            if (!rawUrl) {
              errEl.textContent = 'Vui lòng nhập đường dẫn URL.';
              errEl.classList.remove('hidden');
              return;
            }
            if (!/^https?:\/\//i.test(rawUrl)) rawUrl = `https://${rawUrl}`;
            try { new URL(rawUrl); } catch {
              errEl.textContent = 'URL không hợp lệ.';
              errEl.classList.remove('hidden');
              return;
            }
            const id = `web-${slugId(name)}-${Date.now().toString(36).slice(-4)}`;
            const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
            const item = {
              id,
              name,
              developer: new URL(rawUrl).hostname.replace(/^www\./, ''),
              category: 'Công việc',
              kind: 'webapp',
              url: rawUrl,
              embeddable: embedChk.checked,
              iconColor: color,
              iconBg: `linear-gradient(135deg,${color},#0f172a)`,
              iconGlyph: name.slice(0, 2).toUpperCase(),
              playUrl: `https://play.google.com/store/search?q=${encodeURIComponent(name)}&c=apps`,
              appleUrl: `https://apps.apple.com/search?term=${encodeURIComponent(name)}`
            };
            installCatalogItem(os, item, sourceStore);
            overlay.remove();
            onInstalled?.(item);
          }
        }, iconEl('download', 14), ' Cài đặt ngay')
      )
    )
  );
  overlay.appendChild(card);
  container.appendChild(overlay);
  setTimeout(() => nameIn.focus(), 20);
}

// ============================================================================
// APP DETAIL & REVIEWS MODAL (SHARED BY CH PLAY & APP STORE)
// ============================================================================
function openAppDetailOverlay(container, os, item, { store, account, isInstalled, isInstalling, onInstall, onUninstall, onOpen, onToggleWish, wished }) {
  const isPlay = store === 'chplay';
  const overlay = h('div', {
    class: 'st-modal-backdrop',
    onClick: (e) => { if (e.target === overlay) overlay.remove(); }
  });

  const reviewsMap = loadJson(STORE_REVIEWS_KEY, {});
  const appReviews = Array.isArray(reviewsMap[item.id]) ? [...reviewsMap[item.id]] : [];
  let myStars = 5;

  const reviewList = h('div', { class: 'st-reviews-list' });
  const renderReviews = () => {
    reviewList.innerHTML = '';
    if (!appReviews.length) {
      reviewList.appendChild(h('p', { class: 'st-muted-note' }, 'Chưa có nhận xét nào từ bạn. Hãy để lại đánh giá đầu tiên!'));
      return;
    }
    for (const rv of appReviews.slice(0, 8)) {
      reviewList.appendChild(h('div', { class: 'st-review-item' },
        h('div', { class: 'st-review-top' },
          h('strong', null, rv.author),
          h('span', { class: 'st-stars' }, '★'.repeat(rv.stars) + '☆'.repeat(5 - rv.stars))
        ),
        h('p', null, rv.text)
      ));
    }
  };
  renderReviews();

  const starPicker = h('div', { class: 'st-star-picker' });
  const renderStars = () => {
    starPicker.innerHTML = '';
    for (let s = 1; s <= 5; s++) {
      starPicker.appendChild(h('button', {
        type: 'button',
        class: `st-star-btn ${s <= myStars ? 'active' : ''}`,
        onClick: () => { myStars = s; renderStars(); }
      }, '★'));
    }
  };
  renderStars();

  const rvInput = h('input', { class: 'input', type: 'text', placeholder: 'Viết nhận xét ngắn về ứng dụng...' });
  const officialUrl = isPlay ? item.playUrl : item.appleUrl;

  const card = h('div', { class: `st-modal-card st-detail-card ${isPlay ? 'is-play' : 'is-apple'}` },
    h('div', { class: 'st-modal-head' },
      h('div', { class: 'st-detail-hero' },
        renderCatalogIcon(item, 58),
        h('div', { class: 'st-detail-meta' },
          h('h3', null, item.name),
          h('span', { class: 'st-dev-link' }, item.developer || 'Nova Store'),
          h('div', { class: 'st-detail-stats' },
            h('span', null, `${item.rating || 4.8} ★ (${item.ratingsCount || '1 N'})`),
            h('span', null, '•'),
            h('span', null, item.size || '5 MB'),
            h('span', null, '•'),
            h('span', null, `${item.age || '4+'}`),
            h('span', null, '•'),
            h('span', null, item.category || 'Ứng dụng')
          )
        )
      ),
      h('button', { type: 'button', class: 'icon-btn', onClick: () => overlay.remove() }, iconEl('x', 16))
    ),
    h('div', { class: 'st-modal-body' },
      h('div', { class: 'st-detail-acts' },
        isInstalled ? h('button', {
          type: 'button',
          class: `btn ${isPlay ? 'gp-btn-primary' : 'as-btn-primary'}`,
          onClick: () => { overlay.remove(); onOpen(); }
        }, iconEl('play', 14), ' Mở ứng dụng') : h('button', {
          type: 'button',
          class: `btn ${isPlay ? 'gp-btn-primary' : 'as-btn-primary'}`,
          disabled: isInstalling,
          onClick: () => { overlay.remove(); onInstall(); }
        }, iconEl('download', 14), isInstalling ? ' Đang tải...' : (isPlay ? ' Cài đặt' : ' NHẬN')),
        isInstalled ? h('button', {
          type: 'button',
          class: 'btn btn-danger btn-sm',
          onClick: () => { overlay.remove(); onUninstall(); }
        }, iconEl('trash', 14), ' Gỡ cài đặt') : null,
        h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-sm',
          onClick: () => { onToggleWish(); overlay.remove(); }
        }, wished ? '★ Đã lưu yêu thích' : '☆ Thêm yêu thích'),
        officialUrl ? h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-sm',
          onClick: () => window.open(officialUrl, '_blank', 'noopener')
        }, iconEl('external', 14), isPlay ? ' Mở trên CH Play thật ↗' : ' Mở trên App Store thật ↗') : null
      ),
      h('div', { class: 'st-detail-section' },
        h('h4', null, 'Giới thiệu ứng dụng'),
        h('p', null, item.desc || 'Ứng dụng web cài đặt trực tiếp vào Windows 11 Pro.'),
        item.highlights?.length ? h('ul', { class: 'st-highlights' },
          ...item.highlights.map((hl) => h('li', null, hl))
        ) : null
      ),
      h('div', { class: 'st-detail-section' },
        h('h4', null, 'Đánh giá & Nhận xét'),
        h('div', { class: 'st-review-compose' },
          starPicker,
          rvInput,
          h('button', {
            type: 'button',
            class: 'btn btn-ghost btn-sm',
            onClick: () => {
              const txt = rvInput.value.trim();
              if (!txt) return;
              const author = account?.name || os.getSettings().username || 'Người dùng';
              appReviews.unshift({ author, stars: myStars, text: txt, at: Date.now() });
              reviewsMap[item.id] = appReviews;
              saveJson(STORE_REVIEWS_KEY, reviewsMap);
              rvInput.value = '';
              renderReviews();
              os.toast('Đã gửi đánh giá của bạn!');
            }
          }, 'Gửi')
        ),
        reviewList
      )
    )
  );
  overlay.appendChild(card);
  container.appendChild(overlay);
}

// ============================================================================
// 1. CH PLAY (GOOGLE PLAY STORE PC)
// ============================================================================
export function openChPlay(os, opts = {}) {
  const root = h('div', { class: 'gp-store-root' });
  let activeTab = opts.tab || 'apps'; // 'games' | 'apps' | 'installed' | 'library'
  let activeCat = 'Tất cả';
  let query = String(opts.query || '');
  let account = loadJson(PLAY_ACCOUNT_KEY, null);
  let wishlist = loadJson(STORE_WISHLIST_KEY, []);
  const installingProgress = new Map(); // id -> pct (0..100)

  const searchIn = h('input', {
    class: 'gp-search-input',
    type: 'search',
    placeholder: 'Tìm kiếm ứng dụng, trò chơi (TikTok, Zalo, Spotify, TOPIK...)',
    value: query
  });
  const accSlot = h('div', { class: 'gp-acc-slot' });
  const waffle = createGoogleWaffle(os);
  const navSlot = h('div', { class: 'gp-nav-tabs' });
  const mainBody = h('div', { class: 'gp-main-body' });

  const apkInput = h('input', { type: 'file', accept: '.apk,.xapk,.apks', class: 'hidden' });
  apkInput.addEventListener('change', async () => {
    const file = apkInput.files?.[0];
    apkInput.value = '';
    if (!file) return;
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `/Downloads/${safeName}`;
    try {
      os.vfs.writeFile(path, JSON.stringify({
        filename: file.name,
        size: file.size,
        importedAt: Date.now(),
        note: 'Android APK package metadata stored in Virtual PC'
      }, null, 2));
    } catch { /* ignore */ }
    const appName = file.name.replace(/\.(apk|xapk|apks)$/i, '');
    installCatalogItem(os, {
      id: `apk-${slugId(appName)}-${Date.now().toString(36).slice(-3)}`,
      name: appName,
      developer: `APK (${formatBytes(file.size)})`,
      kind: 'apk',
      entryPath: path,
      iconColor: '#01875f',
      iconBg: 'linear-gradient(135deg,#00c853,#01875f)',
      iconGlyph: 'APK',
      playUrl: `https://play.google.com/store/search?q=${encodeURIComponent(appName)}&c=apps`
    }, 'chplay');
    renderBody();
  });

  const startInstallWithProgress = (item) => {
    if (installingProgress.has(item.id) || isStoreItemInstalled(os, item)) return;
    installingProgress.set(item.id, 12);
    renderBody();
    const steps = [34, 61, 86, 100];
    steps.forEach((pct, idx) => {
      setTimeout(() => {
        if (!root.isConnected) return;
        if (pct < 100) {
          installingProgress.set(item.id, pct);
          renderBody();
        } else {
          installingProgress.delete(item.id);
          installCatalogItem(os, item, 'chplay');
          renderBody();
        }
      }, (idx + 1) * 240);
    });
  };

  const toggleWishlist = (id) => {
    wishlist = wishlist.includes(id) ? wishlist.filter((x) => x !== id) : [...wishlist, id];
    saveJson(STORE_WISHLIST_KEY, wishlist);
    renderBody();
  };

  const saveAccount = (acc, syncOs) => {
    account = acc;
    saveJson(PLAY_ACCOUNT_KEY, acc);
    if (syncOs && acc?.name) os.updateSettings?.({ username: acc.name });
    os.toast(`Đã đăng nhập CH Play với tài khoản ${acc.email}`);
    renderHeaderControls();
    renderBody();
  };

  const signOutAccount = () => {
    account = null;
    try { localStorage.removeItem(PLAY_ACCOUNT_KEY); } catch { /* ignore */ }
    os.toast('Đã đăng xuất khỏi tài khoản Google Play.');
    renderHeaderControls();
    renderBody();
  };

  const openSignIn = () => openAccountSignInOverlay(root, os, {
    store: 'chplay',
    account,
    onSave: saveAccount,
    onSignOut: signOutAccount
  });

  const renderHeaderControls = () => {
    navSlot.innerHTML = '';
    const tabs = [
      { id: 'games', label: 'Trò chơi' },
      { id: 'apps', label: 'Ứng dụng' },
      { id: 'installed', label: 'Đã cài đặt' },
      { id: 'library', label: 'Thư viện' }
    ];
    for (const t of tabs) {
      navSlot.appendChild(h('button', {
        type: 'button',
        class: `gp-nav-tab ${activeTab === t.id ? 'active' : ''}`,
        onClick: () => { activeTab = t.id; renderHeaderControls(); renderBody(); }
      }, t.label));
    }

    accSlot.innerHTML = '';
    accSlot.appendChild(waffle.el);
    if (account) {
      const initial = (account.name || account.email || 'G').trim().charAt(0).toUpperCase();
      accSlot.appendChild(h('button', {
        type: 'button',
        class: 'gp-acc-chip',
        title: `${account.name} (${account.email}) — Bấm quản lý tài khoản`,
        onClick: openSignIn
      },
        h('span', { class: 'gp-avatar', style: { background: account.color || '#1a73e8' } }, initial),
        h('span', { class: 'gp-acc-name' }, account.name)
      ));
    } else {
      accSlot.appendChild(h('button', {
        type: 'button',
        class: 'gp-signin-btn',
        onClick: openSignIn
      }, 'Đăng nhập'));
    }
  };

  const getAllDisplayItems = () => {
    const customInstalled = loadCustomApps()
      .filter((ca) => !STORE_CATALOG.some((s) => s.id === ca.id || s.id === ca.storeId))
      .map((ca) => ({
        id: ca.id,
        name: ca.name,
        developer: ca.developer || 'Ứng dụng đã cài',
        category: 'Công việc',
        type: 'app',
        rating: 5.0,
        ratingsCount: 'Của bạn',
        size: 'Web App',
        age: '4+',
        desc: ca.url ? `Ứng dụng Web cài từ ${ca.url}` : 'Ứng dụng cài đặt tùy chỉnh trên Windows 11.',
        iconColor: ca.iconColor,
        iconBg: ca.iconBg,
        iconGlyph: ca.iconGlyph,
        kind: ca.kind,
        url: ca.url,
        embeddable: ca.embeddable,
        playUrl: ca.storeUrl || ''
      }));
    return [...STORE_CATALOG, ...customInstalled];
  };

  const renderAppCard = (item) => {
    const installed = isStoreItemInstalled(os, item);
    const pct = installingProgress.get(item.id);
    const isInstalling = pct !== undefined;
    const openDetail = () => openAppDetailOverlay(root, os, item, {
      store: 'chplay',
      account,
      isInstalled: installed,
      isInstalling,
      wished: wishlist.includes(item.id),
      onInstall: () => startInstallWithProgress(item),
      onUninstall: () => { uninstallCatalogItem(os, item); renderBody(); },
      onOpen: () => launchCatalogItem(os, item),
      onToggleWish: () => toggleWishlist(item.id)
    });

    return h('div', { class: 'gp-app-card', onClick: openDetail },
      h('div', { class: 'gp-card-top' },
        renderCatalogIcon(item, 52),
        h('div', { class: 'gp-card-info' },
          h('strong', { class: 'gp-card-title' }, item.name),
          h('span', { class: 'gp-card-dev' }, item.developer),
          h('div', { class: 'gp-card-meta' },
            h('span', { class: 'gp-rating' }, `${item.rating} ★`),
            h('span', null, item.size),
            item.embeddable || item.kind === 'storeOnly' || item.kind === 'builtin'
              ? h('span', { class: 'gp-badge-live' }, 'Chạy trực tiếp')
              : null
          )
        )
      ),
      h('p', { class: 'gp-card-desc' }, item.desc),
      isInstalling
        ? h('div', { class: 'gp-progress-wrap' },
            h('div', { class: 'gp-progress-bar' }, h('div', { class: 'gp-progress-fill', style: { width: `${pct}%` } })),
            h('span', { class: 'gp-progress-txt' }, pct < 85 ? `Đang tải xuống ${pct}%...` : 'Đang cài đặt lên Desktop...')
          )
        : h('div', { class: 'gp-card-acts', onClick: (e) => e.stopPropagation() },
            installed
              ? h('button', { type: 'button', class: 'btn gp-btn-primary btn-sm', onClick: () => launchCatalogItem(os, item) }, iconEl('play', 13), ' Mở')
              : h('button', { type: 'button', class: 'btn gp-btn-primary btn-sm', onClick: () => startInstallWithProgress(item) }, iconEl('download', 13), ' Cài đặt'),
            installed
              ? h('button', { type: 'button', class: 'btn btn-ghost btn-sm', title: 'Gỡ cài đặt', onClick: () => { uninstallCatalogItem(os, item); renderBody(); } }, iconEl('trash', 13), ' Gỡ')
              : h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: openDetail }, 'Chi tiết')
          )
    );
  };

  const renderBody = () => {
    mainBody.innerHTML = '';
    const q = query.trim().toLowerCase();
    const allItems = getAllDisplayItems();

    // Quick utility strip (Account status + Install custom URL + Import APK)
    const utilStrip = h('div', { class: 'gp-util-strip' },
      account
        ? h('div', { class: 'gp-signed-banner' },
            h('span', { class: 'gp-dot-ok' }),
            h('span', null, `Đang đăng nhập: ${account.name} (${account.email})`),
            h('button', { type: 'button', class: 'btn btn-ghost btn-xs', onClick: openSignIn }, 'Quản lý')
          )
        : h('div', { class: 'gp-signed-banner' },
            h('span', null, 'Đăng nhập Google để đồng bộ thư viện ứng dụng & đánh giá của bạn'),
            h('button', { type: 'button', class: 'btn gp-btn-outline btn-xs', onClick: openSignIn }, 'Đăng nhập ngay')
          ),
      h('div', { class: 'gp-util-btns' },
        h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-xs',
          onClick: () => openCustomWebAppModal(root, os, 'chplay', '', () => renderBody())
        }, iconEl('plus', 13), ' Cài Web App (URL)'),
        h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-xs',
          onClick: () => apkInput.click()
        }, iconEl('upload', 13), ' Nhập .APK')
      )
    );
    mainBody.appendChild(utilStrip);

    // Filter items according to tab + category + search query
    let list = allItems;
    if (q) {
      list = allItems.filter((it) =>
        it.name.toLowerCase().includes(q) ||
        (it.developer || '').toLowerCase().includes(q) ||
        (it.category || '').toLowerCase().includes(q) ||
        (it.desc || '').toLowerCase().includes(q)
      );
    } else if (activeTab === 'games') {
      list = allItems.filter((it) => it.type === 'game' || it.category === 'Trò chơi');
    } else if (activeTab === 'installed') {
      list = allItems.filter((it) => isStoreItemInstalled(os, it));
    } else if (activeTab === 'library') {
      const histIds = new Set(loadJson(STORE_HISTORY_KEY, []).map((x) => x.id));
      list = allItems.filter((it) => wishlist.includes(it.id) || histIds.has(it.id) || isStoreItemInstalled(os, it));
    } else {
      list = activeCat === 'Tất cả' ? allItems : allItems.filter((it) => it.category === activeCat);
    }

    // Featured banner & categories when browsing Apps without search
    if (!q && activeTab === 'apps') {
      mainBody.appendChild(h('div', { class: 'gp-hero-banner' },
        h('div', { class: 'gp-hero-text' },
          h('span', { class: 'gp-hero-kicker' }, 'ĐỀ XUẤT TRÊN GOOGLE PLAY PC'),
          h('h2', null, 'Tải & cài ứng dụng trực tiếp lên màn hình Windows 11'),
          h('p', null, 'Cài đặt 1 chạm Photopea, Sổ Tay TOPIK, Tiếng Anh 0→C1, TikTok, Zalo, Spotify, Canva... hoặc nhập bất kỳ URL/APK nào.'),
          h('div', { class: 'gp-hero-acts' },
            h('button', {
              type: 'button', class: 'btn gp-btn-primary btn-sm',
              onClick: () => {
                const feat = STORE_CATALOG.find((x) => x.id === 'photopea');
                if (feat) isStoreItemInstalled(os, feat) ? launchCatalogItem(os, feat) : startInstallWithProgress(feat);
              }
            }, 'Thử Photopea Studio'),
            h('button', {
              type: 'button', class: 'btn btn-ghost btn-sm',
              onClick: () => openCustomWebAppModal(root, os, 'chplay', '', () => renderBody())
            }, iconEl('plus', 14), ' Cài ứng dụng tùy chọn')
          )
        ),
        h('div', { class: 'gp-hero-icons' },
          ...['so-tay-topik', 'photopea', 'tiktok', 'zalo', 'spotify', 'arcade-pc']
            .map((id) => STORE_CATALOG.find((x) => x.id === id))
            .filter(Boolean)
            .map((it) => h('button', {
              type: 'button',
              class: 'gp-hero-mini',
              title: it.name,
              onClick: () => isStoreItemInstalled(os, it) ? launchCatalogItem(os, it) : startInstallWithProgress(it)
            }, renderCatalogIcon(it, 42)))
        )
      ));

      const cats = ['Tất cả', 'Mạng xã hội', 'Giải trí', 'Học tập', 'Sáng tạo', 'Công việc', 'Trò chơi'];
      const catBar = h('div', { class: 'gp-cat-bar' });
      for (const c of cats) {
        catBar.appendChild(h('button', {
          type: 'button',
          class: `gp-cat-chip ${activeCat === c ? 'active' : ''}`,
          onClick: () => { activeCat = c; renderBody(); }
        }, c));
      }
      mainBody.appendChild(catBar);
    }

    const headingText = q
      ? `Kết quả tìm kiếm "${query.trim()}" (${list.length})`
      : activeTab === 'installed'
        ? `Ứng dụng đã cài trên máy tính ảo (${list.length})`
        : activeTab === 'library'
          ? `Thư viện & Yêu thích (${list.length})`
          : activeTab === 'games'
            ? `Trò chơi phổ biến (${list.length})`
            : `${activeCat === 'Tất cả' ? 'Tất cả ứng dụng & trò chơi' : activeCat} (${list.length})`;

    mainBody.appendChild(h('div', { class: 'gp-sec-head' }, h('h3', null, headingText)));

    if (list.length) {
      const grid = h('div', { class: 'gp-grid' }, ...list.map(renderAppCard));
      mainBody.appendChild(grid);
    } else {
      mainBody.appendChild(h('div', { class: 'gp-empty' },
        iconEl('store', 38),
        h('strong', null, activeTab === 'installed' ? 'Chưa có ứng dụng nào được cài thêm.' : `Không tìm thấy "${query.trim()}" trong danh mục sẵn có.`),
        h('p', null, activeTab === 'installed'
          ? 'Chuyển sang tab Ứng dụng hoặc Trò chơi và bấm "Cài đặt" để thêm biểu tượng ra màn hình chính.'
          : 'Bạn vẫn có thể cài ngay dưới dạng Web App lên Desktop hoặc tìm trực tiếp trên Google Play gốc!')
      ));
    }

    // Always offer instant Web App install & real Google Play search when searching!
    if (q) {
      mainBody.appendChild(h('div', { class: 'gp-search-extra' },
        h('strong', null, `Không thấy đúng ứng dụng "${query.trim()}" bạn cần?`),
        h('div', { class: 'gp-search-extra-acts' },
          h('button', {
            type: 'button', class: 'btn gp-btn-primary btn-sm',
            onClick: () => openCustomWebAppModal(root, os, 'chplay', query.trim(), () => renderBody())
          }, iconEl('plus', 14), ` Cài "${query.trim()}" lên Desktop`),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => window.open(`https://play.google.com/store/search?q=${encodeURIComponent(query.trim())}&c=apps`, '_blank', 'noopener')
          }, iconEl('external', 14), ' Tìm trên play.google.com gốc ↗'),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => os.openApp('browser', { query: `${query.trim()} app` })
          }, iconEl('globe', 14), ' Tìm bằng Chrome PC')
        )
      ));
    }
  };

  searchIn.addEventListener('input', () => { query = searchIn.value; renderBody(); });

  const header = h('header', { class: 'gp-header' },
    h('div', { class: 'gp-brand' },
      appIconEl('chplay', 28),
      h('strong', null, 'Google Play')
    ),
    navSlot,
    h('div', { class: 'gp-search-box' }, iconEl('search', 15), searchIn),
    accSlot
  );

  root.append(header, mainBody, apkInput);
  renderHeaderControls();
  renderBody();

  return os.wm.open({
    appId: 'chplay',
    singleton: true,
    title: 'CH Play — Google Play Store',
    icon: 'store',
    width: 1000,
    height: 650,
    content: root,
    onClose: () => waffle.destroy()
  });
}

// ============================================================================
// 2. APPLE APP STORE (macOS / iPadOS AUTHENTIC PC STORE)
// ============================================================================
export function openAppleAppStore(os, opts = {}) {
  const root = h('div', { class: 'as-store-root' });
  let activeNav = opts.nav || 'discover'; // 'discover' | 'create' | 'work' | 'play' | 'learn' | 'social' | 'updates' | 'installed'
  let query = String(opts.query || '');
  let account = loadJson(APPLE_ACCOUNT_KEY, null);
  let wishlist = loadJson(STORE_WISHLIST_KEY, []);
  const installingProgress = new Map();

  const searchIn = h('input', {
    class: 'as-search-input',
    type: 'search',
    placeholder: 'Tìm kiếm App Store...',
    value: query
  });
  const sideNav = h('div', { class: 'as-side-nav' });
  const sideAccSlot = h('div', { class: 'as-side-acc' });
  const mainPane = h('div', { class: 'as-main-pane' });

  const startInstallWithProgress = (item) => {
    if (installingProgress.has(item.id) || isStoreItemInstalled(os, item)) return;
    installingProgress.set(item.id, 15);
    renderMain();
    [42, 74, 100].forEach((pct, idx) => {
      setTimeout(() => {
        if (!root.isConnected) return;
        if (pct < 100) {
          installingProgress.set(item.id, pct);
          renderMain();
        } else {
          installingProgress.delete(item.id);
          installCatalogItem(os, item, 'appstore');
          renderMain();
        }
      }, (idx + 1) * 240);
    });
  };

  const toggleWishlist = (id) => {
    wishlist = wishlist.includes(id) ? wishlist.filter((x) => x !== id) : [...wishlist, id];
    saveJson(STORE_WISHLIST_KEY, wishlist);
    renderMain();
  };

  const saveAccount = (acc, syncOs) => {
    account = acc;
    saveJson(APPLE_ACCOUNT_KEY, acc);
    if (syncOs && acc?.name) os.updateSettings?.({ username: acc.name });
    os.toast(`Đã đăng nhập App Store bằng Apple ID ${acc.email}`);
    renderSidebar();
    renderMain();
  };

  const signOutAccount = () => {
    account = null;
    try { localStorage.removeItem(APPLE_ACCOUNT_KEY); } catch { /* ignore */ }
    os.toast('Đã đăng xuất khỏi Apple ID.');
    renderSidebar();
    renderMain();
  };

  const openSignIn = () => openAccountSignInOverlay(root, os, {
    store: 'appstore',
    account,
    onSave: saveAccount,
    onSignOut: signOutAccount
  });

  const renderSidebar = () => {
    sideNav.innerHTML = '';
    const navItems = [
      { id: 'discover', label: 'Khám phá', icon: 'sparkles' },
      { id: 'play', label: 'Trò chơi', icon: 'gamepad' },
      { id: 'create', label: 'Sáng tạo', icon: 'layers' },
      { id: 'work', label: 'Làm việc', icon: 'folder' },
      { id: 'learn', label: 'Học tập', icon: 'bookOpen' },
      { id: 'social', label: 'Mạng xã hội', icon: 'globe' },
      { id: 'installed', label: 'Đã tải về', icon: 'download' },
      { id: 'updates', label: 'Cập nhật', icon: 'refresh' }
    ];
    for (const it of navItems) {
      sideNav.appendChild(h('button', {
        type: 'button',
        class: `as-nav-btn ${activeNav === it.id && !query.trim() ? 'active' : ''}`,
        onClick: () => {
          activeNav = it.id;
          query = '';
          searchIn.value = '';
          renderSidebar();
          renderMain();
        }
      }, iconEl(it.icon, 16), h('span', null, it.label)));
    }

    sideAccSlot.innerHTML = '';
    if (account) {
      const initial = (account.name || account.email || 'A').trim().charAt(0).toUpperCase();
      sideAccSlot.appendChild(h('button', {
        type: 'button',
        class: 'as-appleid-btn signed',
        onClick: openSignIn
      },
        h('span', { class: 'gp-avatar', style: { background: account.color || '#0a84ff' } }, initial),
        h('div', { class: 'as-appleid-meta' },
          h('strong', null, account.name),
          h('small', null, account.email)
        )
      ));
    } else {
      sideAccSlot.appendChild(h('button', {
        type: 'button',
        class: 'as-appleid-btn',
        onClick: openSignIn
      },
        h('span', { class: 'as-appleid-ico' }, iconEl('lock', 15)),
        h('div', { class: 'as-appleid-meta' },
          h('strong', null, 'Đăng nhập'),
          h('small', null, 'Tài khoản Apple ID')
        )
      ));
    }
  };

  const renderAppRow = (item) => {
    const installed = isStoreItemInstalled(os, item);
    const pct = installingProgress.get(item.id);
    const isInstalling = pct !== undefined;
    const openDetail = () => openAppDetailOverlay(root, os, item, {
      store: 'appstore',
      account,
      isInstalled: installed,
      isInstalling,
      wished: wishlist.includes(item.id),
      onInstall: () => startInstallWithProgress(item),
      onUninstall: () => { uninstallCatalogItem(os, item); renderMain(); },
      onOpen: () => launchCatalogItem(os, item),
      onToggleWish: () => toggleWishlist(item.id)
    });

    return h('div', { class: 'as-app-row', onClick: openDetail },
      renderCatalogIcon(item, 50),
      h('div', { class: 'as-row-info' },
        h('strong', null, item.name),
        h('span', { class: 'as-row-sub' }, `${item.developer} • ${item.rating} ★ • ${item.size}`),
        h('p', { class: 'as-row-desc' }, item.desc)
      ),
      h('div', { class: 'as-row-right', onClick: (e) => e.stopPropagation() },
        isInstalling
          ? h('div', { class: 'as-pct-pill' }, `${pct}%`)
          : installed
            ? h('div', { class: 'as-row-btn-group' },
                h('button', { type: 'button', class: 'as-pill-btn open', onClick: () => launchCatalogItem(os, item) }, 'MỞ'),
                h('button', { type: 'button', class: 'icon-btn', title: 'Gỡ cài đặt', onClick: () => { uninstallCatalogItem(os, item); renderMain(); } }, iconEl('trash', 14))
              )
            : h('button', { type: 'button', class: 'as-pill-btn get', onClick: () => startInstallWithProgress(item) }, 'NHẬN')
      )
    );
  };

  const renderMain = () => {
    mainPane.innerHTML = '';
    const q = query.trim().toLowerCase();
    const customExtra = loadCustomApps()
      .filter((ca) => !STORE_CATALOG.some((s) => s.id === ca.id || s.id === ca.storeId))
      .map((ca) => ({
        id: ca.id,
        name: ca.name,
        developer: ca.developer || 'Ứng dụng đã tải',
        category: 'Công việc',
        type: 'app',
        rating: 5.0,
        ratingsCount: 'Của bạn',
        size: 'Web App',
        age: '4+',
        desc: ca.url ? `Ứng dụng Web (${ca.url})` : 'Ứng dụng cài đặt tùy chỉnh.',
        iconColor: ca.iconColor,
        iconBg: ca.iconBg,
        iconGlyph: ca.iconGlyph,
        kind: ca.kind,
        url: ca.url,
        embeddable: ca.embeddable,
        appleUrl: ca.storeUrl || ''
      }));
    const allItems = [...STORE_CATALOG, ...customExtra];

    // Header row
    const titleMap = {
      discover: 'Khám phá',
      play: 'Trò chơi',
      create: 'Sáng tạo',
      work: 'Làm việc & Năng suất',
      learn: 'Học tập',
      social: 'Mạng xã hội & Giải trí',
      installed: 'Ứng dụng đã tải về',
      updates: 'Cập nhật phần mềm'
    };
    mainPane.appendChild(h('div', { class: 'as-page-head' },
      h('h2', null, q ? `Tìm kiếm: "${query.trim()}"` : (titleMap[activeNav] || 'App Store')),
      h('button', {
        type: 'button',
        class: 'btn btn-ghost btn-xs',
        onClick: () => openCustomWebAppModal(root, os, 'appstore', '', () => renderMain())
      }, iconEl('plus', 13), ' Cài Web App (URL)')
    ));

    if (!q && activeNav === 'updates') {
      const installedCount = allItems.filter((it) => isStoreItemInstalled(os, it)).length;
      mainPane.appendChild(h('div', { class: 'as-updates-card' },
        iconEl('check', 34),
        h('h3', null, 'Tất cả ứng dụng đã ở phiên bản mới nhất'),
        h('p', null, `Hệ thống Windows 11 Pro v6.7 • Đang quản lý ${installedCount} ứng dụng đã cài đặt.${account ? ` Đã đồng bộ Apple ID: ${account.email}.` : ' Hãy đăng nhập Apple ID ở góc trái dưới để đồng bộ tài khoản.'}`),
        h('div', { class: 'as-updates-acts' },
          h('button', { type: 'button', class: 'btn as-btn-primary btn-sm', onClick: () => { activeNav = 'installed'; renderSidebar(); renderMain(); } }, 'Xem ứng dụng đã tải'),
          !account ? h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: openSignIn }, 'Đăng nhập Apple ID') : null
        )
      ));
      return;
    }

    // Editorial Spotlight Hero Cards on Discover
    if (!q && activeNav === 'discover') {
      const picks = [
        { item: STORE_CATALOG.find((x) => x.id === 'so-tay-topik'), kicker: 'ỨNG DỤNG CỦA NGÀY', grad: 'linear-gradient(135deg,#1e3a8a,#0284c7)' },
        { item: STORE_CATALOG.find((x) => x.id === 'photopea'), kicker: 'SÁNG TẠO CHUYÊN NGHIỆP', grad: 'linear-gradient(135deg,#0f766e,#065f46)' }
      ].filter((p) => p.item);

      mainPane.appendChild(h('div', { class: 'as-editorial-grid' },
        ...picks.map(({ item, kicker, grad }) => {
          const inst = isStoreItemInstalled(os, item);
          return h('div', { class: 'as-editorial-card', style: { background: grad } },
            h('span', { class: 'as-ed-kicker' }, kicker),
            h('h3', null, item.name),
            h('p', null, item.desc),
            h('div', { class: 'as-ed-foot' },
              renderCatalogIcon(item, 38),
              h('span', { class: 'as-ed-dev' }, item.developer),
              h('button', {
                type: 'button',
                class: 'as-pill-btn ed',
                onClick: () => inst ? launchCatalogItem(os, item) : startInstallWithProgress(item)
              }, inst ? 'MỞ' : 'NHẬN')
            )
          );
        })
      ));
    }

    let list = allItems;
    if (q) {
      list = allItems.filter((it) =>
        it.name.toLowerCase().includes(q) ||
        (it.developer || '').toLowerCase().includes(q) ||
        (it.category || '').toLowerCase().includes(q) ||
        (it.desc || '').toLowerCase().includes(q)
      );
    } else if (activeNav === 'play') {
      list = allItems.filter((it) => it.type === 'game' || it.category === 'Trò chơi');
    } else if (activeNav === 'create') {
      list = allItems.filter((it) => it.category === 'Sáng tạo');
    } else if (activeNav === 'work') {
      list = allItems.filter((it) => it.category === 'Công việc');
    } else if (activeNav === 'learn') {
      list = allItems.filter((it) => it.category === 'Học tập');
    } else if (activeNav === 'social') {
      list = allItems.filter((it) => it.category === 'Mạng xã hội' || it.category === 'Giải trí');
    } else if (activeNav === 'installed') {
      list = allItems.filter((it) => isStoreItemInstalled(os, it));
    }

    if (list.length) {
      mainPane.appendChild(h('div', { class: 'as-list-grid' }, ...list.map(renderAppRow)));
    } else {
      mainPane.appendChild(h('div', { class: 'gp-empty' },
        iconEl('store', 38),
        h('strong', null, activeNav === 'installed' ? 'Bạn chưa tải ứng dụng nào từ App Store.' : `Không tìm thấy "${query.trim()}" trong danh mục.`),
        h('p', null, 'Bấm "NHẬN" trên bất kỳ ứng dụng nào để tải & ghim ngay lên màn hình chính.')
      ));
    }

    if (q) {
      mainPane.appendChild(h('div', { class: 'gp-search-extra' },
        h('strong', null, `Muốn tải "${query.trim()}" từ nguồn khác?`),
        h('div', { class: 'gp-search-extra-acts' },
          h('button', {
            type: 'button', class: 'btn as-btn-primary btn-sm',
            onClick: () => openCustomWebAppModal(root, os, 'appstore', query.trim(), () => renderMain())
          }, iconEl('plus', 14), ` Cài "${query.trim()}" lên Desktop`),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => window.open(`https://apps.apple.com/search?term=${encodeURIComponent(query.trim())}`, '_blank', 'noopener')
          }, iconEl('external', 14), ' Tìm trên Apple App Store gốc ↗'),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => os.openApp('browser', { query: `${query.trim()} app` })
          }, iconEl('globe', 14), ' Tìm trên Chrome PC')
        )
      ));
    }
  };

  searchIn.addEventListener('input', () => { query = searchIn.value; renderSidebar(); renderMain(); });

  const sidebar = h('aside', { class: 'as-sidebar' },
    h('div', { class: 'as-brand' }, appIconEl('appstore', 26), h('strong', null, 'App Store')),
    h('div', { class: 'as-search-box' }, iconEl('search', 14), searchIn),
    sideNav,
    sideAccSlot
  );

  root.append(sidebar, mainPane);
  renderSidebar();
  renderMain();

  return os.wm.open({
    appId: 'appstore',
    singleton: true,
    title: 'App Store',
    icon: 'store',
    width: 1000,
    height: 650,
    content: root
  });
}
