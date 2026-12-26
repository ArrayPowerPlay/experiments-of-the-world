# experiments-of-the-world

Web tĩnh, song ngữ Anh/Việt, dựng lại những thí nghiệm nổi tiếng bằng cảnh 3D sống động để người xem **tự tay làm**.
Repo public trên GitHub, đăng bằng GitHub Pages. Danh sách việc nằm ở `TASKS.md`.

Trong file này, mục nào ghi **(đề xuất)** là chủ dự án chưa chốt: hỏi lại trước khi làm theo.
Chỉ bắt đầu viết code khi chủ dự án nói rõ là làm. Góp ý hay chữ "ừ" chưa phải là lệnh làm.

## Đã chốt (2026-12-23)
- Tên repo: `experiments-of-the-world`.
- Hình và animation là **3D**, phải **thật đẹp và sống động**. Đây là tiêu chí quan trọng nhất.
- Người xem đổi được tham số và **tham gia trực tiếp**: bấm, cầm, kéo, thả ngay trên cảnh. Thanh kéo chỉ để chỉnh thêm.
- Song ngữ Anh/Việt, người xem tự chọn.
- Làm **một bài trước**, chủ dự án xem và duyệt animation rồi mới làm bài khác.
- Trang chủ là hàng sa bàn 3D theo dòng thời gian. Trang thí nghiệm là cảnh 3D toàn màn hình, câu chuyện ở bảng bên.
- Bài đầu tiên: Galileo và vật rơi.
- Công nghệ: React + Vite + React Three Fiber.
- Bản đầu có bốn nâng cấp: "Người xưa tưởng / Thực tế", quay chậm và xem lại nhiều góc, âm thanh, link chia sẻ giữ tham số.
- Lời giải thích phải **chi tiết và dễ hiểu** (xem mục "Lời giải thích").

- Phong cách hình: sa bàn thủ công ấm áp. Chốt hẳn ngày 2026-12-24, sau khi chủ dự án xem bản đầu của bài Galileo.

## Bố cục

### Trang chủ: hàng sa bàn 3D theo dòng thời gian
- Mỗi thí nghiệm là một **sa bàn** nhỏ nổi giữa không gian, có cảnh và ánh sáng riêng của thời đó.
- Cuộn hoặc vuốt để đi từ xưa tới nay. Sa bàn ở giữa sáng lên và chuyển động nhẹ, kèm năm, tên và câu hỏi.
- Bấm vào thì camera bay thẳng vào sa bàn và thành trang thí nghiệm, không có cảm giác tải trang mới.
- Có thêm danh sách dạng chữ để tìm nhanh, dùng bằng bàn phím và dùng khi máy không có WebGL.

### Trang thí nghiệm: cảnh 3D chiếm toàn màn hình
- **Giữa:** cảnh 3D. Xoay, thu/phóng được, vật nào cầm được thì sáng nhẹ khi rê tới.
- **Dưới:** thanh dụng cụ gồm tham số, phát/dừng, tốc độ, làm lại.
- **Bên phải** (điện thoại: tấm kéo từ dưới lên): câu chuyện theo 5 bước, thu gọn được.
  1. **Đoán:** chọn đáp án trước khi làm.
  2. **Làm:** tự tay làm trên cảnh.
  3. **Chuyện gì vừa xảy ra:** giải thích chi tiết, dễ hiểu, dùng đúng số người xem vừa làm ra, so với điều đã đoán.
  4. **Chuyện thật:** ai, năm nào, người thời đó tin gì, chỗ nào chỉ là giai thoại.
  5. **Đổi thế giới ra sao**, kèm nguồn.
- **Thử thách:** 2–3 nhiệm vụ nhỏ, tự nhận ra khi người xem làm được.

## Danh sách thí nghiệm

| Thí nghiệm | Tự tay làm | Chỉnh thêm |
|---|---|---|
| Galileo và vật rơi | Vuốt cắt dây, hoặc cầm vật lên rồi thả | Khối lượng, kích thước, độ cao, không khí, trọng lực |
| Eratosthenes đo Trái Đất | Kéo mặt trời, xem bóng cây cọc đổi | Khoảng cách hai thành phố |
| Newton và lăng kính | Xoay lăng kính, đặt thêm lăng kính thứ hai | Loại kính |
| Young và hai khe | Che một khe, kéo hai khe xa gần | Màu ánh sáng |
| Mendel và đậu Hà Lan | Quét phấn hoa, bóc vỏ đậu ra đếm | Số lần lai |
| Rutherford và lá vàng | Ngắm và bắn hạt vào lá vàng | Kiểu nguyên tử, số hạt |

Đợt sau: con lắc Foucault, John Snow và dịch tả, Pasteur, Faraday, Michelson–Morley.

## Bài mẫu: Galileo và vật rơi
- **Cảnh:** tháp nghiêng Pisa, nắng chiều, mây trôi, cỏ và cây lay nhẹ. Giàn thả gắn trên tháp, kéo lên xuống để đổi độ cao.
- **Chuyển động:** dây căng rồi bật khi đứt, vật rơi để lại bóng mờ cách đều thời gian, chạm đất có bụi và rung nhẹ, camera bám theo.
- **Vật thả:** đạn thần công, đạn súng hoả mai, quả táo, bóng rổ, bóng bàn, lông vũ. Khối lượng và kích thước chỉnh được.
- **Nơi thả:** Trái Đất, buồng chân không, Mặt Trăng, Sao Hoả. Đổi nơi thì cả khung cảnh đổi theo.
- **"Thế giới theo Aristotle":** bật lên thì vật nặng rơi nhanh theo tỉ lệ khối lượng, đặt cạnh thế giới thật để thấy vô lý ở đâu.
  Luôn ghi rõ đây là thế giới tưởng tượng.
- **Thử thách:** cho lông vũ chạm đất cùng lúc với đạn thần công; cho vật nhẹ thắng vật nặng; làm lại màn búa và lông vũ của Apollo 15.
- **Phép tính:** rơi từ trạng thái nghỉ có lực cản bậc hai, dùng công thức chính xác, không tích phân từng bước.
  `vt² = 2mg / (ρ·Cd·A)`, `quãng rơi = (vt²/g)·ln cosh(gt/vt)`, `thời gian rơi = (vt/g)·arcosh(exp(g·h/vt²))`.
  Không có không khí thì `h = ½gt²`. Bỏ qua lực đẩy của không khí và phải ghi rõ trên trang.
- **Giai thoại:** chuyện Galileo thả vật ở tháp Pisa không chắc có thật, trang phải nói rõ.

## Nâng cấp có trong bản đầu
- **"Người xưa tưởng / Thực tế":** đổi qua lại giữa thế giới theo niềm tin cũ và thế giới thật. Luôn ghi rõ bên nào là tưởng tượng.
- **Quay chậm và xem lại.** Người xem tự xoay camera, không có góc máy định sẵn (chốt 2026-12-26). Đổi tốc độ khi đang chạy không làm hình nhảy.
- **Âm thanh:** gió, dây đứt, tiếng chạm đất. Mặc định tắt, có nút bật.
- **Link chia sẻ:** mở link ra là đúng tham số người gửi đang chỉnh.

## Lời giải thích
Viết cho người chưa biết gì về vật lý. Mỗi phần giải thích gồm hai phần:
1. **Một đoạn giải thích** luôn hiện sẵn: đủ chi tiết để đọc xong là hiểu, nói bằng lời thường, có ví dụ đời thường,
   dùng đúng số người xem vừa làm ra. Không có công thức.
2. **Nút "Đào sâu":** bấm vào mới hiện giải thích chi tiết. Được dùng công thức toán hoặc vật lý khi cần, kèm ý nghĩa từng ký hiệu,
   một ví dụ thay số và chỗ mô phỏng đã đơn giản hoá.

- Từ khó thì giải nghĩa ngay lần đầu xuất hiện.
- Trả lời thẳng điều người xem dễ thắc mắc nhất, ví dụ "nặng hơn thì phải bị kéo mạnh hơn chứ?".
- Người xem đoán sai thì nói vì sao đoán vậy là dễ hiểu, không chê.

## Hình ảnh và chuyển động
- **Phong cách sa bàn:** như mô hình thu nhỏ làm tay đặt trên bàn gỗ. Hình khối đơn giản, cạnh bo tròn, nắng chiều ấm,
  nhưng ánh sáng, bóng đổ và chất liệu làm kỹ như thật.
- Màu, chất liệu và ánh sáng khai báo ở một chỗ dùng chung, để đổi phong cách sau khi duyệt mà không phải viết lại cảnh.
- **Chuẩn chất lượng:** đẹp ngang cảnh "Cấu tạo neuron" 3D của repo `open-brain-atlas`, nhưng có phong cách riêng: cảnh vật có thật,
  ánh sáng tự nhiên, chất liệu rõ (đá, gỗ, kim loại, thuỷ tinh). Không phải nền tối phát sáng.
- Không có hình phẳng giả 3D. Vật thể có khối, có bóng đổ, có chiều sâu gần xa.
- Cảnh luôn "sống" kể cả khi chưa ai chạm vào: gió, mây, ánh sáng, bụi trong nắng.
- Mọi thao tác có phản hồi ngay: rê tới thì sáng, cầm lên thì có sức nặng, thả ra thì có quán tính.
- Chuyển động liên tục, tăng giảm tốc êm, không khựng, vòng lặp không lộ chỗ nối. Chủ dự án tự duyệt chuyển động.
- Đẹp nhưng phải đúng: hình lấy vị trí từ phép tính vật lý, không diễn theo cảm tính. Chỗ nào không đúng tỉ lệ thì ghi chú.
- Điện thoại phải chạy được: có bản nhẹ, chỉ tải cảnh đang xem, tạm dừng khi tab bị ẩn.

## Công nghệ
- Cùng bộ với `open-brain-atlas` vì đã chạy ổn trên máy này: React + TypeScript (strict) + Vite, Three.js qua React Three Fiber và drei.
  Thay cho Astro đã bàn lúc đầu, vì web giờ xoay quanh cảnh 3D liền mạch chứ không phải trang bài viết.
- Vitest cho phép tính và component, Playwright cho E2E và chụp màn hình.
- Không có backend, không theo dõi người dùng, không cần khoá API.
- GitHub Pages với base path `/experiments-of-the-world/`. Dùng hash route để link từng bài không bị 404.
- Tham khảo được từ `open-brain-atlas`: đồng hồ animation (đổi tốc độ không nhảy), song ngữ, điều khiển camera, cấu hình Playwright
  cho WebGL, workflow đăng web, `docs/decisions.md`. Repo đó là dự án riêng: chỉ đọc, không sửa.

## Kiến trúc
- Ba phần tách nhau: **phép tính** (hàm thuần, test được), **cảnh 3D**, **nội dung chữ** (file dữ liệu có schema, đủ hai ngôn ngữ).
- Khung trang thí nghiệm dùng chung. Thêm bài mới là thêm một thư mục, không sửa khung.

## Nội dung
- Mọi mốc năm và ý khoa học phải có nguồn, và nguồn phải được mở đọc thật. Không viết theo trí nhớ. Phân biệt rõ sự thật và giai thoại.
- Tiếng Việt viết tự nhiên, không dịch từng chữ. Hai ngôn ngữ phải cùng ý. Câu ngắn, ít thuật ngữ.
- Lần đầu vào: theo ngôn ngữ trình duyệt, không phải tiếng Việt thì hiện tiếng Anh. Có nút đổi, có ghi nhớ. (chốt 2026-12-24)

## Giấy phép
- Chỉ dùng mô hình, ảnh, âm thanh, font được phép đăng lại công khai. Kiểm tra tại trang gốc, ghi vào `CREDITS.md`.

## Quy tắc code
- Viết test trước, thấy fail đúng lý do rồi mới code. Sửa lỗi thì tái hiện bằng E2E giống người dùng thật trước.
- Mỗi file code có comment đầu file. Mỗi class và hàm có mô tả mục đích và hành vi.
- Ưu tiên đơn giản, bền, dễ bảo trì. Không thêm thư viện khi chưa thật sự cần.
- Điều gì chưa rõ thì dừng lại hỏi chủ dự án.

## Kiểm tra bằng mắt (bắt buộc)
- Xong cảnh nào thì chạy web, chụp bằng Playwright và **mở ảnh ra xem**. Test pass chưa phải là đẹp.
- Xem đủ: Anh/Việt, máy tính 1440px và điện thoại 390px. Animation thì chụp nhiều thời điểm liên tiếp.

## Git
- Commit nhỏ, message rõ ràng. **Không bao giờ thêm agent làm co-author.**
- Chỉ commit, tạo repo GitHub hoặc push khi chủ dự án yêu cầu.
- Không commit khoá, token, email cá nhân, đường dẫn máy cá nhân, `node_modules` hay file tạm.
