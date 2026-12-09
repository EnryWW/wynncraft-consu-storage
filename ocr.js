/* ==========================================================
 *  ocr.js — "Thêm bằng ảnh"
 *  Đọc ảnh chụp trang Crafter của WynnBuilder bằng Tesseract.js
 *  (chạy ngay trong trình duyệt, không cần server).
 *
 *  OCR.read(file, onProgress, knownNames) → { draft, text, check }
 *    draft: consu đọc được (chưa có tên; materials lấy theo loại)
 *    text:  chữ thô OCR đọc ra (để soát lỗi)
 *    check: { ok, error, warnings[] } — kết quả xác thực ảnh
 *
 *  Các bước:
 *    1. findColumns   – tách ảnh theo các panel (cột) của trang
 *    2. findBoxColumns – trong cột Recipe Stats, tách 2 cột khung ingredient
 *    3. parse         – lấy dữ liệu từ chữ (sửa regex ở đây nếu cần)
 *    4. validate      – kiểm tra ảnh có đúng trang Crafter không
 * ========================================================== */
const OCR = {
  libUrl: "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js",
  scale: 2,             // phóng to ảnh trước khi đọc (chữ nhỏ đọc chuẩn hơn)
  worker: null,
  onProgress: null,
  // Dấu "[100%]" ở cuối mỗi khung ingredient (OCR có thể đọc thành "(100%]", "100%)")
  boxMark: /[\[(]?\s*\d{2,3}\s*%\s*[\])]/g,

  /* ---------- Tải thư viện khi cần ---------- */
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

  /* ---------- Đọc ảnh ---------- */
  async read(file, onProgress, knownNames = []) {
    this.onProgress = onProgress;
    const worker = await this.getWorker();
    const img = await createImageBitmap(file);
    const pix = this.pixels(img);

    const texts = [], boxTexts = [];
    for (const col of this.findColumns(pix)) {
      const text = await this.recognize(worker, img, col);
      texts.push(text);
      // Cột có ≥ 2 dấu "[100%]" là cột Recipe Stats → đọc riêng từng cột khung
      if ((text.match(this.boxMark) || []).length >= 2) {
        const boxes = this.findBoxColumns(pix, col);
        for (const run of boxes?.runs || []) {
          boxTexts.push(await this.recognize(worker, img, run, boxes.y0));
        }
      }
    }
    const text = texts.join("\n\n");
    const { draft, info } = this.parse(text, boxTexts, knownNames);
    return { text, draft, check: this.validate(text, draft, info) };
  },

  async recognize(worker, img, cols, y0 = 0) {
    const { data } = await worker.recognize(this.prepare(img, cols, y0));
    return data.text;
  },

  pixels(img) {
    const { width: W, height: H } = img;
    const ctx = Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d");
    ctx.drawImage(img, 0, 0);
    return { px: ctx.getImageData(0, 0, W, H).data, W, H };
  },

  /* 1. Tách cột: khe dọc gần như toàn màu nền trang.
   * Ảnh chụp đầy đủ có 4 cột (Ing lẻ | Ing chẵn | Recipe Stats | kết quả).
   * Không tách được (ảnh cắt nhỏ) → trả về nguyên ảnh. */
  findColumns({ px, W, H }) {
    const at = (x, y) => (y * W + x) * 4;
    const tally = {};
    const edge = [];
    for (let x = 0; x < W; x++) edge.push(at(x, 0), at(x, H - 1));
    for (let y = 0; y < H; y++) edge.push(at(0, y), at(W - 1, y));
    for (const i of edge) { const k = `${px[i]},${px[i + 1]},${px[i + 2]}`; tally[k] = (tally[k] || 0) + 1; }
    const bg = Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0].split(",").map(Number);
    const isBg = (i) => Math.abs(px[i] - bg[0]) <= 6 && Math.abs(px[i + 1] - bg[1]) <= 6 && Math.abs(px[i + 2] - bg[2]) <= 6;

    const gap = [];
    for (let x = 0; x < W; x++) {
      let n = 0;
      for (let y = 0; y < H; y++) if (isBg(at(x, y))) n++;
      gap.push(n / H >= 0.8);
    }
    const cols = this.runs(gap.map((g) => !g));
    const ok = cols.length > 1 && cols.every(([a, b]) => b - a >= W * 0.12);
    return ok ? cols : [[0, W]];
  },

  /* 2. Trong cột Recipe Stats: tìm hàng bắt đầu có khung (viền ngang dài),
   * rồi tách các cột khung — mỗi khung có viền nên là 1 dải "có nét" liền. */
  findBoxColumns({ px, W, H }, [x0, x1]) {
    const ink = (x, y) => { const i = (y * W + x) * 4; return Math.max(px[i], px[i + 1], px[i + 2]) > 150; };
    const w = x1 - x0;
    let y0 = -1;
    for (let y = 0; y < H && y0 < 0; y++) {
      let n = 0;
      for (let x = x0; x < x1; x++) if (ink(x, y)) n++;
      if (n >= w * 0.35) y0 = y;
    }
    if (y0 < 0) return null;
    const has = [];
    for (let x = x0; x < x1; x++) {
      let found = false;
      for (let y = y0; y < H && !found; y++) found = ink(x, y);
      has.push(found);
    }
    const runs = this.runs(has).filter(([a, b]) => b - a >= w * 0.2).map(([a, b]) => [a + x0, b + x0]);
    return runs.length ? { y0, runs } : null;
  },

  // [true,true,false,true] → các đoạn liên tiếp true: [[0,2],[3,4]]
  runs(flags) {
    const out = [];
    let start = null;
    flags.concat(false).forEach((f, i) => {
      if (f && start === null) start = i;
      if (!f && start !== null) { out.push([start, i]); start = null; }
    });
    return out;
  },

  /* Cắt vùng, phóng to, chữ màu (trắng/xanh/đỏ) → chữ đen trên nền trắng */
  prepare(img, [x0, x1], y0 = 0) {
    const pad = 20, s = this.scale, w = x1 - x0, h = img.height - y0;
    const canvas = Object.assign(document.createElement("canvas"), { width: w * s + pad * 2, height: h * s + pad * 2 });
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, x0, y0, w, h, pad, pad, w * s, h * s);

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const px = data.data;
    for (let i = 0; i < px.length; i += 4) {
      const v = 255 - Math.max(px[i], px[i + 1], px[i + 2]);
      px[i] = px[i + 1] = px[i + 2] = v;
    }
    ctx.putImageData(data, 0, 0);
    return canvas;
  },

  /* ---------- 3. Tách dữ liệu từ chữ ---------- */
  parse(raw, boxTexts = [], knownNames = []) {
    const text = raw.replace(/[—–−~]/g, "-");
    const flat = text.replace(/\s+/g, " ");
    const num = (s) => Number(s.replace(/,/g, ""));
    const info = {};

    // Loại: "Type: Food" / "Crafted food" / suy ra từ materials
    let type = (text.match(/Type\W*(Food|Potion|Scroll)/i) ||
                text.match(/Crafted\s+(food|potion|scroll)/i) || [])[1]?.toLowerCase() || "";
    const mats = window.WYNN_DATA?.materials || {};
    const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    info.materialType = Object.keys(mats).find((t) =>
      mats[t].every((m) => new RegExp(`\\b${m.qty}\\s*[xX×]\\s*${escRe(m.name)}`, "i").test(flat)));
    info.materialsSeen = /\b\d{1,2}\s*[xX×]\s+[A-Z][a-z]+ [A-Z][a-z]+\s*[\[(]/.test(flat);
    if (!type && info.materialType) type = info.materialType;

    const level = (flat.match(/Level Min\W*(\d+\s*-\s*\d+)/i) ||
                   flat.match(/Lv\W*(\d+\s*-\s*\d+)/i) || [])[1]?.replace(/\s/g, "") || "";

    // Ingredients: ưu tiên khung Recipe Stats (tên đầy đủ); không có thì dùng ô Ing 1-6
    let slots = this.boxSlots(boxTexts);
    info.ingSource = "boxes";
    if (!slots.length) {
      info.ingSource = "fields";
      slots = [...text.matchAll(/Ing\s*[1-6lI|]\s*[:;.]?\s*(.+?)(?=\s+Ing\s*[1-6lI|]\s*[:;.]|\n|$)/g)]
        .map((m) => this.cleanName(m[1]))
        .filter((n) => n && !/^no ingredient/i.test(n));
    }
    const counts = {};
    for (const slot of slots) {
      const name = this.knownName(slot, knownNames);
      counts[name] = (counts[name] || 0) + 1;
    }
    const ingredients = Object.entries(counts).map(([name, qty]) => ({ name, qty }));

    const effects = this.parseEffects(text);

    const charges = (flat.match(/Charges\W*(\d+)/i) || [])[1];
    info.chargesRead = !!charges;
    const dur = flat.match(/Duration\W*(\d+)\s*-\s*(\d+)/i);

    // Hash: trang có 2 chỗ ghi hash → lấy bản xuất hiện nhiều nhất
    const joined = text.replace(/(CR-[A-Za-z0-9]+)\s*\n\s*([A-Za-z0-9]{2,8})\s*\n/g, "$1$2\n");
    const hashes = joined.match(/CR-[A-Za-z0-9]{10,}/g) || [];
    const longest = Math.max(0, ...hashes.map((h) => h.length));
    const full = hashes.filter((h) => h.length >= longest - 1);
    const hash = full.sort((a, b) => full.filter((h) => h === b).length - full.filter((h) => h === a).length)[0] || "";

    const draft = {
      name: "", type, level, ingredients, effects,
      charges: charges ? num(charges) : 3,
      duration: dur ? `${dur[1]}-${dur[2]}` : "",
      hash, note: "",
    };
    return { draft, info };
  },

  /* Mỗi khung ingredient kết thúc bằng "[100%]" → chữ giữa 2 dấu đó là 1 tên
   * (tên dài xuống dòng như "Oddly Untouched / Marshmallow" vẫn ghép đúng). */
  boxSlots(boxTexts) {
    const slots = [];
    for (const t of boxTexts) {
      for (const chunk of t.split(this.boxMark)) {
        const name = this.cleanName(chunk.replace(/\s+/g, " "));
        if (/[A-Z][a-z]{2,}/.test(name) && !/no ingredient/i.test(name)) slots.push(name);
      }
    }
    return slots;
  },

  /* Hiệu ứng, mỗi dòng dạng: "10 Strength: 15", "-1008 Raw Health Regen: -756",
   * "20% ✹ Fire Damage %: 25%" (icon bị đọc thành ký tự rác → bỏ đi). */
  parseEffects(text) {
    // "Thunder Damage 35%" + dòng sau chỉ có "%:" (bị xuống dòng) → ghép lại
    const lines = [];
    for (const l of text.split("\n").map((s) => s.trim()).filter(Boolean)) {
      if (/^[%:\s]+$/.test(l) && lines.length) {
        lines[lines.length - 1] = lines[lines.length - 1]
          .replace(/\s+(-?\d[\d,]*(?:%|\/[35]s)?)\s*$/, ` ${l.replace(/\s/g, "")} $1`);
      } else lines.push(l);
    }
    const effects = [];
    const re = /^(-?\d[\d,]*)(%|\/[35]s)?\s+(.+?)\s*:\s*(-?\d[\d,]*)(%|\/[35]s)?\W*$/;
    for (const line of lines) {
      const m = line.match(re);
      if (!m) continue;
      const start = m[3].search(/[A-Z][A-Za-z]/);         // bỏ ký tự rác (icon) phía trước
      if (start < 0) continue;
      let stat = m[3].slice(start).replace(/\s+/g, " ").replace(/\s*%$/, " %").trim();
      if (/^(lv|type|hash|tier|ing)\b|level|charges|duration|^health$/i.test(stat)) continue;
      const unit = m[2] || m[5];
      if (unit && !stat.endsWith(unit)) stat += ` ${unit}`;   // "Mana Regen" + "/5s"
      if (!effects.some((e) => e.stat === stat)) {
        effects.push({ stat, min: Number(m[1].replace(/,/g, "")), max: Number(m[4].replace(/,/g, "")) });
      }
    }
    return effects;
  },

  // Ô Ing có thể cắt chữ → nếu khớp phần cuối/đầu của tên đã lưu thì dùng tên đã lưu
  knownName(name, knownNames) {
    const n = name.toLowerCase();
    return knownNames.find((k) => k.toLowerCase() === n) ||
      knownNames.find((k) => k.length > n.length && (k.toLowerCase().endsWith(" " + n) || k.toLowerCase().startsWith(n))) ||
      name;
  },

  // Bỏ ký tự rác OCR hay dính ở đầu/cuối tên
  cleanName(s) {
    return s.replace(/^[^A-Za-z]+/, "").replace(/[^A-Za-z')]+$/, "").replace(/\s{2,}/g, " ").trim();
  },

  /* ---------- 4. Xác thực ảnh ---------- */
  validate(text, draft, info) {
    const signals = [/Recipe Stats/i, /Crafting Materials/i, /Charges/i, /Duration/i,
      /Crafted\s+(food|potion|scroll)/i, /Combat Level/i, /\bIng\s*\d/i, /CR-[A-Za-z0-9]{6,}/, this.boxMark]
      .filter((r) => { r.lastIndex = 0; return r.test(text); }).length;
    this.boxMark.lastIndex = 0;
    if (signals < 2) {
      return { ok: false, error: "Ảnh không giống trang Crafter của WynnBuilder." };
    }
    if (!draft.ingredients.length && !draft.effects.length) {
      return { ok: false, error: "Ảnh là trang Crafter nhưng không có ingredient hay hiệu ứng nào." };
    }

    const label = (t) => (typeof CONFIG !== "undefined" && CONFIG.types[t]?.label) || t;
    const warnings = [];
    if (!draft.type) warnings.push("Không đọc được loại consu, hãy chọn tay.");
    if (info.materialType && draft.type && info.materialType !== draft.type) {
      warnings.push(`Materials trong ảnh là của ${label(info.materialType)} nhưng loại đọc được là ${label(draft.type)}.`);
    } else if (info.materialsSeen && !info.materialType) {
      warnings.push("Materials trong ảnh không khớp với materials cố định của web (khác level?).");
    }
    const n = draft.ingredients.reduce((s, i) => s + i.qty, 0);
    if (!n) warnings.push("Không đọc được ingredient nào.");
    else if (n > 6) warnings.push(`Đọc được ${n} ingredient (tối đa 6), hãy kiểm tra lại.`);
    if (n && info.ingSource === "fields") warnings.push("Không thấy khung Recipe Stats, tên ingredient lấy từ ô Ing 1-6 nên có thể bị cắt chữ.");
    if (!draft.effects.length) warnings.push("Không đọc được hiệu ứng nào.");
    if (!info.chargesRead) warnings.push("Không đọc được charges (đang để 3).");
    if (!draft.duration) warnings.push("Không đọc được duration.");
    if (!draft.hash) warnings.push("Không đọc được hash.");
    return { ok: true, warnings };
  },
};
