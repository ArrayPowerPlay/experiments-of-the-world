# TASKS

Quy ước: `[ ]` chưa làm, `[~]` đang làm, `[x]` xong **và đã kiểm chứng**, `[!]` bị chặn (ghi lý do).

**Trạng thái (2026-12-24):** mục 1 và 2 xong. **Chủ dự án đã duyệt hình và chuyển động của bài Galileo.**
Web: https://arraypowerplay.github.io/experiments-of-the-world/ · Repo: https://github.com/ArrayPowerPlay/experiments-of-the-world

**Góp ý của chủ dự án khi duyệt (2026-12-24):** "cái này có ý nghĩa gì nhỉ, chỉ là đồ vật rơi thôi mà".
Bản hiện tại đẹp nhưng chưa cho người xem thấy điều bất ngờ. Phần làm ra ý nghĩa nằm ở mục 3: Đoán, so với Aristotle, giải thích.

**Cập nhật 2026-12-24:** mục 3A và 5.0 xong. Bài Eratosthenes (5.1): **chủ dự án đã duyệt hình và thao tác**, đã lên web ở `#/eratosthenes`
(chưa có nút dẫn tới từ bài Galileo).

**Phiên sau làm, theo thứ tự:**
1. Đọc `.work/handoff/START.md` (trên máy này, phần Progress ở cuối), mở skill `diorama-animation` và `frontend-design`, đọc `docs/decisions.md`.
2. Mục 5.1, phần chữ của bài Eratosthenes: danh sách việc nằm ngay ở mục đó. Xong thì dừng cho chủ dự án đọc.
3. Hỏi chủ dự án các câu ở cuối mục 5.1, rồi mục 3B và mục 4 (trang chủ) chen vào lúc nào.
4. Commit, push: hỏi lại mỗi lần. Lần cho phép ngày 2026-12-24 chỉ gồm bản có hình và thao tác của bài Eratosthenes.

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

## 3. Hoàn thiện bài Galileo

### 3A. Ba phần làm ra ý nghĩa (phiên sau làm trước tiên)
Mục tiêu: người xem đi từ "chỉ là đồ vật rơi thôi mà" tới "ủa, sao lại thế?" rồi "à, ra vậy".

**Mạch câu chuyện**
- **Điều bất ngờ:** đạn thần công nặng gấp khoảng 86 lần đạn súng hoả mai, thả từ 40 m chỉ chạm đất sớm hơn khoảng 0,03 giây.
- **Vì sao:** vật nặng bị kéo mạnh hơn, nhưng cũng khó làm cho nhanh lên hơn, giống xe tải chở đầy khó đẩy hơn xe đạp. Hai điều bù nhau.
- **Lông vũ rơi chậm** là do không khí cản nhiều so với sức nặng của nó. Không có không khí thì nó rơi cùng lúc với đạn thần công.
- **Đổi thế giới ra sao:** điều nghe rất hợp lý vẫn có thể sai, phải thử mới biết. Về sau, việc mọi vật rơi như nhau là một điểm xuất phát
  để Einstein nghĩ ra thuyết tương đối rộng.

**Việc cần làm**
- [x] **Đoán trước:** mở bài là hỏi vật nào chạm đất trước, có đáp án "cùng lúc". Chọn xong mới mời cắt dây. Có thể bỏ qua.
  Đoán sai thì nói vì sao đoán vậy là dễ hiểu, không chê
- [x] **"Thế giới theo Aristotle":** bật lên thì vật nặng rơi nhanh theo tỉ lệ khối lượng, đặt cạnh thế giới thật để thấy vô lý.
  Luôn ghi rõ đây là thế giới tưởng tượng. Phép tính viết test trước
- [x] **Lời giải thích sau khi rơi:** một đoạn luôn hiện, không công thức, dùng đúng vật, độ cao và thời gian người xem vừa làm ra, so với điều đã đoán.
  Trả lời thẳng câu "nặng hơn thì phải bị kéo mạnh hơn chứ?"
- [x] Nút "Đào sâu": công thức, ý nghĩa từng ký hiệu, ví dụ thay số, chỗ đã đơn giản hoá (vật vẽ to hơn thật, bỏ qua lực đẩy của không khí)
- [x] Phần "Chuyện thật" và "Đổi thế giới ra sao", kèm nguồn
- [x] Bảng câu chuyện bên phải, điện thoại là tấm kéo từ dưới lên, thu gọn được, không che chỗ vật rơi. Làm thành khung dùng lại cho mọi bài
- [x] Đọc nguồn thật rồi viết nội dung hai ngôn ngữ. Cần kiểm chứng:
  - Galileo có thả vật ở tháp Pisa không, chuyện này từ đâu ra (Viviani)
  - Simon Stevin thả bi chì ở Delft, sách in năm 1586
  - Philoponus nghi ngờ Aristotle từ thế kỷ 6
  - Apollo 15 thả búa và lông vũ năm 1971
  - Aristotle thật ra nói gì về vật nặng và vật nhẹ, ý đó được tin bao lâu
  - Lập luận buộc hai vật vào nhau của Galileo, nằm trong sách nào
  - Einstein và việc mọi vật rơi như nhau
- [x] Bốn nguồn ban đầu, đã đọc nội dung cùng các nguồn khác (ghi ở `docs/sources.md`):
  - https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_15_feather_drop.html
  - https://plato.stanford.edu/entries/galileo/
  - https://plato.stanford.edu/entries/philoponus/
  - https://mathshistory.st-andrews.ac.uk/Biographies/Stevin/
- [x] E2E: đoán, cắt dây, đọc giải thích có đúng con số vừa ra; bật thế giới Aristotle thấy kết quả khác
- [x] Xem bằng mắt: Anh/Việt, 1440px và 390px
- [x] **DỪNG: đưa chủ dự án xem.** Chủ dự án xem ngày 2026-12-24: "anh thấy có vẻ ok rồi"

Còn yếu, chủ dự án giao em tự soát và sửa nếu cần (2026-12-24):
- [x] Thế giới tưởng tượng, lông vũ thả từ 10 m: bóng mờ đè lên hình vẽ nhỏ trên giấy, một sợi dây cắt qua chữ
- [x] Điện thoại hẹp 360 px: chữ "Right rope" sát khoen trên thẻ giấy
- [x] Điện thoại xoay ngang (844x390): thấy đủ cảnh nhưng tháp nhỏ, vì thanh dụng cụ chiếm nhiều chỗ
- [ ] Chưa đo độ mượt của cuộn giấy và camera trên máy có card đồ hoạ thật

### 3B. Phần còn lại
- [ ] Thử thách: lông vũ chạm đất cùng lúc với đạn thần công; vật nhẹ thắng vật nặng; làm lại màn búa và lông vũ của Apollo 15
- [ ] Tham số, bốn nơi thả, khung cảnh đổi theo nơi
- [ ] Quay chậm và xem lại từ nhiều góc máy
- [ ] Âm thanh: gió, dây đứt, tiếng chạm đất. Mặc định tắt, có nút bật
- [ ] Link chia sẻ giữ nguyên tham số. Test: mở link ra đúng tham số cũ
- [ ] Bản nhẹ cho điện thoại
- [x] Thông báo dễ hiểu khi máy không có WebGL
- [x] E2E: người xem mở trang, cắt dây, thấy kết quả đúng với phép tính

## 4. Trang chủ
- [ ] Hàng sa bàn, camera bay vào bài, danh sách dạng chữ

## 5. Các thí nghiệm tiếp theo (làm sau mục 3A)
Mỗi bài: hình và thao tác trước, chủ dự án duyệt, rồi mới viết nội dung. Thao tác chính đã chốt trong `CLAUDE.md`;
cảnh và thử thách ở dưới là **(đề xuất)**, hỏi chủ dự án trước khi làm.

### 5.0 Chuẩn bị, làm trước bài thứ hai
- [x] Tách phần dùng chung khỏi bài Galileo: `Lights.tsx` đang đọc vị trí mặt trời và kích thước từ `galileo/layout.ts`,
  `noise.ts` đang nằm trong `galileo/scene/life`, camera và thanh dụng cụ đang gắn với Galileo
- [x] Khung trang thí nghiệm dùng chung: thêm bài mới là thêm một thư mục và một đường dẫn, không sửa khung
- [x] Chuyển đi lại được giữa các bài, chỉ tải cảnh đang xem

### 5.1 Eratosthenes đo Trái Đất
**Đã duyệt 2026-12-24**
- Người xem tưởng: muốn đo cả Trái Đất thì phải đi vòng quanh nó.
- Bất ngờ: chỉ cần bóng một cây cọc. Cùng buổi trưa, nắng chiếu thẳng xuống đáy giếng ở Syene, còn ở Alexandria bóng nghiêng 7,2°,
  tức 1/50 vòng tròn. Lấy 5.000 stadion nhân 50 là ra chu vi 250.000 stadion.
- Đổi thế giới: con người biết được cỡ của cả hành tinh bằng hình học, không cần rời Ai Cập.
- Không ai chắc 1 stadion dài bao nhiêu: ghi kết quả là khoảng 39.000–46.000 km (thật là khoảng 40.000 km), không chọn riêng con số đẹp nhất.
- Có nút "Trái Đất phẳng" và thành phố thứ ba, vì chỉ hai cái bóng thì chưa loại được Trái Đất phẳng.
- Vẽ mặt đất cong hơn thật cho dễ thấy, và ghi rõ điều đó trên trang.

- [x] Phép tính: góc bóng cọc từ độ cao mặt trời; chu vi = khoảng cách × 360 / góc. Test cả góc gần 0
- [x] (chủ dự án duyệt hình 2026-12-24) Cảnh: Alexandria và Syene trên cùng một mặt đất cong, một bên cọc có bóng, một bên giếng sáng tới đáy
- [x] (chủ dự án duyệt thao tác 2026-12-24) Tay làm: kéo mặt trời, bóng cọc đổi theo ngay. Chỉnh thêm: khoảng cách hai thành phố
- [x] Kiểm chứng (docs/sources.md): số đo gốc, đơn vị stadion dài bao nhiêu, chuyện cái giếng lấy từ nguồn nào
- [x] Kiểm tra: test nhỏ, E2E cả hai bài trên máy tính và điện thoại, xem ảnh Anh/Việt ở 1440px và 390px

**Phiên sau: phần chữ** (hình và thao tác giữ nguyên)
- [ ] Câu chữ hai ngôn ngữ đã soạn ở `.work/PLAN-5.1-STORY.md` (trên máy này), chủ dự án chưa đọc. Việc dở của agy lưu ở `.work/backup/era-story/`,
  gồm các nguồn đã tìm thêm; mở đọc lại từng nguồn rồi mới ghi vào `docs/sources.md`
- [ ] Chuyển phần dùng chung (`SourcedText`, `DigDeeper`, `Formula`, kiểu dữ liệu nội dung) từ `galileo/` sang `src/story/`. Bài Galileo không đổi gì
- [ ] **Đoán:** muốn biết một vòng quanh Trái Đất dài bao nhiêu, phải đi đo bao nhiêu phần của vòng đó?
  Cả vòng / một nửa rồi nhân đôi / một đoạn ngắn trong một nước là đủ. Có thể bỏ qua
- [ ] **Giải thích:** dùng đúng khoảng cách và góc người xem vừa làm ra, ví dụ chiếc bánh tròn; trả lời thẳng "nhỡ Trái Đất phẳng, mặt trời ở gần thì sao?"
- [ ] **Đào sâu:** C = D × 360° / α, vì sao hai góc bằng nhau, đổi ra kilômét là 39.000–46.000, chỗ đã đơn giản hoá.
  Phải nói rõ: cọc thứ hai ở Syene là mình thêm; Trái Đất mô hình được cho sẵn 250.000 stadion nên cảnh cho thấy cách tính chứ không chứng minh
- [ ] **Chuyện thật và Đổi thế giới ra sao**, mỗi đoạn kèm nguồn đã mở đọc. Không nói ông là người đầu tiên: Aristotle đã chép con số 400.000 stadion
- [ ] E2E: đoán, kéo mặt trời, đọc giải thích có đúng số vừa làm ra với khoảng cách khác 5.000, hai ngôn ngữ, làm lại
- [ ] Xem bằng mắt cả 5 bước, Anh/Việt, 1440px và 390px. **DỪNG** cho chủ dự án đọc

**Hỏi chủ dự án**
- [ ] Thử thách (đề xuất): tìm lúc giếng không có bóng; đo ra chu vi gần đúng; thử với mặt đất phẳng xem vô lý ở đâu
- [ ] Bài Galileo có cần nút dẫn sang bài này không, hay đợi trang chủ (mục 4)

**Còn yếu, biết trước**
- [ ] Điện thoại xoay ngang (844x390): cảnh nhỏ. Điện thoại dọc: bóng lúc trưa rất ngắn, phải nhìn miếng vàng và con số
- [ ] Đoàn lạc đà đứng yên. Mặt đĩa ghi "≈ 62,5" ở 4.000 stadion dù số này đúng hẳn, nên bỏ dấu "≈"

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
- [ ] Trước khi code, viết ra ba câu và cho chủ dự án xem: người xem tưởng gì, thấy gì bất ngờ, điều đó đổi thế giới ra sao
- [ ] Có đủ ba phần như mục 3A: đoán trước, "Người xưa tưởng / Thực tế", giải thích bằng kết quả vừa làm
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
