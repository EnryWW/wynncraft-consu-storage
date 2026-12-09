/* ==========================================================
 *  Wynn Consumables — app.js
 *  1. CONFIG   – thông số dễ chỉnh
 *  2. Store    – dữ liệu: data.js + thay đổi lưu trong localStorage
 *  3. Render   – vẽ tabs, materials mặc định, các card
 *  4. Editor   – form thêm / sửa
 *  5. Import / Export
 *  6. Gắn sự kiện + khởi động
 * ========================================================== */

/* ---------- 1. CONFIG ---------- */
const CONFIG = {
  storageKey: "wynn-consumables-v1",
  speedFactor: 0.5,        // Speed: materials còn 1/2
  round: Math.floor,       // làm tròn xuống khi giảm (7 → 3)
  maxTier: 3,
  types: {
    food:   { label: "Food",   icon: "🍖" },
    potion: { label: "Potion", icon: "🧪" },
    scroll: { label: "Scroll", icon: "📜" },
  },
};

const DATA = window.WYNN_DATA || { materialPresets: {}, consumables: [] };

/* ---------- Tiện ích ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const slug = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";

// toast(msg)            → hiện 1.8 giây
// toast(msg, { stay })  → hiện đến khi gọi toast lần sau
function toast(msg, { stay = false } = {}) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  if (!stay) toast.t = setTimeout(() => el.classList.remove("show"), 1800);
}

/* ---------- 2. Store ----------
 * data.js là dữ liệu gốc (trên GitHub).
 * localStorage chỉ lưu phần thay đổi: { items: {id: item}, deleted: [id] }
 */
const Store = {
  base: DATA.consumables || [],
  local: { items: {}, deleted: [] },

  load() {
    try {
      const raw = localStorage.getItem(CONFIG.storageKey);
      if (raw) this.local = { items: {}, deleted: [], ...JSON.parse(raw) };
    } catch { /* bỏ qua dữ liệu hỏng */ }
    // Bỏ các bản local giống hệt data.js (ví dụ sau khi đã cập nhật data.js)
    for (const b of this.base) {
      if (same(this.local.items[b.id], b)) delete this.local.items[b.id];
    }
  },
  save() {
    try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(this.local)); }
    catch (e) { alert("Không lưu được vào trình duyệt: " + e.message); }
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
    localStorage.removeItem(CONFIG.storageKey);
  },
  newId(name) {
    const ids = new Set(this.all().map((i) => i.id));
    let id = slug(name), n = 2;
    while (ids.has(id)) id = `${slug(name)}-${n++}`;
    return id;
  },
};

/* ---------- 3. Render ---------- */
const state = { type: "all", query: "", speed: false, crafts: 1 };

const matQty = (q) => (state.speed ? CONFIG.round(q * CONFIG.speedFactor) : q) * state.crafts;
const ingQty = (q) => q * state.crafts;

const stars = (tier = 1) =>
  `<span class="stars">[${"✫".repeat(tier)}<i>${"✫".repeat(Math.max(0, CONFIG.maxTier - tier))}</i>]</span>`;

const typeInfo = (type) => CONFIG.types[type] || { label: type, icon: "❔" };

function fmtNum(n, unit = "") {
  return `${n > 0 ? "+" : ""}${n}${esc(unit)}`;
}

function effectRow(e) {
  const cls = e.max < 0 ? "neg" : "pos";
  return `<li class="${cls}"><b>${fmtNum(e.min, e.unit)}</b><span>${esc(e.stat)}</span><b>${fmtNum(e.max, e.unit)}</b></li>`;
}

function listItems(arr, qtyFn, withTier) {
  if (!arr || !arr.length) return `<li class="muted">—</li>`;
  return arr.map((x) =>
    `<li><b class="qty">${qtyFn(x.qty)}x</b> ${esc(x.name)} ${withTier ? stars(x.tier) : ""}</li>`).join("");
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
        <button class="icon-btn" data-act="edit" title="Sửa">✏️</button>
        <button class="icon-btn" data-act="delete" title="Xoá">🗑️</button>
      </div>
    </header>

    ${c.effects?.length ? `<ul class="effects">${c.effects.map(effectRow).join("")}</ul>` : ""}

    <div class="recipe">
      <section>
        <h4>Materials ${state.speed ? `<span class="speed-tag">⚡ ½</span>` : ""}</h4>
        <ul>${listItems(c.materials, matQty, true)}</ul>
      </section>
      <section>
        <h4>Ingredients</h4>
        <ul>${listItems(c.ingredients, ingQty, false)}</ul>
      </section>
    </div>

    ${c.note ? `<p class="note">${esc(c.note)}</p>` : ""}

    <footer class="card-foot">
      <span>🔋 ${esc(c.charges ?? "?")} charges</span>
      <span>⏱ ${esc(c.duration || "?")}s</span>
      ${c.hash ? `<button class="hash" data-act="copy" title="Bấm để copy hash">${esc(c.hash)}</button>` : ""}
    </footer>
  </article>`;
}

function matches(c) {
  if (state.type !== "all" && c.type !== state.type) return false;
  if (!state.query) return true;
  const text = [c.name, c.type, c.level, c.note,
    ...(c.ingredients || []).map((i) => i.name),
    ...(c.materials || []).map((m) => m.name),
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

function renderPresets() {
  const presets = DATA.materialPresets || {};
  const body = Object.entries(presets).map(([level, byType]) => `
    <div class="preset-level">
      <h4>Lv ${esc(level)}</h4>
      <div class="preset-row">
        ${Object.entries(byType).map(([type, mats]) => `
          <div class="preset">
            <strong>${typeInfo(type).icon} ${typeInfo(type).label}</strong>
            <ul>${listItems(mats, matQty, true)}</ul>
          </div>`).join("")}
      </div>
    </div>`).join("");
  const open = $("#presets").open;
  $("#presets").innerHTML = `<summary>📦 Materials mặc định theo loại</summary>${body || "<p class='muted'>Chưa có.</p>"}`;
  $("#presets").open = open;
}

function render() {
  const all = Store.all();
  const shown = all.filter(matches);
  renderTabs(all);
  renderPresets();
  $("#list").innerHTML = shown.map(card).join("");
  $("#empty").hidden = shown.length > 0;
}

/* ---------- 4. Editor ---------- */
const form = $("#editor-form");
const dialog = $("#editor");
let editingId = null;

// Cấu trúc các dòng có thể thêm/xoá trong form. "main" = cột bắt buộc.
const ROWS = {
  effects: {
    main: "stat",
    fields: [
      { key: "stat", ph: "Stat (Defense)", cls: "grow" },
      { key: "min", ph: "min", num: true },
      { key: "max", ph: "max", num: true },
      { key: "unit", ph: "đơn vị" },
    ],
  },
  materials: {
    main: "name",
    fields: [
      { key: "qty", ph: "SL", num: true, def: 1 },
      { key: "name", ph: "Mahseer Oil", cls: "grow" },
      { key: "tier", options: [1, 2, 3] },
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

function fieldHtml(f, value) {
  if (f.options) {
    return `<select data-key="${f.key}">${f.options.map((o) =>
      `<option value="${o}" ${String(value ?? f.options[0]) === String(o) ? "selected" : ""}>${o}★</option>`).join("")}</select>`;
  }
  return `<input data-key="${f.key}" ${f.num ? 'type="number" step="any"' : ""} class="${f.cls || ""}"
    placeholder="${f.ph}" value="${esc(value ?? "")}">`;
}

function addRow(kind, data = {}) {
  const row = document.createElement("div");
  row.className = "row";
  row.innerHTML = ROWS[kind].fields.map((f) => fieldHtml(f, data[f.key])).join("") +
    `<button type="button" class="icon-btn" data-remove title="Xoá dòng">✕</button>`;
  $(`[data-rows="${kind}"]`, form).append(row);
}

function readRows(kind) {
  const { main, fields } = ROWS[kind];
  return $$(`[data-rows="${kind}"] .row`, form).map((row) => {
    const o = {};
    for (const f of fields) {
      const v = $(`[data-key="${f.key}"]`, row).value.trim();
      if (f.num || f.options) o[f.key] = v === "" ? (f.def ?? 0) : Number(v);
      else if (v) o[f.key] = v;
    }
    return o;
  }).filter((o) => o[main]);
}

function setRows(kind, list) {
  $(`[data-rows="${kind}"]`, form).innerHTML = "";
  (list || []).forEach((x) => addRow(kind, x));
}

function presetFor(type, level) {
  const p = DATA.materialPresets?.[level]?.[type];
  return p ? structuredClone(p) : null;
}

// item: consumable cần sửa (có id) hoặc bản nháp (không id) để thêm mới
// ocr:  { image, text } khi bản nháp được đọc từ ảnh
function openEditor(item = null, ocr = null) {
  editingId = item?.id || null;
  form.reset();
  $("#editor-title").textContent = editingId ? `Sửa: ${item.name}`
    : ocr ? "Kiểm tra dữ liệu từ ảnh" : "Thêm consumable";

  const defaults = { type: "potion", level: Object.keys(DATA.materialPresets || {})[0] || "", charges: 3 };
  const c = { ...defaults, ...item };
  if (!c.type) c.type = defaults.type;
  for (const key of ["name", "type", "level", "charges", "duration", "hash", "note"]) {
    form.elements[key].value = c[key] ?? "";
  }
  const filled = (arr) => (arr && arr.length ? arr : null);
  setRows("effects", filled(c.effects) || [{}]);
  setRows("materials", filled(c.materials) || presetFor(c.type, c.level) || [{}]);
  setRows("ingredients", filled(c.ingredients) || [{}]);

  $("#ocr-box").hidden = !ocr;
  if (ocr) {
    $("#ocr-img").src = ocr.image;
    $("#ocr-text").textContent = ocr.text;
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
    materials: readRows("materials"),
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

/* ---------- Thêm bằng ảnh (xem ocr.js) ---------- */
async function addFromImage(file) {
  if (!file || !file.type.startsWith("image/")) return toast("Hãy chọn một file ảnh");
  if (addFromImage.busy) return toast("Đang đọc ảnh khác, chờ chút…");
  addFromImage.busy = true;
  toast("📷 Đang chuẩn bị đọc ảnh…", { stay: true });
  try {
    const known = Store.all().flatMap((c) => (c.ingredients || []).map((i) => i.name));
    const { draft, text } = await OCR.read(file, (m) => {
      if (m.status === "recognizing text") toast(`📷 Đang đọc ảnh… ${Math.round(m.progress * 100)}%`, { stay: true });
      else if (m.status?.startsWith("loading")) toast("📷 Đang tải bộ đọc chữ (lần đầu hơi lâu)…", { stay: true });
    }, known);
    toast("Đọc xong, kiểm tra lại nhé");
    if (dialog.open) dialog.close();
    openEditor(draft, { image: URL.createObjectURL(file), text });
  } catch (e) {
    console.error(e);
    toast("Không đọc được ảnh: " + e.message);
  } finally {
    addFromImage.busy = false;
  }
}

/* ---------- 5. Import / Export ---------- */
function download(filename, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function exportData() {
  const data = { materialPresets: DATA.materialPresets || {}, consumables: Store.all() };
  const header = "// Dữ liệu consumables — xuất từ web. Chép đè file này lên data.js trong repo.\n";
  download("data.js", `${header}window.WYNN_DATA = ${JSON.stringify(data, null, 2)};\n`);
  toast("Đã xuất data.js");
}

async function importData(file) {
  try {
    const text = await file.text();
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    const list = Array.isArray(json) ? json : json.consumables || [];
    list.forEach((c) => Store.put({ ...c, id: c.id || Store.newId(c.name) }));
    render();
    toast(`Đã nhập ${list.length} consumable`);
  } catch (e) {
    alert("File không hợp lệ: " + e.message);
  }
}

/* ---------- 6. Sự kiện + khởi động ---------- */
function bindEvents() {
  $("#search").addEventListener("input", (e) => { state.query = e.target.value.trim().toLowerCase(); render(); });
  $("#speed").addEventListener("change", (e) => { state.speed = e.target.checked; render(); });
  $("#crafts").addEventListener("input", (e) => { state.crafts = Math.max(1, parseInt(e.target.value) || 1); render(); });
  $("#btn-add").addEventListener("click", () => openEditor());

  $("#tabs").addEventListener("click", (e) => {
    const tab = e.target.closest("[data-type]");
    if (tab) { state.type = tab.dataset.type; render(); }
  });

  $("#list").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const item = Store.get(btn.closest(".card").dataset.id);
    if (btn.dataset.act === "edit") openEditor(item);
    if (btn.dataset.act === "delete" && confirm(`Xoá "${item.name}"?`)) { Store.remove(item.id); render(); }
    if (btn.dataset.act === "copy") {
      try { await navigator.clipboard.writeText(item.hash); toast("Đã copy hash"); }
      catch { prompt("Copy hash:", item.hash); }
    }
  });

  // Form
  form.elements.type.innerHTML = Object.entries(CONFIG.types)
    .map(([k, v]) => `<option value="${k}">${v.icon} ${v.label}</option>`).join("");
  form.addEventListener("click", (e) => {
    if (e.target.dataset.add) addRow(e.target.dataset.add);
    if (e.target.hasAttribute("data-remove")) e.target.closest(".row").remove();
  });
  $("#fill-preset").addEventListener("click", () => {
    const p = presetFor(form.elements.type.value, form.elements.level.value.trim());
    if (p) setRows("materials", p);
    else toast("Chưa có materials mặc định cho loại/level này");
  });
  form.addEventListener("submit", (e) => { e.preventDefault(); saveEditor(); });
  $("#btn-cancel").addEventListener("click", () => dialog.close());

  // Thêm bằng ảnh: chọn file / dán (Ctrl+V) / kéo thả
  $("#file-image").addEventListener("change", (e) => {
    addFromImage(e.target.files[0]);
    e.target.value = "";
  });
  document.addEventListener("paste", (e) => {
    if (dialog.open && e.target.closest?.("input, textarea")) return;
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
