/* ==========================================================================
   TIMOTHÉE STORE, réglages du site
   Les modèles (noms, prix, couleurs, textes) se changent dans tools/build_timothee.py
   ========================================================================== */
window.TS_CONFIG = {
  // Numéro WhatsApp (indicatif 225 sans le +) et affichage
  whatsappNumber: "2250788670849",
  phoneDisplay: "+225 07 88 67 08 49",

  // Base de données (même projet que l'application de gestion, clé publique uniquement)
  supabaseUrl: "https://wohvofrogfdjyjnegguz.supabase.co",
  supabaseAnonKey: "sb_publishable_ZvpazvE56-hOgGZCERxXOw_uAWdrAwU",

  // Pixel Meta de TIMOTHÉE STORE (ensemble de données « Données TIMOTHEE »)
  metaPixelId: "1558124682080903",
  // Le pixel ne s'active que sur ces adresses (pas sur l'aperçu bohflex.com/timothee/)
  pixelHosts: ["timotheestore.com", "www.timotheestore.com"],

  // Expédition hors Abidjan (FCFA), livraison gratuite à Abidjan
  shippingInterior: 1000
};
