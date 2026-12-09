# ⚗️ Wynn Consumables

Web lưu công thức craft consumable (Food / Potion / Scroll) trong Wynncraft:
materials, ingredients, hiệu ứng, charges, duration và hash WynnBuilder.

Web tĩnh, chỉ có HTML + CSS + JS thuần, không cần build.

## Cấu trúc

| File         | Nội dung                                                        |
|--------------|-----------------------------------------------------------------|
| `index.html` | Khung trang + form thêm/sửa                                     |
| `style.css`  | Giao diện (đổi màu ở khối `:root` đầu file)                     |
| `app.js`     | Logic; thông số chỉnh nhanh nằm ở `CONFIG` đầu file             |
| `data.js`    | **Dữ liệu**: materials mặc định theo level + danh sách consumable |

## Tính năng

- **⚡ Speed**: materials giảm còn ½ (làm tròn lên), ingredients giữ nguyên.
  Muốn đổi tỉ lệ hoặc cách làm tròn: sửa `speedFactor` / `round` trong `CONFIG` (`app.js`).
- **× craft**: nhân số lượng nguyên liệu theo số lần craft.
- Lọc theo loại, tìm theo tên / ingredient / stat.
- Bấm vào hash để copy.

## Thêm consumable mới

**Cách 1: gửi ảnh chụp WynnBuilder cho Claude.** Claude đọc ảnh và trả về
`data.js` mới, bạn chép đè lên file cũ rồi push lên GitHub.

**Cách 2: dùng nút "+ Thêm" trên web.** Dữ liệu được lưu trong trình duyệt
(localStorage), card có nhãn đỏ **"chưa xuất"**. Muốn đưa lên GitHub thì:
1. Bấm **⬇ Xuất data.js**.
2. Chép file tải về đè lên `data.js` trong repo rồi push.
3. Sau khi web cập nhật, nhãn "chưa xuất" sẽ tự mất.

**Cách 3: sửa tay `data.js`.** Mỗi consumable có dạng:

```js
{
  id: "def-agi",                 // không trùng, viết thường
  name: "Def/Agi",
  type: "potion",                // food | potion | scroll
  level: "117-119",
  materials:   [{ name: "Mahseer Oil", qty: 7, tier: 1 }],   // tier = số sao 1-3
  ingredients: [{ name: "Rock-Hard Beak", qty: 5 }],
  effects:     [{ stat: "Defense", min: 10, max: 30 }],      // unit tuỳ chọn: "%", "/3s"
  charges: 3,
  duration: "810-816",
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
