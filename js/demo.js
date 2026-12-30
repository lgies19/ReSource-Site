/* ReSource interactive marketplace demo.
   Three roles share one state: Seller (contractor), Hub (ReSource ops), Buyer.
   State is kept in localStorage so the demo survives page changes. */
window.ReSourceDemo = (function () {
  "use strict";

  /* ---------- Reference data ---------- */
  var CATS = {
    drywall:    { label: "Drywall",             unit: "sheets", retail: 16,  lbs: 54,  bg: "#E7EFE8", fg: "#21582E" },
    lumber:     { label: "Lumber",              unit: "boards", retail: 9,   lbs: 12,  bg: "#F6EBDD", fg: "#8A5A1E" },
    tile:       { label: "Tile",                unit: "sq ft",  retail: 4,   lbs: 4.5, bg: "#E8EEF7", fg: "#3B5B8C" },
    flooring:   { label: "Flooring",            unit: "sq ft",  retail: 5,   lbs: 2.5, bg: "#F3E7DA", fg: "#7A4B23" },
    insulation: { label: "Insulation",          unit: "rolls",  retail: 45,  lbs: 10,  bg: "#FCEFE6", fg: "#B0602A" },
    cabinets:   { label: "Cabinets & vanities", unit: "units",  retail: 220, lbs: 80,  bg: "#EEF2E2", fg: "#55661E" },
    doors:      { label: "Doors & windows",     unit: "units",  retail: 180, lbs: 60,  bg: "#EDEAF4", fg: "#55467E" },
    fixtures:   { label: "Fixtures",            unit: "units",  retail: 120, lbs: 25,  bg: "#E6F1F2", fg: "#2A6970" }
  };
  var GR = {
    A: { label: "New, unopened", f: 0.55, desc: "Full packs, original packaging." },
    B: { label: "Like new",      f: 0.40, desc: "Intact with light wear." },
    C: { label: "Salvage",       f: 0.22, desc: "Usable with work, priced to match." }
  };
  var COMMISSION = 0.15, PICKUP = 49, PICKUP_BULK = 89, DELIVERY = 35, NONPROFIT = 0.10;
  var WINDOWS = ["Tomorrow, 8–10 am", "Tomorrow, 1–3 pm", "Friday, 8–10 am", "Friday, 3–5 pm"];
  var PHOTOSETS = [
    { id: "dw", label: "Drywall stack",  cat: "drywall", qty: 12,  cond: "A", name: "1/2 in. drywall, 4x8 sheets" },
    { id: "tl", label: "Tile boxes",     cat: "tile",    qty: 180, cond: "A", name: "Porcelain floor tile, white 12x24", bulk: true },
    { id: "lb", label: "Lumber offcuts", cat: "lumber",  qty: 30,  cond: "B", name: "2x4 SPF studs, 8 ft" }
  ];
  var ME = "Front Range Remodeling";
  var STATUS = {
    submitted: { label: "Awaiting handoff", n: 0 },
    received:  { label: "At hub, inspecting", n: 1 },
    live:      { label: "Live", n: 2 },
    sold:      { label: "Sold", n: 3 },
    paid:      { label: "Paid out", n: 4 }
  };
  var STEPS = ["Listed", "At hub", "Live", "Sold", "Paid"];
  var KEY = "resource-demo-v2";

  var ICON = {
    drywall: '<rect x="3" y="5" width="14" height="10" rx="1"/><rect x="7" y="9" width="14" height="10" rx="1"/>',
    lumber: '<rect x="2" y="5" width="20" height="4.5" rx="1"/><rect x="2" y="9.5" width="20" height="4.5" rx="1"/><rect x="2" y="14" width="20" height="4.5" rx="1"/>',
    tile: '<rect x="3" y="3" width="8" height="8" rx=".5"/><rect x="13" y="3" width="8" height="8" rx=".5"/><rect x="3" y="13" width="8" height="8" rx=".5"/><rect x="13" y="13" width="8" height="8" rx=".5"/>',
    flooring: '<rect x="2" y="4" width="20" height="16" rx="1"/><path d="M2 9.3h20M2 14.6h20M9 4v5.3M15 9.3v5.3M7 14.6V20"/>',
    insulation: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    cabinets: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M12 4v16M9.5 11v2M14.5 11v2"/>',
    doors: '<rect x="6" y="2" width="12" height="20" rx="1"/><circle cx="15" cy="12" r="1"/>',
    fixtures: '<path d="M4 20h16M7 20v-8a5 5 0 0 1 10 0v2M17 14v2M10 7V4h4"/>',
    seller: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
    hub: '<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-7h10v7M7 17.5h10"/>',
    buyer: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h12L22 7H6.2"/>'
  };
  function svg(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + "</svg>"; }
  function tile(cat, cls) { var c = CATS[cat]; return '<div class="tile ' + (cls || "") + '" style="background:' + c.bg + ";color:" + c.fg + '">' + svg(cat) + "</div>"; }

  /* ---------- Helpers ---------- */
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function r2(n) { return Math.round(n * 100) / 100; }
  function money(n) {
    var neg = n < 0; n = Math.abs(r2(n));
    return (neg ? "−$" : "$") + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  }
  function lbs(n) { return Math.round(n).toLocaleString("en-US") + " lbs"; }
  function suggested(cat, qty, grade) { return Math.max(1, Math.round(CATS[cat].retail * qty * GR[grade].f)); }
  function range(cat, qty, grade) { var m = suggested(cat, qty, grade); return { lo: Math.round(m * 0.85), hi: Math.round(m * 1.15), mid: m }; }
  function retail(it) { return CATS[it.cat].retail * it.qty; }
  function weight(it) { return CATS[it.cat].lbs * it.qty; }
  function pickupFee(it) { return it.handoff === "pickup" ? (it.bulk ? PICKUP_BULK : PICKUP) : 0; }
  function breakdown(it) {
    var c = r2(it.price * COMMISSION), p = pickupFee(it);
    return { price: it.price, commission: c, pickup: p, net: r2(it.price - c - p) };
  }
  function qtyText(it) { return it.qty.toLocaleString("en-US") + " " + CATS[it.cat].unit; }
  function byId(id) { for (var i = 0; i < S.items.length; i++) if (S.items[i].id === id) return S.items[i]; return null; }
  function stage(it) { return STATUS[it.status].n; }
  function sold(it) { return it.status === "sold" || it.status === "paid"; }
  function time() { return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); }

  /* ---------- State ---------- */
  var S, root, dlg, tourEl, opener = null, announced = 0, annStep = -1, active = false, lastStep = -1, lastLog = 0;

  function blankDraft() { return { photo: "", cat: "", qty: "", name: "", cond: "A", bulk: false, handoff: "dropoff", window: WINDOWS[0], price: "", touched: false }; }

  function fresh() {
    var s = { seq: 0, order: 1040, logSeq: 0, role: "seller", np: false, cart: [], fulfill: "pickup", draft: blankDraft(),
      hubGrade: {}, hubCheck: {}, items: [], log: [], tour: null, f: { q: "", cat: "", grade: "", sort: "new" } };
    function add(o) {
      o.id = ++s.seq; o.grade = o.grade || null; o.mine = o.seller === ME;
      o.handoff = o.handoff || "dropoff"; o.bulk = !!o.bulk;
      if (!o.price) o.price = suggested(o.cat, o.qty, o.grade || o.cond);
      s.items.push(o);
    }
    add({ name: "1/2 in. drywall, 4x8 sheets", cat: "drywall", qty: 10, cond: "A", grade: "A", seller: "Boulder Build Co.", status: "live" });
    add({ name: "Porcelain floor tile, gray matte", cat: "tile", qty: 240, cond: "A", grade: "A", bulk: true, seller: "Peak Tile & Stone", status: "live" });
    add({ name: "Bathroom vanities with quartz tops", cat: "cabinets", qty: 3, cond: "A", grade: "B", seller: "Mesa Homes", status: "live" });
    add({ name: "2x6 SPF studs, 8 ft", cat: "lumber", qty: 40, cond: "B", grade: "B", bulk: true, seller: "Flatirons Framing", status: "live" });
    add({ name: "Solid-core interior doors", cat: "doors", qty: 4, cond: "B", grade: "B", seller: "Mesa Homes", status: "live" });
    add({ name: "R-13 batt insulation", cat: "insulation", qty: 10, cond: "A", grade: "A", seller: "Boulder Build Co.", status: "live" });
    add({ name: "Oak hardwood flooring offcuts", cat: "flooring", qty: 120, cond: "B", grade: "C", seller: "Chautauqua Carpentry", status: "live" });
    add({ name: "Brushed nickel faucets", cat: "fixtures", qty: 5, cond: "A", grade: "A", seller: "Peak Tile & Stone", status: "live" });
    add({ name: "Shaker kitchen cabinet set", cat: "cabinets", qty: 6, cond: "B", grade: "B", seller: ME, status: "live", handoff: "pickup" });
    add({ name: "Cedar fence boards, 6 ft", cat: "lumber", qty: 25, cond: "B", grade: "B", seller: ME, status: "sold", buyer: "Order #1039 · hub pickup" });
    add({ name: "Cement backer board, 3x5", cat: "drywall", qty: 15, cond: "A", seller: "Flatirons Framing", status: "submitted", handoff: "pickup", window: WINDOWS[1] });
    add({ name: "Luxury vinyl plank flooring", cat: "flooring", qty: 300, cond: "A", bulk: true, seller: "Mesa Homes", status: "received" });
    s.items.reverse();
    function log(role, text) { s.log.push({ id: ++s.logSeq, role: role, text: text, t: "Earlier" }); }
    log("seller", "Front Range Remodeling listed “Cedar fence boards, 6 ft”.");
    log("buyer", "Order #1039 placed: cedar fence boards, hub pickup.");
    log("hub", "Luxury vinyl plank flooring dropped off by Mesa Homes. Awaiting inspection.");
    log("seller", "Flatirons Framing listed “Cement backer board, 3x5”. Pickup booked.");
    s.log.reverse();
    return s;
  }

  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var s = JSON.parse(raw); if (s && s.items) { s.hubCheck = s.hubCheck || {}; return s; } } } catch (e) {}
    return fresh();
  }

  function log(role, text) {
    S.log.unshift({ id: ++S.logSeq, role: role, text: text, t: time() });
    if (S.log.length > 40) S.log.length = 40;
  }

  /* ---------- Actions ---------- */
  function submitDraft() {
    var d = S.draft, msg = root.querySelector("#sf-msg");
    var qty = Number(d.qty), price = Number(d.price);
    var bad = [["cat", !d.cat], ["qty", !qty || qty < 1], ["name", !d.name.trim()], ["price", !price || price < 1]];
    var firstBad = null;
    bad.forEach(function (b) {
      var el = root.querySelector("#sf-" + b[0]);
      if (el) { el.setAttribute("aria-invalid", String(b[1])); if (b[1] && !firstBad) firstBad = el; }
    });
    if (firstBad) {
      if (msg) { msg.classList.add("bad"); msg.textContent = "Add a category, quantity, description, and price."; }
      firstBad.focus();
      return false;
    }
    var it = { id: ++S.seq, name: d.name.trim(), cat: d.cat, qty: qty, cond: d.cond, grade: null, price: Math.round(price),
      handoff: d.handoff, window: d.window, bulk: !!d.bulk, seller: ME, mine: true, status: "submitted" };
    S.items.unshift(it);
    log("seller", "You listed “" + it.name + "” at " + money(it.price) + ".");
    log("hub", it.handoff === "pickup" ? "Pickup booked for “" + it.name + "”: " + it.window + "." : "Drop-off expected for “" + it.name + "”.");
    if (S.tour && !S.tour.item) S.tour.item = it.id;
    S.draft = blankDraft();
    S.flash = "Listed! Switch to the Hub view to see what ReSource does next.";
    return true;
  }

  function receive(id) {
    var it = byId(id); if (!it || it.status !== "submitted") return;
    it.status = "received";
    S.hubGrade[id] = it.cond;
    log("hub", (it.handoff === "pickup" ? "Picked up " : "Received drop-off: ") + "“" + it.name + "” from " + it.seller + ". Now inspecting.");
    if (it.mine) log("seller", "ReSource has your “" + it.name + "”. Grading is next.");
  }

  function gradedPrice(it, g) {
    if (g === it.cond) return it.price;
    return Math.max(1, Math.round(it.price * GR[g].f / GR[it.cond].f));
  }

  function publish(id) {
    var it = byId(id); if (!it || it.status !== "received") return;
    var g = S.hubGrade[id] || it.cond, old = it.price;
    it.price = gradedPrice(it, g); it.grade = g; it.status = "live";
    log("hub", "Graded “" + it.name + "” " + g + " and published at " + money(it.price) + ".");
    if (it.mine) log("seller", g === it.cond ? "Your “" + it.name + "” is live at " + money(it.price) + "."
      : "Your “" + it.name + "” graded " + g + " (you estimated " + it.cond + "). Price adjusted " + money(old) + " → " + money(it.price) + ".");
  }

  function addToCart(id) { var it = byId(id); if (it && it.status === "live" && S.cart.indexOf(id) < 0) S.cart.push(id); }
  function removeFromCart(id) { S.cart = S.cart.filter(function (x) { return x !== id; }); }

  function cartTotals() {
    var items = S.cart.map(byId).filter(Boolean);
    var sub = items.reduce(function (a, it) { return a + it.price; }, 0);
    var ret = items.reduce(function (a, it) { return a + retail(it); }, 0);
    var disc = S.np ? r2(sub * NONPROFIT) : 0;
    var del = S.fulfill === "delivery" && items.length ? DELIVERY : 0;
    var total = r2(sub - disc + del);
    return { items: items, sub: sub, disc: disc, del: del, total: total, save: r2(ret - (sub - disc)), lbs: items.reduce(function (a, it) { return a + weight(it); }, 0) };
  }

  function checkout() {
    var t = cartTotals(); if (!t.items.length) return null;
    var no = ++S.order, how = S.fulfill === "delivery" ? "delivery" : "hub pickup";
    t.items.forEach(function (it) {
      it.status = "sold"; it.buyer = "Order #" + no + " · " + how + (S.np ? " · nonprofit" : "");
      if (it.mine) log("seller", "Your “" + it.name + "” sold for " + money(it.price) + ". Payout releases at handover.");
    });
    log("buyer", "Order #" + no + " placed: " + t.items.length + " item" + (t.items.length > 1 ? "s" : "") + ", " + money(t.total) + ", " + how + ".");
    log("hub", "Stage order #" + no + " for " + how + ".");
    S.cart = [];
    return { no: no, t: t, how: how };
  }

  function payout(id) {
    var it = byId(id); if (!it || it.status !== "sold") return;
    it.status = "paid";
    var b = breakdown(it);
    log("hub", "Handed over “" + it.name + "”. Released " + money(b.net) + " to " + it.seller + ".");
    if (it.mine) log("seller", "You were paid " + money(b.net) + " for “" + it.name + "”.");
  }

  function applyPhoto(ps) {
    var d = S.draft;
    d.photo = ps.id; d.cat = ps.cat; d.qty = ps.qty; d.cond = ps.cond; d.name = ps.name; d.bulk = !!ps.bulk; d.touched = false;
    d.price = suggested(ps.cat, ps.qty, ps.cond);
  }

  /* ---------- Guided tour ---------- */
  function tourItem() { return S.tour && S.tour.item ? byId(S.tour.item) : null; }
  function tStage() { var it = tourItem(); return it ? stage(it) : -1; }
  var TOUR = [
    { role: "seller", title: "List leftover material",
      body: "You’re Front Range Remodeling, finishing a kitchen job. Tap <b>Drywall stack</b>, choose <b>Request pickup</b>, and post the listing.",
      why: "Sellers see their payout, after fees, before they commit.",
      target: "form", done: function () { return !!tourItem(); },
      auto: function () { applyPhoto(PHOTOSETS[0]); S.draft.handoff = "pickup"; submitDraft(); } },
    { role: "hub", title: "ReSource collects it",
      body: "You’re now the hub team. Find the new listing under <b>Incoming handoffs</b> and mark it picked up.",
      why: "Buyers only see items that have reached the hub, so the inventory is always real.",
      target: "item", done: function () { return tStage() >= 1; }, auto: function () { receive(S.tour.item); } },
    { role: "hub", title: "Inspect and grade",
      body: "Pick a grade and publish. Try <b>B</b> to see the price drop.",
      why: "Staff grade every item to one standard. The grade sets the price.",
      target: "item", done: function () { return tStage() >= 2; }, auto: function () { publish(S.tour.item); } },
    { role: "buyer", title: "A buyer finds it",
      body: "You’re now a buyer. Add the highlighted drywall to your cart. Tick the nonprofit box to see the discount.",
      why: "Grades and savings versus retail make secondhand feel safe.",
      target: "item", done: function () { return S.cart.indexOf(S.tour.item) >= 0 || tStage() >= 3; }, auto: function () { addToCart(S.tour.item); } },
    { role: "buyer", title: "Check out",
      body: "Open the <b>Cart</b>, choose pickup or delivery, and place the order.",
      why: "Hub pickup is free. Delivery is $35, an extra revenue stream.",
      target: "cart", done: function () { return tStage() >= 3; },
      auto: function () { addToCart(S.tour.item); var r = checkout(); if (r) showConfirm(r); } },
    { role: "hub", title: "Hand over and pay out",
      body: "The buyer collects the order. Confirm the handover to release the seller’s payout.",
      why: "We hold payment until handover to protect both sides.",
      target: "item", done: function () { return tStage() >= 4; }, auto: function () { payout(S.tour.item); } },
    { role: "seller", title: "The loop is closed",
      body: "You’re the seller again. Your listing shows <b>Paid</b>. Open <b>Payout breakdown</b>, then check the totals at the top.",
      why: "One listing: the seller earned money, the buyer saved, ReSource earned fees, and the material skipped the landfill.",
      target: "item", final: true }
  ];

  function advanceTour() {
    if (!S.tour) return;
    if (S.tour.item && !tourItem()) { S.tour = null; return; }
    var moved = false;
    while (!TOUR[S.tour.step].final && TOUR[S.tour.step].done()) { S.tour.step++; moved = true; }
    if (moved) S.role = TOUR[S.tour.step].role;
  }

  function startTour() {
    S.tour = { step: 0, item: null }; S.role = "seller"; S.draft = blankDraft(); lastStep = -1;
    S.flash = "";
  }

  function renderTour() {
    if (!tourEl) return;
    if (!active || !S.tour) { tourEl.hidden = true; return; }
    var st = TOUR[S.tour.step], n = S.tour.step + 1, roleName = { seller: "Seller", hub: "Hub", buyer: "Buyer" }[st.role];
    var pill = st.role === "hub" ? "pill hub" : st.role === "buyer" ? "pill buy" : "pill";
    var h = '<div class="th"><span>Guided demo · Step ' + n + " of " + TOUR.length + '</span><button type="button" data-act="tour-end" aria-label="End guided demo">×</button></div>' +
      '<div class="prog"><i style="width:' + (n / TOUR.length * 100) + '%"></i></div>' +
      '<div class="tb"><span class="' + pill + '">You are: ' + roleName + '</span><h2 class="th2">' + st.title + '</h2><p>' + st.body + '</p><p class="why"><b>Why it matters:</b> ' + st.why + "</p></div>" +
      '<div class="tf">';
    if (S.role !== st.role) h += '<button class="btn sm" type="button" data-act="role" data-role="' + st.role + '">Go to ' + roleName + " view</button>";
    if (st.final) h += '<button class="btn sm" type="button" data-act="tour-end">Finish</button><button class="btn sm o" type="button" data-act="tour-start">Run it again</button>';
    else h += '<button class="btn sm o" type="button" data-act="tour-auto">Do this step for me</button>';
    h += "</div>";
    tourEl.innerHTML = h; tourEl.hidden = false;
    placeTour();
  }

  // Dock the guide above the activity feed on wide screens; float it on small ones.
  function placeTour() {
    var slot = root.querySelector("#tourSlot"), wide = window.matchMedia("(min-width: 1001px)").matches;
    var target = wide && slot ? slot : document.body;
    if (tourEl.parentNode !== target) target.appendChild(tourEl);
    tourEl.classList.toggle("docked", target === slot);
  }

  function highlight() {
    if (!S.tour) return;
    var st = TOUR[S.tour.step], el = null;
    if (S.role === st.role) {
      if (st.target === "form") el = root.querySelector('[data-tour="form"]');
      else if (st.target === "cart") el = root.querySelector('[data-act="cart"]');
      else if (S.tour.item) el = root.querySelector('[data-id="' + S.tour.item + '"]');
    }
    if (el) {
      el.classList.add("pulse");
      if (lastStep !== S.tour.step + ":" + S.role) {
        lastStep = S.tour.step + ":" + S.role;
        var r = el.getBoundingClientRect();
        if (r.top < 80 || r.bottom > window.innerHeight - 40) el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
    }
  }

  /* ---------- Rendering ---------- */
  function render() {
    if (!root || !active) return;
    advanceTour();
    root.innerHTML = rolesHTML() + impactHTML() +
      '<div class="dgrid"><div class="view" id="dv">' + viewHTML() + '</div><div class="sidecol"><div id="tourSlot"></div><section class="panel feed" aria-labelledby="feedH" tabindex="0">' + feedHTML() + "</section></div></div>";
    S.flash = "";
    announce();
    if (S.role === "seller") updateQuote();
    renderTour(); highlight(); save();
  }

  // Read out what just happened, since the activity feed updates silently.
  function announce() {
    var el = document.getElementById("announce"), top = S.log.length ? S.log[0].id : 0;
    var msg = "";
    if (announced && top > announced) msg = S.log.filter(function (e) { return e.id > announced; }).reverse().map(function (e) { return e.text; }).join(" ");
    var step = S.tour ? S.tour.step : -1;
    if (step >= 0 && step !== annStep) msg += (msg ? " " : "") + "Guided demo, step " + (step + 1) + " of " + TOUR.length + ": " + TOUR[step].title + ".";
    annStep = step; announced = top;
    if (el && msg) el.textContent = msg;
  }

  function rolesHTML() {
    var tasks = S.items.filter(function (it) { return it.status === "submitted" || it.status === "received" || it.status === "sold"; }).length;
    var mine = S.items.filter(function (it) { return it.mine && !sold(it); }).length;
    var roles = [
      { k: "seller", cls: "", t: "Seller", d: "List your surplus", b: mine, bl: "active listings" },
      { k: "hub", cls: "hub", t: "ReSource hub", d: "Collect, grade, pay out", b: tasks, bl: "tasks waiting" },
      { k: "buyer", cls: "buy", t: "Buyer", d: "Shop graded stock", b: S.cart.length, bl: "in cart" }
    ];
    return '<div class="roles" role="group" aria-label="Choose a role">' + roles.map(function (r) {
      return '<button class="role ' + r.cls + '" type="button" aria-pressed="' + (S.role === r.k) + '" data-act="role" data-role="' + r.k + '">' +
        '<span class="ic">' + svg(r.k) + "</span><span><b>" + r.t + "</b><span>" + r.d + "</span></span>" +
        (r.b ? '<span class="badge" title="' + r.b + " " + r.bl + '">' + r.b + "</span>" : "") + "</button>";
    }).join("") + "</div>";
  }

  function impactHTML() {
    var done = S.items.filter(sold), diverted = 0, savings = 0, paid = 0, rev = 0;
    done.forEach(function (it) {
      var b = breakdown(it); diverted += weight(it); savings += retail(it) - it.price; rev += b.commission + b.pickup;
      if (it.status === "paid") paid += b.net;
    });
    return '<div class="impact" aria-label="Marketplace impact">' +
      "<div><strong>" + lbs(diverted) + "</strong><span>Kept out of the landfill</span></div>" +
      "<div><strong>" + money(Math.round(savings)) + "</strong><span>Buyers saved vs. retail</span></div>" +
      "<div><strong>" + money(Math.round(paid)) + "</strong><span>Paid out to sellers</span></div>" +
      "<div><strong>" + money(Math.round(rev)) + "</strong><span>ReSource revenue (fees)</span></div></div>";
  }

  function feedHTML() {
    var h = '<h2 id="feedH" class="h3sm">Marketplace activity</h2><p class="muted" style="font-size:13px;margin:4px 0 0">What each side sees, as it happens. <span class="pill">Seller</span> <span class="pill hub">Hub</span> <span class="pill buy">Buyer</span></p><ol>';
    var top = S.log.length ? S.log[0].id : 0;
    S.log.forEach(function (e) {
      var who = { seller: "Seller", hub: "Hub", buyer: "Buyer" }[e.role] || "";
      h += '<li class="' + e.role + (e.id > lastLog && lastLog ? " new" : "") + '"><i>' + who + " · " + esc(e.t) + "</i>" + esc(e.text) + "</li>";
    });
    lastLog = top;
    return h + "</ol>";
  }

  function viewHTML() { return S.role === "hub" ? hubHTML() : S.role === "buyer" ? buyerHTML() : sellerHTML(); }

  function opt(v, label, cur) { return '<option value="' + esc(v) + '"' + (String(v) === String(cur) ? " selected" : "") + ">" + esc(label) + "</option>"; }

  function stepsHTML(it) {
    var n = stage(it);
    return '<div class="steps" aria-label="Progress: ' + STATUS[it.status].label + '">' + STEPS.map(function (s, i) {
      return '<span class="' + (i <= n ? "on" : "") + (i === n ? " cur" : "") + '">' + s + "</span>";
    }).join("") + "</div>";
  }

  function statusPill(it) { return '<span class="status ' + it.status + '">' + STATUS[it.status].label + "</span>"; }
  function gradeBadge(g) { return g ? '<span class="gbadge ' + g + '">Grade ' + g + " · " + GR[g].label + "</span>" : '<span class="gbadge pending">Not graded yet</span>'; }

  /* Seller */
  function sellerHTML() {
    var d = S.draft;
    var h = '<div class="panel" data-tour="form"><div class="vhead"><div><h2 style="font-size:24px">List leftover material</h2><p>You’re <b>' + ME + "</b>, with material left from a kitchen job.</p></div></div>" +
      '<form id="sf" class="sform" novalidate><div>' +
      '<span class="lbl">1. Snap photos</span><div class="photos">' + PHOTOSETS.map(function (p) {
        return '<button type="button" class="photo" data-act="photo" data-ps="' + p.id + '" aria-pressed="' + (d.photo === p.id) + '">' + tile(p.cat) + p.label + "</button>";
      }).join("") + '</div><p class="ai" id="sf-ai">' + (d.photo ? "<span aria-hidden=\"true\">✓ </span>Category, quantity, and condition filled in from your photos. Edit anything." : "Pick a sample photo, or fill in the details yourself.") + "</p>" +
      '<div class="row2"><div><label for="sf-cat">Category</label><select id="sf-cat" name="cat"><option value="">Choose…</option>' +
      Object.keys(CATS).map(function (k) { return opt(k, CATS[k].label, d.cat); }).join("") + "</select></div>" +
      '<div><label for="sf-qty">Quantity (<span id="sf-unit">' + (d.cat ? CATS[d.cat].unit : "units") + '</span>)</label><input id="sf-qty" name="qty" type="number" min="1" inputmode="numeric" value="' + esc(d.qty) + '"></div></div>' +
      '<label for="sf-name">Description</label><input id="sf-name" name="name" placeholder="e.g. 1/2 in. drywall, 4x8 sheets" value="' + esc(d.name) + '">' +
      '<label for="sf-cond">Condition (your estimate)</label><select id="sf-cond" name="cond">' +
      ["A", "B", "C"].map(function (g) { return opt(g, g + ": " + GR[g].label, d.cond); }).join("") + "</select>" +
      '<div class="chk"><input type="checkbox" id="sf-bulk" name="bulk"' + (d.bulk ? " checked" : "") + '><label for="sf-bulk">Sell as one bulk lot</label></div>' +
      '<span class="lbl">2. Hand off</span><div class="seg">' +
      '<label><input type="radio" name="handoff" value="dropoff"' + (d.handoff === "dropoff" ? " checked" : "") + "><span>Drop off at hub<small>Free</small></span></label>" +
      '<label><input type="radio" name="handoff" value="pickup"' + (d.handoff === "pickup" ? " checked" : "") + "><span>Request pickup<small>$49, or $89 for bulk</small></span></label></div>" +
      '<div id="sf-win"' + (d.handoff === "pickup" ? "" : " hidden") + '><label for="sf-window">Pickup window</label><select id="sf-window" name="window">' +
      WINDOWS.map(function (w) { return opt(w, w, d.window); }).join("") + "</select></div>" +
      '<label for="sf-price">3. Asking price for the lot ($)</label><input id="sf-price" name="price" type="number" min="1" inputmode="numeric" value="' + esc(d.price) + '">' +
      '<p class="msg" id="sf-msg" role="status">' + esc(S.flash || "") + "</p>" +
      '<button class="btn" type="submit">Post listing</button></div><div class="quote" id="sf-quote" aria-live="polite"></div></form></div>';

    var mine = S.items.filter(function (it) { return it.mine; });
    var pending = 0, paid = 0, div = 0;
    mine.forEach(function (it) { var b = breakdown(it); if (it.status === "paid") paid += b.net; else pending += b.net; if (sold(it)) div += weight(it); });
    h += '<div class="panel"><div class="vhead"><div><h2 style="font-size:24px">My listings</h2><p>Track each listing from job site to payout.</p></div></div>' +
      '<div class="sumrow"><div><strong>' + money(Math.round(pending)) + "</strong><span>Expected payouts</span></div><div><strong>" + money(Math.round(paid)) + "</strong><span>Paid out</span></div><div><strong>" + lbs(div) + "</strong><span>You kept out of the landfill</span></div></div>" +
      '<div class="stack" style="margin-top:14px">' + (mine.length ? mine.map(sellerRow).join("") : '<p class="empty">No listings yet.</p>') + "</div></div>";
    return h;
  }

  function sellerRow(it) {
    var b = breakdown(it), note = "";
    if (it.grade && it.grade !== it.cond) note = '<p class="note">Graded ' + it.grade + " (you estimated " + it.cond + "). Price adjusted by the grading standard.</p>";
    var payLine = it.status === "paid" ? "<b>Paid " + money(b.net) + "</b>" : "Est. payout <b>" + money(b.net) + "</b>";
    return '<div class="lrow" data-id="' + it.id + '">' + tile(it.cat) + '<div class="main"><div class="top"><div><h3>' + esc(it.name) + '</h3><p class="meta">' + qtyText(it) + " · " + money(it.price) + (it.grade ? " · Grade " + it.grade : " asking") + "</p></div>" + statusPill(it) + "</div>" +
      stepsHTML(it) + note + '<div class="acts"><span class="note">' + payLine + '</span><button class="btn xs o" type="button" data-act="breakdown" data-id="' + it.id + '">Payout breakdown</button></div></div></div>';
  }

  function quoteHTML() {
    var d = S.draft, qty = Number(d.qty);
    if (!d.cat || !qty) return "<h3>Price estimate</h3><p class=\"muted\" style=\"font-size:14px;margin:0\">Pick a photo, or choose a category and quantity, to see a price.</p>";
    var rg = range(d.cat, qty, d.cond), price = Number(d.price) || rg.mid;
    var fake = { price: price, handoff: d.handoff, bulk: d.bulk };
    var b = breakdown(fake), ret = CATS[d.cat].retail * qty;
    var h = "<h3>Suggested price</h3><div class=\"range\">" + money(rg.lo) + "–" + money(rg.hi) + "</div>" +
      '<p class="muted" style="font-size:12.5px;margin:2px 0 10px">Grade ' + d.cond + " items sell for about " + Math.round(GR[d.cond].f * 100) + "% of the " + money(ret) + " retail price.</p>" +
      '<table class="money"><tr><td>Asking price</td><td>' + money(price) + "</td></tr><tr><td>Commission (15%)</td><td>" + money(-b.commission) + "</td></tr>" +
      "<tr><td>" + (d.handoff === "pickup" ? "Pickup fee" : "Drop-off") + "</td><td>" + (b.pickup ? money(-b.pickup) : "Free") + "</td></tr>" +
      '<tr class="tot"><td>Your payout</td><td>' + money(b.net) + "</td></tr></table>";
    if (b.net <= 0) h += '<p class="tip" style="color:#A33;font-weight:600">Pickup costs more than this sale earns. Drop it off or add more material to the lot.</p>';
    else if (price > rg.hi * 1.1) h += '<p class="tip" style="color:#8A5A1E;font-weight:600">Above the suggested range. It may sit longer at the hub.</p>';
    h += '<p class="tip">Keeps about <b>' + lbs(CATS[d.cat].lbs * qty) + "</b> out of the landfill. The final price is confirmed when the hub grades it.</p>";
    return h;
  }

  function updateQuote() {
    var q = root.querySelector("#sf-quote"); if (q) q.innerHTML = quoteHTML();
    var u = root.querySelector("#sf-unit"); if (u) u.textContent = S.draft.cat ? CATS[S.draft.cat].unit : "units";
    var w = root.querySelector("#sf-win"); if (w) w.hidden = S.draft.handoff !== "pickup";
  }

  function readDraft(e) {
    var f = root.querySelector("#sf"); if (!f) return;
    function v(id) { return root.querySelector("#sf-" + id); }
    var d = S.draft, prev = { cat: d.cat, qty: d.qty, cond: d.cond }, price = v("price");
    d.cat = v("cat").value; d.qty = v("qty").value; d.name = v("name").value; d.cond = v("cond").value; d.bulk = v("bulk").checked;
    d.handoff = f.querySelector('input[name="handoff"]:checked').value; d.window = v("window").value;
    if (e && e.target === price) { d.price = price.value; d.touched = true; }
    if (e && e.target.getAttribute("aria-invalid") === "true" && e.target.value) e.target.removeAttribute("aria-invalid");
    if (!d.touched && d.cat && Number(d.qty) && (prev.cat !== d.cat || prev.qty !== d.qty || prev.cond !== d.cond)) {
      d.price = suggested(d.cat, Number(d.qty), d.cond); price.value = d.price;
    }
    updateQuote(); save();
  }

  /* Hub */
  function hubHTML() {
    var inc = S.items.filter(function (it) { return it.status === "submitted"; });
    var insp = S.items.filter(function (it) { return it.status === "received"; });
    var ord = S.items.filter(function (it) { return it.status === "sold"; });
    var live = S.items.filter(function (it) { return it.status === "live"; });
    function lane(title, sub, list, row) {
      return '<div class="panel"><div class="lane-h"><h3>' + title + "</h3>" + (list.length ? '<span class="badge">' + list.length + "</span>" : "") + '</div><p class="muted" style="font-size:14px;margin:4px 0 12px">' + sub + '</p><div class="stack">' +
        (list.length ? list.map(row).join("") : '<p class="empty">Nothing waiting.</p>') + "</div></div>";
    }
    var h = '<div class="vhead"><div><h2 style="font-size:24px">ReSource hub, Boulder</h2><p>You’re the operations team. Items are collected, graded, and published here.</p></div></div>';
    h += lane("1. Incoming handoffs", "Pickups to run and drop-offs to expect.", inc, function (it) {
      return '<div class="lrow" data-id="' + it.id + '">' + tile(it.cat) + '<div class="main"><div class="top"><div><h4>' + esc(it.name) + '</h4><p class="meta">' + qtyText(it) + " · " + esc(it.seller) + (it.mine ? " (you, as seller)" : "") + "</p></div>" + statusPill(it) + "</div>" +
        '<p class="note" style="margin:6px 0 0">' + (it.handoff === "pickup" ? "Pickup: " + esc(it.window) + " · fee " + money(pickupFee(it)) : "Seller drop-off at the hub") + " · Seller estimate: Grade " + it.cond + "</p>" +
        '<div class="acts"><button class="btn xs hub" type="button" data-act="receive" data-id="' + it.id + '">' + (it.handoff === "pickup" ? "Mark picked up" : "Mark dropped off") + "</button></div></div></div>";
    });
    h += lane("2. Inspect and grade", "Check it, grade it, and publish it.", insp, function (it) {
      var g = S.hubGrade[it.id] || it.cond, np = gradedPrice(it, g);
      return '<div class="lrow" data-id="' + it.id + '">' + tile(it.cat) + '<div class="main"><div class="top"><div><h4>' + esc(it.name) + '</h4><p class="meta">' + qtyText(it) + " · " + esc(it.seller) + " · asked " + money(it.price) + " as Grade " + it.cond + "</p></div>" + statusPill(it) + "</div>" +
        '<div class="check">' + ["Quantity matches", "No water damage", "Packaging intact"].map(function (c, i) {
          var on = (S.hubCheck[it.id] || [])[i];
          return '<label><input type="checkbox" data-chk="' + i + '" data-id="' + it.id + '"' + (on ? " checked" : "") + "> " + c + "</label>";
        }).join("") + "</div>" +
        '<div class="acts"><span class="note">Grade:</span><div class="gpick" role="group" aria-label="Assign grade">' + ["A", "B", "C"].map(function (x) {
          return '<button type="button" data-act="grade" data-id="' + it.id + '" data-g="' + x + '" aria-pressed="' + (g === x) + '" aria-label="Grade ' + x + ', ' + GR[x].label + '">' + x + "</button>";
        }).join("") + '</div><span class="note">' + GR[g].label + " → <b>" + money(np) + "</b>" + (np !== it.price ? " (was " + money(it.price) + ")" : "") + "</span></div>" +
        '<div class="acts"><button class="btn xs hub" type="button" data-act="publish" data-id="' + it.id + '">Publish to marketplace</button></div></div></div>';
    });
    h += lane("3. Orders to hand over", "Hand over each order, then pay the seller.", ord, function (it) {
      var b = breakdown(it);
      return '<div class="lrow" data-id="' + it.id + '">' + tile(it.cat) + '<div class="main"><div class="top"><div><h4>' + esc(it.name) + '</h4><p class="meta">' + esc(it.buyer || "") + "</p></div>" + statusPill(it) + "</div>" +
        '<p class="note" style="margin:6px 0 0">Sold ' + money(it.price) + " · ReSource keeps " + money(b.commission + b.pickup) + " · Seller gets " + money(b.net) + "</p>" +
        '<div class="acts"><button class="btn xs hub" type="button" data-act="payout" data-id="' + it.id + '">Confirm handover &amp; pay ' + esc(it.seller) + "</button></div></div></div>";
    });
    var val = live.reduce(function (a, it) { return a + it.price; }, 0), wt = live.reduce(function (a, it) { return a + weight(it); }, 0);
    h += '<div class="panel"><div class="lane-h"><h3>Live inventory</h3></div><div class="sumrow" style="margin-top:12px"><div><strong>' + live.length + "</strong><span>Items on the shelves</span></div><div><strong>" + money(val) + "</strong><span>Listed value</span></div><div><strong>" + lbs(wt) + '</strong><span>Waiting for a second job</span></div></div><p style="margin:12px 0 0"><button class="btn xs o" type="button" data-act="role" data-role="buyer">See it as a buyer →</button></p></div>';
    return h;
  }

  /* Buyer */
  function filtered() {
    var f = S.f, q = f.q.trim().toLowerCase();
    var list = S.items.filter(function (it) {
      if (it.status !== "live") return false;
      if (q && (it.name + " " + CATS[it.cat].label).toLowerCase().indexOf(q) < 0) return false;
      if (f.cat === "bulk") { if (!it.bulk) return false; } else if (f.cat && it.cat !== f.cat) return false;
      if (f.grade && it.grade !== f.grade) return false;
      return true;
    });
    var sorts = {
      new: function (a, b) { return b.id - a.id; },
      low: function (a, b) { return a.price - b.price; },
      save: function (a, b) { return (1 - b.price / retail(b)) - (1 - a.price / retail(a)); },
      grade: function (a, b) { return a.grade < b.grade ? -1 : a.grade > b.grade ? 1 : 0; }
    };
    return list.sort(sorts[f.sort] || sorts.new);
  }

  function buyerPrice(it) { return S.np ? r2(it.price * (1 - NONPROFIT)) : it.price; }

  function cardsHTML() {
    var list = filtered();
    if (!list.length) return '<p class="empty" style="grid-column:1/-1">No materials match. Try clearing a filter.</p>';
    return list.map(function (it) {
      var p = buyerPrice(it), pct = Math.round((1 - p / retail(it)) * 100), inCart = S.cart.indexOf(it.id) >= 0;
      return '<article class="card" data-id="' + it.id + '">' + tile(it.cat) + '<div class="bd">' + '<span class="gbadge ' + it.grade + '" title="' + GR[it.grade].label + '">Grade ' + it.grade + " · " + GR[it.grade].label + "</span>" +
        "<h3>" + esc(it.name) + '</h3><p class="meta" style="margin:0">' + qtyText(it) + (it.bulk ? " · Bulk lot" : "") + "<br>" + esc(it.seller) + "</p>" +
        '<div class="pr"><strong>' + money(p) + "</strong><s>" + money(retail(it)) + '</s></div><span class="save">' + pct + "% below retail" + (S.np ? " (nonprofit price)" : "") + "</span>" +
        '<div class="acts"><button class="btn xs o" type="button" data-act="detail" data-id="' + it.id + '">Details</button>' +
        (inCart ? '<button class="btn xs" type="button" data-act="uncart" data-id="' + it.id + '">✓ In cart</button>' : '<button class="btn xs buy" type="button" data-act="add" data-id="' + it.id + '">Add to cart</button>') +
        "</div></div></article>";
    }).join("");
  }

  function buyerHTML() {
    var f = S.f;
    return '<div class="panel"><div class="vhead"><div><h2 style="font-size:24px">Shop the Boulder hub</h2><p>Every item has been inspected and graded.</p></div>' +
      '<button class="btn sm buy cartbtn" type="button" data-act="cart">' + svg("buyer").replace('<svg ', '<svg width="18" height="18" ') + " Cart" + (S.cart.length ? '<span class="badge">' + S.cart.length + "</span>" : "") + "</button></div>" +
      '<div class="toolbar"><div><label for="bq">Search</label><input id="bq" type="search" placeholder="drywall, tile, doors" value="' + esc(f.q) + '"></div>' +
      '<div><label for="bc">Category</label><select id="bc">' + opt("", "All materials", f.cat) + Object.keys(CATS).map(function (k) { return opt(k, CATS[k].label, f.cat); }).join("") + opt("bulk", "Bulk lots only", f.cat) + "</select></div>" +
      '<div><label for="bg">Grade</label><select id="bg">' + opt("", "Any grade", f.grade) + ["A", "B", "C"].map(function (g) { return opt(g, g + ": " + GR[g].label, f.grade); }).join("") + "</select></div>" +
      '<div><label for="bs">Sort</label><select id="bs">' + opt("new", "Newest", f.sort) + opt("low", "Lowest price", f.sort) + opt("save", "Biggest savings", f.sort) + opt("grade", "Best grade", f.sort) + "</select></div></div>" +
      '<div class="tools2"><div class="chk" style="margin:0"><input type="checkbox" id="bnp"' + (S.np ? " checked" : "") + '><label for="bnp">I’m buying for a nonprofit (10% off)</label></div><span class="muted" style="font-size:13px" id="bcount"></span></div></div>' +
      '<div class="cards" id="cards">' + cardsHTML() + "</div>";
  }

  function refreshCards() {
    var c = root.querySelector("#cards"); if (c) c.innerHTML = cardsHTML();
    highlight(); save();
  }

  /* ---------- Dialogs ---------- */
  function openDialog(title, body, foot) {
    dlg.innerHTML = '<div class="dh"><h2 id="dlgTitle">' + title + '</h2><button class="x" type="button" data-act="close" aria-label="Close">×</button></div><div class="db">' + body + "</div>" + (foot ? '<div class="df">' + foot + "</div>" : "");
    if (!dlg.open) {
      opener = document.activeElement;
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    }
  }
  function closeDialog() { if (dlg.open) { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); } }

  function showDetail(id) {
    var it = byId(id); if (!it) return;
    var p = buyerPrice(it), inCart = S.cart.indexOf(id) >= 0;
    openDialog(esc(it.name),
      tile(it.cat, "lg") + '<p style="margin:14px 0 0">' + gradeBadge(it.grade) + "</p>" +
      '<dl class="kv"><dt>Condition</dt><dd>' + GR[it.grade].desc + " Graded by ReSource hub staff.</dd>" +
      "<dt>Quantity</dt><dd>" + qtyText(it) + (it.bulk ? " (sold as one bulk lot)" : "") + "</dd>" +
      "<dt>Price</dt><dd><b>" + money(p) + "</b>" + (S.np ? " with nonprofit discount" : "") + "</dd>" +
      "<dt>Retail, new</dt><dd>" + money(retail(it)) + " (you save " + money(r2(retail(it) - p)) + ")</dd>" +
      "<dt>Category</dt><dd>" + CATS[it.cat].label + "</dd>" +
      "<dt>From</dt><dd>" + esc(it.seller) + "</dd>" +
      "<dt>Pickup</dt><dd>ReSource Boulder hub, or delivery for $35</dd>" +
      "<dt>Impact</dt><dd>Keeps " + lbs(weight(it)) + " out of the landfill</dd></dl>",
      inCart ? '<button class="btn o" type="button" data-act="cart">View cart</button>' : '<button class="btn buy" type="button" data-act="add" data-id="' + id + '" data-close="1">Add to cart</button>');
  }

  function showCart() {
    var t = cartTotals();
    if (!t.items.length) { openDialog("Your cart", '<p class="empty">Your cart is empty. Add something from the hub inventory.</p>', '<button class="btn o" type="button" data-act="close">Keep browsing</button>'); return; }
    var body = '<div class="stack">' + t.items.map(function (it) {
      return '<div class="lrow">' + tile(it.cat) + '<div class="main"><div class="top"><div><h3>' + esc(it.name) + '</h3><p class="meta">' + qtyText(it) + " · Grade " + it.grade + "</p></div><b>" + money(it.price) + '</b></div><div class="acts"><button class="btn xs ghost" type="button" data-act="uncart" data-id="' + it.id + '" data-recart="1">Remove</button></div></div></div>';
    }).join("") + "</div>" +
      '<span class="lbl" style="margin-top:18px">How do you want it?</span><div class="seg">' +
      '<label><input type="radio" name="fulfill" value="pickup"' + (S.fulfill === "pickup" ? " checked" : "") + "><span>Hub pickup<small>Free · ready tomorrow</small></span></label>" +
      '<label><input type="radio" name="fulfill" value="delivery"' + (S.fulfill === "delivery" ? " checked" : "") + "><span>Delivery<small>$35 flat in Boulder</small></span></label></div>" +
      '<div class="chk"><input type="checkbox" id="cnp"' + (S.np ? " checked" : "") + '><label for="cnp">Buying for a nonprofit (10% off)</label></div>' +
      '<table class="money" style="margin-top:14px"><tr><td>Subtotal</td><td>' + money(t.sub) + "</td></tr>" +
      (t.disc ? "<tr><td>Nonprofit discount</td><td>" + money(-t.disc) + "</td></tr>" : "") +
      "<tr><td>Delivery</td><td>" + (t.del ? money(t.del) : "Free") + '</td></tr><tr class="tot"><td>Total</td><td>' + money(t.total) + "</td></tr></table>" +
      '<p class="src">You save ' + money(t.save) + " versus buying new, and keep " + lbs(t.lbs) + " out of the landfill. Demo only: no payment is taken.</p>";
    openDialog("Your cart", body, '<button class="btn o" type="button" data-act="close">Keep browsing</button><button class="btn buy" type="button" data-act="checkout">Place order · ' + money(t.total) + "</button>");
  }

  function showConfirm(r) {
    openDialog("Order #" + r.no + " placed",
      '<p class="ok">Thanks! ' + r.t.items.length + " item" + (r.t.items.length > 1 ? "s" : "") + " reserved for " + r.how + ". Total " + money(r.t.total) + ".</p>" +
      '<h3 style="margin-top:16px">What happens next</h3><ol style="margin:8px 0 0;padding-left:20px;color:var(--mute);font-size:15px;display:grid;gap:6px">' +
      "<li>The hub stages your order " + (r.how === "delivery" ? "for delivery" : "for pickup tomorrow") + ".</li>" +
      "<li>Staff confirm the handover when you collect it.</li><li>The seller’s payout is released at that moment.</li></ol>" +
      '<p class="src">Look at the activity feed: the seller and the hub were both notified.</p>',
      '<button class="btn" type="button" data-act="close">Done</button>');
  }

  function showBreakdown(id) {
    var it = byId(id); if (!it) return;
    var b = breakdown(it);
    openDialog("Payout breakdown",
      "<p style=\"margin:0 0 12px\"><b>" + esc(it.name) + '</b><br><span class="muted" style="font-size:14px">' + qtyText(it) + " · " + STATUS[it.status].label + (it.grade ? " · Grade " + it.grade : "") + "</span></p>" +
      '<table class="money"><tr><td>Sale price' + (it.grade ? "" : " (asking, before grading)") + "</td><td>" + money(b.price) + "</td></tr>" +
      "<tr><td>ReSource commission (15%)</td><td>" + money(-b.commission) + "</td></tr>" +
      "<tr><td>" + (it.handoff === "pickup" ? "Pickup fee" + (it.bulk ? " (bulk)" : "") : "Drop-off") + "</td><td>" + (b.pickup ? money(-b.pickup) : "Free") + "</td></tr>" +
      '<tr class="tot"><td>' + (it.status === "paid" ? "Paid to you" : "Your estimated payout") + "</td><td>" + money(b.net) + "</td></tr></table>" +
      '<p class="src">Plus about ' + lbs(weight(it)) + " you didn’t pay to haul to the landfill.</p>",
      '<button class="btn" type="button" data-act="close">Close</button>');
  }

  /* ---------- Events ---------- */
  function onClick(e) {
    // The tour card can be docked inside the demo, so ignore its clicks bubbling up to the demo root.
    if (e.currentTarget === root && e.composedPath().indexOf(tourEl) >= 0) return;
    var b = e.target.closest("[data-act]"); if (!b) return;
    var act = b.dataset.act, id = Number(b.dataset.id), rerender = true;
    switch (act) {
      case "role": S.role = b.dataset.role; break;
      case "photo": applyPhoto(PHOTOSETS.filter(function (p) { return p.id === b.dataset.ps; })[0]); break;
      case "receive": receive(id); break;
      case "grade": S.hubGrade[id] = b.dataset.g; break;
      case "publish": publish(id); break;
      case "payout": payout(id); break;
      case "add": addToCart(id); if (b.dataset.close) closeDialog(); break;
      case "uncart": removeFromCart(id); if (b.dataset.recart) showCart(); break;
      case "detail": showDetail(id); rerender = false; break;
      case "cart": showCart(); rerender = false; break;
      case "checkout": var r = checkout(); if (r) showConfirm(r); break;
      case "breakdown": showBreakdown(id); rerender = false; break;
      case "close": closeDialog(); rerender = false; break;
      case "tour-start": startTour(); closeDialog(); break;
      case "tour-end": S.tour = null; break;
      case "tour-auto": if (S.tour) { var st = TOUR[S.tour.step]; S.role = st.role; if (st.auto) st.auto(); } break;
    }
    if (rerender) {
      if (S.role === "buyer" && (act === "add" || act === "uncart") && root.querySelector("#cards") && !S.tour) {
        refreshCards(); var cb = root.querySelector('[data-act="cart"]');
        if (cb) cb.innerHTML = svg("buyer").replace('<svg ', '<svg width="18" height="18" ') + " Cart" + (S.cart.length ? '<span class="badge">' + S.cart.length + "</span>" : "");
        root.querySelector(".roles").outerHTML = rolesHTML();
      } else render();
      restoreFocus(b);
    }
  }

  // A re-render replaces the button that was clicked; put focus back on its replacement.
  function restoreFocus(b) {
    if (document.contains(b) || (dlg.open && dlg.contains(document.activeElement))) return;
    var act = b.dataset.act, sel = '[data-act="' + act + '"]';
    if (b.dataset.role) sel += '[data-role="' + b.dataset.role + '"]';
    if (b.dataset.id) sel += '[data-id="' + b.dataset.id + '"]';
    if (b.dataset.g) sel += '[data-g="' + b.dataset.g + '"]';
    if (b.dataset.ps) sel += '[data-ps="' + b.dataset.ps + '"]';
    var next = document.querySelector(sel);
    if (!next && act === "role") next = root.querySelector('.role[aria-pressed="true"]');
    if (!next && act.indexOf("tour") === 0) next = tourEl.querySelector("button:not(.th button)") || tourEl.querySelector("button");
    if (!next) next = root.querySelector("#dv h2, #dv h3");
    if (next) { if (!next.matches("button, a, input, select, textarea")) next.setAttribute("tabindex", "-1"); next.focus({ preventScroll: true }); }
  }

  function onInput(e) {
    var t = e.target;
    if (t.closest("#sf")) { readDraft(e); return; }
    if (t.id === "bq") { S.f.q = t.value; refreshCards(); }
  }

  function onChange(e) {
    var t = e.target;
    if (t.closest("#sf")) { readDraft(e); return; }
    if (t.dataset.chk) { var a = S.hubCheck[t.dataset.id] = S.hubCheck[t.dataset.id] || []; a[Number(t.dataset.chk)] = t.checked; save(); return; }
    if (t.id === "bc") S.f.cat = t.value;
    else if (t.id === "bg") S.f.grade = t.value;
    else if (t.id === "bs") S.f.sort = t.value;
    else if (t.id === "bnp" || t.id === "cnp") { S.np = t.checked; if (t.id === "cnp") { showCart(); render(); return; } }
    else if (t.name === "fulfill") { S.fulfill = t.value; showCart(); save(); return; }
    else return;
    refreshCards();
  }

  function onSubmit(e) {
    if (e.target.id !== "sf") return;
    e.preventDefault(); readDraft();
    if (submitDraft()) render();
  }

  /* ---------- Lifecycle ---------- */
  function init() {
    root = document.getElementById("demo");
    S = load();
    dlg = document.createElement("dialog"); dlg.setAttribute("aria-labelledby", "dlgTitle"); document.body.appendChild(dlg);
    tourEl = document.createElement("div"); tourEl.className = "tour"; tourEl.hidden = true; tourEl.setAttribute("role", "region"); tourEl.setAttribute("aria-label", "Guided demo"); document.body.appendChild(tourEl);
    [root, dlg, tourEl].forEach(function (el) { el.addEventListener("click", onClick); el.addEventListener("change", onChange); });
    root.addEventListener("input", onInput); root.addEventListener("submit", onSubmit);
    dlg.addEventListener("click", function (e) { if (e.target === dlg) closeDialog(); });
    dlg.addEventListener("close", function () {
      if (active) render();
      // Return focus to the control that opened the dialog, or its re-rendered twin.
      var back = opener && document.contains(opener) ? opener : null;
      if (!back && opener && opener.dataset && opener.dataset.act) {
        back = root.querySelector('[data-act="' + opener.dataset.act + '"]' + (opener.dataset.id ? '[data-id="' + opener.dataset.id + '"]' : ""));
      }
      if (back) back.focus();
      opener = null;
    });
    window.addEventListener("resize", function () { if (active && S.tour) placeTour(); });
    document.getElementById("tourBtn").addEventListener("click", function () { startTour(); render(); });
    var resetBtn = document.getElementById("resetBtn"), resetTimer = null;
    resetBtn.addEventListener("click", function () {
      // Two-click confirm, built into the page (browser pop-ups are blocked in some embeds).
      if (!resetTimer) {
        resetBtn.textContent = "Click again to reset";
        resetTimer = setTimeout(function () { resetBtn.textContent = "Reset demo"; resetTimer = null; }, 3000);
        return;
      }
      clearTimeout(resetTimer); resetTimer = null; resetBtn.textContent = "Reset demo";
      var keepTour = !!S.tour; S = fresh(); lastLog = 0; if (keepTour) startTour(); render();
    });
  }

  return {
    data: { CATS: CATS, GR: GR, COMMISSION: COMMISSION, PICKUP: PICKUP, PICKUP_BULK: PICKUP_BULK, NONPROFIT: NONPROFIT, money: money },
    enter: function (param) {
      if (!root) init();
      active = true;
      if (param === "tour") startTour();
      else if (param === "seller" || param === "hub" || param === "buyer") S.role = param;
      if (param && history.replaceState) history.replaceState(null, "", "#demo");
      render();
    },
    leave: function () { active = false; if (tourEl) tourEl.hidden = true; if (dlg) closeDialog(); }
  };
})();
