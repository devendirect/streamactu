/**
 * Soumission IndexNow quotidienne — à lancer par une tâche planifiée Plesk :
 *   node scripts/indexnow.mjs            envoi réel
 *   node scripts/indexnow.mjs --dry-run  affiche les URLs sans rien envoyer
 *   node scripts/indexnow.mjs --urls /lieux-de-tournage /film/1726 …
 *       envoi ponctuel de pages précises (adresse complète ou chemin) : chacune
 *       est lue, écartée si elle n'est pas indexable, et c'est son adresse
 *       canonique qui part (/film/1726 suffit pour une fiche). L'état n'est pas
 *       touché. Pour une page dont le contenu a changé sans passer par le flux.
 *
 * Rejoue les fiches du flux RSS (7 derniers jours, déjà dédupliquées et sans
 * pages noindex), les guides du sitemap et les pages « chaudes » qui changent
 * chaque jour. Un fichier d'état à côté du script mémorise les URLs déjà
 * soumises : seules les nouvelles repartent, plus les pages chaudes
 * (légitimement « modifiées »).
 *
 * Node ≥ 18 (fetch natif), aucune dépendance. Codes de sortie : 0 OK (ou 429,
 * on réessaiera demain), 1 échec — configurer Plesk pour notifier sur erreur.
 */

import { readFile, writeFile } from "node:fs/promises";

const SITE = process.env.SITE_URL ?? "https://streamactu.fr";
// Clé publique par conception (servie à la racine du site) — l'env permet d'en changer
const KEY = process.env.INDEXNOW_KEY ?? "615ad73a360a4288acb578d4cc13bc34";
const ETAT = new URL("./.indexnow-etat.json", import.meta.url);
const DRY_RUN = process.argv.includes("--dry-run");
/** Adresses données après --urls (null sans l'option) */
const MANUELLES = (() => {
  const i = process.argv.indexOf("--urls");
  if (i < 0) return null;
  return process.argv
    .slice(i + 1)
    .filter((a) => !a.startsWith("--"))
    .map((a) => (a.startsWith("/") ? `${SITE}${a}` : a));
})();

const PLATEFORMES = [
  "netflix",
  "prime-video",
  "disney-plus",
  "apple-tv-plus",
  "canal-plus",
  "hbo-max",
  "paramount-plus",
];

/** Pages mises à jour quotidiennement — toujours soumises */
function pagesChaudes() {
  const annee = new Date().getUTCFullYear();
  return [
    `${SITE}/`,
    ...PLATEFORMES.map((slug) => `${SITE}/${slug}`),
    `${SITE}/prochaines-sorties`,
    `${SITE}/top/series-${annee}`,
    `${SITE}/top/films-${annee}`,
  ];
}

/**
 * Garde les pages réellement indexables : HTTP 200 et pas de balise noindex.
 * Le code HTTP seul ne suffit pas : avec le loading.tsx racine, une page
 * introuvable répond 200 (soft 404) mais porte un noindex. Cas concret : les
 * tops de l'année font 404 début janvier, tant qu'ils ont moins de 5 titres.
 */
async function pagesIndexables(urls, { canonique = false } = {}) {
  const verdicts = await Promise.all(
    urls.map(async (url) => {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
        if (res.status !== 200) return { url, ok: false, raison: `HTTP ${res.status}` };
        const html = await res.text();
        if (/<meta name="robots" content="[^"]*noindex/.test(html)) {
          return { url, ok: false, raison: "noindex" };
        }
        if (canonique) {
          // Envoi manuel : l'adresse canonique de la page (le slug exact d'une fiche)
          const lien = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]?.replace(/&amp;/g, "&");
          const adresse = lien ? new URL(lien, SITE).href : url;
          if (!adresse.startsWith(`${SITE}/`)) return { url, ok: false, raison: `canonique hors du site : ${adresse}` };
          return { url: adresse, ok: true };
        }
        return { url, ok: true };
      } catch (err) {
        return { url, ok: false, raison: err instanceof Error ? err.message : String(err) };
      }
    })
  );
  for (const v of verdicts) {
    if (!v.ok) console.warn(`[indexnow] écartée : ${v.url} (${v.raison})`);
  }
  return [...new Set(verdicts.filter((v) => v.ok).map((v) => v.url))];
}

/** URLs des fiches du flux RSS (liens des <item>, hors lien du canal) */
async function urlsDuFlux(chemin, obligatoire) {
  const res = await fetch(`${SITE}${chemin}`, { signal: AbortSignal.timeout(15000) });
  // Flux des articles : 404 tant qu'aucun article Actu n'est publié
  if (res.status === 404 && !obligatoire) return [];
  if (!res.ok) throw new Error(`${chemin} → HTTP ${res.status}`);
  const xml = await res.text();
  // Liens des <item> seulement : le <link> du canal (racine, /actu) n'est pas une page à soumettre
  const urls = [...xml.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)]
    .map((m) => m[1].trim().replace(/&amp;/g, "&"))
    .filter((u) => u.startsWith(`${SITE}/`));
  return [...new Set(urls)];
}

async function lireEtat() {
  try {
    const brut = JSON.parse(await readFile(ETAT, "utf8"));
    return new Set(Array.isArray(brut) ? brut : []);
  } catch {
    return new Set(); // premier lancement ou état corrompu : tout est « nouveau »
  }
}

async function soumettre(urlList) {
  const corps = JSON.stringify({
    host: new URL(SITE).host,
    key: KEY,
    keyLocation: `${SITE}/${KEY}.txt`,
    urlList,
  });

  // Une relance sur panne réseau ou 5xx ; jamais sur 4xx (rejouer ne changera rien).
  // Renvoie le dernier statut HTTP, ou null si le réseau a échoué deux fois.
  let dernier = null;
  for (let essai = 1; essai <= 2; essai++) {
    try {
      const res = await fetch("https://api.indexnow.org/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: corps,
        signal: AbortSignal.timeout(15000),
      });
      dernier = res.status;
      if (res.status < 500) return dernier;
      console.warn(`[indexnow] HTTP ${res.status} (essai ${essai}/2)`);
    } catch (err) {
      dernier = null;
      console.warn(
        `[indexnow] échec réseau (essai ${essai}/2) :`,
        err instanceof Error ? err.message : err
      );
    }
    if (essai < 2) await new Promise((r) => setTimeout(r, 5000));
  }
  return dernier;
}

/**
 * Guides (/guides/…) : absents des flux, on les lit dans le sitemap. Ils
 * entrent dans l'état comme les fiches : chaque guide n'est soumis qu'une
 * fois, à sa publication. Un échec ici n'empêche pas le reste de l'envoi.
 */
async function urlsDesGuides() {
  try {
    const res = await fetch(`${SITE}/sitemap.xml`, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map((m) => m[1].trim())
      .filter((u) => u.startsWith(`${SITE}/guides/`));
  } catch (err) {
    console.warn("[indexnow] guides du sitemap illisibles :", err instanceof Error ? err.message : err);
    return [];
  }
}

/**
 * Fiches citées par les nouveaux articles Actu : leur bloc « Sur StreamActu »
 * vient de changer. Lues dans le HTML de l'article (liens /film/… et
 * /serie/…), soumises une seule fois, avec l'article. Un article illisible
 * n'empêche pas le reste de l'envoi.
 */
async function fichesCitees(articles) {
  const urls = new Set();
  for (const url of articles) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      for (const m of html.matchAll(/href="(\/(?:film|serie)\/[^"?#]+-\d+)"/g)) urls.add(`${SITE}${m[1]}`);
    } catch (err) {
      console.warn(`[indexnow] fiches de ${url} illisibles :`, err instanceof Error ? err.message : err);
    }
  }
  return [...urls];
}

/** Suite donnée au code HTTP d'IndexNow ; `siAccepte` seulement en cas de succès */
async function conclure(status, siAccepte) {
  if (status === 200 || status === 202) {
    await siAccepte();
    console.log(`[indexnow] accepté (HTTP ${status})`);
  } else if (status === 429) {
    console.warn("[indexnow] HTTP 429 — on n'insiste pas, reprise demain");
  } else if (status === null) {
    console.error("[indexnow] IndexNow injoignable (réseau), deux essais — reprise demain");
    process.exitCode = 1;
  } else if (status >= 500) {
    console.error(`[indexnow] IndexNow en erreur (HTTP ${status}), deux essais — reprise demain`);
    process.exitCode = 1;
  } else {
    console.error(`[indexnow] refusé (HTTP ${status}) — vérifier la clé et le fichier ${KEY}.txt`);
    process.exitCode = 1;
  }
}

/** Envoi ponctuel (--urls) : pages vérifiées, adresses canoniques, état inchangé */
async function envoiManuel(urls) {
  if (urls.length === 0) {
    console.error("[indexnow] --urls sans adresse. Exemple : --urls /lieux-de-tournage /film/1726");
    process.exitCode = 1;
    return;
  }
  const urlList = await pagesIndexables(urls, { canonique: true });
  console.log(`[indexnow] envoi ponctuel : ${urlList.length} URL(s) sur ${urls.length}`);
  if (DRY_RUN || urlList.length === 0) {
    console.log(urlList.join("\n"));
    return;
  }
  await conclure(await soumettre(urlList), async () => console.log(urlList.join("\n")));
}

async function envoiQuotidien() {
  const fiches = [
    ...new Set([
      ...(await urlsDuFlux("/flux.xml", true)),
      ...(await urlsDuFlux("/actu/flux.xml", false)),
      ...(await urlsDesGuides()),
    ]),
  ];
  const dejaSoumises = await lireEtat();
  const nouvelles = fiches.filter((u) => !dejaSoumises.has(u));
  // Nouvel article Actu : l'adresse fixe de son format change de contenu (voir
  // ADRESSES_FIXES dans lib/actu.ts), on la soumet avec lui. Le format se lit au
  // début du slug daté.
  const ADRESSES_FIXES = [
    ["que-regarder-ce-week-end-", "que-regarder-ce-week-end"],
    ["nouveautes-streaming-", "nouveautes-streaming-du-mois"],
  ];
  const fixes = ADRESSES_FIXES.filter(([prefixe]) => nouvelles.some((u) => u.startsWith(`${SITE}/actu/${prefixe}`))).map(
    ([, slug]) => `${SITE}/actu/${slug}`
  );
  const citees = await fichesCitees(nouvelles.filter((u) => u.startsWith(`${SITE}/actu/`)));
  const chaudes = await pagesIndexables([...pagesChaudes(), ...fixes, ...citees]);
  const urlList = [...new Set([...chaudes, ...nouvelles])];

  console.log(
    `[indexnow] flux : ${fiches.length} fiches (${nouvelles.length} nouvelles) — envoi de ${urlList.length} URLs`
  );

  if (DRY_RUN) {
    console.log(urlList.join("\n"));
    return;
  }
  // On mémorise tout le flux courant : les absents d'aujourd'hui sortiront
  // naturellement de l'état quand ils sortiront de la fenêtre des 7 jours
  await conclure(await soumettre(urlList), () => writeFile(ETAT, JSON.stringify(fiches, null, 2)));
}

if (MANUELLES) await envoiManuel(MANUELLES);
else await envoiQuotidien();
