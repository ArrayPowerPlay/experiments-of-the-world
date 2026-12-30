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

## Bài Galileo, mục 3A: ba phần làm ra ý nghĩa (2026-12-24)

### Thế giới theo Aristotle
- Vật đặc luôn là thật, vật tưởng tượng là bản mờ màu nâu trước một cuộn giấy da cạnh giàn thả. Nhờ vậy cú rơi thật không đổi gì,
  hai thế giới so được với nhau trong cùng một lần cắt dây, và không ai nhầm bên nào là thật.
- Luật của thế giới này: tốc độ đều, tỉ lệ với khối lượng. Vật nặng hơn rơi mất đúng thời gian thật của nó, vật kia lâu hơn theo tỉ lệ
  khối lượng. Đây là cách hiểu đơn giản của trang; Aristotle có viết ý tỉ lệ nghịch nhưng chưa từng tính ra như vậy, và trang nói rõ điều đó.
- Khi bật thế giới này, camera không bám theo vật rơi, vì phải thấy cùng lúc bản mờ còn ở trên cao và vật thật đã chạm đất.

### Bài học
- "Cùng lúc" nghĩa là chênh không quá 0,1 giây. Thả lệch nhau hoặc khác độ cao thì không chấm điều đã đoán.
- Lời đoán chỉ đúng cho cặp vật đã hỏi: đổi vật thì hỏi lại.
- Khoảng chênh ghi trên trang là hiệu của hai thời gian đang hiện, để người xem tự trừ thấy khớp.
- Máy không có WebGL vẫn đọc được câu chuyện, và đoán xong thì có ngay kết quả tính sẵn.

### Bảng câu chuyện
- `src/story/` là khung dùng lại, không biết gì về Galileo. Từ 1000 px trở lên là bảng bên phải, nhỏ hơn là tấm kéo từ dưới.
- Kích thước bảng khai báo một chỗ ở `src/story/metrics.ts`, dùng chung cho CSS và camera, để hình luôn nằm trong phần trống.
- Trên điện thoại, chạm đất xong tấm kéo không tự mở mà chỉ đổi dòng nhắc, để không che mất cảnh vừa xảy ra.
- Mở, gấp bảng chỉ dời hình, không đổi góc nhìn người xem đã chọn. Riêng lúc bật thế giới tưởng tượng thì camera đưa về chỗ thấy đủ cả hai bên.

## Phần dùng chung cho mọi bài (2026-12-24)

### Thêm một bài mới
- Một thư mục trong `src/experiments/`, một dòng ở `src/router/routes.ts`, một dòng ở `src/experiments/registry.ts`. Không sửa khung.
- Galileo vẫn là trang đầu nên nằm trong lần tải đầu tiên. Các bài khác chỉ tải khi mở. Cảnh 3D của bài nào cũng tải riêng.

### Cái gì dùng chung, cái gì không
- Dùng chung: khung trang (`src/page/`), canvas, đồng hồ và tay cầm cho test (`src/lab/`), ánh sáng, bàn gỗ, gió, lò xo và phép tính khung hình
  (`src/scene/`), bảng câu chuyện và nút đổi thế giới (`src/story/`).
- Chưa dùng chung: giàn camera, kho trạng thái, thanh dụng cụ, các bước bài học. Mới có hai bài, chưa đủ để biết khung chung nên ra sao.
- Có hai loại lò xo, cố ý không gộp: `spring.ts` không vọt quá đích (camera), `dampedSpring.ts` có thể vọt quá (vật nặng trong tay).
- `Lights` nhận vị trí mặt trời và vùng đổ bóng từ bài. Bài có mặt trời di chuyển thì dùng `SkyLight` và tự đặt đèn mặt trời.

### Đi qua lại giữa các bài
- Rời trang thì cảnh bị bỏ, trạng thái bài học được giữ và đồng hồ đứng yên. Quay lại giữa cú rơi thì vật rơi tiếp.
- Đang cầm vật mà rời trang thì vật được thả ra và camera được mở khoá.

### Chứng minh Galileo không đổi
- Chụp bản build trước và sau với đồng hồ của trang bị giữ lại rồi nhích từng bước đều nhau, sau đó so từng điểm ảnh. Hai lần chụp cùng một bản phải
  giống hệt thì phép so mới có nghĩa.

## Phần chữ của bài Eratosthenes (2026-12-25)

### Dùng chung thêm những gì
- Từ hai bài trở lên mới tách: đoạn chữ có nguồn, "Đào sâu", công thức, khoảng trắng không ngắt và kiểu dáng chữ nằm ở `src/story/`.
  Kho trạng thái và năm bước vẫn viết riêng cho từng bài, vì cách "làm xong" của mỗi bài khác nhau.
- Chữ Hy Lạp trong công thức (α, ρ) được viết bằng chữ thường rồi làm nghiêng bằng CSS. Trình duyệt tự đổi chữ đơn trong MathML sang một ký tự
  nghiêng đặc biệt mà nhiều máy không có hình, nên chữ bị trống. Bài Galileo cũng từng bị.

### Bài học chạy ra sao
- "Đo xong" là khi mặt trời đứng trên giếng và đĩa đã đếm hết vòng. Chỉ lần đầu mới tự sang phần giải thích, và không kéo người đang đọc bước 4, 5 đi.
- Đổi lời đoán không làm lại cảnh, vì phép đo không phụ thuộc lời đoán.
- Phần giải thích luôn tính với góc giữa trưa ở khoảng cách đang đặt, làm tròn tới 1 stadion, để số trong bài khớp với số trên đĩa.
- Phần thay số trong "Đào sâu" dùng góc đủ chữ số (ví dụ 4,32°), để người bấm máy tính ra đúng con số trên trang.
- Ba câu trả lời đứng thành ba hàng bằng nhau, không câu nào trông giống đáp án.
- Máy không có WebGL: đoán xong đọc được ngay giải thích với 5.000 stadion, và vẫn có đường sang bài Galileo.

### Bài thử trên máy rất chậm
- Đồng hồ của trang chỉ thêm tối đa 0,1 giây mỗi khung hình. Ở tốc độ 0,1×, máy GitHub vẽ 2,8 giây một khung thì trong 30 giây vật mới rơi 4,9 cm,
  thẻ độ cao vẫn ghi 40,0 m. Trang không sai, bài thử đòi hỏi quá nhanh.
- Vì vậy bài thử tự đẩy đồng hồ của trang tới trước (`letTimePass`) thay vì chờ lâu hơn. Đã dựng lại máy 3,5 giây một khung: bài cũ hỏng đúng như vậy, bài mới đạt.

## Trang chủ (2026-12-25)

- Một bàn gỗ dài, mỗi sa bàn giữ đúng cỡ thật của nó. Nhờ vậy camera bay vào dừng đúng khung hình đầu của bài: hai bên gọi cùng một hàm tính khung hình,
  có test so vị trí, hướng và độ dời ảnh ở ba cỡ màn hình.
- Lúc đổi trang, ảnh cuối của cảnh cũ che lên cảnh mới cho tới khi cảnh mới vẽ được ba khung, rồi mờ đi. Khung hình của chính cảnh cũ không được đếm.
- Sa bàn thu nhỏ dùng lại các phần của bài, luôn ở trạng thái đầu, không đọc và không đổi trạng thái bài học.
- Mây và bụi phải vẽ theo toạ độ của sa bàn (`modelViewMatrix`), vì giờ sa bàn không còn luôn nằm ở gốc.
- Bài chưa làm thì phủ khăn và ghi rõ, không giả vờ là đã có.
- Chỉ sa bàn ở giữa cử động. Sa bàn được dựng dần khi người xem đứng yên, để lúc đi không bị khựng.
- Galileo không còn nằm trong lần tải đầu tiên.

## Bài Galileo, mục 3B (2026-12-25)

- Bốn nơi thả: Trái Đất, buồng chân không, Mặt Trăng, Sao Hoả. Giàn thả và hai vật luôn đứng yên, chỉ thế giới quanh chúng đổi.
  Buồng chân không là tủ kính hạ xuống trùm lên chỗ thả ngay cạnh tháp, để thấy rõ thứ duy nhất đổi là không khí.
- Lúc đổi nơi, bầu trời mờ sang nhau, đồ đứng trên nền gập xuống, nền mới lan ra từ chân giàn. Tất cả tính từ thời gian kể từ lúc đổi,
  nên đổi giữa chừng vẫn đi tiếp từ chỗ đang đứng.
- Bốn thanh chống nối giàn với tháp chỉ có ở nơi có tháp.
- "Người xưa tưởng" chỉ có trên Trái Đất: Aristotle nói về vật rơi quanh ông, không nói về Mặt Trăng.
- Búa Apollo 15 có cán nhôm, nặng 1,32 kg. Lông vũ vẫn là chiếc 0,5 g của bài, không dùng số 30 g vì không chắc nguồn. Lần thả thật từ khoảng 1,6 m;
  giàn thấp nhất là 2,0 m và trang nói rõ điều đó.
- Xem lại không phải là quay phim: vật rơi lại đúng như cũ vì hình là hàm của thời gian. Thời gian rơi không đổi dù xem từ góc nào.
- Không có góc máy định sẵn (đã làm rồi bỏ, 2026-12-26): chọn một góc thì camera bị giữ ở đó, người xem khó chỉnh lại. Camera như cũ:
  toàn cảnh, tự bám theo lúc rơi, người xem xoay và phóng lúc nào cũng được.
- Âm thanh được tạo trong trình duyệt, không tải tệp nào. Nơi không có không khí chỉ có tiếng bịch khẽ truyền qua mặt đất.
  Trình duyệt chỉ cho phát tiếng sau khi người xem chạm vào trang, nên tiếng đã bật từ lần trước sẽ đợi cú chạm đầu tiên.
- Vật cắt dây mới có tiếng dây đứt; vật thả từ tay thì không.
- Link chia sẻ chỉ ghi những gì khác lúc đầu. Mở link ra thì mọi thứ không ghi trong link trở về lúc đầu, để người nhận thấy đúng cái người gửi thấy.
- Trên điện thoại, các nút nổi ẩn đi khi mở câu chuyện, và nút xem lại nằm trên trời thay vì che chỗ vật chạm đất.
- Bản nhẹ không phải là cảnh khác: máy nào vẽ chậm hơn khoảng 36 hình/giây trong vài giây liền thì độ nét giảm từng nấc, thấp nhất là 1.
  Nét không tự tăng lại, để hình không chập chờn. Đo thật chính xác hơn là đoán theo loại máy.
- Trên điện thoại dựng đứng, Trái Đất trên trời Mặt Trăng đứng thấp hơn, vì tiêu đề và nút đổi tiếng che mất phần trên.

## Eratosthenes: thành phố thứ ba (2026-12-25)

- Chủ dự án thấy khối đất thứ ba nghiêng hẳn mà không hiểu vì sao. Góc đó là thật (36° là 1/10 vòng), nên giữ hình và thêm lời:
  một câu ngay trong bài, hai tấm biển "Trái Đất thật" và "Tưởng tượng: Trái Đất phẳng", và đường nét đứt theo mặt đất cong.
- Đường nét đứt ngắt ở khe hở. Nối liền thì nó phải vọt lên ở đó, trông như Trái Đất có gợn sóng.

## Newton và lăng kính (2026-12-26)

- Ba câu của bài. Người xem tưởng: ánh sáng trắng là tinh khiết, kính nhuộm màu cho nó. Bất ngờ: tách riêng một màu cho qua lăng kính
  thứ hai thì vẫn là màu đó, còn cho mọi màu qua lăng kính úp ngược thì lại thành trắng. Đổi thế giới: màu là tính chất của ánh sáng,
  đo được, nên về sau biết được các ngôi sao làm từ gì.
- Cảnh là căn phòng tối cắt mở như nhà búp bê, đứng trên cùng chiếc bàn gỗ. Phòng tối nhưng ấm, không phải nền đen phát sáng.
- Góc giữa đỏ và tím thật ra chỉ khoảng 1,4° (thuỷ tinh crown) đến 3,4° (flint), nên dải màu được vẽ xoè rộng gấp 4 lần. Trang có ghi chú, và các con số
  trên trang là số thật.
- Tia nắng chạm giữa mặt kính chứ không nhắm vào tâm lăng kính. Nhắm vào tâm thì tia chạm sát mép, xoay vài độ là trượt sang mặt khác.
- Khi đứng một mình, lăng kính thứ hai luôn có các mặt song song với lăng kính thứ nhất: nhờ vậy mọi màu ra song song ở mọi góc xoay.
- Góc xoay giới hạn từ -7° đến 22°. Xa hơn về bên trái thì tia tím bay trượt lăng kính thứ hai.
- Newton dùng hai tấm bảng; bài này dùng một, và có nói rõ. Ở *Opticks* ông gộp màu bằng thấu kính; thư năm 1672 dùng lăng kính thứ hai.
- Chuyện mua lăng kính ở hội chợ Stourbridge và chuyện chờ Hooke mất mới in *Opticks* được kể là giai thoại.
- Căn phòng gồm gần 200 vật đứng yên. `StaticMerge` gộp các vật cùng chất liệu thành một, nên cả trang chủ lẫn trang bài vẽ ít lệnh hơn nhiều.
  Đứng ở sa bàn Newton: 251 lệnh vẽ mỗi khung còn 140, bóng đổ 177 còn 80. Phần đứng yên của bài mới nên bọc trong `StaticMerge`.
- Chỉ sàn nhà có hoạ tiết độ nhám riêng. Mỗi hoạ tiết là một lần vẽ thêm lúc trang chủ mở.

## Young và hai khe (2026-12-30)

- Ba câu của bài. Người xem tưởng: ánh sáng đi thẳng như hạt nên qua hai khe sẽ ra hai vạch sáng. Bất ngờ: mở cả hai khe lại ra nhiều vạch sáng tối xen kẽ (ánh sáng cộng ánh sáng có thể thành bóng tối), còn che một khe thì vân biến mất. Đổi thế giới: ánh sáng có tính chất sóng, và về sau cả electron lẫn phân tử lớn cũng cho cùng kiểu vân giao thoa đó.
- Cảnh là bàn quang học bằng gỗ óc chó, đồng thau và lòng đá phiến đặt trên cùng chiếc bàn gỗ của web. Phần tĩnh của bàn bọc trong `StaticMerge`.
- Cao độ mặt trên hai thanh ray đồng đặt bằng mặt đá phiến (`BENCH.bedY = 0.36`), để mặt gợn sóng (`WAVE_FIELD_Y = 0.44`) nổi gọn bên trên mà không cắt vào ray; bề rộng mặt gợn sóng kẹp trong lòng đá phiến (`BENCH.railHalfZ - 0.12`).
- Sương mù nền xưởng đặt `fogNear: 52, fogFar: 110` để camera điện thoại dọc (lùi xa để ôm trọn chiều ngang bàn) không bị sương mù tối nuốt mất phần bàn gỗ/đồng.
- Phép tính dùng công thức Fraunhofer chính xác với bề rộng khe hữu hạn (`a = 40 µm`, `L = 1,0 m`, `d = 100–500 µm`, `λ = 400–700 nm`, màn rộng `±15 mm`). Sóng vẽ trên bàn được phóng to và chạy chậm hơn ánh sáng thật rất nhiều, và ghi chú rõ trên cả thẻ đọc số lẫn phần giải thích.
- Thao tác kéo/chạm (`picking.ts`) chọn mục tiêu gần con trỏ nhất trong số núm vặn và hai màn chắn trượt, thay vì ưu tiên cứng núm vặn, để thao tác trên màn hình điện thoại nhỏ không bị chạm nhầm.
- Nội dung lịch sử phân biệt rõ: bài giảng Bakerian 1801 (in 1802) nêu nguyên lý giao thoa; thí nghiệm năm 1803 (in 1804) dùng mảnh bìa mỏng rộng khoảng 1/30 inch; hình vẽ hai lỗ và phép ví gợn sóng mặt nước xuất hiện năm 1807.
