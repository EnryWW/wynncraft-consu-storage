# ⚗️ Wynn Consu: Hướng dẫn sử dụng

Wynn Consu là web lưu công thức craft **consu** (consumable: Food, Potion, Scroll) trong Wynncraft,
và tính sẵn tổng nguyên liệu khi bạn muốn craft nhiều món cùng lúc.

**Mục lục**
1. [Giao diện chính](#1-giao-diện-chính)
2. [Xem và tìm consu](#2-xem-và-tìm-consu)
3. [Thêm consu bằng ảnh](#3-thêm-consu-bằng-ảnh)
4. [Thêm, sửa, xoá bằng tay](#4-thêm-sửa-xoá-bằng-tay)
5. [Tính nguyên liệu với 🛠 Craft](#5-tính-nguyên-liệu-với--craft)
6. [Lưu dữ liệu và đưa lên GitHub](#6-lưu-dữ-liệu-và-đưa-lên-github)
7. [Câu hỏi thường gặp](#7-câu-hỏi-thường-gặp)

---

## 1. Giao diện chính

| Vị trí | Nút / ô | Dùng để |
|---|---|---|
| Thanh trên | 🔍 Ô tìm kiếm | Tìm consu theo tên, ingredient hoặc chỉ số (vd `Defense`, `Psych`) |
| Thanh trên | ⚡ **Speed** | Bật thì materials giảm một nửa (xem [mục 2](#speed)) |
| Thanh trên | 🛠 **Craft** | Mở hộp thoại tính nguyên liệu. Số nhỏ màu vàng là số loại consu đang chọn |
| Thanh trên | 📋 **Dán ảnh** / 📁 | Thêm consu từ ảnh chụp WynnBuilder |
| Thanh trên | **+ Thêm** | Thêm consu bằng tay |
| Dưới thanh trên | Tab **Tất cả / Food / Potion / Scroll** | Lọc theo loại |
| Dưới thanh trên | 📦 **Materials theo loại** | Bấm để xem materials cố định của từng loại |
| Thanh dưới | ⬇ Xuất / ⬆ Nhập / ↺ Xoá | Sao lưu dữ liệu (xem [mục 6](#6-lưu-dữ-liệu-và-đưa-lên-github)) |

---

## 2. Xem và tìm consu

Mỗi consu là một thẻ (card), gồm:

- **Tên, loại, level.** Nhãn đỏ **chưa xuất** nghĩa là consu này mới chỉ lưu trong trình duyệt của bạn ([mục 6](#6-lưu-dữ-liệu-và-đưa-lên-github)).
- **Hiệu ứng:** số bên trái là nhỏ nhất, bên phải là lớn nhất. Xanh là cộng, đỏ là trừ.
  Các chỉ số nguyên tố có màu và icon giống WynnBuilder (✹ Fire, ❉ Water, ❋ Air, ✦ Thunder, ✤ Earth).
- **Materials**, cố định theo loại:

  | Loại | Materials cho 1 lần craft |
  |---|---|
  | 🍖 Food | 14x Mahseer Meat, 7x Heather Grains |
  | 🧪 Potion | 7x Mahseer Oil, 14x Heather Grains |
  | 📜 Scroll | 7x Mahseer Oil, 7x Redwood Paper |

- **Ingredients:** các ingredient cần cho 1 lần craft, tối đa 6 món.
- **Chân thẻ:** 🔋 số charges (số lần dùng), ⏱ thời gian hiệu lực (phút:giây), và **hash**.
  Bấm vào hash để copy, rồi dán vào WynnBuilder để xem lại công thức.
- **Nút trên thẻ:** 🛠 thêm 1 lần craft vào Craft · ✏️ sửa · 🗑️ xoá.

<a id="speed"></a>
**⚡ Speed:** khi bật, materials giảm còn một nửa, **làm tròn xuống** (14 thành 7, 7 thành 3).
Ingredients **không** giảm. Speed áp dụng cho cả thẻ lẫn hộp thoại Craft.

---

## 3. Thêm consu bằng ảnh

Đây là cách nhanh nhất: web tự đọc thông tin từ ảnh chụp trang **Crafter** của WynnBuilder.

### Các bước

1. Mở công thức trên WynnBuilder Crafter.
2. **Chụp màn hình cả trang Crafter**, gồm 4 khung: Type/Ing, Attack Speed, Recipe Stats và khung kết quả bên phải.
   - Windows: **Win + Shift + S**, ảnh tự vào clipboard.
   - macOS: **Cmd + Ctrl + Shift + 4**.
3. Quay lại Wynn Consu và làm một trong các cách sau:
   - Bấm **📋 Dán ảnh**. Lần đầu trình duyệt sẽ hỏi quyền đọc clipboard, hãy chọn **Cho phép**.
   - Hoặc bấm **Ctrl + V** trên trang, khi không đang gõ trong ô nhập.
   - Hoặc bấm **📁** để chọn file ảnh, hay kéo thả file ảnh vào trang.
4. Chờ thanh thông báo chạy đến 100%. **Lần đầu** web phải tải bộ đọc chữ (vài MB) nên sẽ lâu hơn.
5. Form **Kiểm tra dữ liệu từ ảnh** mở ra, có ảnh của bạn ở trên cùng. Hãy:
   - Đọc các dòng cảnh báo (nếu có).
   - So lại **tên ingredient** và **hash** với ảnh.
   - **Đặt tên** cho consu, ví dụ `Def/Agi`.
   - Bấm **Lưu**.

### Web đọc được những gì

| Thông tin | Đọc từ |
|---|---|
| Loại (Food/Potion/Scroll) | Ô Type, hoặc dòng "Crafted …", hoặc suy ra từ materials |
| Ingredients | Các khung trong **Recipe Stats**. Tên giống nhau được gộp lại (vd 5x Psych Starfruit) |
| Hiệu ứng | Khung kết quả bên phải, kể cả dòng có icon nguyên tố |
| Charges, Duration, Level, Hash | Khung kết quả bên phải |

### Web kiểm tra ảnh

- ❌ **Ảnh không phải trang Crafter**: web từ chối và không mở form.
- ❌ **Trang Crafter chưa có ingredient hay hiệu ứng** (công thức trống): web cũng từ chối.
- ⚠️ **Thiếu thông tin**: form vẫn mở, kèm cảnh báo vàng:

  | Cảnh báo | Nên làm |
  |---|---|
  | Không đọc được loại consu | Chọn loại ở ô **Loại** |
  | Materials trong ảnh không khớp loại | Kiểm tra lại ô **Loại** |
  | Không đọc được ingredient / hiệu ứng | Nhập tay, hoặc chụp lại cả trang |
  | Đọc được hơn 6 ingredient | Xoá dòng thừa |
  | Tên lấy từ ô Ing 1-6, có thể bị cắt chữ | Sửa lại tên cho đủ |
  | Không đọc được charges / duration / hash | Nhập tay theo ảnh |

- ✅ **Ảnh hợp lệ, đã đọc đủ thông tin**: chỉ cần đặt tên rồi lưu.

> 💡 Hash có thể sai 1-2 ký tự giống nhau (`g` và `9`, `l` và `1`, `O` và `0`). Cách chắc nhất là
> bấm **Copy Hash** trên WynnBuilder rồi dán đè vào ô Hash.

---

## 4. Thêm, sửa, xoá bằng tay

- **Thêm:** bấm **+ Thêm**, chọn loại (materials tự đổi theo loại), rồi điền:
  - **Ingredients:** số lượng và tên. Bấm **+ Ingredient** để thêm dòng, **✕** để xoá dòng.
  - **Hiệu ứng:** tên chỉ số, min, max. Chỉ số dạng phần trăm thì ghi thêm `%` ở cuối tên,
    ví dụ `Fire Damage %` với min `20` và max `25`. Thẻ sẽ hiện **+20% … +25%**.
  - **Duration** ghi bằng **giây**, dạng `nhỏ-lớn`, ví dụ `810-816`. Thẻ sẽ hiện **13:30–13:36**.
- **Sửa:** bấm ✏️ trên thẻ.
- **Xoá:** bấm 🗑️ trên thẻ, rồi xác nhận.

---

## 5. Tính nguyên liệu với 🛠 Craft

Bấm **🛠 Craft** trên thanh trên để mở hộp thoại.

### Chọn consu (cột trái)

- Mỗi dòng tóm tắt: tên · 🧩 ingredients · 📦 materials · ⏱ thời gian · 🔋 charges.
- **Bấm vào một dòng** để thêm 1 lần craft. Bấm tiếp thì cộng thêm. Ô bên phải dòng hiện số đã chọn (vd `×7`).
- Gõ vào ô **🔍 Tìm consu** để lọc, rồi **Enter** để thêm món đầu tiên.
- Ở trang chính, nút 🛠 trên mỗi thẻ cũng thêm nhanh 1 lần craft.

### Đã chọn (cột phải)

- **− / số / +**: chỉnh số lần craft. Bạn cũng có thể gõ số trực tiếp.
- **Số charges nhận được**, ví dụ:

  > **21** charges
  > 7 potion × 3

  nghĩa là craft 7 potion, mỗi potion có 3 charges, tổng cộng 21 lần dùng.
- **✕**: bỏ consu khỏi danh sách.

### Tổng nguyên liệu

- Gồm **Materials** và **Ingredients** của mọi consu đã chọn, cộng dồn lại.
- Từ 64 trở lên được tính theo **stack** (1stx = 64), số gốc ghi nhỏ bên dưới:

  | Tổng | Hiển thị |
  |---|---|
  | 49 | **49** |
  | 84 | <kbd>1stx</kbd> + **20** |
  | 128 | <kbd>2stx</kbd> |
  | 133 | <kbd>2stx</kbd> + **5** |

- Dòng cuối là **tổng charges** nhận được.
- Bật **⚡ Speed** ngay trong hộp thoại để xem materials đã giảm một nửa.

### Nút dưới cùng

- **📋 Copy danh sách**: chép danh sách ra chữ để dán vào Discord hay ghi chú, ví dụ:
  ```
  🛠 Craft
  - Def/Agi ×7 → 21 charges

  Materials:
  - 49 Mahseer Oil [1★]
  - 1stx34 Heather Grains [1★] (98)

  Ingredients:
  - 35 Rock-Hard Beak
  - 7 Oddly Untouched Marshmallow

  Tổng: 21 charges
  ```
- **🗑 Xoá hết**: làm trống danh sách.

Danh sách craft được tự lưu, nên đóng hộp thoại hay tải lại trang vẫn còn.

---

## 6. Lưu dữ liệu và đưa lên GitHub

Web có 2 nơi lưu dữ liệu:

| Nơi lưu | Ai thấy | Ghi chú |
|---|---|---|
| File `data.js` trên GitHub | Mọi người mở web | Dữ liệu chính thức |
| Trình duyệt của bạn | Chỉ bạn, trên máy và trình duyệt này | Consu bạn vừa thêm hay sửa, có nhãn **chưa xuất** |

**Đưa consu mới lên GitHub cho mọi người cùng thấy:**
1. Bấm **⬇ Xuất data.js** ở thanh dưới. Trình duyệt sẽ tải về file `data.js`.
2. Chép file đó đè lên `data.js` trong thư mục repo đã clone.
3. Mở terminal trong thư mục repo:
   ```bash
   git add data.js
   git commit -m "Thêm consu mới"
   git push
   ```
4. Đợi khoảng 1 phút rồi tải lại web (Ctrl + F5). Nhãn **chưa xuất** sẽ tự mất.

**Các nút khác ở thanh dưới:**
- **⬆ Nhập file**: nạp consu từ file `data.js` hoặc `.json`, ví dụ để chuyển dữ liệu sang máy khác.
- **↺ Xoá dữ liệu trình duyệt**: xoá mọi thay đổi chưa xuất, quay về đúng `data.js` trên GitHub.
  ⚠️ Consu **chưa xuất** sẽ mất hẳn, nên hãy xuất trước nếu cần giữ.

---

## 7. Câu hỏi thường gặp

**Bấm 📋 Dán ảnh nhưng báo "Không đọc được clipboard"?**
Trình duyệt đã chặn quyền. Bấm biểu tượng cài đặt trang ở đầu thanh địa chỉ, cho phép **Clipboard**,
hoặc dùng **Ctrl + V** thay cho nút.

**Báo "Clipboard chưa có ảnh"?**
Bạn chưa copy ảnh. Hãy chụp bằng **Win + Shift + S** (ảnh tự vào clipboard), hoặc mở ảnh rồi copy.

**Đọc ảnh lâu hoặc báo "Không tải được thư viện OCR"?**
Lần đầu web cần mạng để tải bộ đọc chữ. Kiểm tra mạng rồi thử lại. Từ lần sau sẽ nhanh hơn.

**Ingredient bị đọc sai hoặc thiếu chữ?**
Hãy chụp **cả trang**, đủ khung Recipe Stats, và đừng thu nhỏ trình duyệt quá mức (nên để zoom 100%).
Tên sai thì sửa tay trong form trước khi lưu.

**Consu mình thêm biến mất?**
Có thể bạn đã đổi trình duyệt, dùng tab ẩn danh, hoặc bấm ↺ Xoá dữ liệu trình duyệt.
Consu chưa xuất chỉ nằm trong trình duyệt đã thêm, vì vậy hãy **Xuất data.js** thường xuyên.

**Web trên GitHub chưa cập nhật sau khi push?**
Đợi 1-2 phút rồi bấm **Ctrl + F5** để bỏ bản lưu tạm (cache) của trình duyệt.

**Chữ tiếng Việt bị lệch dấu hoặc lẫn font?**
Web dùng font **Be Vietnam Pro** (thiết kế riêng cho tiếng Việt), tải từ Google Fonts.
Nếu mạng chặn Google Fonts, web sẽ dùng font của máy. Hãy tải lại trang (Ctrl + F5) khi có mạng.
