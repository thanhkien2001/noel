# Cây Thông Giáng Sinh 3D — Hộp Quà Bí Mật (Web Tĩnh)

Web quà tặng Giáng sinh 3D bằng **Three.js + Vite**, hỗ trợ đầy đủ **Desktop & Mobile**, chạy hoàn toàn tĩnh (không cần backend). Cây thông được quấn dây đèn vàng sáng rực rỡ và treo những **hộp quà mù nhiều màu sắc** — bạn bè chỉ cần chạm vào bất kỳ hộp nào để mở ngay lời chúc & phiếu quà bí mật!

## Chạy thử tại máy

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.

## Chỉnh sửa các hộp quà mù & lời chúc

Mở tệp `public/gifts.json`:
- `siteTitle`, `senderName`, `senderSubtitle`, `starMessage`: Đổi tiêu đề, chữ ký và lời chúc khi chạm ngôi sao đỉnh cây.
- `gifts`: Mỗi phần tử là 1 hộp quà mù treo trên cây:
  - `color` / `ribbon`: Màu thân hộp quà và màu ruy-băng nơ.
  - `label`, `greeting`, `subtitle`: Nhãn hộp, câu chào đầu thiệp và dòng phụ.
  - `wish`: Nội dung lời chúc (mảng các đoạn văn).
  - `voucher`: Phiếu quà tặng đính kèm ở mặt sau thiệp.
  - `art`: Tranh minh họa Polaroid mặc định (`"cocoa"`, `"cabin"`, `"lantern"`, `"wreath"`, `"fireplace"`, `"snowforest"`).
  - `photo`: Đường dẫn ảnh kỷ niệm thật (ví dụ `"./photos/pic1.jpg"` đặt trong `public/photos/`).
  - `voiceUrl`: Đường dẫn file ghi âm `.mp3` / `.m4a` (tùy chọn).
- `customAudio`: Mặc định web đã có sẵn playlist 4 bản nhạc Giáng sinh vui nhộn (*Jingle Bells*, *We Wish You a Merry Christmas*, *Deck the Halls*, *Joy to the World*) tự động phát nối tiếp. Nếu muốn thay bằng file `.mp3` riêng, đặt vào `public/audio/` rồi điền đường dẫn vào từng bài trong `customAudio`.

## Build & Deploy lên Cloudflare Workers

Dự án đã cấu hình sẵn tên Worker là **`giang-sinh-an-lanh`** trong `wrangler.jsonc` cùng `_headers` tối ưu cache biên Cloudflare.

- **Cách 1 — Deploy nhanh bằng lệnh (dùng đúng tên Worker trong `wrangler.jsonc`):**
  ```bash
  npm run deploy
  ```
- **Cách 2 — Kéo thả trực tiếp trên Cloudflare Dashboard (Workers & Pages → Upload static assets):**
  - Chạy `npm run build` rồi kéo thả thư mục `dist/` (hoặc tệp nén `giang-sinh-an-lanh-dist.zip`).
  - Đặt tên dự án/Worker là `giang-sinh-an-lanh` để tránh tên tự động.
