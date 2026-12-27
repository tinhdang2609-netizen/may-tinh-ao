# NovaOS 2.5 — Máy Tính Ảo Đầy Đủ 18 Ứng Dụng

Trang web máy tính ảo hoạt động như một hệ điều hành thực thụ trên cả máy tính và điện thoại, hỗ trợ chuyển đổi 1 chạm giữa giao diện **Windows 11 Glass** và **macOS Dock + Thanh Menu**.

## Nổi bật ở phiên bản 2.5
- **2 chế độ giao diện PC thật**: Windows 11 Acrylic Glass (có Snap Layouts chia 2 / chia 4 khi rê vào nút Phóng to) và macOS Floating Dock + Thanh Menu trên cùng + nút đèn giao thông.
- **Thẩm mỹ hệ điều hành thật (`js/icons.js`)**: 18 biểu tượng ứng dụng SVG đa màu riêng biệt, 6 hình nền vector độ phân giải cao, Desktop Widgets trực tiếp (Đồng hồ, Thời tiết thật, Hiệu năng hệ thống, Ghi chú dán), khung chọn kéo thả Marquee và Spotlight (`Ctrl+K`) có tính toán trực tiếp.
- **Hệ thống tệp ảo bền vững (`js/vfs.js`)**: `/Desktop`, `/Documents`, `/Downloads`, `/Pictures`, `/Music`, `/Projects`, `/Trash` (khôi phục & dọn thùng rác), ảnh thu nhỏ trong Quản lý tệp, kéo thả tệp thật từ thiết bị vào, xuất tệp về máy và sao lưu/khôi phục `.json`.
- **18 ứng dụng hoạt động thật**:
  - **Văn phòng**: Nova Word (`.ndoc`, in/xuất PDF), Nova Sheet (`.csv`, công thức `=SUM`, `=AVG`, `=MIN`, `=MAX`, `=COUNT`, `=IF`), Ghi chú & Checklist, Lịch & Kế hoạch.
  - **Lập trình & Hệ thống**: Quản lý tệp, Code Studio (chạy JS trong Web Worker hộp cát, xem trước HTML/MD), Terminal (`ls`, `cd`, `cat`, `grep`, `ps`, `kill`, `layout macos`, `matrix`...), Trình quản lý tác vụ, Cài đặt.
  - **Đa phương tiện & Internet**: Trình duyệt đa tab (`file://` + web công khai), Trình phát Nhạc + Web Audio Synthesizer & Visualizer, Camera & Ghi âm, Paint Studio, Xem ảnh.
  - **Tiện ích & Giải trí**: Thời tiết thật (Open-Meteo) + Giờ thế giới + Bấm giờ/Hẹn giờ, Máy tính khoa học, Bộ tiện ích PC (Đổi đơn vị/tiền tệ, Tạo mật khẩu, JSON/Base64, Chọn màu), Kho Trò chơi (Dò Mìn, 2048, Rắn Săn Mồi, Cờ Caro vs AI).

## Kiểm thử cục bộ
```bash
node tests/verify.mjs
```
