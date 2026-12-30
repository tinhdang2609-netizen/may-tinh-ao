# macOS Nova 5.0 — Smooth Pro × PixelPerch Dynamic Island Virtual PC

Trang web máy tính ảo đa giao diện (**Smooth Pro Đảo Kính Nổi • Dynamic Island iPhone Pro × PixelPerch • macOS Nova • Windows 11 Glass**) chạy mượt trên cả điện thoại lẫn máy tính với **29 ứng dụng**, **Antigravity Studio**, **40 Skill & 19 Custom Agent**, **Đọc Tệp Pro**, **Văn phòng .PPTX/.DOCX/.XLSX thật**, **Code Studio Pro**, **Cài đặt EXE & DOSBox x86**, và **lưu bền vững 256 MB (IndexedDB + tự khôi phục phiên)**.

## Điểm mới ở phiên bản 5.0
- **Dynamic Island kiểu iPhone 16/17 Pro × PixelPerch (`js/dynamic-island.js`)**:
  - Viên thuốc đen OLED nổi giữa đỉnh màn hình có ống kính TrueDepth, hiệu ứng biến hình đàn hồi lò xo và bong bóng tách đôi (Dual Live Activity) khi chạy song song 2 tác vụ.
  - **5 tab trượt mượt** (`Alt+Space` hoặc chạm mở): **Nhạc** (sóng âm + tua bài + âm lượng), **Khay tệp (File Shelf kéo-thả thẳng lên Đảo!)**, **Phần cứng & Lưu phiên** (CPU/RAM/GPU/SSD IndexedDB + xem trước ảnh chụp màn hình + nút **Lưu phiên ngay**), **Lịch & Hẹn giờ** (Âm lịch + thêm lịch tự nhiên), **Điều khiển nhanh**.
  - **Xem nhanh tệp bằng phím `Space` (Quick Look)** trong Finder và biểu tượng **Thùng rác** ngay trên Thanh Đảo Kính Smooth Pro.
- **Đọc Tệp Pro (`js/apps-essential.js`, `js/file-codecs.js`)**:
  - Đọc trực tiếp cả từ máy thật (tối đa 50 MB) lẫn Finder: **PDF** (dựng canvas bằng PDF.js chạy tốt trên cả điện thoại Android lẫn PC, có trích xuất chữ), **PPTX**, **DOCX**, **XLSX/CSV**, **ZIP** (duyệt & giải nén vào VFS), **Markdown**, **JSON**, **HTML**, **Video/Audio/Ảnh**, và **Trình xem Hex**.
- **Bộ Văn Phòng 2 chiều thật (`PPTX / DOCX / XLSX`)**:
  - **Keynote (PPTX)**: Nhập/mở `.pptx` thật, soạn sửa, trình chiếu toàn màn hình và **Xuất `.pptx` thật** mở trên Microsoft PowerPoint / Google Slides.
  - **Pages (Word)**: Nhập & xuất `.docx` thật.
  - **Numbers (Excel)**: Nhập & xuất `.xlsx` thật kèm công thức `=SUM`, `=AVG`, `=IF`.
- **Code Studio Pro (`js/apps-core.js`)**:
  - Giao diện kiểu VS Code với **Cây thư mục dự án**, **Đa Tab**, **Tô màu cú pháp thời gian thực**, **Tìm & Thay thế (`Ctrl+F`)**, **Format code**, **Khởi tạo Dự án mẫu**, **Live Preview Web tự nhúng CSS/JS cùng thư mục**, **Chạy JS hộp cát + Python 3.12 thật (Pyodide)** và **Xuất dự án `.ZIP`**.
- **Antigravity Agent Studio (`js/apps-antigravity.js`)**:
  - Dùng trực tiếp trong máy tính ảo với 2 chế độ: **Agent Cục Bộ** (tự tạo `.pptx`, `.docx`, dự án Web/Python vào VFS, điều phối 40 Skill & 19 Agent) và **Kết nối AI Thật (BYOK)** hỗ trợ **Google Gemini API / OpenAI / OpenRouter / Ollama cục bộ** (khóa chỉ lưu tại trình duyệt người dùng), lưu lịch sử hội thoại bền vững.
- **Cài đặt EXE & x86/DOS (`js/apps-essential.js`, `js/file-codecs.js`)**:
  - Phân tích nhị phân **PE/MZ thật** (16-bit DOS, x86 32-bit, x64 64-bit, MSI, sections, packers, ZIP SFX).
  - Chạy thật file **`.exe` / `.com` DOS 16-bit** trên **DOSBox x86 WebAssembly (`emulators@8`)** (kèm sẵn mẫu `HELLO.COM` x86 thật chạy thử 1 chạm).
  - Đóng gói file `.exe` vào ảnh đĩa mềm **FAT12 1.44 MB (`A:\`)** để gắn vào máy ảo **v86 x86**, trích xuất gói SFX ZIP và cài đặt ứng dụng lưu vĩnh viễn trong `/Applications` + Màn hình chính.
- **Lưu bền vững 256 MB & Tự khôi phục phiên (`js/vfs.js`, `js/main.js`)**:
  - Nâng cấp VFS lên **IndexedDB (256 MB)** hỗ trợ tệp nhị phân tới 50 MB không hỏng dữ liệu.
  - Tự động lưu & khôi phục nguyên trạng cửa sổ, vị trí, tệp đang mở, tab Code Studio, ứng dụng đã cài và sao lưu/khôi phục toàn máy (`.novabak.json`).

## Kiểm thử cục bộ
```bash
for f in js/*.js; do node --check "$f" || exit 1; done
node tests/verify.mjs
```
