// Trung tâm Skill & Agent (40 Skill + 19 Custom Agent + 6 Web App trực tiếp trong cửa sổ macOS)

import { h, iconEl } from './utils.js';

export const LIVE_WEB_APPS = [
  { id: 'so-tay-topik', name: 'Sổ Tay TOPIK (1.599 mục)', url: 'https://tinhdang2609-netizen.github.io/so-tay-topik/', desc: 'Ôn từ vựng & ngữ pháp TOPIK I/II + KIIP 중급 1 theo SRS.' },
  { id: 'english-my-tu-dau', name: 'Tiếng Anh Từ Số 0 → C1', url: 'https://tinhdang2609-netizen.github.io/english-my-tu-dau/', desc: '440 mục 7 chặng, 88 bài 5 phút, xưởng ghép câu & hội thoại.' },
  { id: 'so-tuyen-shipper', name: 'Sổ Tuyến Shipper & COD', url: 'https://tinhdang2609-netizen.github.io/so-tuyen-shipper/', desc: 'Theo dõi đơn giao, VietQR động, nhắc CK, gom tuyến & đối soát COD.' },
  { id: 'quan-ly-thu-chi', name: 'Quản lý Thu Chi (VND/KRW)', url: 'https://tinhdang2609-netizen.github.io/quan-ly-thu-chi/', desc: 'Ghi thu/chi hằng ngày, số dư hiện tại và báo cáo tuần/tháng.' },
  { id: 'bau-troi-sao-su-kien', name: 'Bầu Trời Sao Sự Kiện', url: 'https://tinhdang2609-netizen.github.io/bau-troi-sao-su-kien/', desc: 'Web quà tặng ánh sao, pháo hoa lớp trên cùng, QR & 6 kênh trả lời.' },
  { id: 'quizflash-web', name: 'QuizFlash Web', url: 'https://tinhdang2609-netizen.github.io/quizflash-web/', desc: 'Học thẻ ghi nhớ & làm bài trắc nghiệm nhanh trên web.' }
];

export const SKILLS_AGENTS_CATALOG = [
  // 1. Video (4)
  {
    id: 'video-kit-studio', name: 'Video Kit Studio', group: 'Video', hasAgent: true,
    summary: 'Tạo video quảng cáo, demo sản phẩm, review tính năng và motion graphics lồng tiếng Việt bằng Remotion, Motion Canvas, Three.js, FFmpeg.',
    triggers: ['video quảng cáo', 'demo sản phẩm', 'review tính năng', 'motion graphics', 'remotion', 'video-kit-studio'],
    helper: 'affiliate-showcase', localApp: 'editor',
    samplePrompt: 'Hãy dùng agent video-kit-studio tạo kịch bản & dựng video quảng cáo 30s cho sản phẩm: '
  },
  {
    id: 'tiktok-2d-story-video', name: 'TikTok 2D Kể Chuyện', group: 'Video', hasAgent: true,
    summary: 'Tạo video kể chuyện hoạt hình 2D châm biếm đời thường tiếng Việt (dàn 20 nhân vật giấy cắt 2D, Tình & Linh, giọng đọc khóa cố định, 16:9 / 9:16).',
    triggers: ['video 2d', 'hoạt hình 2d', 'tiktok', 'kể chuyện châm biếm', 'tình', 'linh', 'tiktok-2d-story-video'],
    helper: null, localApp: 'word',
    samplePrompt: 'Hãy dùng agent tiktok-2d-story-video viết kịch bản twist-first 10 phân cảnh về chủ đề: '
  },
  {
    id: '3d-glam-video', name: '3D Glam Video (9:16)', group: 'Video', hasAgent: true,
    summary: 'Tạo gói video 3D CGI dọc 9:16 thời trang, du lịch SFW với dàn 3 nhân vật nữ mặc định đầu tuổi 20, lồng tiếng TTS Việt & phụ đề vàng.',
    triggers: ['video 3d', '3d cgi', 'lookbook', 'thời trang 3d', 'du lịch 3d', '3d-glam-video'],
    helper: null, localApp: 'word',
    samplePrompt: 'Hãy dùng agent 3d-glam-video tạo gói video 3D dọc 9:16 phong cách du lịch/thời trang về: '
  },
  {
    id: 'hyperframes', name: 'HyperFrames Video HTML', group: 'Video', hasAgent: false,
    summary: 'Kết xuất HTML/CSS/JS thành video chuyên nghiệp: video ra mắt, biểu đồ động, bản đồ, thẻ tiêu đề, phụ đề và lớp phủ.',
    triggers: ['hyperframes', 'html thành video', 'render video html', 'biểu đồ động', 'title card'],
    helper: null, localApp: 'editor',
    samplePrompt: 'Hãy dùng skill hyperframes dựng video từ HTML/CSS cho chủ đề: '
  },

  // 2. App & Web (4)
  {
    id: 'app-builder', name: 'App Builder (Android APK)', group: 'App & Web', hasAgent: true,
    summary: 'Thiết kế, lập trình và build ứng dụng di động/desktop (Flutter, React Native, Kotlin), tự động build APK cục bộ hoặc GitHub Actions trả link tải.',
    triggers: ['làm app', 'android apk', 'flutter', 'react native', 'kotlin', 'build apk', 'app-builder'],
    helper: 'ui-ux-pro-max', localApp: 'editor',
    samplePrompt: 'Hãy dùng agent app-builder thiết kế và build APK Android cho ứng dụng: '
  },
  {
    id: 'web-builder', name: 'Web Builder (GitHub Pages)', group: 'App & Web', hasAgent: true,
    summary: 'Thiết kế, lập trình và tự động xuất bản website, landing page, portfolio chuẩn responsive mobile-first (mẫu Creator Studio), quét bí mật & xác minh HTTP 200.',
    triggers: ['làm web', 'website', 'landing page', 'portfolio', 'deploy github pages', 'web-builder'],
    helper: 'ui-ux-pro-max', localApp: 'editor',
    samplePrompt: 'Hãy dùng agent web-builder thiết kế và xuất bản GitHub Pages cho trang web: '
  },
  {
    id: 'event-web-builder', name: 'Event Web Builder (Quà tặng)', group: 'App & Web', hasAgent: true,
    summary: 'Tạo web quà tặng sự kiện & dịp lễ tương tác 1 tệp HTML/Canvas (tỏ tình, sinh nhật, Noel, Tết, Valentine, 8/3, Trung thu) kèm pháo hoa, QR & 6 kênh trả lời.',
    triggers: ['web tỏ tình', 'web sự kiện', 'quà tặng', 'sinh nhật', 'noel', 'tết', 'valentine', 'event-web-builder'],
    helper: null, liveUrl: 'https://tinhdang2609-netizen.github.io/bau-troi-sao-su-kien/', localApp: 'editor',
    samplePrompt: 'Hãy dùng agent event-web-builder tạo web sự kiện tương tác cho dịp: '
  },
  {
    id: 'virtual-pc-builder', name: 'Virtual PC Builder (Web Mac/PC)', group: 'App & Web', hasAgent: true,
    summary: 'Thiết kế, nâng cấp và xuất bản web máy tính ảo (macOS Nova / Windows 11 Web PC): màn hình MacBook 1280×800, Trackpad ảo, Linux x86 WASM, Python 3.12, VFS & 26 ứng dụng.',
    triggers: ['web pc', 'máy tính ảo', 'macos nova', 'virtual pc', 'web os', 'windows ảo', 'virtual-pc-builder', 'may-tinh-ao'],
    helper: 'ponytail', localApp: 'settings',
    samplePrompt: 'Hãy dùng agent virtual-pc-builder nâng cấp tính năng cho web máy tính ảo macOS Nova: '
  },

  // 3. Thiết kế UI/UX (3)
  {
    id: 'ui-ux-pro-max', name: 'UI/UX Pro Max', group: 'Thiết kế UI/UX', hasAgent: false,
    summary: 'Kho tri thức thiết kế giao diện web, di động & desktop: 80 phong cách, 194 bảng màu, 74 cặp font, 141 hướng dẫn UX, 25 loại biểu đồ và 23 stack.',
    triggers: ['thiết kế ui', 'ux', 'bảng màu', 'font', 'design system', 'layout', 'ui-ux-pro-max'],
    helper: 'hallmark', localApp: 'paint',
    samplePrompt: 'Hãy dùng skill ui-ux-pro-max đề xuất bảng màu, cặp font và bố cục UI cho: '
  },
  {
    id: 'hallmark', name: 'Hallmark Design', group: 'Thiết kế UI/UX', hasAgent: false,
    summary: 'Thiết kế website và trang mới mang thẩm mỹ chỉn chu như chuyên gia thiết kế, loại bỏ cảm giác tạo tự động đại trà.',
    triggers: ['hallmark', 'thiết kế đẹp', 'redesign', 'thẩm mỹ web'],
    helper: 'ui-ux-pro-max', localApp: 'editor',
    samplePrompt: 'Hãy dùng skill hallmark thiết kế giao diện tinh tế cho trang: '
  },
  {
    id: 'impeccable', name: 'Impeccable UI Audit', group: 'Thiết kế UI/UX', hasAgent: false,
    summary: 'Đánh giá, phản biện, trau chuốt, tinh giản và nâng cấp giao diện frontend đã có (phân cấp thị giác, chuyển động, UX copy, responsive, khả năng tiếp cận).',
    triggers: ['impeccable', 'sửa ui', 'đánh bóng giao diện', 'audit ux', 'tối ưu giao diện'],
    helper: 'ui-ux-pro-max', localApp: 'editor',
    samplePrompt: 'Hãy dùng skill impeccable đánh giá và trau chuốt giao diện hiện tại của: '
  },

  // 4. Affiliate & Marketing (4)
  {
    id: 'affiliate-showcase', name: 'Affiliate Showcase (AFL)', group: 'Affiliate & Marketing', hasAgent: true,
    summary: 'Tạo gói nội dung tiếp thị liên kết chuyển đổi cao cho Shopee, TikTok Shop, Lazada: hook 3s, kịch bản bán hàng 20–45s, ưu/nhược điểm trung thực, caption SEO & hashtag.',
    triggers: ['affiliate', 'afl', 'làm afl', 'shopee', 'tiktok shop', 'review sản phẩm', 'bán hàng', 'affiliate-showcase'],
    helper: 'video-kit-studio', localApp: 'word',
    samplePrompt: 'Hãy dùng agent affiliate-showcase viết trọn bộ kịch bản bán hàng & caption SEO cho sản phẩm: '
  },
  {
    id: 'marketingskills', name: 'Marketing & SEO / CRO', group: 'Affiliate & Marketing', hasAgent: false,
    summary: 'Kiểm tra & chẩn đoán SEO, viết copywriting chuyển đổi cho trang chủ/landing page/bảng giá, tối ưu CRO và chiến lược nội dung.',
    triggers: ['seo', 'cro', 'copywriting', 'marketing', 'tối ưu chuyển đổi', 'marketingskills'],
    helper: 'humanizer', localApp: 'word',
    samplePrompt: 'Hãy dùng skill marketingskills kiểm tra SEO và viết lại copy chuyển đổi cho: '
  },
  {
    id: 'humanizer', name: 'Humanizer (Văn tự nhiên)', group: 'Affiliate & Marketing', hasAgent: false,
    summary: 'Biên tập và viết lại văn bản mang âm hưởng AI trở nên tự nhiên như người viết thật, bỏ sáo ngữ, bộ ba gượng ép và câu độn thừa.',
    triggers: ['humanizer', 'viết lại tự nhiên', 'bỏ mùi ai', 'sửa văn phong'],
    helper: 'match-my-writing-style', localApp: 'word',
    samplePrompt: 'Hãy dùng skill humanizer viết lại đoạn văn sau cho tự nhiên như người thật: '
  },
  {
    id: 'match-my-writing-style', name: 'Match My Writing Style', group: 'Affiliate & Marketing', hasAgent: false,
    summary: 'Soạn, trả lời hoặc viết lại email, tin nhắn, bài đăng đúng theo giọng văn, lời chào và phong cách riêng của chính bạn.',
    triggers: ['giọng văn của tôi', 'soạn email', 'trả lời tin nhắn', 'match-my-writing-style'],
    helper: 'humanizer', localApp: 'notes',
    samplePrompt: 'Hãy dùng skill match-my-writing-style soạn tin nhắn/email đúng giọng văn của tôi về: '
  },

  // 5. Tài liệu & Lưu trữ (5)
  {
    id: 'file-to-markdown', name: 'File → Markdown', group: 'Tài liệu & Lưu trữ', hasAgent: true,
    summary: 'Đọc PDF, DOCX, PPTX, XLSX, CSV, TXT, HTML, JSON, XML, ảnh có chữ hoặc Google Docs và chuyển thành Markdown UTF-8 sạch đầy đủ dấu tiếng Việt.',
    triggers: ['file sang md', 'đọc tệp chuyển thành md', 'convert to md', 'pdf sang markdown', 'file-to-markdown'],
    helper: null, localApp: 'editor',
    samplePrompt: 'Hãy dùng agent file-to-markdown chuyển đổi tệp sau sang Markdown UTF-8 sạch: '
  },
  {
    id: 'markdown-to-files', name: 'Markdown → PDF/DOCX/XLSX', group: 'Tài liệu & Lưu trữ', hasAgent: true,
    summary: 'Xuất Markdown (.md) sang PDF, Word (DOCX), PowerPoint (PPTX), Excel (XLSX), CSV (utf-8-sig), HTML hoặc TXT chuẩn phông tiếng Việt.',
    triggers: ['md sang pdf', 'md sang word', 'md sang excel', 'md sang pptx', 'markdown-to-files'],
    helper: null, localApp: 'word',
    samplePrompt: 'Hãy dùng agent markdown-to-files xuất tài liệu Markdown sau sang định dạng PDF/DOCX: '
  },
  {
    id: 'doc-md-converter', name: 'Doc ↔ MD Converter', group: 'Tài liệu & Lưu trữ', hasAgent: true,
    summary: 'Quy trình chuyển đổi tài liệu 2 chiều hợp nhất (Tệp ↔ Markdown ↔ chỉnh sửa/gộp nhiều tệp ↔ xuất định dạng đích).',
    triggers: ['chuyển đổi tài liệu', 'gộp file', 'doc-md-converter', 'chuyển đổi 2 chiều'],
    helper: null, localApp: 'editor',
    samplePrompt: 'Hãy dùng agent doc-md-converter gộp và chuyển đổi các tài liệu sau: '
  },
  {
    id: 'always-markdown', name: 'Always Markdown UTF-8', group: 'Tài liệu & Lưu trữ', hasAgent: true,
    summary: 'Chuẩn hóa mọi báo cáo, tóm tắt, tài liệu hoặc mã nguồn thành Markdown (.md) UTF-8 có cấu trúc rõ ràng, không cắt xén.',
    triggers: ['luôn trả kết quả dạng md', 'xuất markdown', 'always-markdown'],
    helper: null, localApp: 'editor',
    samplePrompt: 'Hãy dùng agent always-markdown trình bày trọn bộ kết quả dạng Markdown UTF-8 cho: '
  },
  {
    id: 'save-to-google-docs', name: 'Save to Google Drive/Docs', group: 'Tài liệu & Lưu trữ', hasAgent: true,
    summary: 'Lọc sạch chỉ giữ duy nhất kết quả cuối cùng để lưu lên Google Drive/Docs (luôn lưu cặp 2 tệp song song: .md gốc + thành phẩm khi từ Antigravity).',
    triggers: ['lưu lên google drive', 'lưu google docs', 'lưu kết quả cuối', 'save-to-google-docs'],
    helper: null, localApp: 'explorer',
    samplePrompt: 'Hãy dùng agent save-to-google-docs lưu kết quả cuối cùng lên Google Drive (đủ 2 tệp): '
  },

  // 6. Lập trình & Bảo mật (9)
  {
    id: 'ponytail', name: 'Ponytail (Tối giản)', group: 'Lập trình & Bảo mật', hasAgent: false, alwaysOn: true,
    summary: 'Chế độ lập trình viên kỳ cựu tối giản: giải quyết trọn vẹn bài toán với ít thay đổi mới nhất, tái sử dụng mã sẵn có, giữ đủ validation & bảo mật.',
    triggers: ['ponytail', 'code tối giản', 'refactor gọn', 'sửa ít nhất'],
    helper: null, localApp: 'editor',
    samplePrompt: 'Hãy áp dụng skill ponytail tối ưu và tinh gọn đoạn mã sau: '
  },
  {
    id: 'addyosmani-agent-skills', name: 'Addy Osmani Quality Gates', group: 'Lập trình & Bảo mật', hasAgent: false, alwaysOn: true,
    summary: 'Cổng kiểm soát chất lượng kỹ thuật phần mềm trọn vòng đời: spec → plan → build → test → review → ship.',
    triggers: ['addyosmani', 'quality gates', 'spec-driven', 'review code'],
    helper: 'ponytail', localApp: 'editor',
    samplePrompt: 'Hãy dùng skill addyosmani-agent-skills rà soát chất lượng theo vòng spec → build → test → ship cho: '
  },
  {
    id: 'superpowers', name: 'Superpowers Workflow', group: 'Lập trình & Bảo mật', hasAgent: false, alwaysOn: true,
    summary: 'Quy trình kỹ thuật phần mềm bài bản: brainstorming → viết kế hoạch → TDD → gỡ lỗi hệ thống → xác minh trước khi hoàn tất.',
    triggers: ['superpowers', 'brainstorming', 'tdd', 'systematic-debugging', 'writing-plans'],
    helper: 'ponytail', localApp: 'terminal',
    samplePrompt: 'Hãy dùng skill superpowers lên kế hoạch và thực thi theo quy trình TDD cho tính năng: '
  },
  {
    id: 'gsd-core', name: 'GSD Core (Get Shit Done)', group: 'Lập trình & Bảo mật', hasAgent: false, alwaysOn: true,
    summary: 'Khung quản lý dự án phần mềm nhiều pha theo đặc tả, lập bản đồ codebase, thực thi milestone, UAT và kiểm toán phát hành.',
    triggers: ['gsd', 'gsd-core', 'get shit done', 'milestone', 'dự án nhiều pha'],
    helper: 'ponytail', localApp: 'kanban',
    samplePrompt: 'Hãy dùng skill gsd-core lập lộ trình milestone theo từng pha cho dự án: '
  },
  {
    id: 'mattpocock-skills', name: 'Matt Pocock (Grill-Me)', group: 'Lập trình & Bảo mật', hasAgent: false, alwaysOn: true,
    summary: 'Phỏng vấn phản biện theo cây thiết kế (grill-me), chuyển ý tưởng thành đặc tả (to-spec), chia ticket, thiết kế domain & review code.',
    triggers: ['grill me', 'grill-me', 'phản biện thiết kế', 'to-spec', 'mattpocock-skills'],
    helper: 'ponytail', localApp: 'notes',
    samplePrompt: 'Hãy dùng skill mattpocock-skills chạy vòng grill-me phản biện thiết kế cho ý tưởng: '
  },
  {
    id: 'graphify', name: 'Graphify Knowledge Graph', group: 'Lập trình & Bảo mật', hasAgent: false, alwaysOn: true,
    summary: 'Chuyển codebase, tài liệu và đa phương tiện thành đồ thị tri thức bền vững (ưu tiên đọc graphify-out/) để hiểu nhanh kiến trúc dự án lớn.',
    triggers: ['graphify', 'đồ thị tri thức', 'kiến trúc codebase', 'phân tích repo'],
    helper: null, localApp: 'terminal',
    samplePrompt: 'Hãy dùng skill graphify phân tích kiến trúc và mối quan hệ giữa các module trong: '
  },
  {
    id: 'security-audit', name: 'Security Audit', group: 'Lập trình & Bảo mật', hasAgent: false, alwaysOn: true,
    summary: 'Rà soát lỗ hổng bảo mật cho codebase, API, dịch vụ, công cụ CLI và PR/diff (XSS, injection, lộ bí mật, phân quyền).',
    triggers: ['bảo mật', 'security', 'lỗ hổng', 'pentest', 'kiểm toán bảo mật', 'security-audit'],
    helper: null, localApp: 'terminal',
    samplePrompt: 'Hãy dùng skill security-audit rà soát lỗ hổng bảo mật cho dự án/diff: '
  },
  {
    id: 'skill-inspector', name: 'Skill Inspector', group: 'Lập trình & Bảo mật', hasAgent: false, alwaysOn: true,
    summary: 'Kiểm tra an toàn các skill AI agent trước khi cài đặt bằng NVIDIA SkillSpector + phân tích ngữ nghĩa để phát hiện mã độc hoặc xin quyền thừa.',
    triggers: ['kiểm tra skill', 'quét skill', 'skill an toàn', 'skill-inspector'],
    helper: null, localApp: 'terminal',
    samplePrompt: 'Hãy dùng skill skill-inspector kiểm tra độ an toàn trước khi cài thư mục skill: '
  },
  {
    id: 'apk-to-java', name: 'APK → Java (JADX)', group: 'Lập trình & Bảo mật', hasAgent: false,
    summary: 'Chuyển đổi và kiểm tra gói Android hợp lệ (APK, XAPK, APKS, DEX, JAR, AAB) sang mã nguồn Java dễ đọc bằng JADX 1.5.7 + OpenJDK 21 cục bộ.',
    triggers: ['apk sang java', 'dịch ngược apk', 'jadx', 'apk2java', 'xapk', 'dex', 'apk-to-java'],
    helper: 'security-audit', localApp: 'linuxvm',
    samplePrompt: 'Hãy dùng skill apk-to-java chuyển đổi và phân tích cấu trúc tệp APK: '
  },

  // 7. Tự động hóa & Điều phối (2)
  {
    id: 'agent-manager', name: 'Agent Manager (Điều phối 40 Skill)', group: 'Tự động hóa & Điều phối', hasAgent: true,
    summary: 'Điều phối viên trung tâm tự động chọn 1 Skill chính + tối đa 1 Skill bổ trợ trên toàn bộ 40/40 skill trong 8 nhóm mà không cần nhớ tên.',
    triggers: ['tự chọn agent', 'tự chọn skill', 'điều phối', 'phân công skill', 'agent-manager'],
    helper: null, localApp: 'skillhub',
    samplePrompt: 'Hãy dùng agent agent-manager tự chọn skill/agent tốt nhất để làm việc sau: '
  },
  {
    id: 'gpm-automate', name: 'GPM Automate V3 & Login API', group: 'Tự động hóa & Điều phối', hasAgent: false,
    summary: 'Tra cứu action, viết node paste-ready hoặc dự án .gscript/.gpmsln đúng JSON .NET và gọi Local API GPM Login (localhost:9495).',
    triggers: ['gpm', 'gpm automate', 'gpm login', 'gscript', 'profile', 'gpm-automate'],
    helper: null, localApp: 'editor',
    samplePrompt: 'Hãy dùng skill gpm-automate viết kịch bản GPM Automate V3 / gọi API GPM Login cho: '
  },

  // 8. Đời sống, Học tập & Tư duy (9)
  {
    id: 'shipper-schedule-planner', name: 'Lịch Shipper 300+ Đơn & Gym', group: 'Đời sống, Học tập & Tư duy', hasAgent: true,
    summary: 'Lập lịch chạy đơn shipper T4–T3 mục tiêu 300+ đơn/tuần, theo dõi thu nhập, cập nhật Calendar giờ Hàn (KST) và xếp lịch gym 5 buổi T2–T6.',
    triggers: ['lịch làm shipper', '300 đơn', 'lịch gym', 'báo cáo tuần', 'shipper-schedule-planner'],
    helper: 'expense-tracker', localApp: 'calendar',
    samplePrompt: 'Hãy dùng agent shipper-schedule-planner cập nhật lịch chạy đơn hôm nay và báo cáo tiến độ tuần: '
  },
  {
    id: 'so-tuyen-shipper', name: 'Sổ Tuyến Shipper & COD', group: 'Đời sống, Học tập & Tư duy', hasAgent: true,
    summary: 'Quản lý đơn giao SPX/J&T/GHTK/GHN/VTP, VietQR động, nhắc CK trước 22:00, OCR nhãn đơn, hẹn lại 1 chạm, cảnh báo bom hàng & đối soát COD cuối ca.',
    triggers: ['sổ tuyến shipper', 'đối soát cod', 'khách chưa chuyển khoản', 'khách hẹn lại', 'bom hàng', 'so-tuyen-shipper'],
    helper: 'web-builder', liveUrl: 'https://tinhdang2609-netizen.github.io/so-tuyen-shipper/', localApp: 'sheet',
    samplePrompt: 'Hãy dùng agent so-tuyen-shipper hỗ trợ quản lý đơn / nâng cấp web Sổ Tuyến Shipper: '
  },
  {
    id: 'expense-tracker', name: 'Quản Lý Chi Tiêu (VND/KRW)', group: 'Đời sống, Học tập & Tư duy', hasAgent: true,
    summary: 'Phân loại chi tiêu hằng ngày (7 danh mục), theo dõi số dư hiện tại (VND & KRW tách riêng), khung 5 dòng tài chính, đánh giá & báo cáo tuần/tháng.',
    triggers: ['chi tiêu', 'thu chi', 'số dư', 'số tiền còn', 'ăn sáng', 'đổ xăng', 'won', 'expense-tracker'],
    helper: null, liveUrl: 'https://tinhdang2609-netizen.github.io/quan-ly-thu-chi/', localApp: 'sheet',
    samplePrompt: 'Hãy dùng agent expense-tracker ghi nhận khoản thu/chi và cập nhật số dư: '
  },
  {
    id: 'so-tay-topik', name: 'Sổ Tay TOPIK & KIIP 중급 1', group: 'Đời sống, Học tập & Tư duy', hasAgent: true,
    summary: 'Quản lý, tra cứu, ôn luyện SRS (1→3→7→14→30 ngày) và cập nhật web Sổ Tay TOPIK gồm 1.599 mục (1.228 từ vựng + 371 ngữ pháp thuộc 22 nhóm).',
    triggers: ['topik', 'sổ tay topik', 'tiếng hàn', 'kiip', 'từ vựng topik', 'ngữ pháp topik', 'so-tay-topik'],
    helper: 'web-builder', liveUrl: 'https://tinhdang2609-netizen.github.io/so-tay-topik/', localApp: 'notes',
    samplePrompt: 'Hãy dùng agent so-tay-topik kiểm tra ôn tập SRS / tạo đề trắc nghiệm TOPIK về: '
  },
  {
    id: 'english-my-tu-dau', name: 'Tiếng Anh Từ Số 0 → C1', group: 'Đời sống, Học tập & Tư duy', hasAgent: true,
    summary: 'Lộ trình học tiếng Anh giao tiếp cầm tay chỉ việc từ con số 0 tuyệt đối (440 mục 7 chặng, 88 bài 5 phút, xưởng ghép câu, 14 hội thoại thực tế, SRS).',
    triggers: ['tiếng anh', 'học tiếng anh', 'phát âm', 'hội thoại tiếng anh', 'english-my-tu-dau'],
    helper: 'web-builder', liveUrl: 'https://tinhdang2609-netizen.github.io/english-my-tu-dau/', localApp: 'notes',
    samplePrompt: 'Hãy dùng agent english-my-tu-dau hướng dẫn bài học tiếng Anh giao tiếp tiếp theo về: '
  },
  {
    id: 'focus-my-energy', name: 'Focus My Energy', group: 'Đời sống, Học tập & Tư duy', hasAgent: false,
    summary: 'Phân loại đầu việc theo mức năng lượng hiện tại (Deep / Steady / Low Drain) và đề xuất 1 hành động rõ ràng khi bạn thấy quá tải hoặc phân vân.',
    triggers: ['nên làm gì tiếp theo', 'mệt mỏi', 'quá tải', 'ưu tiên việc', 'focus-my-energy'],
    helper: null, localApp: 'notes',
    samplePrompt: 'Hãy dùng skill focus-my-energy sắp xếp các đầu việc sau theo mức năng lượng hiện tại của tôi: '
  },
  {
    id: 'generate-fresh-ideas', name: 'Generate Fresh Ideas (5 Góc nhìn)', group: 'Đời sống, Học tập & Tư duy', hasAgent: false,
    summary: 'Làm mới/tái chế bài viết, ghi chú thành 5 góc tiếp cận nội dung mới (Phản biện, Câu chuyện cá nhân, Dữ liệu, Cẩm nang thực chiến, Điều họ bỏ sót).',
    triggers: ['ý tưởng mới', 'tái chế nội dung', '5 góc nhìn', 'concept sáng tạo', 'generate-fresh-ideas'],
    helper: 'match-my-writing-style', localApp: 'word',
    samplePrompt: 'Hãy dùng skill generate-fresh-ideas tạo 5 góc tiếp cận nội dung mới từ chủ đề/ghi chú: '
  },
  {
    id: 'get-more-perspectives', name: 'Get More Perspectives (Hội đồng 5)', group: 'Đời sống, Học tập & Tư duy', hasAgent: false,
    summary: 'Phản biện quyết định/chiến lược qua hội đồng 5 chuyên gia (Người vận hành, Người hoài nghi, Người nhìn xa, Khách hàng, Tài chính) kèm biểu quyết.',
    triggers: ['phân vân', 'nhiều góc nhìn', 'hội đồng cố vấn', 'quyết định', 'get-more-perspectives'],
    helper: null, localApp: 'notes',
    samplePrompt: 'Hãy dùng skill get-more-perspectives phân tích quyết định sau qua hội đồng 5 góc nhìn: '
  },
  {
    id: 'prep-for-meetings', name: 'Prep for Meetings (TL;DR 30s)', group: 'Đời sống, Học tập & Tư duy', hasAgent: false,
    summary: 'Tổng hợp nhanh trước cuộc họp/1:1 thành thẻ xem nhanh 30 giây & bản tóm tắt TL;DR (Cần làm, Cần biết, Cần lưu ý).',
    triggers: ['chuẩn bị họp', 'cuộc họp', '1:1', 'tóm tắt trước họp', 'prep-for-meetings'],
    helper: null, localApp: 'calendar',
    samplePrompt: 'Hãy dùng skill prep-for-meetings lập thẻ chuẩn bị 30 giây cho cuộc họp về: '
  }
];

function normVi(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

export function routeSkillQuery(rawQuery) {
  const q = normVi(rawQuery).trim();
  if (!q) return { primary: null, helper: null, matches: SKILLS_AGENTS_CATALOG };

  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  const scored = SKILLS_AGENTS_CATALOG.map((item) => {
    let score = 0;
    const idN = normVi(item.id);
    const nameN = normVi(item.name);
    const sumN = normVi(item.summary);
    const grpN = normVi(item.group);
    const trigsN = item.triggers.map(normVi);

    if (idN === q) score += 100;
    else if (idN.includes(q)) score += 60;
    if (nameN.includes(q)) score += 45;
    for (const tr of trigsN) {
      if (q.includes(tr) || tr.includes(q)) score += 42;
    }
    if (sumN.includes(q) || grpN.includes(q)) score += 20;

    for (const tk of tokens) {
      if (idN.includes(tk)) score += 14;
      if (nameN.includes(tk)) score += 12;
      if (trigsN.some((tr) => tr.includes(tk))) score += 15;
      if (sumN.includes(tk)) score += 5;
    }
    return { item, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);

  const primary = scored[0]?.item || null;
  const helper = primary?.helper
    ? SKILLS_AGENTS_CATALOG.find((s) => s.id === primary.helper) || null
    : (scored[1]?.item || null);
  return { primary, helper, matches: scored.map((s) => s.item) };
}

// ============================================================================
// PINNED SKILLS (⭐) & 1-TAP UNIVERSAL SKILL ACTIVATOR
// ============================================================================
export const PINNED_SKILLS_KEY = 'novaos_pinned_skills_v1';
export const DEFAULT_PINNED_SKILLS = [
  'so-tay-topik',
  'english-my-tu-dau',
  'so-tuyen-shipper',
  'expense-tracker',
  'event-web-builder',
  'virtual-pc-builder'
];

export function getPinnedSkills(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const valid = new Set(SKILLS_AGENTS_CATALOG.map((s) => s.id));
  try {
    const raw = storage?.getItem?.(PINNED_SKILLS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((id) => valid.has(id));
    }
  } catch { /* ignore */ }
  return [...DEFAULT_PINNED_SKILLS];
}

export function togglePinnedSkill(id, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const cur = getPinnedSkills(storage);
  const exists = cur.includes(id);
  const next = exists ? cur.filter((x) => x !== id) : [id, ...cur];
  try { storage?.setItem?.(PINNED_SKILLS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return { pinned: !exists, list: next };
}

export function activateSkill(os, skillOrId, { mode = 'auto' } = {}) {
  const item = typeof skillOrId === 'string'
    ? (SKILLS_AGENTS_CATALOG.find((s) => s.id === skillOrId) || LIVE_WEB_APPS.find((w) => w.id === skillOrId))
    : skillOrId;
  if (!item) return { action: 'none' };

  const liveUrl = item.liveUrl || item.url;
  if (mode === 'local' && item.localApp && item.localApp !== 'skillhub') {
    os.openApp?.(item.localApp);
    return { action: 'local', app: item.localApp };
  }
  if ((mode === 'auto' || mode === 'live') && liveUrl) {
    openLiveWebApp(os, { id: item.id, name: item.name, url: liveUrl });
    os.toast?.(`Đang mở ${item.name}...`);
    return { action: 'live', url: liveUrl };
  }

  const promptText = (item.samplePrompt || `Hãy dùng skill ${item.id} cho: `).trim();
  const clip = typeof navigator !== 'undefined' ? navigator.clipboard : null;
  if (clip?.writeText) {
    clip.writeText(promptText).then(
      () => os.toast?.(`⚡ Đã kích hoạt & chép lệnh "${item.id}" — dán vào Antigravity!`),
      () => os.openApp?.('skillhub', { skillId: item.id })
    );
    return { action: 'copy', prompt: promptText };
  }
  os.openApp?.('skillhub', { skillId: item.id });
  return { action: 'hub', id: item.id };
}

// ============================================================================
// LAUNCH ANY LIVE GITHUB PAGES WEB APP IN ITS OWN FLOATING MACOS WINDOW
// ============================================================================
export function openLiveWebApp(os, { id, name, url }) {
  if (!url || !/^https?:\/\//i.test(url)) return null;

  const frame = h('iframe', {
    class: 'browser-iframe',
    src: url,
    title: name,
    allow: 'clipboard-write; clipboard-read; microphone; camera; geolocation'
  });

  const toolbar = h('div', { class: 'app-toolbar sh-live-bar' },
    h('button', { type: 'button', class: 'icon-btn', title: 'Tải lại ứng dụng', onClick: () => { frame.src = url; } }, iconEl('refresh', 15)),
    h('span', { class: 'sh-live-url mono' }, url.replace(/^https?:\/\//, '')),
    h('div', { class: 'toolbar-spacer' }),
    h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', class: 'btn btn-ghost btn-sm' }, iconEl('external', 13), 'Mở tab ngoài')
  );

  return os.wm.open({
    appId: 'skillhub',
    title: `${name} — Web App`,
    icon: 'globe',
    width: 960,
    height: 620,
    content: h('div', { class: 'app-browser' }, toolbar, h('div', { class: 'browser-viewport' }, frame))
  });
}

// ============================================================================
// SKILL & AGENT HUB APP (ALL 40 SKILLS + 19 CUSTOM AGENTS + 6 LIVE WEB APPS)
// ============================================================================
export function openSkillHub(os, opts = {}) {
  const buildGroups = () => [
    { key: 'ALL', label: `Tất cả (${SKILLS_AGENTS_CATALOG.length})` },
    { key: 'PINNED', label: `Đã ghim ⭐ (${getPinnedSkills().length})` },
    { key: 'LIVE', label: `Web App chạy ngay (${LIVE_WEB_APPS.length})` },
    { key: 'AGENT', label: `Custom Agent (${SKILLS_AGENTS_CATALOG.filter((s) => s.hasAgent).length})` },
    { key: 'DEFAULT', label: `Mặc định bật (${SKILLS_AGENTS_CATALOG.filter((s) => s.alwaysOn).length})` },
    ...['Video', 'App & Web', 'Thiết kế UI/UX', 'Affiliate & Marketing', 'Tài liệu & Lưu trữ', 'Lập trình & Bảo mật', 'Tự động hóa & Điều phối', 'Đời sống, Học tập & Tư duy']
      .map((g) => ({ key: `G:${g}`, label: `${g} (${SKILLS_AGENTS_CATALOG.filter((s) => s.group === g).length})` }))
  ];

  let activeFilter = opts.filter || 'ALL';
  let query = opts.query || '';
  let selectedId = opts.skillId || 'virtual-pc-builder';

  const searchIn = h('input', {
    type: 'search',
    class: 'input sh-search-in',
    value: query,
    placeholder: 'Nhập mục tiêu để Agent Manager tự chọn (vd: ôn topik, làm video 2D, build apk, chi tiêu, web pc)...'
  });
  const routerBanner = h('div', { class: 'sh-router-result hidden' });
  const sidebarEl = h('aside', { class: 'sh-sidebar' });
  const gridEl = h('div', { class: 'sh-grid' });
  const detailEl = h('aside', { class: 'sh-detail' });

  function getFilteredList() {
    let base = SKILLS_AGENTS_CATALOG;
    if (activeFilter === 'PINNED') {
      const pinned = getPinnedSkills();
      base = pinned.map((id) => SKILLS_AGENTS_CATALOG.find((s) => s.id === id)).filter(Boolean);
    }
    else if (activeFilter === 'AGENT') base = base.filter((s) => s.hasAgent);
    else if (activeFilter === 'DEFAULT') base = base.filter((s) => s.alwaysOn);
    else if (activeFilter.startsWith('G:')) base = base.filter((s) => s.group === activeFilter.slice(2));
    else if (activeFilter === 'LIVE') base = base.filter((s) => Boolean(s.liveUrl));

    if (!query.trim()) return base;
    const routed = routeSkillQuery(query);
    const matchSet = new Set(routed.matches.map((m) => m.id));
    return routed.matches.filter((m) => base.some((b) => b.id === m.id) && matchSet.has(m.id));
  }

  function exportAllMarkdown() {
    const lines = [
      '# Danh Mục Toàn Bộ 40 Skill & 19 Custom Agent — Antigravity / macOS Nova',
      '',
      `- Tổng số Skill: **${SKILLS_AGENTS_CATALOG.length}**`,
      `- Tổng số Custom Agent: **${SKILLS_AGENTS_CATALOG.filter((s) => s.hasAgent).length}**`,
      `- Web App trực tuyến tích hợp: **${LIVE_WEB_APPS.length}**`,
      '',
      '| Slug | Tên | Nhóm | Loại | Web App trực tiếp |',
      '| :--- | :--- | :--- | :--- | :--- |',
      ...SKILLS_AGENTS_CATALOG.map((s) =>
        `| \`${s.id}\` | ${s.name} | ${s.group} | ${s.hasAgent ? 'Skill + Custom Agent' : (s.alwaysOn ? 'Skill (Luôn bật)' : 'Skill')} | ${s.liveUrl || '—'} |`
      ),
      ''
    ];
    try {
      os.vfs.writeFile('/Documents/Danh_muc_40_Skill_Agent.md', lines.join('\n'), 'text/markdown');
      os.toast('Đã xuất /Documents/Danh_muc_40_Skill_Agent.md');
      os.openApp('editor', { path: '/Documents/Danh_muc_40_Skill_Agent.md' });
    } catch (err) {
      os.toast(err.message, 'error');
    }
  }

  function renderRouterBanner() {
    const q = query.trim();
    if (!q) { routerBanner.classList.add('hidden'); return; }
    const { primary, helper } = routeSkillQuery(q);
    if (!primary) { routerBanner.classList.add('hidden'); return; }
    routerBanner.classList.remove('hidden');
    routerBanner.innerHTML = '';
    routerBanner.append(
      h('span', null,
        'Điều phối tự động (agent-manager): Đã chọn ',
        h('strong', { class: 'mono' }, primary.id),
        helper ? ` + bổ trợ ${helper.id}` : ''
      ),
      h('div', { class: 'settings-row' },
        h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: () => activateSkill(os, primary)
        }, primary.liveUrl ? 'Chạy Web App ngay' : 'Kích hoạt ngay'),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: () => { selectedId = primary.id; renderDetail(); }
        }, 'Xem chi tiết')
      )
    );
  }

  function renderSidebar() {
    sidebarEl.innerHTML = '';
    for (const g of buildGroups()) {
      sidebarEl.appendChild(h('button', {
        type: 'button',
        class: `exp-side-btn ${activeFilter === g.key ? 'active' : ''}`,
        onClick: () => { activeFilter = g.key; renderAll(); }
      }, g.label));
    }
  }

  function onTogglePin(id) {
    const res = togglePinnedSkill(id);
    os.onPinnedSkillsChanged?.();
    os.toast(res.pinned ? `⭐ Đã ghim "${id}" vào danh sách kích hoạt nhanh` : `Đã bỏ ghim "${id}"`);
    renderAll();
  }

  function renderGrid() {
    gridEl.innerHTML = '';
    const pinnedSet = new Set(getPinnedSkills());

    if (activeFilter === 'LIVE' && !query.trim()) {
      for (const app of LIVE_WEB_APPS) {
        gridEl.appendChild(h('div', { class: 'sh-card sh-card-live' },
          h('div', { class: 'sh-card-top' },
            h('strong', null, app.name),
            h('span', { class: 'sh-badge live' }, 'Web App Live')
          ),
          h('p', { class: 'sh-card-desc' }, app.desc),
          h('div', { class: 'sh-card-acts' },
            h('button', {
              type: 'button', class: 'btn btn-primary btn-sm',
              onClick: () => openLiveWebApp(os, app)
            }, iconEl('play', 13), 'Mở trong macOS'),
            h('a', { href: app.url, target: '_blank', rel: 'noopener noreferrer', class: 'btn btn-ghost btn-sm' }, iconEl('external', 13), 'Tab mới')
          )
        ));
      }
      return;
    }

    const list = getFilteredList();
    if (!list.length) {
      gridEl.appendChild(h('div', { class: 'empty-state' }, h('p', null, 'Không tìm thấy Skill/Agent nào khớp từ khóa.')));
      return;
    }

    for (const item of list) {
      const isPin = pinnedSet.has(item.id);
      gridEl.appendChild(h('div', {
        class: `sh-card ${selectedId === item.id ? 'selected' : ''}`,
        role: 'button',
        tabindex: '0',
        onClick: () => { selectedId = item.id; renderGrid(); renderDetail(); }
      },
        h('div', { class: 'sh-card-top' },
          h('strong', null, item.name),
          h('button', {
            type: 'button',
            class: `sl-pin-btn ${isPin ? 'pinned' : ''}`,
            title: isPin ? 'Bỏ ghim yêu thích' : 'Ghim lên kích hoạt nhanh',
            onClick: (e) => { e.stopPropagation(); onTogglePin(item.id); }
          }, isPin ? '★' : '☆')
        ),
        h('div', { class: 'sh-badges' },
          h('span', { class: 'sh-badge' }, item.group),
          item.hasAgent ? h('span', { class: 'sh-badge agent' }, 'Custom Agent') : null,
          item.alwaysOn ? h('span', { class: 'sh-badge default' }, 'Mặc định bật') : null,
          item.liveUrl ? h('span', { class: 'sh-badge live' }, 'Web App Live') : null
        ),
        h('p', { class: 'sh-card-desc' }, item.summary)
      ));
    }
  }

  function renderDetail() {
    const item = SKILLS_AGENTS_CATALOG.find((s) => s.id === selectedId) || SKILLS_AGENTS_CATALOG[0];
    if (!item) return;

    const isPin = getPinnedSkills().includes(item.id);
    const taskIn = h('textarea', {
      class: 'notes-body-input sh-prompt-in',
      placeholder: 'Nhập nhanh yêu cầu của bạn (tùy chọn) để ghép thành lệnh gọi chuẩn dán vào Antigravity...'
    });
    const buildCmd = () => {
      const extra = taskIn.value.trim();
      return extra ? `${item.samplePrompt}${extra}` : item.samplePrompt.trim();
    };

    const helperObj = item.helper ? SKILLS_AGENTS_CATALOG.find((s) => s.id === item.helper) : null;

    detailEl.innerHTML = '';
    detailEl.append(
      h('div', { class: 'sh-detail-head' },
        h('div', { class: 'sh-card-top' },
          h('h3', null, item.name),
          h('button', {
            type: 'button',
            class: `btn btn-ghost btn-sm ${isPin ? 'active' : ''}`,
            onClick: () => onTogglePin(item.id)
          }, isPin ? '★ Đã ghim' : '☆ Ghim nhanh')
        ),
        h('code', { class: 'mono sh-slug-pill' }, item.hasAgent ? `agent:${item.id} • user:${item.id}` : `skill:${item.id}`)
      ),
      h('div', { class: 'sh-badges' },
        h('span', { class: 'sh-badge' }, item.group),
        item.hasAgent ? h('span', { class: 'sh-badge agent' }, 'Có Custom Agent riêng') : h('span', { class: 'sh-badge' }, 'Skill hướng dẫn'),
        item.alwaysOn ? h('span', { class: 'sh-badge default' }, 'Tự động kích hoạt nền') : null,
        item.liveUrl ? h('span', { class: 'sh-badge live' }, 'Có Web App Live') : null
      ),
      h('p', { class: 'sh-detail-desc' }, item.summary),
      helperObj ? h('div', { class: 'sh-meta-box' },
        h('strong', null, 'Bổ trợ thường ghép cùng: '),
        h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: () => { selectedId = helperObj.id; renderGrid(); renderDetail(); }
        }, `${helperObj.name} (${helperObj.id})`)
      ) : null,
      h('div', { class: 'sh-triggers' },
        h('small', null, 'Từ khóa kích hoạt: '),
        ...item.triggers.map((t) => h('span', { class: 'sh-trig-chip mono' }, t))
      ),
      h('div', { class: 'settings-row' },
        item.liveUrl ? h('button', {
          type: 'button', class: 'btn btn-primary btn-sm',
          onClick: () => openLiveWebApp(os, { id: item.id, name: item.name, url: item.liveUrl })
        }, iconEl('play', 14), 'Chạy Web App trong Mac') : null,
        item.liveUrl ? h('a', {
          href: item.liveUrl, target: '_blank', rel: 'noopener noreferrer', class: 'btn btn-ghost btn-sm'
        }, iconEl('external', 13), 'Mở tab mới') : null,
        item.localApp && item.localApp !== 'skillhub' ? h('button', {
          type: 'button', class: 'btn btn-ghost btn-sm',
          onClick: () => os.openApp(item.localApp)
        }, iconEl('layers', 13), 'Mở công cụ Mac') : null
      ),
      h('div', { class: 'sh-prompt-box' },
        h('label', { class: 'sh-prompt-label' }, 'Tạo lệnh gọi nhanh cho Antigravity'),
        taskIn,
        h('div', { class: 'settings-row' },
          h('button', {
            type: 'button', class: 'btn btn-primary btn-sm',
            onClick: () => {
              const txt = buildCmd();
              navigator.clipboard?.writeText(txt).then(
                () => os.toast(`Đã sao chép lệnh gọi ${item.id}!`),
                () => os.toast('Không truy cập được clipboard — hãy chọn và chép thủ công', 'error')
              );
            }
          }, iconEl('copy', 13), 'Sao chép lệnh gọi'),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => {
              const md = [
                `# ${item.name} (\`${item.id}\`)`,
                '',
                `- **Nhóm:** ${item.group}`,
                `- **Loại:** ${item.hasAgent ? 'Skill + Custom Agent' : 'Skill'}`,
                item.liveUrl ? `- **Web App:** ${item.liveUrl}` : null,
                '',
                `## Mô tả`,
                item.summary,
                '',
                `## Lệnh gọi mẫu`,
                '```text',
                buildCmd(),
                '```'
              ].filter(Boolean).join('\n');
              try {
                if (!os.vfs.exists('/Documents/Skills')) os.vfs.mkdir('/Documents/Skills', true);
                const outPath = `/Documents/Skills/${item.id}.md`;
                os.vfs.writeFile(outPath, md, 'text/markdown');
                os.toast(`Đã lưu ${outPath}`);
              } catch (err) { os.toast(err.message, 'error'); }
            }
          }, iconEl('save', 13), 'Lưu sổ tay .md')
        )
      )
    );
  }

  function renderAll() {
    renderRouterBanner();
    renderSidebar();
    renderGrid();
    renderDetail();
  }

  searchIn.addEventListener('input', () => { query = searchIn.value; renderAll(); });

  const toolbar = h('div', { class: 'app-toolbar' },
    searchIn,
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { activeFilter = 'LIVE'; query = ''; searchIn.value = ''; renderAll(); } }, iconEl('globe', 14), `Web App Live (${LIVE_WEB_APPS.length})`),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: exportAllMarkdown }, iconEl('download', 14), 'Xuất 40 Skill (.md)')
  );

  const hero = h('div', { class: 'sh-hero' },
    h('div', null,
      h('strong', null, 'Hệ sinh thái Antigravity tích hợp trong macOS Nova'),
      h('small', null, `Đủ ${SKILLS_AGENTS_CATALOG.length}/40 Skill • ${SKILLS_AGENTS_CATALOG.filter((s) => s.hasAgent).length} Custom Agent • ${LIVE_WEB_APPS.length} Web App chạy trực tiếp`)
    ),
    h('div', { class: 'settings-row' },
      ...LIVE_WEB_APPS.slice(0, 4).map((w) => h('button', {
        type: 'button', class: 'btn btn-ghost btn-sm',
        onClick: () => openLiveWebApp(os, w)
      }, w.name.split(' (')[0]))
    )
  );

  const root = h('div', { class: 'app-skillhub' },
    hero,
    toolbar,
    routerBanner,
    h('div', { class: 'sh-body' }, sidebarEl, gridEl, detailEl)
  );

  if (opts.skillId) {
    const existing = os.wm.findByApp('skillhub');
    if (existing) os.wm.close(existing.pid);
  }
  renderAll();
  return os.wm.open({
    appId: 'skillhub',
    title: 'Trung tâm Skill & Agent (40 Skill • 19 Agent)',
    icon: 'sparkles',
    width: 1060,
    height: 640,
    singleton: true,
    content: root
  });
}
