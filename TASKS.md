# TASKS

Quy ước: `[ ]` chưa làm, `[~]` đang làm, `[x]` xong **và đã kiểm chứng**, `[!]` bị chặn (ghi lý do).

**Trạng thái (2026-12-23):** đang làm mục 1 và 2, 8 agent phụ chạy song song. Kế hoạch chung và phần ai làm file nào: `.work/PLAN.md`.
Repo public: https://github.com/ArrayPowerPlay/experiments-of-the-world (commit và push từng phần, chủ dự án cho phép 2026-12-23).
Xong mục 2 thì dừng cho chủ dự án duyệt hình.

## 0. Chốt với chủ dự án trước khi code
- [x] Tên repo, 3D, song ngữ, tham gia trực tiếp, làm một bài trước
- [x] Trang chủ: hàng sa bàn 3D theo dòng thời gian
- [x] Trang thí nghiệm: cảnh 3D toàn màn hình, câu chuyện ở bảng bên
- [x] Phong cách hình: tạm chọn sa bàn thủ công ấm áp, chốt hẳn ở cuối mục 2
- [x] Bài đầu tiên: Galileo và vật rơi
- [x] Công nghệ: React + Vite + React Three Fiber
- [x] Bốn nâng cấp cho bản đầu (mục 3)

## 1. Khởi tạo
- [~] Dựng dự án, lint, Vitest, Playwright
- [~] Xác nhận Playwright chụp được cảnh 3D (ảnh không bị đen)
- [~] Song ngữ Anh/Việt. Test: không thiếu chữ ở ngôn ngữ nào
- [x] `git init`, tạo repo public
- [ ] GitHub Actions đăng lên GitHub Pages

## 2. Bài mẫu Galileo: hình và chuyển động trước
Mục tiêu là có thứ để chủ dự án xem sớm. Chưa làm trang chủ, chưa viết nội dung dài.
- [x] Test rồi viết phép tính rơi: chân không, có không khí, vật rất nhẹ, độ cao rất nhỏ
- [~] Cảnh 3D: tháp, giàn thả, mặt đất, trời, ánh sáng, bóng đổ
- [x] Sáu vật thả, mỗi vật đúng chất liệu
- [x] Cảnh sống khi đứng yên: mây, cỏ, cây, bụi nắng
- [~] Vuốt cắt dây, cầm vật lên rồi thả, kéo giàn đổi độ cao. Chạy được bằng chuột, ngón tay và bàn phím
- [~] Rơi: bóng mờ theo thời gian, bụi, rung nhẹ, camera bám theo, tốc độ chậm
- [ ] Chụp nhiều thời điểm, tự xem và sửa
- [ ] **DỪNG: đưa chủ dự án xem, duyệt animation và chốt hẳn phong cách hình**

## 3. Hoàn thiện bài Galileo (sau khi hình được duyệt)
- [ ] Tham số, bốn nơi thả, khung cảnh đổi theo nơi
- [ ] Bước Đoán, giải thích theo kết quả vừa làm, thử thách
- [ ] Lời giải thích: một đoạn đủ chi tiết, kèm nút "Đào sâu" mở phần chi tiết có công thức
- [ ] "Người xưa tưởng / Thực tế": thế giới theo Aristotle và thế giới thật
- [ ] Quay chậm và xem lại từ nhiều góc máy
- [ ] Âm thanh: gió, dây đứt, tiếng chạm đất. Mặc định tắt, có nút bật
- [ ] Link chia sẻ giữ nguyên tham số. Test: mở link ra đúng tham số cũ
- [ ] Đọc nguồn thật rồi viết nội dung hai ngôn ngữ. Cần kiểm chứng:
  - Galileo có thả vật ở tháp Pisa không, chuyện này từ đâu ra (Viviani)
  - Simon Stevin thả bi chì ở Delft, sách in năm 1586
  - Philoponus nghi ngờ Aristotle từ thế kỷ 6
  - Apollo 15 thả búa và lông vũ năm 1971
- [ ] Nguồn đã mở được trang (2026-12-23), **chưa đọc nội dung**:
  - https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_15_feather_drop.html
  - https://plato.stanford.edu/entries/galileo/
  - https://plato.stanford.edu/entries/philoponus/
  - https://mathshistory.st-andrews.ac.uk/Biographies/Stevin/
- [ ] Bản nhẹ cho điện thoại, thông báo dễ hiểu khi máy không có WebGL
- [ ] E2E: người xem mở trang, cắt dây, thấy kết quả đúng với phép tính

## 4. Trang chủ
- [ ] Hàng sa bàn, camera bay vào bài, danh sách dạng chữ

## 5. Các bài tiếp theo
Mỗi bài: hình trước, chủ dự án duyệt, rồi mới viết nội dung.
- [ ] Eratosthenes
- [ ] Newton
- [ ] Young
- [ ] Mendel
- [ ] Rutherford

## Nâng cấp để sau
- [ ] Sổ tay thí nghiệm: tự ghi các lần đã làm, lưu trên máy người xem
- [ ] Con dấu sưu tập khi hoàn thành thử thách của từng bài
- [ ] Quả địa cầu: xem các thí nghiệm diễn ra ở đâu
- [ ] Chế độ trình chiếu cho giáo viên: chữ to, ẩn đáp án
