/* ReSource site: hash router, navigation, interactive explainers, and contact form */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ---------- Router ---------- */
  var pages = Array.prototype.slice.call(document.querySelectorAll(".page"));
  var navLinks = document.querySelectorAll("nav.main a, footer nav a");
  var nav = $("nav"), menu = $("menu");
  // Old one-page anchors keep working.
  var aliases = { "": "home", top: "home", problem: "about", prototype: "demo", services: "features", pricing: "features" };
  var first = true;

  function closeMenu() { nav.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); }

  function route() {
    var parts = location.hash.replace(/^#\/?/, "").split("/");
    var name = parts[0];
    if (name === "main") return;
    name = aliases[name] || name;
    var page = pages.filter(function (p) { return p.dataset.page === name; })[0];
    if (!page) { name = "home"; page = pages[0]; }

    pages.forEach(function (p) { p.hidden = p !== page; });
    navLinks.forEach(function (a) {
      var target = a.getAttribute("href").slice(1).split("/")[0];
      if (target === name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.title = page.dataset.title || document.title;
    closeMenu();

    if (window.ReSourceDemo) {
      if (name === "demo") window.ReSourceDemo.enter(parts[1]); else window.ReSourceDemo.leave();
    }

    window.scrollTo(0, 0);
    // Move focus to the new page's heading so screen readers announce the change.
    if (!first) { var h = page.querySelector("h1"); if (h) h.focus({ preventScroll: true }); }
    first = false;
  }

  menu.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("open")) { closeMenu(); menu.focus(); }
  });
  $("skip").addEventListener("click", function (e) { e.preventDefault(); $("main").focus(); });

  /* ---------- How it works: listing timeline ---------- */
  var PIPE = [
    { role: "Seller", cls: "", t: "Listed", d: "The contractor snaps photos. The app suggests a category and price, and shows the payout before they post.", demo: "seller" },
    { role: "Hub", cls: "h", t: "Collected", d: "We pick it up in the booked window, or the seller drops it off for free.", demo: "hub" },
    { role: "Hub", cls: "h", t: "Graded", d: "Staff inspect it and assign A, B, or C. If the grade differs from the seller’s estimate, the price adjusts.", demo: "hub" },
    { role: "Buyer", cls: "b", t: "Sold", d: "A buyer compares grade and savings, then orders it for pickup or delivery.", demo: "buyer" },
    { role: "Hub", cls: "h", t: "Handed over", d: "The buyer collects the order. We hold payment until now to protect both sides.", demo: "hub" },
    { role: "Seller", cls: "", t: "Paid", d: "The seller receives the sale price minus the 15% commission and any pickup fee.", demo: "seller" }
  ];
  var pipeSel = 0;
  function renderPipe() {
    $("pipe").innerHTML = PIPE.map(function (s, i) {
      return '<button type="button" class="' + s.cls + '" data-i="' + i + '" aria-pressed="' + (i === pipeSel) + '"><i>' + (i + 1) + ". " + s.role + "</i><b>" + s.t + "</b></button>";
    }).join("");
    var s = PIPE[pipeSel];
    $("pipeDetail").innerHTML = "<p><b>" + (pipeSel + 1) + ". " + s.t + "</b> <span class=\"muted\">(" + s.role + ")</span></p><p>" + s.d +
      '</p><p><a href="#demo/' + s.demo + '">Try this as the ' + s.role.toLowerCase() + '<span aria-hidden="true"> →</span></a></p>';
  }
  $("pipe").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    pipeSel = Number(b.dataset.i); renderPipe();
    $("pipe").querySelector('[data-i="' + pipeSel + '"]').focus();
  });
  $("pipe").addEventListener("keydown", function (e) {
    var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
    e.preventDefault(); pipeSel = (pipeSel + d + PIPE.length) % PIPE.length; renderPipe();
    $("pipe").querySelector('[data-i="' + pipeSel + '"]').focus();
  });
  renderPipe();

  /* ---------- How it works: grading check ---------- */
  var QUIZ = [
    { q: "Six boxes of tile, still sealed from the store.", a: "A", why: "Sealed, original packaging is Grade A." },
    { q: "Three vanities, removed carefully, with a few light scuffs.", a: "B", why: "Intact with light wear is Grade B." },
    { q: "Oak flooring offcuts with nail holes and split ends.", a: "C", why: "Usable with work is Grade C, priced to match." }
  ];
  $("quiz").innerHTML = QUIZ.map(function (x, i) {
    return '<fieldset class="qz"><legend>' + x.q + '</legend><div class="gpick">' + ["A", "B", "C"].map(function (g) {
      return '<label><input type="radio" name="qz' + i + '" value="' + g + '"><span>' + g + "</span></label>";
    }).join("") + '</div><p class="qfb" id="qfb' + i + '" aria-live="polite"></p></fieldset>';
  }).join("");
  $("quiz").addEventListener("change", function (e) {
    var i = Number(e.target.name.slice(2)), x = QUIZ[i], ok = e.target.value === x.a, fb = $("qfb" + i);
    fb.className = "qfb " + (ok ? "yes" : "no");
    fb.textContent = (ok ? "Correct. " : "Not quite. ") + x.why;
  });

  /* ---------- Pricing: who-gets-what calculator ---------- */
  var D = window.ReSourceDemo && window.ReSourceDemo.data;
  if (D) {
    var cc = $("cc");
    cc.innerHTML = Object.keys(D.CATS).map(function (k) { return '<option value="' + k + '">' + esc(D.CATS[k].label) + "</option>"; }).join("");
    cc.value = "drywall";
    $("cg").innerHTML = ["A", "B", "C"].map(function (g) {
      return '<label><input type="radio" name="cgr" value="' + g + '"' + (g === "A" ? " checked" : "") + ">" + g + "<small>" + { A: "New", B: "Like new", C: "Salvage" }[g] + "</small></label>";
    }).join("");
    var money = D.money;
    var calc = function () {
      var cat = D.CATS[cc.value], qty = Math.max(1, Math.min(9999, Math.round(Number($("cq").value) || 1)));
      var g = document.querySelector('input[name="cgr"]:checked').value;
      var pickup = document.querySelector('input[name="ch"]:checked').value === "pickup";
      var bulk = $("cb").checked, np = $("cn").checked;
      var retail = cat.retail * qty, price = Math.max(1, Math.round(retail * D.GR[g].f));
      var comm = Math.round(price * D.COMMISSION * 100) / 100, fee = pickup ? (bulk ? D.PICKUP_BULK : D.PICKUP) : 0;
      var net = Math.round((price - comm - fee) * 100) / 100;
      var pays = np ? Math.round(price * (1 - D.NONPROFIT) * 100) / 100 : price;
      var pct = Math.round((1 - pays / retail) * 100);
      $("cu").textContent = "(" + cat.unit + ")";
      document.querySelector('input[name="ch"][value="pickup"]').nextElementSibling.textContent = bulk ? "$89 bulk" : "$49";
      $("calcOut").innerHTML =
        '<p class="calc-sale">Sale price at Grade ' + g + ": <b>" + money(price) + "</b> <span class=\"muted\">(retail " + money(retail) + ")</span></p>" +
        '<div class="who3">' +
        '<div class="s"><span>Seller gets</span><strong>' + money(net) + "</strong><small>After " + money(comm) + " commission" + (fee ? " and " + money(fee) + " pickup" : "") + "</small></div>" +
        '<div class="b"><span>Buyer pays</span><strong>' + money(pays) + "</strong><small>" + pct + "% below retail" + (np ? ", with nonprofit discount" : "") + "</small></div>" +
        '<div class="h"><span>ReSource earns</span><strong>' + money(comm + fee) + "</strong><small>Commission" + (fee ? " plus pickup fee" : "") + "</small></div></div>" +
        (net <= 0 ? '<p class="warn">Pickup costs more than this sale earns. Drop it off or add more to the lot.</p>' : "") +
        '<p class="calc-lbs">Keeps <b>' + Math.round(cat.lbs * qty).toLocaleString("en-US") + " lbs</b> out of the landfill.</p>";
    };
    $("calc").addEventListener("input", calc);
    $("calc").addEventListener("change", calc);
    $("calc").addEventListener("submit", function (e) { e.preventDefault(); });
    calc();
  }

  /* ---------- Contact form ---------- */
  $("cf").addEventListener("submit", function (e) {
    e.preventDefault();
    var fields = [["cname", "Please enter your name."], ["cmsg", "Please add a short message."]], bad = null;
    fields.forEach(function (f) {
      var el = $(f[0]), err = $(f[0] + "-err"), empty = !el.value.trim();
      el.setAttribute("aria-invalid", String(empty)); err.textContent = empty ? f[1] : "";
      if (empty && !bad) bad = el;
    });
    if (bad) { bad.focus(); return; }
    var intent = document.querySelector('input[name="ci"]:checked').value;
    var body = "I want to " + intent + ".\n\n" + $("cmsg").value.trim() + "\n\n" + $("cname").value.trim();
    $("cf-status").textContent = "Opening your email app. If nothing happens, email resource@example.com.";
    location.href = "mailto:resource@example.com?subject=" + encodeURIComponent("Boulder pilot") + "&body=" + encodeURIComponent(body);
  });

  window.addEventListener("hashchange", route);
  route();
})();
