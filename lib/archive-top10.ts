/**
 * Passages d'une série dans le Top 10 StreamActu (table top10_semaine,
 * remplie chaque lundi par scripts/archiver-top10.mjs), pour la fiche.
 */

import { requete } from "./db";
import { requeteBornee } from "./db-borne";

export interface SemaineTop10 {
  rang: number;
  /** Lundi de la semaine, AAAA-MM-JJ */
  lundi: string;
}

export interface PassagesTop10 {
  semaines: number;
  meilleurRang: number;
  /** Nombre de semaines passées au meilleur rang */
  foisMeilleur: number;
  /** Lundi de la dernière semaine au meilleur rang */
  lundiMeilleur: string;
}

/** Résumé des semaines archivées d'un titre, ou null s'il n'y en a aucune */
export function resumerPassages(lignes: SemaineTop10[]): PassagesTop10 | null {
  if (lignes.length === 0) return null;
  const meilleurRang = Math.min(...lignes.map((l) => l.rang));
  const auMeilleur = lignes.filter((l) => l.rang === meilleurRang).map((l) => l.lundi).sort();
  return {
    semaines: lignes.length,
    meilleurRang,
    foisMeilleur: auMeilleur.length,
    lundiMeilleur: auMeilleur[auMeilleur.length - 1],
  };
}

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** « 23 novembre 2026 » (« 1er » pour le premier du mois) */
function dateLongue(iso: string): string {
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1er" : j} ${MOIS[m - 1]} ${a}`;
}

/**
 * « 3 semaines dans le Top 10 StreamActu des séries » et son complément :
 * « n° 1 la semaine du 23 novembre 2026 » ou « n° 1 pendant 2 semaines,
 * la dernière celle du 23 novembre 2026 ».
 */
export function phrasesPassages(p: PassagesTop10): { principale: string; detail: string } {
  const principale = `${p.semaines} semaine${p.semaines > 1 ? "s" : ""} dans le Top 10 StreamActu des séries`;
  const date = dateLongue(p.lundiMeilleur);
  const detail =
    p.foisMeilleur === 1
      ? `${p.semaines > 1 ? "meilleur rang : " : ""}n° ${p.meilleurRang} la semaine du ${date}`
      : `n° ${p.meilleurRang} pendant ${p.foisMeilleur} semaines, la dernière celle du ${date}`;
  return { principale, detail };
}

/** Passages d'une série, ou null (jamais classée, ou base indisponible ou lente : la fiche s'affiche sans) */
export async function passagesTop10Serie(id: number): Promise<PassagesTop10 | null> {
  const lignes = await requeteBornee<SemaineTop10>(
    requete,
    "SELECT rang, lundi FROM top10_semaine WHERE type = 'serie' AND tmdb_id = ? ORDER BY lundi",
    [id]
  );
  return lignes ? resumerPassages(lignes) : null;
}
