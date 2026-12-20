/**
 * Sorties en salle de la semaine en France (plan-sorties-cinema.md, groupe 1).
 * Module pur, testé ; les appels TMDB sont dans lib/tmdb.ts
 * (getSortiesCinemaSemaine).
 *
 * Semaine de cinéma : du mercredi au mardi, jour civil à Paris (les films
 * sortent le mercredi en France).
 *
 * Règles de date (groupe 0, semaine du 16 au 22 décembre 2026) : la recherche
 * TMDB par région remonte aussi des films dont la seule date française est
 * une séance isolée (festival, ciné-club). On ne garde un film que si sa
 * sortie française est dans la semaine :
 * - type 3 (sortie nationale) dans la semaine ;
 * - ou type 2 (sortie limitée) dans la semaine sans note : une note nomme un
 *   lieu ou un événement (« Christine Cinema Club, Paris », « Les Utopiales »),
 *   donc une séance, pas une sortie ;
 * - et aucune date française de type 2 ou 3 avant la semaine : sinon c'est une
 *   ressortie ou une tournée de séances, pas une nouveauté.
 * Avant-premières (type 1), sorties numériques (4), vidéo (5) et télévision (6)
 * ne comptent pas.
 */

import type { TMDBReleaseDates } from "@/types";

export interface SemaineCinema {
  /** Mercredi, AAAA-MM-JJ */
  debut: string;
  /** Mardi suivant, AAAA-MM-JJ */
  fin: string;
}

/** Jour civil à Paris, AAAA-MM-JJ */
export function jourParis(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(date);
}

function decalerJour(iso: string, jours: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

/** Semaine de cinéma (mercredi → mardi) qui contient ce moment, à l'heure de Paris */
export function semaineCinema(date: Date = new Date()): SemaineCinema {
  const jour = jourParis(date);
  const jourSemaine = new Date(`${jour}T12:00:00Z`).getUTCDay(); // 0 = dimanche, 3 = mercredi
  const depuisMercredi = (jourSemaine - 3 + 7) % 7;
  const debut = decalerJour(jour, -depuisMercredi);
  return { debut, fin: decalerJour(debut, 6) };
}

const SORTIE_LIMITEE = 2;
const SORTIE_NATIONALE = 3;

/**
 * Date de sortie en salle en France dans la semaine, ou null si le film n'est
 * pas une sortie de cette semaine (règles en tête du fichier).
 */
export function sortieFrDansSemaine(rd: TMDBReleaseDates, semaine: SemaineCinema): string | null {
  const salles = rd.results
    .filter((r) => r.iso_3166_1 === "FR")
    .flatMap((r) => r.release_dates)
    .filter((d) => d.type === SORTIE_LIMITEE || d.type === SORTIE_NATIONALE)
    .map((d) => ({ type: d.type, jour: d.release_date.slice(0, 10), note: (d.note ?? "").trim() }));

  if (salles.some((d) => d.jour < semaine.debut)) return null;

  const dansLaSemaine = salles
    .filter((d) => d.jour <= semaine.fin)
    .filter((d) => d.type === SORTIE_NATIONALE || d.note === "")
    .map((d) => d.jour)
    .sort();
  return dansLaSemaine[0] ?? null;
}
