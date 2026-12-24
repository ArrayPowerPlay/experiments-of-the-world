# TASKS

Quy ước: `[ ]` chưa làm, `[~]` đang làm, `[x]` xong **và đã kiểm chứng**, `[!]` bị chặn (ghi lý do).

**Trạng thái (2026-12-24):** mục 1 và 2 xong. **Chủ dự án đã duyệt hình và chuyển động của bài Galileo.**
Web: https://arraypowerplay.github.io/experiments-of-the-world/ · Repo: https://github.com/ArrayPowerPlay/experiments-of-the-world

**Góp ý của chủ dự án khi duyệt (2026-12-24):** "cái này có ý nghĩa gì nhỉ, chỉ là đồ vật rơi thôi mà".
Bản hiện tại đẹp nhưng chưa cho người xem thấy điều bất ngờ. Phần làm ra ý nghĩa nằm ở mục 3: Đoán, so với Aristotle, giải thích.

**Phiên sau bắt đầu từ đây:**
1. Đọc `docs/decisions.md` trước khi chia việc.
2. Chủ dự án đã dặn phiên sau làm mục 5. **(đề xuất, chờ chốt)** làm phần cốt lõi của mục 3 trước, để có khuôn chung cho mọi bài.
3. Bài nào cũng phải trả lời được: người xem tưởng gì, thấy gì bất ngờ, và điều đó đổi thế giới ra sao.

## 0. Chốt với chủ dự án trước khi code
- [x] Tên repo, 3D, song ngữ, tham gia trực tiếp, làm một bài trước
- [x] Trang chủ: hàng sa bàn 3D theo dòng thời gian
- [x] Trang thí nghiệm: cảnh 3D toàn màn hình, câu chuyện ở bảng bên
- [x] Phong cách hình: sa bàn thủ công ấm áp, chốt hẳn 2026-12-24
- [x] Bài đầu tiên: Galileo và vật rơi
- [x] Công nghệ: React + Vite + React Three Fiber
- [x] Bốn nâng cấp cho bản đầu (mục 3)

## 1. Khởi tạo
- [x] Dựng dự án, lint, Vitest, Playwright
- [x] Xác nhận Playwright chụp được cảnh 3D (ảnh không bị đen)
- [x] Song ngữ Anh/Việt. Test: không thiếu chữ ở ngôn ngữ nào
- [x] `git init`, tạo repo public
- [x] GitHub Actions đăng lên GitHub Pages

## 2. Bài mẫu Galileo: hình và chuyển động trước
Mục tiêu là có thứ để chủ dự án xem sớm. Chưa làm trang chủ, chưa viết nội dung dài.
- [x] Test rồi viết phép tính rơi: chân không, có không khí, vật rất nhẹ, độ cao rất nhỏ
- [x] Cảnh 3D: tháp, giàn thả, mặt đất, trời, ánh sáng, bóng đổ
- [x] Sáu vật thả, mỗi vật đúng chất liệu
- [x] Cảnh sống khi đứng yên: mây, cỏ, cây, bụi nắng
- [x] Vuốt cắt dây, cầm vật lên rồi thả, kéo giàn đổi độ cao. Chạy được bằng chuột, ngón tay và bàn phím
- [x] Rơi: bóng mờ theo thời gian, bụi, rung nhẹ, camera bám theo, tốc độ chậm
- [x] Chụp nhiều thời điểm, tự xem và sửa
- [x] **DỪNG: đưa chủ dự án xem, duyệt animation và chốt hẳn phong cách hình** (duyệt 2026-12-24)

Còn yếu, không cản việc duyệt, sửa khi tiện:
- [ ] Chưa đo độ mượt trên máy có card đồ hoạ thật và trên điện thoại thật
- [ ] Mây chưa đổ bóng xuống cỏ. Nhìn thật gần thì cỏ mỏng, chim giống giấy gấp
- [ ] Bóng mờ của lông vũ và bóng bàn hơi nhạt trên nền đá sáng
- [ ] Chọn vật mới ngay khi vừa mở trang có thể khựng một nhịp
- [ ] Điện thoại xoay ngang: dòng gợi ý che đỉnh tháp cho tới thao tác đầu tiên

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

## 5. Các thí nghiệm tiếp theo (phiên sau làm)
Mỗi bài: hình và thao tác trước, chủ dự án duyệt, rồi mới viết nội dung. Thao tác chính đã chốt trong `CLAUDE.md`;
cảnh, thử thách và thứ tự làm ở dưới là **(đề xuất)**, hỏi chủ dự án trước khi làm.

### 5.0 Chuẩn bị, làm trước bài thứ hai
- [ ] Tách phần dùng chung khỏi bài Galileo: `Lights.tsx` đang đọc vị trí mặt trời và kích thước từ `galileo/layout.ts`,
  `noise.ts` đang nằm trong `galileo/scene/life`, camera và thanh dụng cụ đang gắn với Galileo
- [ ] Khung trang thí nghiệm dùng chung: thêm bài mới là thêm một thư mục và một đường dẫn, không sửa khung
- [ ] Chuyển đi lại được giữa các bài, chỉ tải cảnh đang xem

### 5.1 Eratosthenes đo Trái Đất
- [ ] Phép tính: góc bóng cọc từ độ cao mặt trời; chu vi = khoảng cách × 360 / góc. Test cả góc gần 0
- [ ] Cảnh (đề xuất): Alexandria và Syene trên cùng một mặt đất cong, một bên cọc có bóng, một bên giếng sáng tới đáy
- [ ] Tay làm: kéo mặt trời, bóng cọc đổi theo ngay. Chỉnh thêm: khoảng cách hai thành phố
- [ ] Thử thách (đề xuất): tìm lúc giếng không có bóng; đo ra chu vi gần đúng; thử với mặt đất phẳng xem vô lý ở đâu
- [ ] Kiểm chứng: số đo gốc, đơn vị stadion dài bao nhiêu, chuyện cái giếng lấy từ nguồn nào

### 5.2 Newton và lăng kính
- [ ] Phép tính: khúc xạ theo định luật Snell, chiết suất đổi theo màu, phản xạ toàn phần. Test góc lệch nhỏ nhất
- [ ] Cảnh (đề xuất): căn phòng tối, một tia nắng lọt qua lỗ cửa chớp, bụi bay trong tia sáng, dải màu trên tường
- [ ] Tay làm: xoay lăng kính, đặt thêm lăng kính thứ hai. Chỉnh thêm: loại kính
- [ ] Thử thách (đề xuất): gộp dải màu lại thành ánh sáng trắng; tách riêng một màu xem có đổi màu nữa không
- [ ] Kiểm chứng: năm làm và năm công bố, chiết suất từng loại kính, người thời đó nghĩ màu từ đâu ra

### 5.3 Young và hai khe
- [ ] Phép tính: vân giao thoa hai khe có tính bề rộng khe; che một khe thì còn vân nhiễu xạ một khe
- [ ] Cảnh (đề xuất): bàn quang học bằng gỗ và đồng, sóng sáng lan ra thấy được, vân hiện trên màn
- [ ] Tay làm: che một khe, kéo hai khe xa gần. Chỉnh thêm: màu ánh sáng
- [ ] Thử thách (đề xuất): làm vân mất đi; làm vân thưa gấp đôi; đoán màu nào cho vân thưa nhất
- [ ] Kiểm chứng: Young thật ra đã làm với hai khe hay với một tấm thẻ mỏng, năm nào
- [ ] Ghi rõ trên trang: sóng được vẽ to và chậm hơn thật rất nhiều

### 5.4 Mendel và đậu Hà Lan
- [ ] Phép tính: chọn ngẫu nhiên một nửa từ mỗi cây bố mẹ, có hạt giống ngẫu nhiên để test lặp lại được
- [ ] Cảnh (đề xuất): vườn tu viện, luống đậu leo giàn, hoa, quả đậu tách ra được
- [ ] Tay làm: quét phấn hoa từ cây này sang cây kia, bóc vỏ đậu ra đếm. Chỉnh thêm: số lần lai
- [ ] Thử thách (đề xuất): làm hạt xanh biến mất rồi hiện lại ở đời sau; đếm đủ nhiều để thấy gần 3:1
- [ ] Kiểm chứng: số hạt Mendel đếm được, năm công bố, tranh luận về số liệu quá đẹp

### 5.5 Rutherford và lá vàng
- [ ] Phép tính: tán xạ Coulomb, góc lệch theo khoảng cách ngắm. So kiểu "bánh mận" với kiểu có hạt nhân
- [ ] Cảnh (đề xuất): phòng thí nghiệm tối, nguồn hạt bọc chì, lá vàng, màn phát sáng chớp từng điểm. Phóng to vào trong nguyên tử
- [ ] Tay làm: ngắm và bắn hạt. Chỉnh thêm: kiểu nguyên tử, số hạt
- [ ] Thử thách (đề xuất): bắn được một hạt bật ngược lại; chọn kiểu nguyên tử khớp với kết quả đếm
- [ ] Kiểm chứng: vai trò của Geiger và Marsden, năm làm và năm công bố, tỉ lệ hạt bật ngược
- [ ] Ghi rõ trên trang: hạt nhân được vẽ to hơn thật rất nhiều

### Chung cho mỗi bài
- [ ] Phép tính viết test trước, số liệu ghi nguồn vào `docs/sources.md`, nguồn phải mở đọc thật
- [ ] Chạy được bằng chuột, ngón tay và bàn phím
- [ ] Chụp nhiều thời điểm, Anh/Việt, 1440px và 390px, tự mở ảnh ra xem
- [ ] E2E trên bản đăng web
- [ ] **DỪNG cho chủ dự án duyệt hình** trước khi viết nội dung

Đợt sau nữa: con lắc Foucault, John Snow và dịch tả, Pasteur, Faraday, Michelson–Morley.

## Nâng cấp để sau
- [ ] Sổ tay thí nghiệm: tự ghi các lần đã làm, lưu trên máy người xem
- [ ] Con dấu sưu tập khi hoàn thành thử thách của từng bài
- [ ] Quả địa cầu: xem các thí nghiệm diễn ra ở đâu
- [ ] Chế độ trình chiếu cho giáo viên: chữ to, ẩn đáp án
