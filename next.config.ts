import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  // Déploiement VPS/Plesk : build autonome (.next/standalone + server.js).
  // ⚠️ Après le build, copier public/ et .next/static dans le dossier standalone.
  output: "standalone",
  // Fichiers lus avec fs à l'exécution : le traçage de Next ne les voit pas
  // tout seul. Sans eux, la fiche retombe sur la classification TMDB.
  outputFileTracingIncludes: {
    "/film/*": [
      "./data/publiques/visas-cnc.json.br",
      "./data/publiques/tournages-paris.json.br",
      "./data/publiques/entrees-cnc.json.br",
      "./data/publiques/sorties-cnc.json.br",
      "./data/publiques/agrees-cnc.json.br",
      "./data/publiques/tournages-france.json.br",
    ],
    "/serie/*": ["./data/publiques/tournages-paris.json.br", "./data/publiques/tournages-france.json.br"],
    "/lieux-de-tournage": ["./data/publiques/tournages-france.json.br"],
  },
  // Pilote MariaDB (lib/db.ts) chargé tel quel depuis node_modules, sans passer par le bundler
  serverExternalPackages: ["mysql2"],
  // Pas d'en-tête « X-Powered-By: Next.js » (inutile, et renseigne sur la pile)
  poweredByHeader: false,

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "image.tmdb.org",
        pathname: "/t/p/**",
      },
    ],
    minimumCacheTTL: 604800,
    formats: ["image/avif", "image/webp"],
    // srcset plus court (environ 2 Ko de HTML par affiche avec les valeurs par
    // défaut) : les sources TMDB font au plus 1280 px (fonds) et 500 px (affiches)
    imageSizes: [64, 96, 128, 256, 384],
    deviceSizes: [640, 828, 1080, 1280, 1920],
  },

  async redirects() {
    return [
      // Renommage du slug « max » → « hbo-max » (2 août 2026) : la plateforme
      // n'est cherchée que sous « hbo max », jamais « max » seul. Les anciennes
      // URLs sont indexées — hub, films/series, prochaines sorties, archives
      // mensuelles et récaps annuels — d'où le wildcard sur les sous-routes.
      // 308 et non 301 : Next préserve la méthode HTTP ; Google le traite comme
      // un permanent et transfère le signal.
      { source: "/max", destination: "/hbo-max", permanent: true },
      { source: "/max/:sous*", destination: "/hbo-max/:sous*", permanent: true },
    ];
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // Isole la fenêtre des pages ouvertes depuis le site (ni connexion ni paiement par fenêtre externe)
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              // 'unsafe-inline' : Next écrit les données React en scripts dans la page. Testé le
              // 29/10 : avec experimental.sri et sans 'unsafe-inline', 119 scripts bloqués et
              // React cassé ; les nonces imposent un rendu dynamique de toutes les pages.
              `script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://stats.devendirect.com${isDev ? " 'unsafe-eval'" : ""}`,
              "style-src 'self' 'unsafe-inline'",
              "font-src 'self'",
              // blob: et data.geopf.fr : carte de /lieux-de-tournage (MapLibre, tuiles du Plan IGN)
              "img-src 'self' https://image.tmdb.org https://stats.devendirect.com data: blob:",
              "frame-src https://www.youtube-nocookie.com",
              "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://stats.devendirect.com https://data.geopf.fr",
              // MapLibre lance son worker depuis une URL blob:
              "worker-src 'self' blob:",
              "frame-ancestors 'none'",
              // Rien de tout ça sur le site : interdit par défaut
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
