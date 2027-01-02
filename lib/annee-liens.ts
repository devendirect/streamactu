import { getNouveautesAnnee, getTopAnnee } from "./tmdb";

/**
 * Année à mettre dans les liens vers les tops et les récaps de l'année.
 *
 * Début janvier, l'année qui commence n'a pas encore de top (il faut 5 titres
 * à 200 votes, ce qui prend des semaines) ni, sur les petites plateformes, de
 * récap (Apple TV : rien de sorti avant le 6/01/2027). Ces routes répondent
 * 404, et le menu, le pied de page, le sitemap et llms.txt pointaient dessus
 * (constaté le 2027-01-02). On renvoie donc vers l'année précédente tant que
 * l'année en cours n'a pas de quoi remplir sa page, avec les mêmes garde-fous
 * que les routes. Tout vient des caches TMDB des pages (24 h).
 *
 * En cas d'erreur TMDB : l'année précédente, dont la page existe toujours.
 */

/** Même seuil que la route /top/[slug] */
export const MIN_CONTENUS_TOP = 5;

export async function anneeTop(type: "serie" | "film", now: Date = new Date()): Promise<number> {
  const annee = now.getUTCFullYear();
  try {
    if ((await getTopAnnee(type, annee)).length >= MIN_CONTENUS_TOP) return annee;
  } catch (err) {
    console.error(`[annee-liens] top ${type} ${annee} indisponible :`, err instanceof Error ? err.message : err);
  }
  return annee - 1;
}

/** Vrai si /[plateforme]/[annee] a du contenu (même règle que la route) */
export async function recapPret(plateformeId: number, annee: number): Promise<boolean> {
  try {
    const data = await getNouveautesAnnee(plateformeId, annee);
    return Boolean(data && data.totalSeries + data.totalFilms > 0);
  } catch (err) {
    console.error(`[annee-liens] récap ${plateformeId}/${annee} indisponible :`, err instanceof Error ? err.message : err);
    return false;
  }
}

export async function anneeRecap(plateformeId: number, now: Date = new Date()): Promise<number> {
  const annee = now.getUTCFullYear();
  return (await recapPret(plateformeId, annee)) ? annee : annee - 1;
}
