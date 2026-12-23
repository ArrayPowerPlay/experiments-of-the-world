# Experiments of the World

[English](#english) · [Tiếng Việt](#tiếng-việt)

## English

A bilingual (English/Vietnamese) website where you redo famous experiments with your own hands, in living 3D dioramas.

The first one is **Galileo and the falling objects**: hang two objects beside the leaning tower, cut the ropes, and see
which lands first. It is still being built. There is no account, no tracking and no server.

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

Trang web song ngữ Anh/Việt, nơi bạn tự tay làm lại những thí nghiệm nổi tiếng trên các sa bàn 3D sống động.

Bài đầu tiên là **Galileo và vật rơi**: treo hai vật cạnh tháp nghiêng, cắt dây, xem vật nào chạm đất trước.
Trang vẫn đang được làm. Không cần tài khoản, không theo dõi người xem, không có máy chủ riêng.

### Chạy trên máy

Cần Node.js 22.22.2 trở lên. Các lệnh giống phần tiếng Anh ở trên: `npm ci`, rồi `npm run dev`.

Font và thư viện đã dùng được ghi trong [CREDITS.md](CREDITS.md).
