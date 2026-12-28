/* ==========================================================================
   BOHFLEX — Scripts du site (vanilla JS, aucune dépendance)
   ========================================================================== */
(function () {
  "use strict";

  var CFG = window.BOHFLEX_CONFIG || {};
  var STORAGE_KEY = "bohflex_client";
  var PRODUCT_ID = "bohflex-semelles";
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- Utilitaires ---------- */
  function fcfa(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " FCFA";
  }
  function getOffer(id) {
    var list = CFG.offers || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === String(id)) return list[i];
    return list[list.length - 1];
  }
  function oldPrice(offer) { return (CFG.unitPrice || 0) * offer.pairs; }
  function waLink(text) {
    return "https://wa.me/" + (CFG.whatsappNumber || "") + (text ? "?text=" + encodeURIComponent(text) : "");
  }
  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem(key) || "null");
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return null; }
  }
  function track(event, params, opts) {
    if (typeof window.fbq === "function") window.fbq("track", event, params || {}, opts || {});
  }
  // Correspondance avancée Meta : le pixel chiffre (SHA-256) ces données avant l'envoi
  function plain(v) {
    return String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");
  }
  function matchData(c) {
    if (!c || !c.phone) return null;
    var digits = String(c.phone).replace(/\D/g, "");
    var city = String(c.city || "");
    var d = { ph: "225" + digits.slice(-10), external_id: digits.slice(-10), country: "ci" };
    var fn = plain(String(c.name || "").trim().split(/\s+/)[0]);
    if (fn) d.fn = fn;
    var ct = plain(city.indexOf("Abidjan") === 0 ? "Abidjan" : city);
    if (ct) d.ct = ct;
    return d;
  }
  function identify(c) {
    var d = matchData(c);
    if (d && CFG.metaPixelId && typeof window.fbq === "function") window.fbq("init", CFG.metaPixelId, d);
  }

  /* ---------- Pixel Meta (chargé seulement si un ID est configuré) ---------- */
  function initPixel() {
    if (!CFG.metaPixelId) return;
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq("init", CFG.metaPixelId, matchData(store(STORAGE_KEY)) || {});
    window.fbq("track", "PageView");
  }

  /* ---------- Contenu dynamique issu de la config ---------- */
  function applyConfig() {
    $$("[data-wa]").forEach(function (a) {
      a.href = waLink(a.getAttribute("data-wa") || "Bonjour BOHFLEX, j'aimerais avoir des informations sur les semelles.");
      a.target = "_blank";
      a.rel = "noopener";
      a.addEventListener("click", function () { track("Contact"); });
    });
    $$("[data-phone]").forEach(function (el) {
      el.textContent = CFG.phoneDisplay;
      if (el.tagName === "A") el.href = "tel:+" + CFG.whatsappNumber;
    });
    $$("[data-count]").forEach(function (el) { el.textContent = CFG.deliveredCount; });
    $$("[data-price]").forEach(function (el) { el.textContent = fcfa(getOffer(el.getAttribute("data-price")).price); });
    $$("[data-old]").forEach(function (el) { el.textContent = fcfa(oldPrice(getOffer(el.getAttribute("data-old")))); });
    $$("[data-save]").forEach(function (el) {
      var o = getOffer(el.getAttribute("data-save"));
      el.textContent = "Vous économisez " + fcfa(oldPrice(o) - o.price);
    });
    $$("[data-unit]").forEach(function (el) {
      var o = getOffer(el.getAttribute("data-unit"));
      el.textContent = "soit " + fcfa(o.price / o.pairs) + " la paire";
    });
    $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
    if (CFG.showReviewMarkers) document.body.classList.add("show-review");
  }

  /* ---------- Menu mobile ---------- */
  function initMenu() {
    var btn = $(".burger"), menu = $(".mobile-menu");
    if (!btn || !menu) return;
    btn.addEventListener("click", function () {
      var open = menu.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.querySelector("use").setAttribute("href", open ? "#i-x" : "#i-menu");
    });
  }

  /* ---------- Galerie produit ---------- */
  function initGallery() {
    var main = $(".gallery__main");
    if (!main) return;
    $$(".gallery__thumbs button").forEach(function (b) {
      b.addEventListener("click", function () {
        $$(".gallery__thumbs button").forEach(function (x) { x.setAttribute("aria-current", "false"); });
        b.setAttribute("aria-current", "true");
        main.innerHTML = b.innerHTML;
        var im = $("img", main);
        if (im) { im.sizes = "(min-width: 900px) 520px, 100vw"; im.loading = "eager"; }
      });
    });
  }

  /* ---------- Bannière vidéo : économe en données, en pause hors de l'écran ---------- */
  function initHeroVideo() {
    var v = $("video.hero-video__media");
    if (!v) return;
    var btn = $(".hero-video__play");
    var saveData = navigator.connection && navigator.connection.saveData;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function showPlay(show) { if (btn) btn.hidden = !show; }
    if (saveData || reduce) { v.removeAttribute("autoplay"); v.preload = "none"; v.pause(); showPlay(true); }
    if (btn) btn.addEventListener("click", function () { v.play(); showPlay(false); });
    v.addEventListener("play", function () { showPlay(false); });
    var p = v.play && !v.hasAttribute("autoplay") ? null : v.play();
    if (p && p.catch) p.catch(function () { showPlay(true); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (!e.isIntersecting) v.pause(); else if (v.hasAttribute("autoplay")) v.play().catch(function () {}); });
      }, { threshold: 0.2 }).observe(v);
    }
  }

  /* ---------- Vidéo de la page produit : chargée et lancée seulement quand on arrive dessus ---------- */
  function initSectionVideo() {
    var v = $("video.gallery__video");
    if (!v) return;
    function go() { v.preload = "auto"; var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
    if (!("IntersectionObserver" in window)) { go(); return; }
    new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) go(); else v.pause(); });
    }, { rootMargin: "200px 0px", threshold: 0.1 }).observe(v);
  }

  /* ---------- Stock : la gestion indique ce qui est épuisé (jamais les quantités) ---------- */
  function apiBase() { return String(CFG.supabaseUrl || "").trim().replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, ""); }
  function apiHeaders() { return { "Content-Type": "application/json", apikey: CFG.supabaseAnonKey, Authorization: "Bearer " + CFG.supabaseAnonKey }; }
  // Renvoie { "41/42 noir": true, ... } ou null si la gestion ne répond pas (on vend alors comme avant)
  function loadStock() {
    if (!CFG.supabaseUrl || !CFG.supabaseAnonKey || !window.fetch) return Promise.resolve(null);
    return fetch(apiBase() + "/rest/v1/rpc/site_stock", { method: "POST", headers: apiHeaders(), body: JSON.stringify({ p_univers: CFG.univers || "bienetre" }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (list) {
        if (!Array.isArray(list)) return null;
        var out = {};
        list.forEach(function (x) { if (x && x.label) out[String(x.label).toLowerCase()] = true; });
        return out;
      }).catch(function () { return null; });
  }
  function isOut(out, size, color) { return !!out && !!out[(size + " " + color).toLowerCase()]; }
  function sizeOut(out, size) { return (CFG.colors || []).every(function (c) { return isOut(out, size, c); }); }
  function allOut(out) { return !!out && (CFG.sizes || []).length > 0 && (CFG.sizes || []).every(function (s) { return sizeOut(out, s); }); }
  var NOTIFY_MSG = "Bonjour BOHFLEX, prévenez-moi quand les semelles seront de nouveau disponibles";
  // Tout est épuisé : les boutons « Commander » deviennent « Me prévenir sur WhatsApp »
  function initStockButtons() {
    if (document.getElementById("order-form")) return;
    var links = $$('a[href^="commander.html"]');
    if (!links.length) return;
    loadStock().then(function (out) {
      if (!allOut(out)) return;
      links.forEach(function (a) {
        a.dataset.soldout = "1";
        a.href = waLink(NOTIFY_MSG); a.target = "_blank"; a.rel = "noopener";
        if (a.classList.contains("header__cta")) a.textContent = "Me prévenir";
        else if (a.classList.contains("btn")) a.textContent = "Rupture de stock, me prévenir sur WhatsApp";
      });
    });
  }

  /* ---------- Sélecteur d'offre (page produit) ---------- */
  function initProductPicker() {
    var picker = $("#product-picker");
    if (!picker) return;
    track("ViewContent", { content_name: "Semelles Confort BOHFLEX", content_ids: [PRODUCT_ID], content_type: "product", currency: "XOF", value: getOffer(CFG.defaultOffer).price });
    var links = $$("[data-order-link]");
    function update() {
      var checked = $("input[name=offre]:checked", picker);
      var id = checked ? checked.value : CFG.defaultOffer;
      var qs = new URLSearchParams(window.location.search);
      qs.set("offre", id);
      links.forEach(function (a) { if (!a.dataset.soldout) a.href = "commander.html?" + qs.toString(); });
    }
    picker.addEventListener("change", update);
    update();
  }

  /* ---------- Formulaire de commande (une seule page ; l'offre est choisie sur la page produit) ---------- */
  function initOrderForm() {
    var form = $("#order-form");
    if (!form) return;

    var sizesBox = $("#sizes");
    var modal = $("#recap-modal");
    var colors = CFG.colors || [];
    var current = null;
    var params = new URLSearchParams(window.location.search);
    var offer = getOffer(params.get("offre") || CFG.defaultOffer);
    function selectedOffer() { return offer; }
    function setText(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; }
    // Affiche ou masque un bloc sans planter s'il manque (page en cache plus ancienne que le script)
    function show(sel, on) { var el = $(sel); if (el) el.hidden = !on; return !!el; }

    var back = new URLSearchParams(window.location.search); back.delete("offre");
    var change = $("#change-offer");
    if (change) change.href = "produit.html" + (back.toString() ? "?" + back : "") + "#offre";

    // Une ligne par paire : pointure + coloris (pratique pour commander pour la famille)
    function opts(list, first) {
      return (first ? '<option value="">' + first + "</option>" : "") +
        list.map(function (v) { return '<option value="' + v + '">' + v + "</option>"; }).join("");
    }
    function renderSizes() {
      sizesBox.innerHTML = "";
      for (var i = 0; i < offer.pairs; i++) {
        var row = document.createElement("div");
        row.className = "pair";
        row.innerHTML =
          '<span class="pair__n">Paire ' + (i + 1) + "</span>" +
          '<div class="field"><select class="select" name="pointure" required aria-label="Pointure de la paire ' + (i + 1) + '">' +
          opts(CFG.sizes || [], "Pointure") + "</select></div>" +
          '<div class="field"><select class="select" name="coloris" aria-label="Coloris de la paire ' + (i + 1) + '">' +
          opts(colors) + "</select></div>";
        sizesBox.appendChild(row);
      }
      // La paire suivante reprend la même pointure (modifiable), si elle n'est pas épuisée
      $$("select[name=pointure]", sizesBox).forEach(function (sel, idx, all) {
        sel.addEventListener("change", function () {
          all.forEach(function (o, k) {
            if (k > idx && !o.value) {
              var opt = $$("option", o).filter(function (x) { return x.value === sel.value && !x.disabled; })[0];
              if (opt) o.value = sel.value;
            }
          });
          applyStock();
        });
      });
      applyStock();
    }

    // Grise les pointures et coloris épuisés ; choisit un coloris disponible si besoin
    var OUT = null;
    function applyStock() {
      if (!OUT) return;
      $$(".pair", sizesBox).forEach(function (row) {
        var size = $("select[name=pointure]", row), color = $("select[name=coloris]", row);
        $$("option", size).forEach(function (o) {
          if (!o.value) return;
          var off = sizeOut(OUT, o.value);
          o.disabled = off;
          o.textContent = o.value + (off ? " (épuisé)" : "");
        });
        if (size.value && size.options[size.selectedIndex].disabled) size.value = "";
        $$("option", color).forEach(function (o) {
          var off = !!size.value && isOut(OUT, size.value, o.value);
          o.disabled = off;
          o.textContent = o.value + (off ? " (épuisé)" : "");
        });
        var cur = color.options[color.selectedIndex];
        if (cur && cur.disabled) {
          var first = $$("option", color).filter(function (o) { return !o.disabled; })[0];
          if (first) color.value = first.value;
        }
      });
      var soldOut = allOut(OUT), box = $("#stock-out");
      if (box) box.hidden = !soldOut;
      $$("button[type=submit]", form).forEach(function (b) { b.disabled = soldOut; b.hidden = soldOut; });
    }
    function refreshStock() { return loadStock().then(function (out) { OUT = out; applyStock(); }); }
    var notify = $("#stock-out-wa");
    if (notify) notify.href = waLink(NOTIFY_MSG);

    // Commune : liste déroulante ; « Autre ville… » affiche un champ libre
    var commune = form.elements.commune, other = $("#field-other");
    function syncOther() { other.hidden = commune.value !== "autre"; }
    commune.addEventListener("change", syncOther);
    function cityValue() { return commune.value === "autre" ? form.elements.city_other.value.trim() : commune.value; }
    // Livraison gratuite à Abidjan ; expédition payante pour l'intérieur du pays
    function shipFee() { return commune.value && commune.value.indexOf("Abidjan") !== 0 ? (CFG.shippingInterior || 0) : 0; }
    function syncTotal() { setText("submit-total", fcfa(selectedOffer().price + shipFee())); }
    commune.addEventListener("change", syncTotal);

    setText("sum-offer", offer.label);
    setText("sum-price", fcfa(offer.price));
    syncTotal();

    form.addEventListener("change", function (e) {
      var f = e.target.closest(".field");
      if (f) f.classList.remove("has-error");
    });
    form.addEventListener("input", function (e) {
      var f = e.target.closest(".field");
      if (f) f.classList.remove("has-error");
    });

    // Pré-remplissage si le client a déjà commandé sur cet appareil
    var known = store(STORAGE_KEY);
    if (known) {
      ["name", "phone", "address"].forEach(function (k) {
        if (known[k] && form.elements[k]) form.elements[k].value = known[k];
      });
      if (known.city) {
        commune.value = known.city;
        if (commune.value !== known.city) { commune.value = "autre"; form.elements.city_other.value = known.city; }
        syncOther();
      }
      var hello = $("#welcome-back");
      if (hello && known.name) {
        hello.hidden = false;
        $("strong", hello).textContent = known.name.split(" ")[0];
      }
    }

    renderSizes();
    refreshStock();
    track("InitiateCheckout", { content_ids: [PRODUCT_ID], content_type: "product", num_items: offer.pairs, currency: "XOF", value: offer.price });

    function normalizePhone(v) {
      var d = String(v || "").replace(/\D/g, "");
      if (d.length === 13 && d.indexOf("225") === 0) d = d.slice(3);
      if (d.length === 14 && d.indexOf("00225") === 0) d = d.slice(5);
      return d;
    }
    function setError(el, bad) {
      var f = el.closest(".field");
      if (f) f.classList.toggle("has-error", bad);
      return bad;
    }

    function validate() {
      var firstBad = null;
      function check(el, bad) { if (setError(el, bad) && !firstBad) firstBad = el; }
      $$("select[name=pointure]", form).forEach(function (s) { check(s, !s.value); });
      check(form.elements.name, form.elements.name.value.trim().length < 3);
      check(form.elements.phone, normalizePhone(form.elements.phone.value).length !== 10);
      check(commune, !commune.value);
      if (commune.value === "autre") check(form.elements.city_other, form.elements.city_other.value.trim().length < 2);
      check(form.elements.address, form.elements.address.value.trim().length < 4);
      if (firstBad) {
        firstBad.focus();
        firstBad.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      return !firstBad;
    }

    function makeRef() {
      var d = new Date();
      var p = function (n) { return (n < 10 ? "0" : "") + n; };
      return "BHF-" + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + "-" +
        Math.random().toString(36).slice(2, 6).toUpperCase();
    }

    function collect() {
      var offer = selectedOffer();
      var phone = normalizePhone(form.elements.phone.value);
      return {
        ref: makeRef(),
        date: new Date().toISOString(),
        offer: offer.label,
        pairs: offer.pairs,
        price: offer.price,
        sizes: $$("select[name=pointure]", form).map(function (s) { return s.value; }),
        colors: $$("select[name=coloris]", form).map(function (s) { return s.value; }),
        name: form.elements.name.value.trim(),
        phone: phone.replace(/(\d{2})(?=\d)/g, "$1 "),
        city: cityValue(),
        address: form.elements.address.value.trim(),
        shipping: shipFee(),
        notes: shipFee() ? "Expédition intérieur : +" + fcfa(shipFee()) + " (total " + fcfa(offer.price + shipFee()) + ")" : "",
        source: document.referrer || "direct",
        utm: window.location.search.replace(/^\?/, "")
      };
    }

    function pairsText(o) {
      return o.sizes.map(function (sz, k) { return sz + " " + (o.colors[k] || ""); }).join(", ");
    }

    function waMessage(o) {
      var lines = [
        "Bonjour BOHFLEX ! Je souhaite commander :",
        "",
        "🛒 Offre : " + o.offer + " — " + fcfa(o.price),
        "👟 Pointure(s) : " + o.sizes.join(", ")
      ];
      lines.push("🎨 Coloris : " + o.colors.join(", "));
      lines.push(
        "",
        "👤 Nom : " + o.name,
        "📞 Téléphone : +225 " + o.phone,
        "📍 Ville / Quartier : " + o.city,
        "🏠 Adresse / repère : " + o.address
      );
      if (o.notes) lines.push("📝 Remarques : " + o.notes);
      if (o.shipping) lines.push("🚚 Expédition intérieur : " + fcfa(o.shipping));
      lines.push("", "💵 Total à payer à la livraison : " + fcfa(o.price + (o.shipping || 0)), "Réf : " + o.ref);
      return lines.join("\n");
    }

    function openModal(o) {
      var dl = $("#recap-list");
      var rows = [
        ["Produit", "Semelles BOHFLEX, " + o.offer],
        ["Paires", pairsText(o)],
        ["Nom", o.name],
        ["Téléphone", "+225 " + o.phone],
        ["Livraison", o.city + ", " + o.address + (o.shipping ? " (expédition " + fcfa(o.shipping) + ")" : " (gratuite)")]
      ];
      setText("recap-total", fcfa(o.price + (o.shipping || 0)));
      dl.innerHTML = "";
      rows.forEach(function (r) {
        var dt = document.createElement("dt"); dt.textContent = r[0];
        var dd = document.createElement("dd"); dd.textContent = r[1];
        dl.appendChild(dt); dl.appendChild(dd);
      });
      var wa = $("#order-wa"); if (wa) wa.href = waLink(waMessage(o));
      show("#order-error", false);
      show("#order-stockout", false);
      modal.classList.add("is-open");
      document.body.style.overflow = "hidden";
      $("#order-confirm").focus();
    }
    function closeModal() {
      modal.classList.remove("is-open");
      document.body.style.overflow = "";
    }
    $$("[data-close]", modal).forEach(function (b) { b.addEventListener("click", closeModal); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

    // Envoie la commande à l'application de gestion (Supabase). Renvoie une promesse : true si enregistrée.
    function sendToApp(o) {
      if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) return Promise.resolve(false);
      var p = Object.assign({}, o, { sizes: o.sizes.join(", "), color: pairsText(o), univers: CFG.univers || "bienetre" });
      delete p.colors;
      var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(false); }, 20000); });
      var send = fetch(apiBase() + "/rest/v1/rpc/site_order", {
        method: "POST", headers: apiHeaders(), body: JSON.stringify({ p: p })
      }).then(function (r) {
        if (r.ok) return true;
        return r.text().then(function (t) { return /Rupture/i.test(t) ? "rupture" : false; }, function () { return false; });
      }).catch(function () { return false; });
      return Promise.race([send, timeout]);
    }

    // API Conversions : le serveur renvoie le même Achat à Meta (dédupliqué grâce à la référence)
    function sendCapi(o) {
      if (!CFG.metaPixelId) return;
      try {
        fetch("/api/capi", {
          method: "POST", keepalive: true, credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event_id: o.ref, value: o.price, num_items: o.pairs, phone: o.phone, name: o.name, city: o.city, url: location.href })
        }).catch(function () {});
      } catch (e) { /* on ne bloque jamais la commande */ }
    }

    function sendToWebhook(o) {
      if (!CFG.orderWebhookUrl) return;
      var payload = JSON.stringify(Object.assign({}, o, { sizes: o.sizes.join(", "), colors: o.colors.join(", ") }));
      try {
        // text/plain évite le "preflight" CORS (compatible Google Apps Script)
        fetch(CFG.orderWebhookUrl, {
          method: "POST", mode: "no-cors", keepalive: true,
          headers: { "Content-Type": "text/plain;charset=utf-8" }, body: payload
        }).catch(function () {});
      } catch (e) { /* on ne bloque jamais la commande */ }
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate()) return;
      current = collect();
      openModal(current);
    });

    // La commande part directement dans l'application de gestion : la closeuse est alertée et rappelle le client.
    // WhatsApp ne sert plus qu'en secours, si l'envoi échoue.
    var confirmBtn = $("#order-confirm");
    var confirmLabel = confirmBtn.innerHTML;
    confirmBtn.addEventListener("click", function () {
      if (!current || confirmBtn.disabled) return;
      confirmBtn.disabled = true;
      confirmBtn.textContent = "Envoi de votre commande…";
      show("#order-error", false);
      show("#order-stockout", false);
      sendToApp(current).then(function (ok) {
        confirmBtn.disabled = false;
        confirmBtn.innerHTML = confirmLabel;
        if (ok === "rupture") {
          if (!show("#order-stockout", true)) show("#order-error", true);
          refreshStock();
          return;
        }
        if (!ok) { show("#order-error", true); return; }
        sendToWebhook(current);
        store(STORAGE_KEY, { name: current.name, phone: current.phone, city: current.city, address: current.address });
        identify(current);
        track("Purchase", { content_ids: [PRODUCT_ID], content_type: "product", contents: [{ id: PRODUCT_ID, quantity: current.pairs }], currency: "XOF", value: current.price, num_items: current.pairs }, { eventID: current.ref });
        sendCapi(current);
        closeModal();
        show("#order-view", false);
        show("#order-success", true);
        setText("success-ref", current.ref);
        setText("success-phone", "+225 " + current.phone);
        window.scrollTo(0, 0);
      });
    });
  }

  /* ---------- Suivi de commande (v1 : via WhatsApp) ---------- */
  function initTracking() {
    var form = $("#track-form");
    if (!form) return;
    var known = store(STORAGE_KEY);
    if (known && known.phone) form.elements.phone.value = known.phone;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var phone = form.elements.phone.value.trim();
      var ref = form.elements.ref.value.trim();
      var field = form.elements.phone.closest(".field");
      var bad = phone.replace(/\D/g, "").length < 10;
      field.classList.toggle("has-error", bad);
      if (bad) { form.elements.phone.focus(); return; }
      var msg = "Bonjour BOHFLEX, je souhaite connaître le statut de ma commande.\n📞 Téléphone : " + phone +
        (ref ? "\nRéf : " + ref : "");
      window.location.href = waLink(msg);
    });
  }

  /* ---------- PWA : service worker + bannière d'installation ---------- */
  function initPWA() {
    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () {});
      });
    }
    var deferred = null;
    var banner = $("#install-banner");
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferred = e;
      if (banner && !store("bohflex_install_dismissed")) banner.classList.add("is-visible");
    });
    $$("[data-install]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!deferred) {
          alert("Pour installer l'application : ouvrez le menu de votre navigateur (⋮) puis « Ajouter à l'écran d'accueil ».");
          return;
        }
        deferred.prompt();
        deferred = null;
        if (banner) banner.classList.remove("is-visible");
      });
    });
    var close = banner && $(".close", banner);
    if (close) close.addEventListener("click", function () {
      banner.classList.remove("is-visible");
      store("bohflex_install_dismissed", true);
    });
  }

  initPixel();
  applyConfig();
  initMenu();
  initGallery();
  initHeroVideo();
  initSectionVideo();
  initProductPicker();
  initStockButtons();
  initOrderForm();
  initTracking();
  initPWA();
})();
