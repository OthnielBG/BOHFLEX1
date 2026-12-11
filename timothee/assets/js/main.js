/* TIMOTHÉE STORE : menu, carrousels, panier, commande */
(function () {
  "use strict";
  var CFG = window.TS_CONFIG || {};
  var CAT = window.TS_CATALOGUE || [];
  var CART_KEY = "ts_cart", CLIENT_KEY = "ts_client";

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function fcfa(n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " FCFA"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function store(k, v) {
    try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; }
  }
  function product(slug) { return CAT.find(function (p) { return p.slug === slug; }); }
  function waLink(text) { return "https://wa.me/" + (CFG.whatsappNumber || "") + (text ? "?text=" + encodeURIComponent(text) : ""); }
  var toastT;
  function toast(msg) {
    var t = $(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("is-on"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("is-on"); }, 2200);
  }

  /* ---------- Pixel Meta (seulement si un identifiant est configuré) ---------- */
  function track(ev, params, opts) { if (typeof window.fbq === "function") window.fbq("track", ev, params || {}, opts || {}); }
  // Correspondance avancée : le pixel chiffre ces données (SHA-256) avant l'envoi à Meta
  function plain(v) { return String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, ""); }
  function matchData(c) {
    if (!c || !c.phone) return {};
    var d = String(c.phone).replace(/\D/g, "").slice(-10), city = String(c.city || "");
    var m = { ph: "225" + d, external_id: d, country: "ci" }, fn = plain(String(c.name || "").trim().split(/\s+/)[0]);
    var ct = plain(city.indexOf("Abidjan") === 0 ? "Abidjan" : city);
    if (fn) m.fn = fn; if (ct) m.ct = ct;
    return m;
  }
  if (CFG.metaPixelId && (!CFG.pixelHosts || CFG.pixelHosts.indexOf(location.hostname) >= 0)) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", CFG.metaPixelId, matchData(store(CLIENT_KEY))); track("PageView");
  }

  /* ---------- En-tête et menu ---------- */
  var nav = $(".nav");
  function onScroll() { if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  var menu = $(".menu");
  $$("[data-menu]").forEach(function (b) {
    b.addEventListener("click", function () {
      var open = !menu.classList.contains("is-open");
      menu.classList.toggle("is-open", open); document.body.style.overflow = open ? "hidden" : "";
      $$("[data-menu]").forEach(function (x) { x.setAttribute("aria-expanded", open); });
    });
  });
  $$(".menu a").forEach(function (a) { a.addEventListener("click", function () { menu.classList.remove("is-open"); document.body.style.overflow = ""; }); });

  /* ---------- Apparitions au défilement ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    $$(".rv").forEach(function (el) { io.observe(el); });
  } else $$(".rv").forEach(function (el) { el.classList.add("is-in"); });

  /* ---------- Carrousels (accueil et galerie produit) ---------- */
  function carousel(track, dots, count, prev, next) {
    var items = Array.prototype.slice.call(track.children);
    function current() {
      var x = track.scrollLeft, best = 0, d = Infinity;
      items.forEach(function (it, i) { var dd = Math.abs(it.offsetLeft - track.offsetLeft - x - parseFloat(getComputedStyle(track).paddingLeft || 0)); if (dd < d) { d = dd; best = i; } });
      return best;
    }
    function paint() {
      var i = current();
      if (dots) $$("i", dots).forEach(function (el, k) { el.classList.toggle("is-on", k === i); });
      if (count) count.textContent = String(i + 1).padStart(2, "0") + " / " + String(items.length).padStart(2, "0");
    }
    function go(step) { var i = Math.min(Math.max(current() + step, 0), items.length - 1); track.scrollTo({ left: items[i].offsetLeft - track.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft || 0), behavior: "smooth" }); }
    var raf; track.addEventListener("scroll", function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }, { passive: true });
    if (prev) prev.addEventListener("click", function () { go(-1); });
    if (next) next.addEventListener("click", function () { go(1); });
    paint();
  }
  $$(".reel").forEach(function (r) { carousel($(".reel__track", r), $(".reel__dots", r), $(".reel__count", r), $("[data-prev]", r), $("[data-next]", r)); });
  /* Galerie produit : grande image + vignettes (clic ou glissé, les deux restent synchronisés) */
  $$(".gal").forEach(function (g) {
    var track = $(".gal__track", g), thumbs = $$(".thumb", g), raf;
    if (!thumbs.length) return;
    function idx() { return Math.round(track.scrollLeft / track.clientWidth); }
    function paint() { var i = idx(); thumbs.forEach(function (t, k) { t.classList.toggle("is-on", k === i); }); }
    track.addEventListener("scroll", function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }, { passive: true });
    thumbs.forEach(function (t, k) { t.addEventListener("click", function () { track.scrollTo({ left: k * track.clientWidth, behavior: "smooth" }); }); });
  });

  /* Vidéo : lancée seulement quand elle est visible */
  $$("video[data-src]").forEach(function (v) {
    if (!("IntersectionObserver" in window)) return;
    var vo = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { if (!v.src) { v.src = v.getAttribute("data-src"); } v.play().catch(function () {}); }
        else v.pause();
      });
    }, { threshold: .25 });
    vo.observe(v);
  });

  /* ---------- Panier ---------- */
  function getCart() { return (store(CART_KEY) || []).filter(function (l) { return product(l.slug); }); }
  function setCart(c) { store(CART_KEY, c); paintCart(); }
  function cartCount(c) { return c.reduce(function (s, l) { return s + l.qty; }, 0); }
  /* Prix d'une ligne : un accessoire passe au prix « avec sacoche » si le panier contient une sacoche.
     La même règle est appliquée par l'application (shop_order), qui garde le dernier mot. */
  function hasBag(c) { return c.some(function (l) { var p = product(l.slug); return p && p.kind === "sacoche"; }); }
  function unit(l, c) { var p = product(l.slug); return p.bundle && hasBag(c || getCart()) ? p.bundle : p.price; }
  function cartTotal(c) { return c.reduce(function (s, l) { return s + unit(l, c) * l.qty; }, 0); }
  function addToCart(slug, color, qty) {
    var c = getCart(), same = c.find(function (l) { return l.slug === slug && l.color === color; });
    if (same) same.qty = Math.min(same.qty + qty, 5); else c.push({ slug: slug, color: color, qty: qty });
    setCart(c);
  }
  function lineHtml(l, i, compact) {
    var p = product(l.slug);
    if (compact) return '<div class="line"><img src="' + p.img + '" alt=""><div><b>' + esc(p.name) + "</b><small>" + esc(l.color) + (l.qty > 1 ? ", " + l.qty + " pièces" : "") + "</small></div><span>" + fcfa(unit(l) * l.qty) + "</span></div>";
    return '<div class="line" data-i="' + i + '"><img src="' + p.img + '" alt=""><div><b>' + esc(p.name) + "</b><small>" + esc(l.color) + "</small>" +
      '<div class="line__row"><div class="qty"><button type="button" data-q="-1" aria-label="Retirer une pièce">−</button><output>' + l.qty + '</output><button type="button" data-q="1" aria-label="Ajouter une pièce">+</button></div><span>' + fcfa(unit(l) * l.qty) + "</span></div>" +
      '<button type="button" class="line__rm" data-rm>Retirer</button></div></div>';
  }
  var cartEl = $(".cart"), veil = $(".veil");
  function openCart(open) {
    if (!cartEl) return;
    cartEl.classList.toggle("is-on", open); veil.classList.toggle("is-on", open);
    cartEl.setAttribute("aria-hidden", !open); document.body.style.overflow = open ? "hidden" : "";
    if (open) setTimeout(function () { var b = $(".cart [data-close]"); if (b) b.focus(); }, 50);
  }
  function paintCart() {
    var c = getCart(), n = cartCount(c);
    $$(".count").forEach(function (el) { el.textContent = n; el.classList.toggle("is-on", n > 0); });
    if (!cartEl) return;
    var body = $(".cart__body", cartEl), foot = $(".cart__foot", cartEl);
    if (!c.length) { body.innerHTML = '<div class="cart__empty"><p>Votre panier est vide</p><a class="link" href="./#selection" data-close>Voir la sélection</a></div>'; foot.hidden = true; return; }
    foot.hidden = false;
    body.innerHTML = c.map(function (l, i) { return lineHtml(l, i); }).join("");
    $(".cart__total", cartEl).textContent = fcfa(cartTotal(c));
    $$(".line", body).forEach(function (row) {
      var i = +row.getAttribute("data-i");
      $$("[data-q]", row).forEach(function (b) { b.addEventListener("click", function () { var cc = getCart(); cc[i].qty = Math.min(Math.max(cc[i].qty + +b.getAttribute("data-q"), 1), 5); setCart(cc); }); });
      $("[data-rm]", row).addEventListener("click", function () { var cc = getCart(); cc.splice(i, 1); setCart(cc); });
    });
  }
  $$("[data-cart]").forEach(function (b) { b.addEventListener("click", function () { openCart(true); }); });
  document.addEventListener("click", function (e) { if (e.target.closest && (e.target.closest(".cart [data-close]") || e.target === veil)) openCart(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { openCart(false); if (menu) { menu.classList.remove("is-open"); document.body.style.overflow = ""; } } });
  paintCart();

  /* ---------- Fiche produit ---------- */
  var pdp = $("[data-product]");
  if (pdp) {
    var slug = pdp.getAttribute("data-product"), p = product(slug), qty = 1;
    var color = (p.colors[0] || {}).label || "Unique";
    $$(".swatch", pdp).forEach(function (s) {
      s.addEventListener("click", function () {
        color = s.getAttribute("data-color");
        $$(".swatch", pdp).forEach(function (x) { x.classList.toggle("is-on", x === s); x.setAttribute("aria-pressed", x === s); });
        var lab = $("[data-color-label]", pdp); if (lab) lab.textContent = color;
      });
    });
    var out = $(".pdp .qty output");
    $$(".pdp .qty button").forEach(function (b) { b.addEventListener("click", function () { qty = Math.min(Math.max(qty + +b.getAttribute("data-step"), 1), 5); out.textContent = qty; }); });
    var addon = $("[data-addon]", pdp);
    function withAddon() {
      if (!addon || !addon.checked) return;
      var a = product(addon.getAttribute("data-addon"));
      if (a && !getCart().some(function (l) { return l.slug === a.slug; })) addToCart(a.slug, (a.colors[0] || {}).label || "Unique", 1);
    }
    $$("[data-add]").forEach(function (b) { b.addEventListener("click", function () { addToCart(slug, color, qty); withAddon(); track("AddToCart", { content_ids: [slug], content_type: "product", currency: "XOF", value: p.price * qty }); openCart(true); }); });
    $$("[data-buy]").forEach(function (b) { b.addEventListener("click", function () { addToCart(slug, color, qty); withAddon(); location.href = "commander"; }); });
    track("ViewContent", { content_ids: [slug], content_type: "product", content_name: p.name, currency: "XOF", value: p.price });
    var buybar = $(".buybar"), mainBuy = $(".pdp__buy");
    if (buybar && mainBuy && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { buybar.classList.toggle("is-on", !es[0].isIntersecting && es[0].boundingClientRect.top < 0); }).observe(mainBuy);
    }
  }

  /* ---------- Commande ---------- */
  var back = $("[data-back]");
  if (back) back.addEventListener("click", function (e) {
    var r = document.referrer;
    if (r && r.indexOf(location.origin) === 0 && history.length > 1) { e.preventDefault(); history.back(); }
  });
  var co = $("#checkout");
  if (co) {
    var form = $("#order-form"), city = form.elements.city;
    var known = store(CLIENT_KEY);
    if (known) ["name", "phone", "address"].forEach(function (k) { if (known[k]) form.elements[k].value = known[k]; });
    if (known && known.city) { city.value = known.city; if (city.value !== known.city) { city.value = "autre"; form.elements.city_other.value = known.city; } }
    function ship() { return city.value && city.value !== "autre" && city.value.indexOf("Abidjan") === 0 ? 0 : (city.value ? CFG.shippingInterior || 0 : 0); }
    function cityValue() { return city.value === "autre" ? form.elements.city_other.value.trim() : city.value; }
    function paintSummary() {
      var c = getCart();
      if (!c.length) { co.hidden = true; $("#empty").hidden = false; return; }
      $("#sum-lines").innerHTML = c.map(function (l, i) { return lineHtml(l, i, true); }).join("");
      var ab = $("#addon-co");
      if (ab) ab.hidden = !hasBag(c) || c.some(function (l) { return l.slug === ab.getAttribute("data-slug"); });
      $("#sum-sub").textContent = fcfa(cartTotal(c));
      $("#sum-ship").textContent = ship() ? fcfa(ship()) : (city.value ? "Offerte" : "Selon la ville");
      $("#sum-total").textContent = fcfa(cartTotal(c) + ship());
      $("#submit-total").textContent = fcfa(cartTotal(c) + ship());
    }
    function toggleOther() { $("#field-other").hidden = city.value !== "autre"; paintSummary(); }
    city.addEventListener("change", toggleOther); toggleOther();
    var abtn = $("#addon-co");
    if (abtn) abtn.addEventListener("click", function () {
      var a = product(abtn.getAttribute("data-slug"));
      addToCart(a.slug, (a.colors[0] || {}).label || "Unique", 1);
      track("AddToCart", { content_ids: [a.slug], content_type: "product", currency: "XOF", value: a.bundle || a.price });
      paintSummary();
    });
    track("InitiateCheckout", { currency: "XOF", value: cartTotal(getCart()), num_items: cartCount(getCart()) });

    function digits(v) { var d = String(v || "").replace(/\D/g, ""); if (d.length === 13 && d.indexOf("225") === 0) d = d.slice(3); return d; }
    function bad(name, isBad) { var f = form.elements[name].closest(".field"); f.classList.toggle("is-bad", isBad); return isBad; }
    function makeRef() { var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; }; return "TMS-" + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + "-" + Math.random().toString(36).slice(2, 6).toUpperCase(); }
    function waText(o) {
      return ["Bonjour TIMOTHÉE STORE, je souhaite commander :", ""].concat(o.cart.map(function (l) { var p = product(l.slug); return "- " + l.qty + " x " + p.name + ", " + l.color + " (" + fcfa(unit(l, o.cart) * l.qty) + ")"; }))
        .concat(["", "Total : " + fcfa(o.total) + (o.ship ? " (dont expédition " + fcfa(o.ship) + ")" : ""), "Nom : " + o.name, "Téléphone : +225 " + o.phone, "Ville : " + o.city, "Adresse : " + o.address, "Réf : " + o.ref]).join("\n");
    }
    function send(o) {
      if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) return Promise.resolve(false);
      var payload = { ref: o.ref, name: o.name, phone: o.phone, city: o.city, address: o.address, source: document.referrer || "direct", utm: location.search.replace(/^\?/, ""),
        notes: [o.note, o.ship ? "Expédition intérieur : +" + fcfa(o.ship) + " (total " + fcfa(o.total) + ")" : ""].filter(Boolean).join("\n"),
        items: o.cart.map(function (l) { var p = product(l.slug); return { model: p.model, color: l.color, qty: l.qty, price: unit(l, o.cart) }; }) };
      var timeout = new Promise(function (r) { setTimeout(function () { r(false); }, 20000); });
      var req = fetch(CFG.supabaseUrl.replace(/\/+$/, "") + "/rest/v1/rpc/shop_order", {
        method: "POST", headers: { "Content-Type": "application/json", apikey: CFG.supabaseAnonKey, Authorization: "Bearer " + CFG.supabaseAnonKey },
        body: JSON.stringify({ p: payload })
      }).then(function (r) { return r.ok; }).catch(function () { return false; });
      return Promise.race([req, timeout]);
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ph = digits(form.elements.phone.value);
      var errs = [bad("name", form.elements.name.value.trim().length < 2), bad("phone", ph.length !== 10), bad("city", !city.value || (city.value === "autre" && !form.elements.city_other.value.trim())), bad("address", form.elements.address.value.trim().length < 3)];
      if (errs.some(Boolean)) { var first = $(".field.is-bad input, .field.is-bad select", form); if (first) first.focus(); return; }
      var c = getCart();
      var o = { ref: makeRef(), cart: c, name: form.elements.name.value.trim(), phone: ph, city: cityValue(), address: form.elements.address.value.trim(), note: form.elements.note.value.trim(), ship: ship() };
      o.total = cartTotal(c) + o.ship;
      var btn = $("#submit"), label = btn.innerHTML;
      btn.disabled = true; btn.textContent = "Envoi de votre commande…"; $("#order-error").hidden = true;
      send(o).then(function (ok) {
        btn.disabled = false; btn.innerHTML = label;
        if (!ok) { $("#order-error").hidden = false; $("#wa-fallback").href = waLink(waText(o)); return; }
        store(CLIENT_KEY, { name: o.name, phone: o.phone, city: o.city, address: o.address });
        if (CFG.metaPixelId && typeof window.fbq === "function") window.fbq("init", CFG.metaPixelId, matchData(o));
        track("Purchase", { currency: "XOF", value: o.total, num_items: cartCount(c), content_ids: c.map(function (l) { return l.slug; }), content_type: "product",
          contents: c.map(function (l) { return { id: l.slug, quantity: l.qty }; }) }, { eventID: o.ref });
        setCart([]);
        co.hidden = true; var done = $("#done"); done.hidden = false;
        $("#done-ref").textContent = o.ref; $("#done-phone").textContent = "+225 " + o.phone.replace(/(\d{2})(?=\d)/g, "$1 ");
        $("#done-wa").href = waLink("Bonjour, je viens de passer la commande " + o.ref + " sur le site.");
        window.scrollTo(0, 0);
      });
    });
    paintSummary();
  }

  /* Liens WhatsApp génériques */
  $$("[data-wa]").forEach(function (a) { a.href = waLink(a.getAttribute("data-wa")); a.addEventListener("click", function () { track("Contact"); }); });
})();
