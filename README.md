# macOS Nova 3.0 — Máy Tính Mac PC Ảo Trên Trình Duyệt

Trang web máy tính Mac PC ảo chân thực hoạt động ngay trên điện thoại lẫn máy tính với chế độ màn hình **MacBook Pro 1280×800**, con trỏ chuột macOS + **Trackpad ảo**, máy ảo **Linux x86 WebAssembly thật**, **Python 3.12**, **Trung tâm Skill & Agent (40 Skill • 19 Agent • 6 Web App trực tiếp)**, **Mac App Store** và **26 ứng dụng** đầy đủ.

## Nổi bật ở phiên bản 3.1
- **Kích hoạt Skill 1 chạm & Trung tâm Skill & Agent (`js/skills-hub.js`)**: Nút **Skill** ngay trên Thanh Menu macOS, thanh đáy điện thoại, Widget ghim yêu thích (`★`) trên Desktop và phím tắt `Alt+S` / `Ctrl+Shift+K` — chạm 1 phát chạy ngay **6 Web App live** (*Sổ Tay TOPIK*, *Tiếng Anh Từ Số 0*, *Sổ Tuyến Shipper*, *Quản lý Thu Chi*, *Bầu Trời Sao*, *QuizFlash*) trong cửa sổ nổi macOS hoặc chép sẵn lệnh gọi cho đủ **40/40 Skill & 19/19 Custom Agent** (tích hợp Auto-Router, Spotlight `Ctrl+K` và lệnh Terminal `skills`/`agents`).
- **Chế độ màn hình MacBook PC thật trên điện thoại (`js/trackpad.js`)**: Thu phóng không gian làm việc MacBook `1280×800` trọn vẹn (Menu Bar đầy đủ, Widgets bên trái, biểu tượng Desktop kéo thả tự do bên phải, mở nhiều cửa sổ nổi xếp chồng, Dock kính nổi phía dưới) kèm thanh điều khiển nhanh (`Chuột Trackpad`, `PC 1280px / Tự động`, `Phóng to`, `Toàn màn hình`).
- **Chuột macOS & Trackpad ảo**: Con trỏ mũi tên macOS di chuyển mượt theo bàn rê cảm ứng, hỗ trợ chạm click, đúp chuột, chuột phải (`contextmenu`), nút **Giữ kéo** để kéo cửa sổ / biểu tượng Desktop và cuộn trang.
- **Máy ảo Linux x86 WebAssembly thật (`v86` + `images/linux4.iso`)**: Boot nhân Linux thật + BusyBox cùng nguồn (không lỗi CORS) hoặc nạp file `.iso` x86 tùy chọn ngay trong cửa sổ macOS.
- **Python 3.12 WebAssembly thật (`Pyodide`) & Terminal nâng cấp**: Chạy trực tiếp Python 3.12 (`/Projects/hello.py`) trong **Code Studio** và **Terminal** (`python`, `node`, `curl`, `say`, `skills`, `agents`, `pcmode on|off`, `layout macos|win11`, `neofetch`, `matrix`).
- **26 ứng dụng hoàn chỉnh (22 tích hợp + 4 cài thêm trên Mac App Store)**:
  - **Văn phòng**: Pages (soạn thảo & in PDF), Numbers (bảng tính `=SUM`, `=AVG`, `=MIN`, `=MAX`, `=COUNT`, `=IF`), **Keynote** (soạn slide 5 chủ đề + trình chiếu toàn màn hình), Ghi chú & Checklist, Lịch.
  - **Lập trình & Hệ thống**: Finder (quản lý tệp ảo bền vững `/Desktop`, `/Documents`, `/Downloads`, `/Pictures`, `/Music`, `/Projects`, `/Trash`), **Linux VM x86**, **Skill & Agent Hub**, Code Studio (JS Worker + Python 3.12 + HTML/MD), Terminal, **Mac App Store**, Giám sát hoạt động, Cài đặt hệ thống.
  - **Đa phương tiện & Tiện ích**: Safari, Nhạc & Visualizer, Camera & Ghi âm, Paint Studio, Xem ảnh, Thời tiết thật (Open-Meteo), Máy tính khoa học, Bộ tiện ích PC, Kho Trò chơi (Dò Mìn, 2048, Rắn Săn Mồi, Caro AI).
  - **Ứng dụng cài thêm trong Mac App Store**: Pomodoro Tập trung, Kanban Dự án, Luyện gõ 10 ngón (WPM), So sánh Mã & Văn bản (Diff).

## Kiểm thử cục bộ
```bash
node tests/verify.mjs
```
