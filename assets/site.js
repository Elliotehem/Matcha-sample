// Customer website logic: renders the menu and handles a simple pickup cart.
(function () {
  const $ = (s) => document.querySelector(s);
  const B = window.BRAND;

  // Fill brand info from menu.js
  $("#brand-name").textContent = B.name;
  $("#brand-tagline").textContent = B.tagline;
  $("#grab-link").href = B.grabUrl;
  $("#panda-link").href = B.foodpandaUrl;
  $("#addr").textContent = B.address;
  $("#hours").textContent = B.hours;
  $("#phone").textContent = B.phone;
  $("#year").textContent = new Date().getFullYear();

  // ----- Menu with category filter -----
  const cats = ["All", ...new Set(MENU.map((m) => m.cat))];
  let activeCat = "All";
  function renderCats() {
    $("#cats").innerHTML = cats
      .map((c) => `<button class="chip ${c === activeCat ? "active" : ""}" data-cat="${c}">${c}</button>`)
      .join("");
  }
  function renderMenu() {
    const items = MENU.filter((m) => activeCat === "All" || m.cat === activeCat);
    $("#menu-grid").innerHTML = items
      .map(
        (m) => `
      <article class="card">
        <div class="emoji">${m.emoji}</div>
        <h3>${m.name}</h3>
        <p>${m.desc}</p>
        <div class="row">
          <span class="price">${fmt(m.price)}</span>
          <button class="btn small" data-add="${m.id}">Add</button>
        </div>
      </article>`
      )
      .join("");
  }
  $("#cats").addEventListener("click", (e) => {
    const c = e.target.dataset.cat;
    if (!c) return;
    activeCat = c;
    renderCats();
    renderMenu();
  });

  // ----- Cart (kept in memory; placed orders go to localStorage) -----
  const cart = {}; // id -> qty
  const total = () => Object.entries(cart).reduce((s, [id, q]) => s + MENU.find((m) => m.id === id).price * q, 0);
  const count = () => Object.values(cart).reduce((a, b) => a + b, 0);

  function renderCart() {
    const n = count();
    $("#cartbar").classList.toggle("show", n > 0);
    $("#cartbar-text").textContent = `${n} item${n === 1 ? "" : "s"} · ${fmt(total())}`;
    $("#cart-lines").innerHTML =
      Object.entries(cart)
        .map(([id, q]) => {
          const m = MENU.find((x) => x.id === id);
          return `<div class="line">
            <span>${m.emoji} ${m.name}</span>
            <span class="qty"><button data-dec="${id}">−</button>${q}<button data-inc="${id}">+</button></span>
            <span>${fmt(m.price * q)}</span>
          </div>`;
        })
        .join("") || "<p>Your order is empty.</p>";
    $("#cart-total").textContent = fmt(total());
  }

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.dataset.add) { cart[t.dataset.add] = (cart[t.dataset.add] || 0) + 1; toast("Added to order"); }
    if (t.dataset.inc) cart[t.dataset.inc]++;
    if (t.dataset.dec) { if (--cart[t.dataset.dec] <= 0) delete cart[t.dataset.dec]; }
    if (t.dataset.close !== undefined) t.closest("dialog").close();
    if (t.dataset.add || t.dataset.inc || t.dataset.dec) renderCart();
  });
  $("#open-cart").onclick = () => $("#cart-dlg").showModal();

  $("#place-order").onclick = () => {
    const name = $("#cust-name").value.trim();
    if (!name) { $("#cust-name").focus(); return toast("Please enter your name"); }
    const orders = JSON.parse(localStorage.getItem("midori_online_orders") || "[]");
    const order = {
      id: "W" + Date.now().toString().slice(-5),
      name,
      items: Object.entries(cart).map(([id, qty]) => ({ id, qty })),
      total: total(),
      at: new Date().toISOString(),
    };
    orders.push(order);
    localStorage.setItem("midori_online_orders", JSON.stringify(orders));
    Object.keys(cart).forEach((k) => delete cart[k]);
    renderCart();
    $("#cart-dlg").close();
    toast(`Order ${order.id} placed! See you soon, ${name}.`);
  };

  let tt;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(tt);
    tt = setTimeout(() => el.classList.remove("show"), 2200);
  }

  renderCats();
  renderMenu();
  renderCart();

  // Register the service worker (makes it installable + work offline)
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
})();
