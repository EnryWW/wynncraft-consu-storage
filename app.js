/* ==========================================================
 *  Wynn Consu — app.js (trang chính)
 *  1. CONFIG              – thông số dễ chỉnh
 *  2. Tiện ích + định dạng
 *  3. Store               – data.js + thay đổi lưu trong localStorage
 *  4. Danh sách card
 *  5. Form thêm / sửa
 *  6. Thêm bằng ảnh       – dán từ clipboard / chọn file / kéo thả (đọc ảnh: ocr.js)
 *  7. Import / Export
 *  8. Sự kiện + khởi động
 *  Hộp thoại Craft nằm ở craft.js
 * ========================================================== */

/* ---------- 1. CONFIG ---------- */
const CONFIG = {
  storageKey: "wynn-consumables-v1",
  speedFactor: 0.5,        // Speed: materials còn 1/2
  round: Math.floor,       // làm tròn xuống khi giảm (7 → 3)
  stackSize: 64,           // 1 stack (stx) = 64 món
  maxTier: 3,
  types: {
    food:   { label: "Food",   icon: "🍖" },
    potion: { label: "Potion", icon: "🧪" },
    scroll: { label: "Scroll", icon: "📜" },
  },
};

const DATA = window.WYNN_DATA || {};
const MATERIALS = DATA.materials || {};   // materials cố định theo loại

/* ---------- 2. Tiện ích + định dạng ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const slug = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";

// toast(msg) → hiện 1.8 giây;  { ms: 4000 } → hiện lâu hơn;  { stay: true } → hiện đến lần gọi sau
function toast(msg, { stay = false, ms = 1800 } = {}) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  if (!stay) toast.t = setTimeout(() => el.classList.remove("show"), ms);
}

const state = { type: "all", query: "", speed: false };

const typeInfo = (type) => CONFIG.types[type] || { label: type || "?", icon: "❔" };
const materialsOf = (type) => MATERIALS[type] || [];
// Số material cho 1 lần craft (đã tính Speed)
const matPerCraft = (qty) => (state.speed ? CONFIG.round(qty * CONFIG.speedFactor) : qty);

const stars = (tier = 1) =>
  `<span class="stars">[${"✫".repeat(tier)}<i>${"✫".repeat(Math.max(0, CONFIG.maxTier - tier))}</i>]</span>`;

const fmtNum = (n, unit = "") => `${n > 0 ? "+" : ""}${n}${esc(unit)}`;

// Đơn vị nằm luôn trong tên stat: "Fire Damage %" → số hiển thị "20%"; "Mana Regen /5s" → "5/5s"
function splitStat(stat = "") {
  const m = stat.match(/^(.*?)\s*(%|\/\d+s)$/);
  return m ? { name: m[1], unit: m[2] } : { name: stat, unit: "" };
}

// Tô màu + icon nguyên tố giống WynnBuilder
const ELEMENTS = {
  Fire: { icon: "✹", color: "#ff5555" },
  Water: { icon: "❉", color: "#55ffff" },
  Air: { icon: "❋", color: "#ffffff" },
  Thunder: { icon: "✦", color: "#ffff55" },
  Earth: { icon: "✤", color: "#00aa00" },
};
function statLabel(name) {
  return esc(name).replace(/\b(Fire|Water|Air|Thunder|Earth)\b/, (w) =>
    `<span style="color:${ELEMENTS[w].color}">${ELEMENTS[w].icon} ${w}</span>`);
}

// Dữ liệu cũ có trường "unit" riêng → gộp vào tên stat
function normalizeItem(c) {
  delete c.materials;
  c.effects = (c.effects || []).map(({ unit, ...e }) =>
    (unit && !e.stat.endsWith(unit) ? { ...e, stat: `${e.stat} ${unit}` } : e));
  return c;
}

// "810-816" (giây) → "13:30–13:36";  "60-60" → "1:00"
function fmtDuration(d) {
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const [a, b = a] = String(d ?? "").split("-").map((s) => parseInt(s)).filter((n) => !isNaN(n));
  if (a === undefined) return "?";
  return a === b ? mmss(a) : `${mmss(a)}–${mmss(b)}`;
}

// Số lượng theo stack: 84 → "1stx + 20" (HTML) / "1stx20" (chữ thường)
function fmtStack(n) {
  const s = Math.floor(n / CONFIG.stackSize), r = n % CONFIG.stackSize;
  if (!s) return `<b class="qty">${n}</b>`;
  return `<span class="stx">${s}stx</span>${r ? `<span class="plus">+</span><b class="qty">${r}</b>` : ""}`;
}
function stackText(n) {
  const s = Math.floor(n / CONFIG.stackSize), r = n % CONFIG.stackSize;
  return s ? `${s}stx${r || ""}` : String(n);
}

/* ---------- 3. Store ----------
 * data.js là dữ liệu gốc (trên GitHub).
 * localStorage chỉ lưu phần thay đổi: { items: {id: item}, deleted: [id] }
 */
const Store = {
  base: (DATA.consumables || []).map(normalizeItem),
  local: { items: {}, deleted: [] },

  key() { return CONFIG.storageKey; },
  load() {
    this.migrateProfiles();
    try {
      const raw = localStorage.getItem(this.key());
      if (raw) this.local = { items: {}, deleted: [], ...JSON.parse(raw) };
    } catch { /* bỏ qua dữ liệu hỏng */ }
    Object.values(this.local.items).forEach(normalizeItem);   // chuyển dữ liệu bản cũ
    // Bỏ các bản local giống hệt data.js (sau khi đã cập nhật data.js)
    for (const b of this.base) {
      if (same(this.local.items[b.id], b)) delete this.local.items[b.id];
    }
  },
  save() {
    try { localStorage.setItem(this.key(), JSON.stringify(this.local)); }
    catch (e) { alert("Không lưu được vào trình duyệt: " + e.message); }
  },
  // Đã từng mở bản thử nghiệm có "profile" → gom consu chưa lưu về chỗ cũ, 1 lần
  migrateProfiles() {
    const prefix = CONFIG.storageKey + ":";
    const keys = Object.keys(localStorage).filter((k) => k.startsWith(prefix));
    if (!keys.length) return;
    const merged = { items: {}, deleted: [] };
    try { Object.assign(merged, JSON.parse(localStorage.getItem(this.key())) || {}); } catch { /* bỏ qua */ }
    for (const k of keys) {
      try {
        if (k.startsWith(prefix + "p:")) Object.assign(merged.items, JSON.parse(localStorage.getItem(k)).items);
        if (k.startsWith(prefix + "craft:") && !localStorage.getItem(prefix.slice(0, -1) + "-craft")) {
          localStorage.setItem(prefix.slice(0, -1) + "-craft", localStorage.getItem(k));
        }
      } catch { /* bỏ qua */ }
      localStorage.removeItem(k);
    }
    localStorage.setItem(this.key(), JSON.stringify(merged));
  },
  all() {
    const { items, deleted } = this.local;
    const baseIds = new Set(this.base.map((b) => b.id));
    const fromBase = this.base.filter((b) => !deleted.includes(b.id)).map((b) => items[b.id] || b);
    const added = Object.values(items).filter((i) => !baseIds.has(i.id));
    return [...fromBase, ...added];
  },
  get(id) { return this.all().find((i) => i.id === id); },
  isLocal(id) { return id in this.local.items; },
  put(item) {
    this.local.items[item.id] = item;
    this.local.deleted = this.local.deleted.filter((d) => d !== item.id);
    this.save();
  },
  remove(id) {
    delete this.local.items[id];
    if (this.base.some((b) => b.id === id)) this.local.deleted.push(id);
    this.save();
  },
  reset() {
    this.local = { items: {}, deleted: [] };
    localStorage.removeItem(this.key());
  },
  newId(name) {
    const ids = new Set(this.all().map((i) => i.id));
    let id = slug(name), n = 2;
    while (ids.has(id)) id = `${slug(name)}-${n++}`;
    return id;
  },
};

/* ---------- 4. Danh sách card ---------- */
function effectRow(e) {
  const { name, unit } = splitStat(e.stat);
  const cls = (v) => (v < 0 ? "neg" : "pos");
  return `<li><b class="${cls(e.min)}">${fmtNum(e.min, unit)}</b><span>${statLabel(name)}</span><b class="${cls(e.max)}">${fmtNum(e.max, unit)}</b></li>`;
}

function materialItems(type) {
  const mats = materialsOf(type);
  if (!mats.length) return `<li class="muted">—</li>`;
  return mats.map((m) => `<li><b class="qty">${matPerCraft(m.qty)}x</b> ${esc(m.name)} ${stars(m.tier)}</li>`).join("");
}

function ingredientItems(list) {
  if (!list || !list.length) return `<li class="muted">—</li>`;
  return list.map((i) => `<li><b class="qty">${i.qty}x</b> ${esc(i.name)}</li>`).join("");
}

function card(c) {
  const t = typeInfo(c.type);
  return `
  <article class="card t-${esc(c.type)}" data-id="${esc(c.id)}">
    <header class="card-head">
      <div class="card-icon">${t.icon}</div>
      <div class="card-title">
        <h3>${esc(c.name)}</h3>
        <div class="meta">
          <span class="badge">${t.label}</span>
          <span>Lv ${esc(c.level || "?")}</span>
          ${Store.isLocal(c.id) ? `<span class="badge local" title="Chỉ có trong trình duyệt này. Bấm 'Xuất data.js' để đưa lên GitHub.">chưa xuất</span>` : ""}
        </div>
      </div>
      <div class="card-actions">
        <button class="icon-btn" data-act="craft" title="Thêm 1 vào Craft">🛠</button>
        <button class="icon-btn" data-act="edit" title="Sửa">✏️</button>
        <button class="icon-btn" data-act="delete" title="Xoá">🗑️</button>
      </div>
    </header>

    ${c.effects?.length ? `<ul class="effects">${c.effects.map(effectRow).join("")}</ul>` : ""}

    <div class="recipe">
      <section>
        <h4>Materials ${state.speed ? `<span class="speed-tag">⚡ ½</span>` : ""}</h4>
        <ul>${materialItems(c.type)}</ul>
      </section>
      <section>
        <h4>Ingredients</h4>
        <ul>${ingredientItems(c.ingredients)}</ul>
      </section>
    </div>

    ${c.note ? `<p class="note">${esc(c.note)}</p>` : ""}

    <footer class="card-foot">
      <span title="Số lần dùng của 1 consu">🔋 ${esc(c.charges ?? "?")} charges</span>
      <span title="${esc(c.duration)} giây">⏱ ${fmtDuration(c.duration)}</span>
      ${c.hash ? `<button class="hash" data-act="copy" title="Bấm để copy hash">${esc(c.hash)}</button>` : ""}
    </footer>
  </article>`;
}

function matches(c) {
  if (state.type !== "all" && c.type !== state.type) return false;
  if (!state.query) return true;
  const text = [c.name, c.type, c.level, c.note,
    ...(c.ingredients || []).map((i) => i.name),
    ...(c.effects || []).map((e) => e.stat)].join(" ").toLowerCase();
  return text.includes(state.query);
}

function renderTabs(all) {
  const tabs = [["all", "Tất cả", "✨"], ...Object.entries(CONFIG.types).map(([k, v]) => [k, v.label, v.icon])];
  $("#tabs").innerHTML = tabs.map(([key, label, icon]) => {
    const n = key === "all" ? all.length : all.filter((c) => c.type === key).length;
    return `<button class="tab ${state.type === key ? "active" : ""}" data-type="${key}">${icon} ${label} <small>${n}</small></button>`;
  }).join("");
}

function renderMaterialsInfo() {
  const box = $("#presets");
  const open = box.open;
  box.innerHTML = `<summary>📦 Materials theo loại (cố định)</summary>
    <div class="preset-row">
      ${Object.keys(CONFIG.types).map((type) => `
        <div class="preset">
          <strong>${typeInfo(type).icon} ${typeInfo(type).label}</strong>
          <ul>${materialItems(type)}</ul>
        </div>`).join("")}
    </div>`;
  box.open = open;
}

function render() {
  const all = Store.all();
  const shown = all.filter(matches);
  renderTabs(all);
  renderMaterialsInfo();
  $("#list").innerHTML = shown.map(card).join("");
  $("#empty").hidden = shown.length > 0;
  window.Craft?.updateBadge();
}

function setSpeed(on) {
  state.speed = on;
  $("#speed").checked = on;
  $("#craft-speed").checked = on;
  render();
  window.Craft?.render();
}

/* ---------- 5. Form thêm / sửa ---------- */
const form = $("#editor-form");
const dialog = $("#editor");
let editingId = null;

// Các dòng có thể thêm/xoá trong form. "main" = cột bắt buộc.
const ROWS = {
  effects: {
    main: "stat",
    fields: [
      { key: "stat", ph: "Stat (Defense, Fire Damage %…)", cls: "grow" },
      { key: "min", ph: "min", num: true },
      { key: "max", ph: "max", num: true },
    ],
  },
  ingredients: {
    main: "name",
    fields: [
      { key: "qty", ph: "SL", num: true, def: 1 },
      { key: "name", ph: "Rock-Hard Beak", cls: "grow" },
    ],
  },
};

function addRow(kind, data = {}) {
  const row = document.createElement("div");
  row.className = "row";
  row.innerHTML = ROWS[kind].fields.map((f) =>
    `<input data-key="${f.key}" ${f.num ? 'type="number" step="any"' : ""} class="${f.cls || ""}"
      placeholder="${f.ph}" value="${esc(data[f.key] ?? "")}">`).join("") +
    `<button type="button" class="icon-btn" data-remove title="Xoá dòng">✕</button>`;
  $(`[data-rows="${kind}"]`, form).append(row);
}

function readRows(kind) {
  const { main, fields } = ROWS[kind];
  return $$(`[data-rows="${kind}"] .row`, form).map((row) => {
    const o = {};
    for (const f of fields) {
      const v = $(`[data-key="${f.key}"]`, row).value.trim();
      if (f.num) o[f.key] = v === "" ? (f.def ?? 0) : Number(v);
      else if (v) o[f.key] = v;
    }
    return o;
  }).filter((o) => o[main]);
}

function setRows(kind, list) {
  $(`[data-rows="${kind}"]`, form).innerHTML = "";
  (list && list.length ? list : [{}]).forEach((x) => addRow(kind, x));
}

function renderFormMaterials() {
  const mats = materialsOf(form.elements.type.value);
  $("#form-materials").innerHTML = mats.map((m) =>
    `<li><b class="qty">${m.qty}x</b> ${esc(m.name)} ${stars(m.tier)}</li>`).join("") || `<li class="muted">—</li>`;
}

// item: consu cần sửa (có id) hoặc bản nháp (không id) để thêm mới
// ocr:  { image, text, warnings } khi bản nháp được đọc từ ảnh
function openEditor(item = null, ocr = null) {
  editingId = item?.id || null;
  form.reset();
  $("#editor-title").textContent = editingId ? `Sửa: ${item.name}`
    : ocr ? "Kiểm tra dữ liệu từ ảnh" : "Thêm consu";

  const c = { type: "potion", level: "117-119", charges: 3, ...item };
  if (!c.type) c.type = "potion";
  for (const key of ["name", "type", "level", "charges", "duration", "hash", "note"]) {
    form.elements[key].value = c[key] ?? "";
  }
  renderFormMaterials();
  setRows("ingredients", c.ingredients);
  setRows("effects", c.effects);

  $("#ocr-box").hidden = !ocr;
  if (ocr) {
    $("#ocr-img").src = ocr.image;
    $("#ocr-text").textContent = ocr.text;
    const warns = ocr.warnings || [];
    $("#ocr-warn").innerHTML = warns.length
      ? warns.map((w) => `<li>⚠️ ${esc(w)}</li>`).join("")
      : `<li class="ok">✅ Ảnh hợp lệ, đã đọc đủ thông tin.</li>`;
  }
  dialog.showModal();
  if (ocr) form.elements.name.focus();
}

function saveEditor() {
  const f = form.elements;
  const item = {
    id: editingId || Store.newId(f.name.value),
    name: f.name.value.trim(),
    type: f.type.value,
    level: f.level.value.trim(),
    ingredients: readRows("ingredients"),
    effects: readRows("effects"),
    charges: f.charges.value === "" ? null : Number(f.charges.value),
    duration: f.duration.value.trim(),
    hash: f.hash.value.trim(),
    note: f.note.value.trim(),
  };
  Store.put(item);
  dialog.close();
  render();
  toast(`Đã lưu "${item.name}"`);
}

/* ---------- 6. Thêm bằng ảnh ---------- */
async function addFromImage(file) {
  if (!file || !file.type.startsWith("image/")) return toast("Hãy chọn một file ảnh");
  if (addFromImage.busy) return toast("Đang đọc ảnh khác, chờ chút…");
  addFromImage.busy = true;
  toast("📷 Đang chuẩn bị đọc ảnh…", { stay: true });
  try {
    const known = Store.all().flatMap((c) => (c.ingredients || []).map((i) => i.name));
    const { draft, text, check } = await OCR.read(file, (m) => {
      if (m.status === "recognizing text") toast(`📷 Đang đọc ảnh… ${Math.round(m.progress * 100)}%`, { stay: true });
      else if (m.status?.startsWith("loading")) toast("📷 Đang tải bộ đọc chữ (lần đầu hơi lâu)…", { stay: true });
    }, known);
    // Bước xác thực: ảnh không hợp lệ thì dừng, không mở form
    if (!check.ok) return toast("❌ " + check.error, { ms: 4500 });
    toast(check.warnings.length ? "Đọc xong, có vài chỗ cần kiểm tra" : "Đọc xong ✅");
    if (dialog.open) dialog.close();
    openEditor(draft, { image: URL.createObjectURL(file), text, warnings: check.warnings });
  } catch (e) {
    console.error(e);
    toast("Không đọc được ảnh: " + e.message);
  } finally {
    addFromImage.busy = false;
  }
}

// Đọc ảnh đã copy trong clipboard (trình duyệt sẽ hỏi quyền lần đầu)
async function pasteFromClipboard() {
  if (!navigator.clipboard?.read) return toast("Trình duyệt không hỗ trợ, hãy bấm Ctrl+V trên trang");
  try {
    for (const item of await navigator.clipboard.read()) {
      const type = item.types.find((t) => t.startsWith("image/"));
      if (type) {
        const blob = await item.getType(type);
        return addFromImage(new File([blob], "clipboard.png", { type }));
      }
    }
    toast("Clipboard chưa có ảnh, hãy chụp hoặc copy ảnh trước");
  } catch (e) {
    console.error(e);
    toast("Không đọc được clipboard, hãy cho phép quyền hoặc bấm Ctrl+V");
  }
}

/* ---------- 7. Import / Export ---------- */
function download(filename, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function exportData() {
  const data = { materials: MATERIALS, consumables: Store.all() };
  const header = "// Dữ liệu consu — xuất từ web. Chép đè file này lên data.js trong repo.\n";
  download("data.js", `${header}window.WYNN_DATA = ${JSON.stringify(data, null, 2)};\n`);
  toast("Đã xuất data.js");
}


async function importData(file) {
  try {
    const text = await file.text();
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    const list = Array.isArray(json) ? json : json.consumables || [];
    list.forEach((c) => Store.put(normalizeItem({ ...c, id: c.id || Store.newId(c.name) })));
    render();
    toast(`Đã nhập ${list.length} consu`);
  } catch (e) {
    alert("File không hợp lệ: " + e.message);
  }
}

/* ---------- 8. Sự kiện + khởi động ---------- */
function bindEvents() {
  $("#search").addEventListener("input", (e) => { state.query = e.target.value.trim().toLowerCase(); render(); });
  $("#speed").addEventListener("change", (e) => setSpeed(e.target.checked));
  $("#btn-add").addEventListener("click", () => openEditor());

  $("#tabs").addEventListener("click", (e) => {
    const tab = e.target.closest("[data-type]");
    if (tab) { state.type = tab.dataset.type; render(); }
  });

  $("#list").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const item = Store.get(btn.closest(".card").dataset.id);
    const act = btn.dataset.act;
    if (act === "edit") openEditor(item);
    if (act === "craft") { Craft.add(item.id); toast(`🛠 +1 ${item.name} vào Craft`); }
    if (act === "delete" && confirm(`Xoá "${item.name}"?`)) { Store.remove(item.id); render(); }
    if (act === "copy") {
      try { await navigator.clipboard.writeText(item.hash); toast("Đã copy hash"); }
      catch { prompt("Copy hash:", item.hash); }
    }
  });

  // Form
  form.elements.type.innerHTML = Object.entries(CONFIG.types)
    .map(([k, v]) => `<option value="${k}">${v.icon} ${v.label}</option>`).join("");
  form.elements.type.addEventListener("change", renderFormMaterials);
  form.addEventListener("click", (e) => {
    if (e.target.dataset.add) addRow(e.target.dataset.add);
    if (e.target.hasAttribute("data-remove")) e.target.closest(".row").remove();
  });
  form.addEventListener("submit", (e) => { e.preventDefault(); saveEditor(); });
  $("#btn-cancel").addEventListener("click", () => dialog.close());

  // Thêm bằng ảnh: nút dán clipboard / chọn file / Ctrl+V / kéo thả
  $("#btn-paste").addEventListener("click", pasteFromClipboard);
  $("#file-image").addEventListener("change", (e) => {
    addFromImage(e.target.files[0]);
    e.target.value = "";
  });
  document.addEventListener("paste", (e) => {
    if (e.target.closest?.("input, textarea")) return;
    const file = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith("image/"));
    if (file) { e.preventDefault(); addFromImage(file); }
  });
  const hint = $("#drop-hint");
  document.addEventListener("dragover", (e) => { e.preventDefault(); hint.classList.add("show"); });
  document.addEventListener("dragleave", (e) => { if (!e.relatedTarget) hint.classList.remove("show"); });
  document.addEventListener("drop", (e) => {
    e.preventDefault();
    hint.classList.remove("show");
    addFromImage(e.dataTransfer.files[0]);
  });

  // Sao lưu
  $("#btn-export").addEventListener("click", exportData);
  $("#file-import").addEventListener("change", (e) => {
    if (e.target.files[0]) importData(e.target.files[0]);
    e.target.value = "";
  });
  $("#btn-reset").addEventListener("click", () => {
    if (confirm("Xoá mọi thay đổi lưu trong trình duyệt và quay về data.js?")) { Store.reset(); render(); }
  });
}

Store.load();
bindEvents();
render();
