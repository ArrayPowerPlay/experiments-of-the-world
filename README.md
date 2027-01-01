# Experiments of the World

[English](#english) · [Tiếng Việt](#tiếng-việt)

## English

A bilingual (English/Vietnamese) website where you redo famous experiments with your own hands, in living 3D dioramas arranged along a timeline table. There is no account, no tracking and no server.

### Experiments

1. **Eratosthenes measures the Earth** (3rd century BC) — How can a shadow measure the whole Earth?
2. **Galileo and the falling objects** (about 1590) — Do heavy things fall faster?
3. **Newton and the prism** (1666) — Where do the colours come from?
4. **Young and the two slits** (1801) — Can light and light make darkness?
5. **Mendel and the peas** (1865) — Why does a grandchild look like a grandparent?
6. **Rutherford and the gold foil** (1909) — What is inside an atom?

### Run it locally

Requires Node.js 22.22.2 or newer.

```bash
npm ci
npm run dev        # development server
npm run lint       # code style
npm run typecheck  # types
npm test           # unit tests

# End-to-end tests run against the production build
npx playwright install chromium   # first time only
npm run build
npm run test:e2e
```

If Chromium reports that `libasound.so.2` is missing, run `sudo npx playwright install-deps chromium`,
or `./scripts/setup-browser-libs.sh` on Debian/Ubuntu without administrator rights.

Fonts and libraries are listed in [CREDITS.md](CREDITS.md).

## Tiếng Việt

Trang web song ngữ Anh/Việt, nơi bạn tự tay làm lại những thí nghiệm nổi tiếng trên các sa bàn 3D sống động xếp dọc theo một chiếc bàn dòng thời gian. Không cần tài khoản, không theo dõi người xem, không có máy chủ riêng.

### Các thí nghiệm

1. **Eratosthenes đo Trái Đất** (thế kỷ 3 TCN) — Làm sao một cái bóng đo được cả Trái Đất?
2. **Galileo và vật rơi** (khoảng năm 1590) — Vật nặng có rơi nhanh hơn không?
3. **Newton và lăng kính** (1666) — Màu sắc từ đâu ra?
4. **Young và hai khe** (1801) — Ánh sáng cộng ánh sáng có thể thành bóng tối không?
5. **Mendel và đậu Hà Lan** (1865) — Vì sao cháu lại giống ông bà?
6. **Rutherford và lá vàng** (1909) — Bên trong nguyên tử có gì?

### Chạy trên máy

Cần Node.js 22.22.2 trở lên. Các lệnh giống phần tiếng Anh ở trên: `npm ci`, rồi `npm run dev`.

Font và thư viện đã dùng được ghi trong [CREDITS.md](CREDITS.md).
