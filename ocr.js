/* ==========================================================
 *  ocr.js — "Thêm bằng ảnh"
 *  Đọc ảnh chụp trang Crafter của WynnBuilder bằng Tesseract.js
 *  (chạy ngay trong trình duyệt, không cần server).
 *
 *  OCR.read(file, onProgress)  → { draft, text }
 *    draft: consumable đọc được (chưa có tên) để mở form kiểm tra
 *    text:  chữ thô OCR đọc ra (để soát lỗi)
 *
 *  Muốn chỉnh cách đọc: sửa các regex trong OCR.parse().
 * ========================================================== */
const OCR = {
  libUrl: "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js",
  scale: 2,             // phóng to ảnh trước khi đọc (chữ nhỏ đọc chuẩn hơn)
  worker: null,
  onProgress: null,

  /* --- Tải thư viện khi cần (lần đầu bấm mới tải, trang vẫn nhẹ) --- */
  async loadLib() {
    if (window.Tesseract) return;
    await new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = this.libUrl;
      s.onload = ok;
      s.onerror = () => fail(new Error("Không tải được thư viện OCR (kiểm tra mạng)"));
      document.head.append(s);
    });
  },

  async getWorker() {
    await this.loadLib();
    if (!this.worker) {
      this.worker = await Tesseract.createWorker("eng", 1, {
        logger: (m) => this.onProgress?.(m),
      });
    }
    return this.worker;
  },

  /* --- Tìm các cột panel: khe dọc gần như toàn màu nền trang ---
   * Ảnh chụp đầy đủ trang Crafter có 4 cột (Ing lẻ | Ing chẵn | Recipe Stats | kết quả).
   * Đọc từng cột riêng giúp OCR không trộn chữ giữa các cột.
   * Ảnh cắt nhỏ (không tách được) → đọc nguyên ảnh. */
  findColumns(img) {
    const { width: W, height: H } = img;
    const ctx = Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d");
    ctx.drawImage(img, 0, 0);
    const px = ctx.getImageData(0, 0, W, H).data;
    const at = (x, y) => (y * W + x) * 4;

    // Màu nền = màu xuất hiện nhiều nhất ở viền ảnh
    const tally = {};
    const edge = [];
    for (let x = 0; x < W; x++) edge.push(at(x, 0), at(x, H - 1));
    for (let y = 0; y < H; y++) edge.push(at(0, y), at(W - 1, y));
    for (const i of edge) { const k = `${px[i]},${px[i + 1]},${px[i + 2]}`; tally[k] = (tally[k] || 0) + 1; }
    const bg = Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0].split(",").map(Number);
    const isBg = (i) => Math.abs(px[i] - bg[0]) <= 6 && Math.abs(px[i + 1] - bg[1]) <= 6 && Math.abs(px[i + 2] - bg[2]) <= 6;

    // Cột x là "khe" nếu ≥ 80% điểm ảnh là màu nền
    const gap = [];
    for (let x = 0; x < W; x++) {
      let n = 0;
      for (let y = 0; y < H; y++) if (isBg(at(x, y))) n++;
      gap.push(n / H >= 0.8);
    }
    const cols = [];
    let start = null;
    gap.concat(true).forEach((g, x) => {
      if (!g && start === null) start = x;
      if (g && start !== null) { cols.push([start, x]); start = null; }
    });
    const ok = cols.length > 1 && cols.every(([a, b]) => b - a >= W * 0.12);
    return ok ? cols : [[0, W]];
  },

  /* --- Cắt 1 cột, phóng to, chữ màu (trắng/xanh/đỏ) → chữ đen trên nền trắng --- */
  prepare(img, [x0, x1]) {
    const pad = 20, s = this.scale, w = x1 - x0;
    const canvas = Object.assign(document.createElement("canvas"),
      { width: w * s + pad * 2, height: img.height * s + pad * 2 });
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, x0, 0, w, img.height, pad, pad, w * s, img.height * s);

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const px = data.data;
    for (let i = 0; i < px.length; i += 4) {
      // Lấy kênh sáng nhất để chữ đỏ/xanh cũng sáng như chữ trắng, rồi đảo màu
      const v = 255 - Math.max(px[i], px[i + 1], px[i + 2]);
      px[i] = px[i + 1] = px[i + 2] = v;
    }
    ctx.putImageData(data, 0, 0);
    return canvas;
  },

  async read(file, onProgress, knownNames = []) {
    this.onProgress = onProgress;
    const worker = await this.getWorker();
    const img = await createImageBitmap(file);
    const texts = [];
    for (const col of this.findColumns(img)) {
      const { data } = await worker.recognize(this.prepare(img, col));
      texts.push(data.text);
    }
    const text = texts.join("\n\n");
    return { text, draft: this.parse(text, knownNames) };
  },

  /* --- Tách dữ liệu từ chữ OCR --- */
  parse(raw, knownNames = []) {
    const text = raw.replace(/[—–−~]/g, "-").replace(/[“”]/g, '"');
    const flat = text.replace(/\s+/g, " ");
    const num = (s) => Number(s.replace(/,/g, ""));

    // Loại: "Type: Food" hoặc "Crafted food"
    const type = (text.match(/Type\W*(Food|Potion|Scroll)/i) ||
                  text.match(/Crafted\s+(food|potion|scroll)/i) || [])[1]?.toLowerCase() || "";

    // Level: "Combat Level Min: 117-119" hoặc "Lv: 117-119"
    const level = (flat.match(/Level Min\W*(\d+\s*-\s*\d+)/i) ||
                   flat.match(/Lv\W*(\d+\s*-\s*\d+)/i) || [])[1]?.replace(/\s/g, "") || "";

    // Materials: "14x Mahseer Meat[...]"
    const materials = [];
    for (const m of flat.matchAll(/\b(\d{1,2})\s*[xX×]\s+([A-Z][a-z']+(?: [A-Z][a-z']+)*)/g)) {
      if (!materials.some((x) => x.name === m[2])) materials.push({ name: m[2], qty: num(m[1]), tier: 1 });
    }

    // Ingredients: "Ing 1: Red Mercury" … "Ing 6: ..." → gộp tên giống nhau
    const slots = [...text.matchAll(/Ing\s*[1-6lI|]\s*[:;.]?\s*(.+?)(?=\s+Ing\s*[1-6lI|]\s*[:;.]|\n|$)/g)]
      .map((m) => this.cleanName(m[1]))
      .filter((n) => n && !/^no ingredient/i.test(n));
    // Từ cuối của các tên khác — để không ghép nhầm "Red Mercury" + "Rock-Hard Beak"
    const tails = new Set([...slots, ...materials.map((m) => m.name)].map((n) => n.split(" ").pop().toLowerCase()));
    const counts = {};
    for (const slot of slots) {
      const name = this.fullName(slot, flat, knownNames, tails);
      counts[name] = (counts[name] || 0) + 1;
    }
    const ingredients = Object.entries(counts).map(([name, qty]) => ({ name, qty }));

    // Hiệu ứng: "3600 Health Bonus: 4800", "-1008 Raw Health Regen: -756", "10% Xyz: 30%"
    const effects = [];
    const effRe = /(-?\d[\d,]*)(%|\/[35]s)?\s+([A-Z][A-Za-z .'/]*?[a-z])\s*:\s*(-?\d[\d,]*)(%|\/[35]s)?/g;
    for (const m of flat.matchAll(effRe)) {
      const stat = m[3].trim();
      if (/^(lv|type|hash|tier|ing)\b|level|charges|duration|^health$/i.test(stat)) continue;
      if (!effects.some((e) => e.stat === stat)) {
        effects.push({ stat, min: num(m[1]), max: num(m[4]), ...(m[2] || m[5] ? { unit: m[2] || m[5] } : {}) });
      }
    }

    const charges = (flat.match(/Charges\W*(\d+)/i) || [])[1];
    const dur = flat.match(/Duration\W*(\d+)\s*-\s*(\d+)/i);
    // Hash: trang có 2 chỗ ghi hash (link trên cùng bị xuống dòng + dòng dưới cùng).
    // Lấy bản xuất hiện nhiều nhất; hoà thì lấy bản đầu tiên.
    const joined = text.replace(/(CR-[A-Za-z0-9]+)\s*\n\s*([A-Za-z0-9]{2,8})\s*\n/g, "$1$2\n");
    const hashes = (joined.match(/CR-[A-Za-z0-9]{10,}/g) || []);
    const longest = Math.max(0, ...hashes.map((h) => h.length));
    const full = hashes.filter((h) => h.length >= longest - 1);
    const hash = full.sort((a, b) => full.filter((h) => h === b).length - full.filter((h) => h === a).length)[0] || "";

    return {
      name: "",
      type, level, materials, ingredients, effects,
      charges: charges ? num(charges) : 3,
      duration: dur ? `${dur[1]}-${dur[2]}` : "",
      hash,
      note: "",
    };
  },

  /* Ô "Ing N" trên WynnBuilder hay cắt mất chữ đầu của tên dài
   * (vd "Untouched Marshmallow" thay vì "Oddly Untouched Marshmallow").
   * Tìm tên đầy đủ: 1) trong các tên đã lưu, 2) trong khung Recipe Stats. */
  fullName(name, flat, knownNames, tails = new Set()) {
    const known = knownNames.find((k) => k.length > name.length && k.toLowerCase().endsWith(" " + name.toLowerCase()));
    if (known) return known;
    if (name.length < 15) return name;               // tên ngắn thì không bị cắt
    // Trong Recipe Stats tên dài bị xuống dòng: "Oddly Untouched / Marshmallow"
    // → tìm chữ đứng ngay trước chữ đầu của tên.
    const words = name.toLowerCase().split(/\s+/);
    const first = name.split(" ")[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    for (const m of flat.matchAll(new RegExp(`([A-Z][A-Za-z'-]+) ${first}\\b`, "g"))) {
      const w = m[1].toLowerCase();
      if (!words.includes(w) && !tails.has(w) && !/^(ing|tier|no)$/.test(w)) return `${m[1]} ${name}`;
    }
    return name;
  },

  // Bỏ ký tự rác OCR hay dính ở đầu/cuối tên
  cleanName(s) {
    return s.replace(/^[^A-Za-z]+/, "").replace(/[^A-Za-z')]+$/, "").replace(/\s{2,}/g, " ").trim();
  },
};
