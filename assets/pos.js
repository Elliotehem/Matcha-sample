// POS logic. All data is stored in the browser's localStorage (on this device).
// In a real business you'd swap localStorage for a database (see LEARN.md, "Next steps").
(function () {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const KEY_ORDERS = "midori_pos_orders";
  const KEY_ONLINE = "midori_online_orders";
  const KEY_SETTINGS = "midori_pos_settings";
  const load = (k, d) => JSON.parse(localStorage.getItem(k) || JSON.stringify(d));
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const byId = (id) => MENU.find((m) => m.id === id);
  const CH_LABEL = { walkin: "Walk-in", grab: "GrabFood", foodpanda: "foodpanda", online: "Web pickup" };

  let settings = load(KEY_SETTINGS, { grab: 30, foodpanda: 30 });
  const state = { channel: "walkin", pay: "cash", cat: "All", cart: {} };

  // ---------- Tabs ----------
  $("#tabs").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    $$("#tabs button").forEach((x) => x.classList.toggle("active", x === b));
    $$(".tab").forEach((t) => t.classList.toggle("active", t.id === "tab-" + b.dataset.tab));
    ({ online: renderOnline, orders: renderOrders, report: renderReport }[b.dataset.tab] || (() => {}))();
  });

  // ---------- Channel & payment ----------
  $("#channel").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    state.channel = b.dataset.ch;
    $$("#channel button").forEach((x) => x.classList.toggle("active", x === b));
    // Delivery-app orders are already paid inside the app
    $("#pay").style.display = state.channel === "walkin" ? "" : "none";
    renderTicket();
  });
  $("#pay").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    state.pay = b.dataset.pay;
    $$("#pay button").forEach((x) => x.classList.toggle("active", x === b));
    renderTicket();
  });

  // ---------- Products ----------
  const cats = ["All", ...new Set(MENU.map((m) => m.cat))];
  function renderProducts() {
    $("#pos-cats").innerHTML = cats.map((c) => `<button class="chip ${c === state.cat ? "active" : ""}" data-cat="${c}">${c}</button>`).join("");
    $("#pgrid").innerHTML = MENU.filter((m) => state.cat === "All" || m.cat === state.cat)
      .map((m) => `<button class="pitem" data-add="${m.id}">
          ${state.cart[m.id] ? `<span class="q">${state.cart[m.id]}</span>` : ""}
          <span class="e">${m.emoji}</span><span class="n">${m.name}</span><span class="p">${fmt(m.price)}</span>
        </button>`).join("");
  }
  $("#pos-cats").addEventListener("click", (e) => {
    if (!e.target.dataset.cat) return;
    state.cat = e.target.dataset.cat;
    renderProducts();
  });
  $("#pgrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-add]");
    if (!b) return;
    state.cart[b.dataset.add] = (state.cart[b.dataset.add] || 0) + 1;
    if (navigator.vibrate) navigator.vibrate(15);
    renderProducts();
    renderTicket();
  });

  // ---------- Ticket ----------
  const totals = () => {
    const sub = Object.entries(state.cart).reduce((s, [id, q]) => s + byId(id).price * q, 0);
    const disc = Math.round(sub * (+$("#disc").value / 100));
    return { sub, disc, total: sub - disc, count: Object.values(state.cart).reduce((a, b) => a + b, 0) };
  };
  function renderTicket() {
    const t = totals();
    $("#lines").innerHTML = Object.entries(state.cart).map(([id, q]) => {
      const m = byId(id);
      return `<div class="line"><span>${m.emoji} ${m.name}</span>
        <span class="qty"><button data-dec="${id}">−</button>${q}<button data-inc="${id}">+</button></span>
        <span>${fmt(m.price * q)}</span></div>`;
    }).join("") || `<p class="empty">Tap products to add</p>`;
    $("#ticket-sum").textContent = `${t.count} item${t.count === 1 ? "" : "s"} · ${fmt(t.total)}`;
    $("#t-sub").textContent = fmt(t.sub);
    $("#t-disc").textContent = t.disc ? "−" + fmt(t.disc) : "—";
    $("#t-total").textContent = fmt(t.total);
    const showCash = state.channel === "walkin" && state.pay === "cash";
    $("#cash-box").style.display = showCash ? "" : "none";
    // Quick cash buttons: exact, and next round bills
    const opts = [...new Set([t.total, Math.ceil(t.total / 100) * 100, Math.ceil(t.total / 500) * 500, 1000])].filter((v) => v >= t.total && v > 0).slice(0, 4);
    $("#quick").innerHTML = opts.map((v) => `<button data-cash="${v}">${fmt(v)}</button>`).join("");
    const tendered = +$("#tendered").value;
    $("#change").textContent = tendered ? (tendered >= t.total ? fmt(tendered - t.total) : "Not enough") : "—";
  }
  $("#lines").addEventListener("click", (e) => {
    const { inc, dec } = e.target.dataset;
    if (inc) state.cart[inc]++;
    if (dec && --state.cart[dec] <= 0) delete state.cart[dec];
    if (inc || dec) { renderProducts(); renderTicket(); }
  });
  $("#quick").addEventListener("click", (e) => {
    if (!e.target.dataset.cash) return;
    $("#tendered").value = e.target.dataset.cash;
    renderTicket();
  });
  $("#tendered").addEventListener("input", renderTicket);
  $("#disc").addEventListener("change", renderTicket);
  $("#ticket-toggle").addEventListener("click", () => $("#ticket").classList.toggle("open"));
  $("#clear").onclick = () => { state.cart = {}; $("#tendered").value = ""; $("#ref").value = ""; renderProducts(); renderTicket(); };

  // ---------- Charge ----------
  $("#charge").onclick = () => {
    const t = totals();
    if (!t.count) return toast("Add items first");
    const isCash = state.channel === "walkin" && state.pay === "cash";
    const tendered = +$("#tendered").value;
    if (isCash && tendered && tendered < t.total) return toast("Cash received is less than total");
    const orders = load(KEY_ORDERS, []);
    const order = {
      no: orders.length + 1,
      id: "R" + Date.now().toString().slice(-6),
      at: new Date().toISOString(),
      channel: state.channel,
      pay: state.channel === "walkin" ? state.pay : "app",
      items: Object.entries(state.cart).map(([id, qty]) => ({ id, name: byId(id).name, price: byId(id).price, qty })),
      ...t,
      tendered: isCash ? tendered || t.total : null,
      ref: $("#ref").value.trim(),
    };
    orders.push(order);
    save(KEY_ORDERS, orders);
    showReceipt(order);
    $("#clear").click();
    $("#ticket").classList.remove("open");
  };

  function showReceipt(o) {
    const pad = (l, r, w = 32) => l + " ".repeat(Math.max(1, w - l.length - r.length)) + r;
    const lines = [
      BRAND.name.toUpperCase(), BRAND.address, "",
      `Receipt ${o.id}   #${o.no}`, new Date(o.at).toLocaleString(), `Channel: ${CH_LABEL[o.channel]}${o.ref ? " · " + o.ref : ""}`,
      "-".repeat(32),
      ...o.items.map((i) => pad(`${i.qty}x ${i.name}`.slice(0, 24), fmt(i.price * i.qty))),
      "-".repeat(32),
      pad("Subtotal", fmt(o.sub)),
      o.disc ? pad("Discount", "-" + fmt(o.disc)) : null,
      pad("TOTAL", fmt(o.total)),
      pad("Paid", o.pay.toUpperCase()),
      o.tendered != null ? pad("Cash", fmt(o.tendered)) : null,
      o.tendered != null ? pad("Change", fmt(o.tendered - o.total)) : null,
      "", "Thank you! 🍵", "(Sample receipt — not an official invoice)",
    ].filter((x) => x !== null);
    $("#receipt").textContent = lines.join("\n");
    $("#receipt-dlg").showModal();
  }
  document.addEventListener("click", (e) => { if (e.target.dataset.close !== undefined) e.target.closest("dialog").close(); });

  // ---------- Online orders from the website ----------
  function renderOnline() {
    const list = load(KEY_ONLINE, []);
    $("#online-badge").textContent = list.length || "";
    $("#online-list").innerHTML = list.length ? list.map((o, i) => `
      <div class="order">
        <div class="top"><span>${o.id} · ${o.name}</span><span>${fmt(o.total)}</span></div>
        <small>${new Date(o.at).toLocaleTimeString()} · ${o.items.map((x) => `${x.qty}× ${byId(x.id)?.name}`).join(", ")}</small>
        <div style="margin-top:10px"><button class="btn small" data-done="${i}">✓ Mark paid & complete</button></div>
      </div>`).join("") : `<p class="empty">No online orders yet. Place one from the website on this phone to see it here.</p>`;
  }
  $("#online-list").addEventListener("click", (e) => {
    const i = e.target.dataset.done;
    if (i === undefined) return;
    const list = load(KEY_ONLINE, []);
    const o = list.splice(+i, 1)[0];
    save(KEY_ONLINE, list);
    const orders = load(KEY_ORDERS, []);
    const items = o.items.map(({ id, qty }) => ({ id, name: byId(id).name, price: byId(id).price, qty }));
    orders.push({ no: orders.length + 1, id: o.id, at: new Date().toISOString(), channel: "online", pay: "cash", items,
      sub: o.total, disc: 0, total: o.total, count: items.reduce((a, b) => a + b.qty, 0), tendered: null, ref: o.name });
    save(KEY_ORDERS, orders);
    toast(`Order ${o.id} completed`);
    renderOnline();
  });

  // ---------- Orders list ----------
  const today = (o) => new Date(o.at).toDateString() === new Date().toDateString();
  function renderOrders() {
    const list = load(KEY_ORDERS, []).filter(today).reverse();
    $("#order-list").innerHTML = list.length ? list.map((o) => `
      <div class="order" data-receipt="${o.id}">
        <div class="top"><span>#${o.no} · ${o.id}</span><span>${fmt(o.total)}</span></div>
        <small><span class="tag ${o.channel}">${CH_LABEL[o.channel]}</span> ${new Date(o.at).toLocaleTimeString()} · ${o.pay.toUpperCase()} · ${o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</small>
      </div>`).join("") : `<p class="empty">No sales yet today.</p>`;
  }
  $("#order-list").addEventListener("click", (e) => {
    const el = e.target.closest("[data-receipt]");
    if (el) showReceipt(load(KEY_ORDERS, []).find((o) => o.id === el.dataset.receipt));
  });

  // ---------- Report ----------
  function renderReport() {
    const list = load(KEY_ORDERS, []).filter(today);
    const gross = list.reduce((s, o) => s + o.total, 0);
    const commission = list.reduce((s, o) => s + (o.channel in settings ? o.total * settings[o.channel] / 100 : 0), 0);
    $("#report-date").textContent = new Date().toDateString();
    $("#kpis").innerHTML = [
      ["Gross sales", fmt(gross)], ["Orders", list.length],
      ["Avg. order", fmt(list.length ? Math.round(gross / list.length) : 0)],
      ["Est. net (after app fees)", fmt(Math.round(gross - commission))],
    ].map(([l, v]) => `<div class="kpi"><div class="v">${v}</div><div class="l">${l}</div></div>`).join("");

    const ch = {};
    list.forEach((o) => { ch[o.channel] = ch[o.channel] || { n: 0, s: 0 }; ch[o.channel].n++; ch[o.channel].s += o.total; });
    $("#by-channel").innerHTML = Object.entries(ch).map(([k, v]) => `
      <div class="order"><div class="top"><span class="tag ${k}">${CH_LABEL[k]}</span><span>${fmt(v.s)} · ${v.n} order${v.n === 1 ? "" : "s"}</span></div>
      <div class="bar"><i style="width:${gross ? (v.s / gross) * 100 : 0}%"></i></div></div>`).join("") || `<p class="empty">No data yet.</p>`;

    const items = {};
    list.forEach((o) => o.items.forEach((i) => { items[i.name] = (items[i.name] || 0) + i.qty; }));
    $("#top-items").innerHTML = Object.entries(items).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([n, q]) => `<div class="line"><span>${n}</span><strong>${q} sold</strong></div>`).join("") || `<p class="empty">No data yet.</p>`;
    $("#c-grab").value = settings.grab;
    $("#c-panda").value = settings.foodpanda;
  }
  $("#c-grab").onchange = (e) => { settings.grab = +e.target.value; save(KEY_SETTINGS, settings); renderReport(); };
  $("#c-panda").onchange = (e) => { settings.foodpanda = +e.target.value; save(KEY_SETTINGS, settings); renderReport(); };

  $("#export").onclick = () => {
    const rows = [["receipt", "datetime", "channel", "payment", "items", "subtotal", "discount", "total", "ref"]];
    load(KEY_ORDERS, []).forEach((o) => rows.push([o.id, o.at, CH_LABEL[o.channel], o.pay, o.items.map((i) => `${i.qty}x ${i.name}`).join("; "), o.sub, o.disc, o.total, o.ref]));
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `midori-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };
  $("#reset").onclick = () => {
    if (!confirm("Delete ALL sales and online orders on this device?")) return;
    localStorage.removeItem(KEY_ORDERS);
    localStorage.removeItem(KEY_ONLINE);
    renderReport();
    toast("Data cleared");
  };

  let tt;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(tt);
    tt = setTimeout(() => el.classList.remove("show"), 2200);
  }

  renderProducts();
  renderTicket();
  $("#online-badge").textContent = load(KEY_ONLINE, []).length || "";
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
})();
