# macOS Nova 4.0 — Smooth Pro Virtual PC Trên Trình Duyệt

Trang web máy tính ảo đa giao diện (**Smooth Pro Đảo Kính Nổi • macOS Nova • Windows 11 Glass**) hoạt động mượt trên cả điện thoại lẫn máy tính với chế độ màn hình **MacBook Pro 1280×800**, con trỏ chuột + **Trackpad ảo**, máy ảo **Linux x86 WebAssembly thật**, **Python 3.12**, **Trung tâm Skill & Agent (40 Skill • 19 Agent • 6 Web App trực tiếp)**, **Mac App Store** và **26 ứng dụng** đầy đủ.

## Tính năng mới ở phiên bản 4.0 — Smooth Pro Edition (`js/smooth-core.js`, `js/smooth-ui.js`)
- **Thanh Đảo Kính Nổi (Floating Glass Islands Bar)**: 6 đảo kính độc lập (Ứng dụng & Start, Ô Home đa năng, Cụm Tài nguyên CPU/RAM/GPU, Hạn mức AI, Pin Bluetooth vòng tròn, Thời tiết & Đồng hồ) tùy biến được vị trí (cạnh dưới/trên), căn lề, độ đục kính (`20–96%`), độ nhòe Blur (`0–40px`), bo góc, thứ tự đảo, 4 Preset có **dùng thử 15 giây & tự hoàn tác**, cùng chế độ chuyển động (`Nảy lò xo` / `Êm dịu` / `Giảm chuyển động`).
- **Bảng Hạn Mức AI Còn Lại (`Alt+I`)**: Theo dõi **Antigravity** (Gemini & Claude/GPT theo khung 5 giờ và 7 ngày, tùy chọn nhóm ưu tiên trên thanh), **Claude Code** (5 giờ & 7 ngày), **Codex / OpenAI** (5 giờ & 7 ngày, 7 màu sắc, logo tròn/vuông) và **Nguồn JSON / HTTPS tùy chỉnh**; hỗ trợ 4 kiểu hiển thị panel (`Thanh ngang`, `Vòng tròn`, `Thẻ`, `Thu gọn`) và 4 kiểu trên thanh tác vụ.
- **Pin Thiết Bị Bluetooth Vòng Tròn**: Vòng tròn SVG hiển thị phần trăm pin chuột, tai nghe, bàn phím ngay trên thanh tác vụ (chuyển màu đỏ khi pin yếu ≤20%, gom `+N` khi nhiều thiết bị), bấm mở danh sách đang kết nối & đã ghép nối, ghim ưu tiên và quét Web Bluetooth thật.
- **Biểu Đồ CPU / RAM / GPU Chi Tiết Từng Ứng Dụng**: Sparkline thời gian thực trên thanh tác vụ + bảng Tài nguyên chi tiết từng ứng dụng (`Smooth Pro Shell ~0.5% CPU`), GPU/VRAM/nhiệt độ, tốc độ mạng, ổ đĩa VFS và thời gian sử dụng hôm nay.
- **Ô Home & Bảng Home Tiếng Việt (`Alt+H`)**:
  - Tự động hiển thị ưu tiên: ảnh chụp màn hình vừa chụp, mã đăng nhập **OTP** tự phát hiện (bấm chép ngay), bộ đếm **Tập trung / Hẹn giờ**, trình phát nhạc có sóng âm sống động, hoặc lời chào cá nhân hóa (4 chế độ hiển thị).
  - Gom gọn: Trình phát nhạc có tua thanh tiến độ, Hẹn giờ nhanh (`5p`, `15p`, `Tập trung 25p` tự bật Im lặng), 3 tab **Khay tạm (Stash)** / **Việc cần làm** / **Thông báo**, và **Lịch tuần/tháng kèm Âm lịch** hỗ trợ thêm lịch tự nhiên (*"Khám răng 15:00 ngày mai"*).
- **Bảng Cài Đặt Nhanh Tiếng Việt (`Alt+A`)**: 4 thẻ lớn có menu con (Mạng Wi-Fi, Bluetooth, Âm thanh + Volume Mixer theo ứng dụng, Nguồn Tiết kiệm/Cân bằng/Hiệu năng), thanh Độ sáng & Âm lượng (hỗ trợ cuộn chuột chỉnh âm lượng), và 8 nút nhanh (**Im lặng**, **Tập trung**, **Sáng/Tối**, **Chụp màn hình bay vào Ô Home**, **Chọn màu màn hình**, **Ánh sáng đêm Night Light**, **Đổi bố cục Smooth/macOS/Win11**, **Trợ năng**).
- **Lịch Sử Clipboard Thông Minh (`Alt+V` / `Ctrl+Shift+V`)**: Giao diện 2 cột có tìm kiếm, lọc loại (Ảnh, Văn bản, Liên kết, Màu sắc, Tệp), ghim (`Ctrl+P`), tạo **mã QR quét thật** (thuần JS không cần API ngoài), thẻ màu HEX/RGB/HSL và mở nhanh ảnh chụp sang Paint Studio.
- **Spotlight Thông Minh (`Ctrl+K`), Start Thư Mục, Win+X (`Alt+X`) & Alt+Tab Lọc Cửa Sổ**: Lệnh nhanh `timer 10`, `focus 25`, `yt ...`, `gh ...`, `clip`, `ai`, `bt`, `shot`, `color`, `night`; nhóm thư mục ứng dụng trong Start; lọc cửa sổ, bấm `1–9` chuyển nhanh và `Del` đóng cửa sổ trong `Alt+Tab`; tab **Chẩn đoán hệ thống** trong Cài đặt.

## Nền tảng macOS Nova & Skill Hub (giữ nguyên đầy đủ)
- **Kích hoạt Skill 1 chạm (`Alt+S`) & Skill/Agent Hub (`js/skills-hub.js`)**: Đủ **40 Skill, 19 Custom Agent & 6 Web App live** chạy trực tiếp trong cửa sổ nổi.
- **Màn hình PC 1280×800 + Chuột & Trackpad ảo (`js/trackpad.js`)** cho điện thoại.
- **Linux x86 WASM (`v86` + `images/linux4.iso`)**, **Python 3.12 (`Pyodide`)**, **Terminal** (bổ sung lệnh `layout smoothpro`, `ai`, `bt`, `clip`, `timer`, `focus`, `shot`, `night`) và **26 ứng dụng đầy đủ**.

## Kiểm thử cục bộ
```bash
for f in js/*.js; do node --check "$f" || exit 1; done
node tests/verify.mjs
```
