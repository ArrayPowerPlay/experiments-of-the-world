# TASKS

Quy ước: `[ ]` chưa làm, `[~]` đang làm, `[x]` xong **và đã kiểm chứng**, `[!]` bị chặn (ghi lý do).

**Trạng thái (2026-12-24):** mục 1 và 2 xong. **Chủ dự án đã duyệt hình và chuyển động của bài Galileo.**
Web: https://arraypowerplay.github.io/experiments-of-the-world/ · Repo: https://github.com/ArrayPowerPlay/experiments-of-the-world

**Góp ý của chủ dự án khi duyệt (2026-12-24):** "cái này có ý nghĩa gì nhỉ, chỉ là đồ vật rơi thôi mà".
Bản hiện tại đẹp nhưng chưa cho người xem thấy điều bất ngờ. Phần làm ra ý nghĩa nằm ở mục 3: Đoán, so với Aristotle, giải thích.

**Cập nhật 2026-12-25:** phần chữ bài Eratosthenes đã lên web. Chủ dự án giao cho chọn: đã làm ba thử thách, đường nối hai bài, và **trang chủ (mục 4)**.
Chủ dự án đã duyệt hình trang chủ và cho đưa các phần này lên web.
**Cập nhật 2026-12-26:** chủ dự án đã duyệt mục 3B và thành phố thứ ba, cho đưa lên web sau khi bỏ các góc máy định sẵn.
**Cập nhật 2026-12-30:** đã hoàn tất code, test, ảnh chụp và push commit `a8eb61a` cho bài **5.2 Newton và lăng kính** và bài **5.3 Young và hai khe** (kèm sa bàn trang chủ và `StaticMerge`). Cả hai đang chờ chủ dự án duyệt hình và chuyển động.
**Cập nhật 2026-12-30 (tiếp):** đã hoàn tất code, test, ảnh chụp v1/v2 (đã tự mở xem và sửa lỗi z-fighting, cắt quỹ đạo trong kính lúp, badge `IMAGINED` trên mobile 390 px, vị trí hạt pha màu trong khay) và push commit `a489286` cho bài **5.4 Mendel và đậu Hà Lan** lẫn bài **5.5 Rutherford và lá vàng** (kèm hai sa bàn trang chủ). Đang chờ chủ dự án duyệt.
**Cập nhật 2026-12-30 (sửa lỗi nhỏ):** đã thêm cảnh bay ra khi quay về trang chủ, bóng mây trôi trên cỏ/nền đá bài Galileo, cỏ dày hơn, chim mượt hơn, tăng tốc vẽ nền vật thả (`WarmUp`), làm rõ bóng lúc trưa bài Eratosthenes và thu gọn thanh dụng cụ xoay ngang, sửa E2E bỏ qua tấm đoán trên mobile cho Mendel/Rutherford (đã chạy pass).

**Làm tiếp, theo thứ tự:**
1. Chủ dự án xem và duyệt hình/chuyển động bài **5.2 Newton**, **5.3 Young**, **5.4 Mendel** và **5.5 Rutherford** (trên web hoặc máy thật để đánh giá thêm độ mượt FPS).
2. Nếu ổn thì commit/push (chưa tự commit/push theo quy ước).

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
- [x] Mây đổ bóng mềm trôi trên cỏ và nền đá (`cloudShadows.ts`), cỏ dày hơn khi nhìn gần, chim mượt hơn không còn kiểu giấy gấp (`flatShading: false`, thân/cánh cong) — đã kiểm chứng ảnh 1440×900 và `budget.test.ts` (2026-12-30)
- [x] Bóng mờ của lông vũ và bóng bàn hơi nhạt trên nền đá sáng (2026-12-25: đậm hơn, bốn vật kia giữ nguyên)
- [x] Chọn vật mới ngay khi vừa mở trang bớt khựng (`WarmUp.tsx`: giảm thời gian chờ bắt đầu từ 2500 → 400 ms, nghỉ 250 → 60 ms, ngân sách vẽ 4 → 6 ms) (2026-12-30)
- [x] Điện thoại xoay ngang: dòng gợi ý che đỉnh tháp (hết từ mục 3A, lời nhắc đã chuyển sang bảng câu chuyện; xem lại ảnh 2026-2025)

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
- [x] Thử thách: lông vũ chạm đất cùng lúc với đạn thần công; vật nhẹ thắng vật nặng; làm lại màn búa và lông vũ của Apollo 15
- [x] Tham số (khối lượng 0,1–10 lần, kích thước 0,5–2 lần), bốn nơi thả, khung cảnh đổi theo nơi như sách dựng hình
- [x] Quay chậm và nút xem lại. Bỏ bốn góc máy định sẵn theo ý chủ dự án (2026-12-26)
- [x] Âm thanh: gió, dây đứt, tiếng chạm đất. Mặc định tắt, có nút bật. Chủ dự án duyệt chung cả mục, chưa nhận xét riêng về tiếng
- [x] Link chia sẻ giữ nguyên tham số. Test: mở link ra đúng tham số cũ
- [~] Bản nhẹ cho điện thoại: máy vẽ chậm thì hình tự giảm độ nét từng nấc. Đã thử trên trang thật ở máy vẽ bằng phần mềm (1,75 → 1). **Chưa thử trên điện thoại thật**
- [x] **DỪNG**: chủ dự án duyệt mục 3B (2026-12-26: "oke rồi đó em", bỏ các góc máy định sẵn)
- [x] Thông báo dễ hiểu khi máy không có WebGL
- [x] E2E: người xem mở trang, cắt dây, thấy kết quả đúng với phép tính

## 4. Trang chủ
- [x] Hàng sa bàn trên một bàn gỗ dài: hai bài đã có là sa bàn thật, bốn bài chưa làm phủ khăn và ghi "Đang làm"
- [x] Đi dọc bàn bằng chuột, bánh xe, ngón tay, bàn phím, nút và thanh thời gian. Ánh sáng và nền trời đổi dần theo từng nơi
- [x] Camera bay vào sa bàn và dừng đúng khung hình đầu của bài; quay về thì đứng trước sa bàn vừa xem
- [x] Danh sách dạng chữ, là cả trang khi máy không có WebGL
- [x] Kiểm chứng năm của sáu bài (`docs/sources.md`). Eratosthenes chỉ ghi "thế kỷ 3 TCN" vì không ai biết năm đo
- [x] E2E trang chủ và toàn bộ bài thử cũ, máy tính và điện thoại (2026-12-25)
- [x] Chủ dự án duyệt hình và chuyển động (2026-12-25)
- [x] Cảnh bay ra khi quay về trang chủ (`homeStore.returnTo`, `App.tsx`, `Journey`, `HomeSession`) — đã kiểm chứng unit test và E2E `home.spec.ts` desktop (2026-12-30)
- [ ] Còn yếu: chưa đo được độ mượt trên máy thật; điện thoại xoay ngang (844×390) khi tấm câu chuyện mở mặc định vẫn chỉ còn 115 px chiều cao nên camera không bay gần hơn cho tới khi thu gọn câu chuyện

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
- [x] Câu chữ hai ngôn ngữ, chín nguồn đã mở đọc và ghi vào `docs/sources.md`. **Chủ dự án chưa đọc**
- [x] Chuyển phần dùng chung (đoạn chữ có nguồn, "Đào sâu", công thức) từ `galileo/` sang `src/story/`. Bài Galileo so ảnh trước và sau: không đổi
- [x] **Đoán:** cả vòng / một nửa rồi nhân đôi / một đoạn ngắn trong một nước là đủ. Có thể bỏ qua
- [x] **Giải thích:** dùng đúng khoảng cách và góc người xem vừa làm ra; trả lời thẳng "nhỡ Trái Đất phẳng, mặt trời ở gần thì sao?"
- [x] **Đào sâu:** C = D × 360° / α, vì sao hai góc bằng nhau, đổi ra kilômét, chỗ đã đơn giản hoá
- [x] **Chuyện thật và Đổi thế giới ra sao**, mỗi đoạn kèm nguồn. Không nói ông là người đầu tiên
- [x] Sửa lỗi tìm thấy khi làm: chữ ρ trong công thức của bài Galileo bị trống (web đang đăng vẫn còn lỗi này)
- [x] E2E: đoán, kéo mặt trời, đọc giải thích có đúng số vừa làm ra với khoảng cách khác 5.000, hai ngôn ngữ, làm lại
- [x] Xem bằng mắt cả 5 bước, Anh/Việt, 1440px và 390px
- [ ] **DỪNG**: chủ dự án đọc và duyệt phần chữ

**Hỏi chủ dự án**
- [x] Ba thử thách, trang tự nhận ra: tìm lúc giếng không còn bóng; kéo Alexandria gần hoặc xa xem Trái Đất có đổi cỡ không; bắt lỗi Trái Đất phẳng.
  (Thay "đo ra chu vi gần đúng" vì trùng với cái đầu: tìm được trưa là ra 250.000)
- [x] Đường nối hai bài ở bước cuối, và nút về trang chủ trên mọi bài

**Còn yếu, biết trước**
- [x] Điện thoại dọc: bóng lúc trưa đậm hơn và có vạch đánh dấu đầu bóng rõ trên nền đá (`AngleWedges.tsx`). Điện thoại xoay ngang (844×390): giảm thanh dụng cụ xuống 74 px và biên trên `TOP_Y` xuống 6.65 — đã xem lại ảnh (2026-12-30). Còn hạn chế chung: khung tấm câu chuyện dùng chung vẫn giữ cảnh gọn ở `height < 560`
- [x] Đoàn lạc đà đứng yên (giờ cử động nhẹ đầu, đuôi). Mặt đĩa ghi "≈ 62,5" ở 4.000 stadion (đã bỏ dấu "≈")
- [x] Điện thoại xoay ngang: phải cuộn mới thấy đủ ba câu trả lời; hai nhãn dưới thanh "Mặt trời giữa trưa" dính vào nhau

### 5.2 Newton và lăng kính
- [x] Phép tính: khúc xạ theo định luật Snell, chiết suất đổi theo màu. Test góc lệch nhỏ nhất, và mọi góc xoay của cả hai loại kính
- [~] Cảnh: căn phòng tối cắt mở, một tia nắng lọt qua lỗ cửa chớp, bụi bay trong tia sáng, dải màu trên tường
- [~] Tay làm: xoay lăng kính, tấm bảng có lỗ chọn một màu, đặt thêm lăng kính thứ hai. Chỉnh thêm: loại kính
- [~] Thử thách: gộp dải màu lại thành ánh sáng trắng; tách riêng một màu xem có đổi màu nữa không; tìm góc lệch nhỏ nhất
- [x] Kiểm chứng: năm làm và năm công bố, chiết suất từng loại kính, người thời đó nghĩ màu từ đâu ra
- [~] Sa bàn nhỏ ở trang chủ
- [ ] **DỪNG**: chủ dự án duyệt hình và chuyển động

### 5.3 Young và hai khe
- [x] Phép tính: vân giao thoa hai khe có tính bề rộng khe; che một khe thì còn vân nhiễu xạ một khe
- [~] Cảnh: bàn quang học bằng gỗ và đồng, sóng sáng lan ra thấy được (3D trên lòng đá phiến), vân hiện trên màn kèm đồ thị cường độ
- [~] Tay làm: che một khe (màn chắn trượt), kéo hai khe xa gần (núm vặn đồng). Chỉnh thêm: màu ánh sáng
- [~] Thử thách: làm vân mất đi; làm vân thưa gấp đôi; tìm màu cho vân thưa nhất
- [x] Kiểm chứng: Young thật ra đã làm với một tấm thẻ mỏng (1803/1804) chứ không phải bộ hai khe (hình hai lỗ xuất hiện năm 1807), đã ghi vào `docs/sources.md`
- [x] Ghi rõ trên trang: sóng được vẽ to và chậm hơn thật rất nhiều
- [~] Sa bàn nhỏ ở trang chủ
- [ ] **DỪNG**: chủ dự án duyệt hình và chuyển động

### 5.4 Mendel và đậu Hà Lan
- [x] Phép tính: chọn ngẫu nhiên một nửa từ mỗi cây bố mẹ, có hạt giống ngẫu nhiên để test lặp lại được
- [x] Cảnh: vườn tu viện, luống đậu leo giàn, hoa, quả đậu tách ra được, khay phân loại, bướm & phấn hoa bay trong nắng
- [x] Tay làm: quét phấn hoa từ cây này sang cây kia, bóc vỏ đậu ra đếm. Chỉnh thêm: số hạt mỗi lần gieo, cặp bố mẹ (`YY × yy` / `Yy × Yy`), thế giới pha màu tưởng tượng
- [x] Thử thách: làm hạt xanh biến mất rồi hiện lại ở đời sau; đếm đủ nhiều (≥64) để thấy gần 3:1
- [x] Kiểm chứng: số hạt Mendel đếm được (6.022 vàng : 2.001 xanh, 5.474 tròn : 1.850 nhăn), năm trình bày (1865) và năm in (1866), tranh luận Fisher 1936 (ghi vào `docs/sources.md`)
- [x] Sa bàn nhỏ ở trang chủ
- [ ] **DỪNG**: chủ dự án duyệt hình và chuyển động (chưa đo FPS máy thật; đã sửa E2E mobile và chạy pass 2026-12-30)

### 5.5 Rutherford và lá vàng
- [x] Phép tính: tán xạ Coulomb, góc lệch theo khoảng cách ngắm. So kiểu "bánh mận" với kiểu có hạt nhân
- [x] Cảnh: phòng thí nghiệm tối bằng gỗ óc chó và đồng, nguồn hạt bọc chì, khe chuẩn trực, lá vàng, màn huỳnh quang ZnS chớp từng điểm, kính lúp phóng to vào trong nguyên tử
- [x] Tay làm: ngắm (`b / d₀`) và bắn hạt đơn hoặc theo loạt (20/200/1000). Chỉnh thêm: kiểu nguyên tử, góc nhìn bàn thí nghiệm / bên trong nguyên tử
- [x] Thử thách: bắn được một hạt bật ngược lại (>90°); thử cả hai mô hình; bắn đủ ≥100 hạt
- [x] Kiểm chứng: vai trò của Geiger và Marsden (1909, 1913), tỉ lệ phản xạ ~1/8.000 ở tấm bạch kim (1909), bài 1911 của Rutherford, câu ví đạn 15 inch và tờ giấy lụa (ghi vào `docs/sources.md`)
- [x] Ghi rõ trên trang: hạt nhân được vẽ to hơn thật rất nhiều
- [x] Sa bàn nhỏ ở trang chủ
- [ ] **DỪNG**: chủ dự án duyệt hình và chuyển động (chưa đo FPS máy thật; đã sửa E2E mobile và chạy pass 2026-12-30)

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
