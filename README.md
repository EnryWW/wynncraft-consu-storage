# ⚗️ Wynn Consu

Web lưu công thức craft consu (consumable: Food / Potion / Scroll) trong Wynncraft:
ingredients, hiệu ứng, charges, duration, hash WynnBuilder và tính tổng nguyên liệu khi craft.

Web tĩnh, chỉ có HTML + CSS + JS thuần, không cần build.

## Cấu trúc

| File         | Nội dung                                                        |
|--------------|-----------------------------------------------------------------|
| `index.html` | Khung trang + form thêm/sửa                                     |
| `style.css`  | Giao diện (đổi màu ở khối `:root` đầu file)                     |
| `app.js`     | Logic; thông số chỉnh nhanh nằm ở `CONFIG` đầu file             |
| `craft.js`   | Hộp thoại 🛠 Craft: chọn consu, −/+, tổng nguyên liệu             |
| `ocr.js`     | "Thêm bằng ảnh": đọc ảnh WynnBuilder bằng Tesseract.js           |
| `data.js`    | **Dữ liệu**: materials cố định theo loại + danh sách consu       |

## Tính năng

- **⚡ Speed**: materials giảm còn ½ (làm tròn xuống, 7 → 3), ingredients giữ nguyên.
  Muốn đổi tỉ lệ hoặc cách làm tròn: sửa `speedFactor` / `round` trong `CONFIG` (`app.js`).
- **Materials cố định theo loại** (sửa trong `data.js` → `materials`):
  Food = 14x Mahseer Meat + 7x Heather Grains · Potion = 7x Mahseer Oil + 14x Heather Grains ·
  Scroll = 7x Mahseer Oil + 7x Redwood Paper.
- **🛠 Craft**: chọn consu (bấm vào danh sách hoặc tìm rồi Enter, hay bấm 🛠 trên card),
  chỉnh số lần craft bằng −/+. Web hiện số charges nhận được (vd `21 charges · 7 potion × 3`),
  tổng materials + ingredients tính theo stack 64 (vd 84 = `1stx + 20`),
  và nút **Copy danh sách** để dán vào Discord/ghi chú. Đổi cỡ stack: `stackSize` trong `CONFIG`.
- Lọc theo loại, tìm theo tên / ingredient / stat.
- Bấm vào hash để copy.

## Thêm consumable mới

**Cách nhanh nhất: thêm bằng ảnh.** Chụp trang Crafter của WynnBuilder, copy ảnh, rồi bấm
**📋 Dán ảnh** (lần đầu trình duyệt sẽ hỏi quyền đọc clipboard), hoặc bấm **Ctrl+V** trên trang,
hoặc bấm **📁** để chọn file, hoặc kéo thả ảnh vào trang.
Web sẽ tự đọc loại, Ing 1 → Ing 6 (tên giống nhau được gộp lại),
hiệu ứng, charges, duration và hash, rồi mở form để bạn kiểm tra và đặt tên.
- Lần đầu dùng sẽ tải bộ đọc chữ (khoảng vài MB), nên chờ hơi lâu.
- Nên chụp **cả trang Crafter** như mẫu để đọc chuẩn nhất.
- Hash có thể sai 1-2 ký tự (vd `g` thành `9`), nên so lại với ảnh.

**Hoặc gửi ảnh chụp WynnBuilder cho Claude.** Claude đọc ảnh và trả về
`data.js` mới, bạn chép đè lên file cũ rồi push lên GitHub.

**Lưu ý:** món thêm trên web (bằng ảnh hoặc nút "+ Thêm") chỉ được lưu trong trình duyệt
(localStorage), card có nhãn đỏ **"chưa xuất"**. Muốn đưa lên GitHub thì:
1. Bấm **⬇ Xuất data.js**.
2. Chép file tải về đè lên `data.js` trong repo rồi push.
3. Sau khi web cập nhật, nhãn "chưa xuất" sẽ tự mất.

**Hoặc sửa tay `data.js`.** Mỗi consumable có dạng:

```js
{
  id: "def-agi",                 // không trùng, viết thường
  name: "Def/Agi",
  type: "potion",                // food | potion | scroll
  level: "117-119",
  ingredients: [{ name: "Rock-Hard Beak", qty: 5 }],
  effects:     [{ stat: "Defense", min: 10, max: 30 }],      // unit tuỳ chọn: "%", "/3s"
  charges: 3,
  duration: "810-816",          // giây; web hiển thị 13:30–13:36
  hash: "CR-4aKaKaKawaKaKig00",
  note: ""
}
```

## Deploy lên GitHub Pages

1. Tạo repo mới trên GitHub (ví dụ `wynn-consumables`), upload toàn bộ file trong thư mục này.
2. Vào **Settings → Pages**.
3. Ở **Source** chọn **Deploy from a branch**, branch `main`, thư mục `/ (root)`, rồi bấm **Save**.
4. Chờ khoảng 1 phút, web sẽ có ở `https://<username>.github.io/wynn-consumables/`.

Chạy thử trên máy: mở thẳng `index.html` bằng trình duyệt là được.
