# NovaOS — Máy Tính Ảo Trên Trình Duyệt

Trang web máy tính ảo hoạt động như một hệ điều hành thực thụ trên cả máy tính và điện thoại, lưu trữ bền vững cục bộ bằng `localStorage` và chạy hoàn toàn phía trình duyệt (không cần máy chủ backend).

## Tính năng chính
- **Màn hình nền & Đa nhiệm cửa sổ (`js/wm.js`)**: Kéo thả, thay đổi kích thước 8 hướng, chia đôi màn hình trái/phải, phóng to/thu nhỏ, quản lý đa nhiệm (Task View) và tự tối ưu toàn màn hình trên điện thoại.
- **Hệ thống tệp ảo bền vững (`js/vfs.js`)**: Các thư mục `/Desktop`, `/Documents`, `/Downloads`, `/Pictures`, `/Projects`, `/Trash` (khôi phục & dọn thùng rác), tải tệp từ thiết bị thật lên, tải ngược về máy thật, sao lưu & khôi phục toàn bộ dữ liệu `.json`.
- **10 ứng dụng tích hợp (`js/apps-core.js`, `js/apps-tools.js`, `js/shell.js`)**:
  1. **Quản lý tệp** (đồng bộ trực tiếp với Màn hình chính)
  2. **Terminal (NovaOS Shell)** hỗ trợ `ls`, `cd`, `mkdir`, `cat`, `echo`, `cp`, `mv`, `rm`, `grep`, `tree`, `ps`, `kill`, `calc`, `js`, `neofetch`, ống dẫn `|` và chuyển hướng `>` / `>>`
  3. **Code Studio** (soạn thảo mã & văn bản, chạy JS trong hộp cát Web Worker có giới hạn thời gian, xem trước HTML & Markdown)
  4. **Nova Browser** (đa tab, duyệt tệp `file:///...` nội bộ hoặc mở trang công khai)
  5. **Máy tính khoa học** (bộ phân tích biểu thức an toàn, không dùng `eval`)
  6. **Paint Studio** (vẽ chuột/cảm ứng, hình học, tô màu flood-fill, lưu vào `/Pictures`, đặt làm hình nền)
  7. **Ghi chú & Việc cần làm** (lưu tại `/Documents/notes.json`, có checklist)
  8. **Trình quản lý tác vụ** (theo dõi cửa sổ/PID đang chạy, biểu đồ trực tiếp, nút đóng tiến trình)
  9. **Xem ảnh** (thu phóng, xoay, duyệt ảnh cùng thư mục, đặt làm hình nền)
  10. **Cài đặt hệ thống** (giao diện Sáng/Tối, 5 màu nhấn, 6 hình nền + ảnh tùy chọn, khóa màn hình bằng PIN băm SHA-256, sao lưu & đặt lại)

## Kiểm thử cục bộ
```bash
node tests/verify.mjs
```
