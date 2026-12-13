import { NextResponse } from "next/server";
import type { NextFetchEvent, NextRequest } from "next/server";
import { cheminSansAccents } from "@/lib/url-accents";
import { SITE_URL } from "@/lib/site";

/**
 * Adresse publique d'un chemin. Derrière nginx, request.nextUrl porte l'adresse
 * d'écoute de Next (http://0.0.0.0:3001), pas le domaine du site.
 */
function adressePublique(chemin: string, request: NextRequest): URL {
  return new URL(chemin + request.nextUrl.search, SITE_URL);
}

/**
 * Assistants IA qui lisent une page à la demande d'un utilisateur
 * (ChatGPT-User, Perplexity-User, Claude-User, MistralAI-User…). Ce sont les
 * seuls que Matomo enregistre ; il revalide lui-même le User-Agent et jette
 * les autres. Le filtre évite seulement d'appeler Matomo pour chaque visite.
 */
const ASSISTANT_IA = /\b[\w-]+-User\b|DuckAssistBot|OAI-SearchBot|Claude-SearchBot|meta-externalfetcher/i;

/**
 * Suivi des assistants IA par l'API HTTP de Matomo (recMode=1, plugin
 * BotTracking) : ils n'exécutent pas matomo.js. Aucune IP n'est transmise.
 * Inerte si les variables Matomo sont absentes.
 */
function suivreAssistantIa(request: NextRequest, event: NextFetchEvent, httpStatus?: number) {
  const base = process.env.NEXT_PUBLIC_MATOMO_URL;
  const idSite = process.env.NEXT_PUBLIC_MATOMO_SITE_ID;
  const ua = request.headers.get("user-agent");
  if (!base || !idSite || !ua || !ASSISTANT_IA.test(ua)) return;

  const params = new URLSearchParams({
    idsite: idSite,
    rec: "1",
    recMode: "1",
    ua,
    url: adressePublique(request.nextUrl.pathname, request).href,
    source: "StreamActu",
  });
  if (httpStatus) params.set("http_status", String(httpStatus));

  const tracker = `${base.endsWith("/") ? base : `${base}/`}matomo.php`;
  event.waitUntil(
    fetch(`${tracker}?${params}`, { signal: AbortSignal.timeout(3000) }).catch(() => {}),
  );
}

/**
 * 308 des anciennes URL de dates et de mois accentuées vers la forme sans
 * accents (« /netflix/août-2026 » → « /netflix/aout-2026 »). Fait ici plutôt
 * que dans les pages : un permanentRedirect après le début du streaming
 * (loading.tsx) ne produirait pas de vrai 308.
 */
export function proxy(request: NextRequest, event: NextFetchEvent) {
  const cible = cheminSansAccents(request.nextUrl.pathname);
  suivreAssistantIa(request, event, cible ? 308 : undefined);
  if (!cible) return NextResponse.next();
  return NextResponse.redirect(adressePublique(cible, request), 308);
}

export const config = {
  // Les fichiers à extension sont exclus, sauf ceux que lisent les assistants IA
  matcher: [
    "/((?!api/|_next/|.*\\.[a-z0-9]+$).*)",
    "/llms.txt",
    "/llms-full.txt",
    "/robots.txt",
    "/sitemap.xml",
    "/flux.xml",
  ],
};
