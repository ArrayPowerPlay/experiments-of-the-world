# Nhật ký quyết định kỹ thuật

Mỗi mục ghi quyết định và lý do. Mục mới thêm xuống cuối.

## Khởi tạo và bài Galileo (2026-12-23)

### Khung dự án
- Cùng bộ công cụ và phiên bản với `open-brain-atlas`. E2E chạy trên bản build, cổng 4329, vẽ WebGL bằng phần mềm nên không cần card đồ hoạ.
- Song ngữ tự viết: thiếu khoá là TypeScript báo lỗi. Lần đầu vào: trình duyệt tiếng Việt thì hiện tiếng Việt, còn lại tiếng Anh.
  Chủ dự án chốt ngày 2026-12-24. Nằm gọn trong hàm `firstVisitLanguage`.
- Thanh dụng cụ tải cùng cảnh 3D, để lần tải đầu không kéo theo Three.js.
- `window.__lab` chỉ có khi phát triển, hoặc khi địa chỉ có `?e2e`, để chụp đúng thời điểm và chạy E2E.

### Phép tính và thời gian
- Vị trí trên màn hình luôn lấy từ `momentAt`, không diễn tay. Đồng hồ thí nghiệm tách khỏi đồng hồ thật: đổi tốc độ không làm hình nhảy.
- Khung hình dài hơn 0,1 giây chỉ tính 0,1 giây. Máy quá chậm thì thí nghiệm chạy chậm lại chứ không nhảy cóc.
- Độ nảy thấp hơn luật bóng rổ và bóng bàn, vì cú chạm ở đây nhanh hơn nhiều và lúc nảy không tính lực cản. Chi tiết ở `docs/sources.md`.
- Mở đầu bằng đạn thần công và đạn súng hoả mai: nặng nhẹ khác hẳn mà chạm đất gần như cùng lúc. Lông vũ rơi 26 giây, quá lâu cho lần xem đầu.

### Tỉ lệ và những chỗ không đúng thật (phải ghi trên trang ở mục 3)
- 1 đơn vị cảnh = 4 m. Vật thả được vẽ to hơn thật để nhìn thấy cạnh tháp; phép tính dùng kích thước thật.
- Bỏ qua lực đẩy của không khí. Hệ số cản không đổi theo tốc độ.
- Tháp: tầng chuông dựng 12 cột theo ảnh chụp, một nguồn ghi 16. Không nhắc con số này khi chưa có nguồn chắc hơn.

### Thao tác
- Kéo trên vật thì cầm vật, kéo trên dầm thì đổi độ cao, kéo gần dây còn treo vật thì là lưỡi cắt, chỗ khác thì xoay camera.
- Vuốt qua hai dây: chờ tối đa 120 ms rồi cắt một lần, để hai vật rơi đúng cùng lúc.
- Cắt dây luôn thắng dầm đang trượt: dầm dừng ở chỗ cắt.
- Người xem kéo camera thì camera thôi bám theo. Ai bật giảm chuyển động thì không rung, không bám theo.

### Hình
- Màu, chất liệu, ánh sáng khai báo ở `src/scene/look.ts`. Tông màu ACES, vì AgX nhìn phẳng và bụi.
- `normalBias` của bóng đổ phải rất nhỏ (0,003), lớn hơn thì vật trông như lơ lửng.
- `smoothShadows.ts` thay một đoạn shader của three.js r188 để bóng đổ hết lấm tấm. Nâng three.js mà đoạn đó đổi thì test báo lỗi.
- Hoa văn vẽ bằng code, chia bước nhỏ khoảng 4 ms để trang không đứng hình.
- Bụi tan trước khi chạm vật, bóng mờ lùi ra sau vật thật, để không có vệt cắt cứng.

### Cách chia việc đã chạy tốt
- Viết trước một bản kế hoạch chung: đơn vị, tên hàm, chỗ đặt từng thứ, ai làm file nào. Mỗi agent chỉ sửa file của mình.
- Lệnh nặng xếp hàng 2 chỗ, lệnh nhanh (lint, test, kiểu) có hàng riêng.
