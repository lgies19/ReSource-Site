/* ReSource site: hash router, nav and contact form */
(function () {
  var pages = Array.prototype.slice.call(document.querySelectorAll(".page"));
  var navLinks = document.querySelectorAll("nav.main a, footer nav a");
  var nav = document.getElementById("nav");
  var menu = document.getElementById("menu");
  // Old one-page anchors keep working.
  var aliases = { "": "home", top: "home", problem: "about", prototype: "demo", services: "features" };
  var first = true;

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
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");

    if (name === "demo" && window.ReSourceDemo) window.ReSourceDemo.enter(parts[1]);
    else if (window.ReSourceDemo) window.ReSourceDemo.leave();

    window.scrollTo(0, 0);
    if (!first) {
      var h = page.querySelector("h1");
      if (h) h.focus({ preventScroll: true });
    }
    first = false;
  }

  window.addEventListener("hashchange", route);
  route();

  menu.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
  });

  document.getElementById("skip").addEventListener("click", function (e) {
    e.preventDefault();
    document.getElementById("main").focus();
  });

  document.getElementById("cf").addEventListener("submit", function (e) {
    e.preventDefault();
    var intent = document.querySelector('input[name="ci"]:checked').value;
    var body = "I want to " + intent + ".\n\n" + document.getElementById("cm").value + "\n\n" + document.getElementById("cn").value;
    location.href = "mailto:resource@example.com?subject=" + encodeURIComponent("Boulder pilot") + "&body=" + encodeURIComponent(body);
  });
})();
