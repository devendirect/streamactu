"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

type Commande = unknown[];
declare global {
  interface Window {
    _paq?: Commande[];
  }
}

/** Clé localStorage du refus de la mesure Matomo (pas de cookie, même pour le refus) */
export const CLE_REFUS_MATOMO = "sa-matomo-refus";

/** Paramètres d'URL ignorés (prévisualisation des saisons, identifiants de clic) */
const PARAMS_EXCLUS = ["saison", "fbclid", "gclid", "ttclid"];

/**
 * Mesure d'audience Matomo (instance auto-hébergée), sans cookie : exemptée de
 * consentement selon la CNIL, elle compte donc toutes les visites, à côté de GA4
 * qui reste derrière la bannière. Une page vue est envoyée à chaque navigation
 * côté client (chemin ou paramètres modifiés), recherche interne comprise (?q=).
 * À placer dans un <Suspense> : useSearchParams.
 */
export default function Matomo({ url, siteId }: { url: string; siteId: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const precedente = useRef<string | null>(null);

  // Chargement du tracker, une seule fois — sauf refus enregistré
  useEffect(() => {
    if (window._paq || localStorage.getItem(CLE_REFUS_MATOMO) === "1") return;
    const base = url.endsWith("/") ? url : `${url}/`;
    const paq: Commande[] = (window._paq = []);
    paq.push(["disableCookies"]);
    paq.push(["setExcludedQueryParams", PARAMS_EXCLUS]);
    paq.push(["enableLinkTracking"]);
    paq.push(["setTrackerUrl", `${base}matomo.php`]);
    paq.push(["setSiteId", siteId]);
    const s = document.createElement("script");
    s.async = true;
    s.src = `${base}matomo.js`;
    document.head.appendChild(s);
  }, [url, siteId]);

  // Une page vue par adresse affichée
  useEffect(() => {
    const paq = window._paq;
    if (!paq) return;
    // Laisse Next mettre à jour le <title> de la nouvelle page avant l'envoi
    const t = setTimeout(() => {
      const adresse = window.location.href;
      if (adresse === precedente.current) return;
      const referent = precedente.current;
      precedente.current = adresse;
      if (referent) paq.push(["setReferrerUrl", referent]);
      paq.push(["setCustomUrl", adresse]);
      paq.push(["setDocumentTitle", document.title]);
      paq.push(["trackPageView"]);
    }, 0);
    return () => clearTimeout(t);
  }, [pathname, searchParams]);

  return null;
}
