/* ==========================================================
 *  craft.js — hộp thoại 🛠 Craft
 *  - Cột trái: tìm + chọn consu (bấm vào để thêm, Enter thêm món đầu tiên)
 *  - Cột phải: consu đã chọn (nút −/+), số charge nhận được,
 *              tổng materials + ingredients (tính theo stack 64)
 *  Danh sách lưu trong localStorage nên đóng/mở lại không mất.
 *  Dùng chung tiện ích từ app.js: $, esc, Store, state, materialsOf, ...
 * ========================================================== */
window.Craft = {
  key: CONFIG.storageKey + "-craft",
  list: [],      // [{ id, count }]  count = số lần craft
  query: "",
  dlg: $("#craft"),

  /* --- Dữ liệu --- */
  load() {
    try { this.list = JSON.parse(localStorage.getItem(this.key)) || []; } catch { this.list = []; }
  },
  save() {
    try { localStorage.setItem(this.key, JSON.stringify(this.list)); } catch { /* bỏ qua */ }
    this.updateBadge();
  },
  // Các dòng còn hợp lệ, kèm dữ liệu consu
  rows() {
    return this.list.map((r) => ({ ...r, c: Store.get(r.id) })).filter((r) => r.c);
  },
  add(id, n = 1) {
    const row = this.list.find((r) => r.id === id);
    if (row) row.count += n;
    else this.list.push({ id, count: n });
    this.save();
    this.render();
  },
  setCount(id, count) {
    const row = this.list.find((r) => r.id === id);
    if (!row) return;
    row.count = Math.max(1, Math.floor(count) || 1);
    this.save();
    this.render();
  },
  remove(id) {
    this.list = this.list.filter((r) => r.id !== id);
    this.save();
    this.render();
  },

  // Cộng dồn nguyên liệu của mọi consu đã chọn
  totals() {
    const mats = {}, ings = {};
    const add = (bag, key, extra, n) => {
      bag[key] = bag[key] || { ...extra, qty: 0 };
      bag[key].qty += n;
    };
    let crafts = 0, charges = 0;
    for (const { c, count } of this.rows()) {
      crafts += count;
      charges += (c.charges || 0) * count;
      for (const m of materialsOf(c.type)) add(mats, `${m.name}|${m.tier}`, { name: m.name, tier: m.tier }, matPerCraft(m.qty) * count);
      for (const i of c.ingredients || []) add(ings, i.name, { name: i.name }, i.qty * count);
    }
    return { mats: Object.values(mats), ings: Object.values(ings), crafts, charges };
  },

  /* --- Vẽ giao diện --- */
  open() {
    this.render();
    this.dlg.showModal();
    $("#craft-search").focus();
  },

  updateBadge() {
    const n = this.list.length;
    $("#craft-count").hidden = !n;
    $("#craft-count").textContent = n;
  },

  optionHtml(c) {
    const t = typeInfo(c.type);
    const chosen = this.list.find((r) => r.id === c.id);
    const ings = (c.ingredients || []).map((i) => `${i.qty}x ${esc(i.name)}`).join(" · ") || "—";
    const mats = materialsOf(c.type).map((m) => `${matPerCraft(m.qty)}x ${esc(m.name)}`).join(" · ");
    return `
    <li class="opt t-${esc(c.type)}" data-id="${esc(c.id)}" title="Bấm để thêm 1 lần craft">
      <span class="opt-icon">${t.icon}</span>
      <div class="opt-main">
        <div class="opt-name">${esc(c.name)} <small>${t.label} · Lv ${esc(c.level || "?")}</small></div>
        <div class="opt-line">🧩 ${ings}</div>
        <div class="opt-line muted">📦 ${mats}</div>
      </div>
      <div class="opt-side">
        <span title="Thời gian">⏱ ${fmtDuration(c.duration)}</span>
        <span title="Charges mỗi consu">🔋 ${esc(c.charges ?? "?")}</span>
      </div>
      <span class="opt-add">${chosen ? `×${chosen.count}` : "＋"}</span>
    </li>`;
  },

  rowHtml({ c, count }) {
    const t = typeInfo(c.type);
    const per = c.charges || 0;
    return `
    <li class="sel t-${esc(c.type)}" data-id="${esc(c.id)}">
      <span class="opt-icon">${t.icon}</span>
      <div class="sel-main">
        <b>${esc(c.name)}</b>
        <small>⏱ ${fmtDuration(c.duration)} · 🔋 ${per}/consu</small>
      </div>
      <div class="stepper" title="Số lần craft">
        <button data-step="-1" ${count <= 1 ? "disabled" : ""}>−</button>
        <input type="number" min="1" value="${count}">
        <button data-step="1">＋</button>
      </div>
      <div class="yield" title="${count} consu × ${per} charges">
        <span class="yield-big">${per * count}</span><span class="yield-unit">charges</span>
        <small>${count} ${t.label.toLowerCase()} × ${per}</small>
      </div>
      <button class="icon-btn" data-remove title="Bỏ khỏi danh sách">✕</button>
    </li>`;
  },

  totalsHtml() {
    const { mats, ings, crafts, charges } = this.totals();
    if (!crafts) return "";
    const line = (x, withTier) => `
      <li>
        <span class="t-name">${esc(x.name)} ${withTier ? stars(x.tier) : ""}</span>
        <span class="t-qty">${fmtStack(x.qty)}</span>
        ${x.qty >= CONFIG.stackSize ? `<small class="t-raw">${x.qty}</small>` : ""}
      </li>`;
    return `
      <div class="tot-col">
        <h4>📦 Materials ${state.speed ? `<span class="speed-tag">⚡ ½</span>` : ""}</h4>
        <ul>${mats.map((m) => line(m, true)).join("")}</ul>
      </div>
      <div class="tot-col">
        <h4>🧩 Ingredients</h4>
        <ul>${ings.map((i) => line(i, false)).join("") || `<li class="muted">—</li>`}</ul>
      </div>
      <div class="tot-sum">
        <div><span class="yield-big">${crafts}</span> lần craft</div>
        <div><span class="yield-big">${charges}</span> charges</div>
      </div>`;
  },

  render() {
    if (!this.dlg) return;
    const all = Store.all();
    const q = this.query;
    const shown = all.filter((c) => !q || [c.name, c.type, ...(c.ingredients || []).map((i) => i.name)]
      .join(" ").toLowerCase().includes(q));
    $("#craft-options").innerHTML = shown.map((c) => this.optionHtml(c)).join("") ||
      `<li class="empty small">Không tìm thấy consu nào.</li>`;

    const rows = this.rows();
    $("#craft-list").innerHTML = rows.map((r) => this.rowHtml(r)).join("");
    $("#craft-empty").hidden = rows.length > 0;
    $("#craft-totals").innerHTML = this.totalsHtml();
    $("#craft-summary").textContent = rows.length ? `(${rows.length} loại)` : "";
  },

  // Bản chữ để dán vào Discord / ghi chú
  asText() {
    const { mats, ings, crafts, charges } = this.totals();
    const lines = ["🛠 Craft" + (state.speed ? " (⚡ Speed)" : "")];
    for (const { c, count } of this.rows()) lines.push(`- ${c.name} ×${count} → ${(c.charges || 0) * count} charges`);
    lines.push("", "Materials:");
    mats.forEach((m) => lines.push(`- ${stackText(m.qty)} ${m.name} [${m.tier}★]${m.qty >= CONFIG.stackSize ? ` (${m.qty})` : ""}`));
    lines.push("", "Ingredients:");
    ings.forEach((i) => lines.push(`- ${stackText(i.qty)} ${i.name}${i.qty >= CONFIG.stackSize ? ` (${i.qty})` : ""}`));
    lines.push("", `Tổng: ${crafts} lần craft, ${charges} charges`);
    return lines.join("\n");
  },

  /* --- Sự kiện --- */
  init() {
    this.load();
    this.updateBadge();

    $("#btn-craft").addEventListener("click", () => this.open());
    $("#craft-close").addEventListener("click", () => this.dlg.close());
    $("#craft-speed").addEventListener("change", (e) => setSpeed(e.target.checked));

    const search = $("#craft-search");
    search.addEventListener("input", () => { this.query = search.value.trim().toLowerCase(); this.render(); });
    search.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      const first = $("#craft-options .opt");
      if (first) this.add(first.dataset.id);
    });

    $("#craft-options").addEventListener("click", (e) => {
      const opt = e.target.closest(".opt");
      if (opt) this.add(opt.dataset.id);
    });

    const list = $("#craft-list");
    list.addEventListener("click", (e) => {
      const row = e.target.closest(".sel");
      if (!row) return;
      const id = row.dataset.id;
      const step = e.target.closest("[data-step]");
      if (step) this.setCount(id, this.list.find((r) => r.id === id).count + Number(step.dataset.step));
      if (e.target.closest("[data-remove]")) this.remove(id);
    });
    list.addEventListener("change", (e) => {
      if (e.target.matches(".stepper input")) this.setCount(e.target.closest(".sel").dataset.id, e.target.value);
    });

    $("#craft-clear").addEventListener("click", () => {
      if (this.list.length && confirm("Xoá hết danh sách craft?")) { this.list = []; this.save(); this.render(); }
    });
    $("#craft-copy").addEventListener("click", async () => {
      if (!this.list.length) return toast("Danh sách đang trống");
      try { await navigator.clipboard.writeText(this.asText()); toast("Đã copy danh sách craft"); }
      catch { prompt("Copy danh sách:", this.asText()); }
    });
  },
};

Craft.init();
