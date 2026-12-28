// BOHFLEX : API Conversions Meta (CAPI).
// Le site envoie chaque commande validée à /api/capi. Ce Worker la transmet à Meta
// depuis le serveur, avec l'IP et le navigateur du client et les cookies du pixel.
// Meta déduplique avec l'Achat du pixel grâce au même identifiant (la référence de commande).
//
// Réglages Cloudflare (Workers > bohflex > Paramètres > Variables et secrets) :
//   META_CAPI_TOKEN  (type Secret)  : jeton d'accès généré dans le Gestionnaire d'événements
//   META_TEST_CODE   (facultatif)   : code « Tester les événements », à retirer après le test
// Sans jeton, le Worker ne fait rien : le site fonctionne comme avant.

const ALLOWED_HOSTS = ["bohflex.com", "www.bohflex.com", "bohflex.gedeonbolou45.workers.dev"];
const REF_RE = /^BHF-\d{6}-[A-Z0-9]{4}$/;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/capi") return capi(request, env, ctx);
    return env.ASSETS.fetch(request);
  }
};

async function capi(request, env, ctx) {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const origin = request.headers.get("Origin") || request.headers.get("Referer") || "";
  let host = "";
  try { host = new URL(origin).hostname; } catch (e) { /* vide */ }
  if (!ALLOWED_HOSTS.includes(host)) return new Response(null, { status: 403 });

  let b;
  try { b = await request.json(); } catch (e) { return new Response(null, { status: 400 }); }
  const digits = String(b.phone || "").replace(/\D/g, "").slice(-10);
  const value = Number(b.value);
  const items = Number(b.num_items);
  if (!REF_RE.test(String(b.event_id || "")) || digits.length !== 10 ||
      !(value >= 1000 && value <= 200000) || !(items >= 1 && items <= 20)) {
    return new Response(null, { status: 400 });
  }
  if (!env.META_CAPI_TOKEN || !env.META_PIXEL_ID) return new Response(null, { status: 204 });

  const cookies = parseCookies(request.headers.get("Cookie") || "");
  const fbp = cookies._fbp || b.fbp;
  const fbc = cookies._fbc || b.fbc;
  const fn = plain(String(b.name || "").trim().split(/\s+/)[0]);
  const city = String(b.city || "");
  const ct = plain(city.indexOf("Abidjan") === 0 ? "Abidjan" : city);

  const user = {
    ph: [await sha256("225" + digits)],
    external_id: [await sha256(digits)],
    country: [await sha256("ci")],
    client_ip_address: request.headers.get("CF-Connecting-IP") || undefined,
    client_user_agent: request.headers.get("User-Agent") || undefined
  };
  if (fn) user.fn = [await sha256(fn)];
  if (ct) user.ct = [await sha256(ct)];
  if (fbp) user.fbp = fbp;
  if (fbc) user.fbc = fbc;

  const event = {
    event_name: "Purchase",
    event_time: Math.floor(Date.now() / 1000),
    event_id: b.event_id,
    action_source: "website",
    event_source_url: String(b.url || "https://bohflex.com/commander.html").slice(0, 500),
    user_data: user,
    custom_data: {
      currency: "XOF",
      value: value,
      num_items: items,
      content_type: "product",
      content_ids: ["bohflex-semelles"],
      contents: [{ id: "bohflex-semelles", quantity: items }]
    }
  };
  const payload = { data: [event] };
  if (env.META_TEST_CODE) payload.test_event_code = env.META_TEST_CODE;

  const version = env.META_API_VERSION || "v23.0";
  const debug = env.META_TEST_CODE && request.headers.get("X-Capi-Debug") === "1";
  const send = debug ? null : fetch(`https://graph.facebook.com/${version}/${env.META_PIXEL_ID}/events?access_token=${encodeURIComponent(env.META_CAPI_TOKEN)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  }).then(async (r) => {
    if (!r.ok) console.log("CAPI erreur", r.status, (await r.text()).slice(0, 300));
  }).catch((e) => console.log("CAPI réseau", String(e)));
  // Diagnostic : seulement pendant un test (META_TEST_CODE présent), renvoie la réponse de Meta
  if (env.META_TEST_CODE && request.headers.get("X-Capi-Debug") === "1") {
    const r = await fetch(`https://graph.facebook.com/${version}/${env.META_PIXEL_ID}/events?access_token=${encodeURIComponent(env.META_CAPI_TOKEN)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
    });
    return new Response(JSON.stringify({ status: r.status, meta: (await r.text()).slice(0, 600), test: env.META_TEST_CODE }), { headers: { "Content-Type": "application/json" } });
  }
  ctx.waitUntil(send);
  return new Response(null, { status: 202 });
}

function parseCookies(h) {
  const out = {};
  h.split(";").forEach((p) => {
    const i = p.indexOf("=");
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

function plain(v) {
  return String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");
}

async function sha256(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
