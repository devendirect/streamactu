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

// ──────────────────────────────────────────────
// Titres liés en streaming (groupe 2)
// Sources : la saga TMDB du film (collection), puis les groupes Wikidata du
// film (franchise P8345, série d'œuvres P179) qui comptent au plus
// MAX_TITRES_GROUPE titres avec un identifiant TMDB : la franchise Dune
// (7 titres) relie Dune 3 à Dune : Prophecy ; l'univers Marvel (81 titres) est
// écarté, la « Phase 6 » (7 titres) gardée. Rapprochement par identifiant TMDB
// seulement, jamais par titre.
// ──────────────────────────────────────────────

/** Au-delà, un groupe Wikidata est trop large pour dire « lié » (univers Marvel : 81) */
export const MAX_TITRES_GROUPE = 15;
/** Titres liés affichés par film */
export const MAX_LIES = 4;
/** Titres dont on lit la disponibilité, par film (un appel TMDB chacun) */
export const MAX_CANDIDATS = 10;

export type TypeTitre = "film" | "serie";

export interface RefTitre {
  type: TypeTitre;
  id: number;
}

export interface Candidat extends RefTitre {
  origine: "saga" | "univers";
}

/** Ligne de la requête SPARQL : un titre d'un groupe, avec son identifiant TMDB */
export interface LigneGroupe {
  groupe: string;
  /** Élément Wikidata du titre (deux identifiants TMDB pour un même titre comptent une fois) */
  oeuvre: string;
  type: TypeTitre;
  tmdbId: number;
}

/**
 * Titres des groupes assez petits pour être « liés ». Un groupe trop large est
 * écarté entier, même si un de ses titres est aussi dans un petit groupe :
 * celui-ci le ramène alors de lui-même.
 */
export function titresDesGroupes(lignes: LigneGroupe[], max = MAX_TITRES_GROUPE): RefTitre[] {
  const oeuvresParGroupe = new Map<string, Set<string>>();
  for (const l of lignes) {
    const s = oeuvresParGroupe.get(l.groupe) ?? new Set<string>();
    s.add(l.oeuvre);
    oeuvresParGroupe.set(l.groupe, s);
  }
  const vus = new Set<string>();
  const titres: RefTitre[] = [];
  for (const l of lignes) {
    if ((oeuvresParGroupe.get(l.groupe)?.size ?? 0) > max) continue;
    const cle = `${l.type}-${l.tmdbId}`;
    if (vus.has(cle)) continue;
    vus.add(cle);
    titres.push({ type: l.type, id: l.tmdbId });
  }
  return titres;
}

/**
 * Titres à examiner pour un film, dans l'ordre d'affichage voulu :
 * 1. la saga TMDB, films sortis avant lui, du plus récent au plus ancien ;
 * 2. les séries des groupes Wikidata ;
 * 3. les autres films des groupes Wikidata.
 * Le film lui-même et les doublons sont retirés ; MAX_CANDIDATS au plus.
 */
export function ordonnerCandidats(
  film: { id: number; dateSortie: string },
  saga: { id: number; date: string }[],
  univers: RefTitre[],
  max = MAX_CANDIDATS
): Candidat[] {
  const vus = new Set<string>([`film-${film.id}`]);
  const garder = (c: Candidat) => {
    const cle = `${c.type}-${c.id}`;
    if (vus.has(cle)) return false;
    vus.add(cle);
    return true;
  };
  const deLaSaga = saga
    .filter((p) => p.date && p.date < film.dateSortie)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((p): Candidat => ({ type: "film", id: p.id, origine: "saga" }));
  const series = univers.filter((t) => t.type === "serie").map((t): Candidat => ({ ...t, origine: "univers" }));
  const films = univers.filter((t) => t.type === "film").map((t): Candidat => ({ ...t, origine: "univers" }));
  return [...deLaSaga, ...series, ...films].filter(garder).slice(0, max);
}

/**
 * Les MAX_LIES premiers candidats disponibles en streaming en France, dans
 * l'ordre reçu. Une place est réservée à une série (décision du 2026-12-20) :
 * si aucune n'entre dans les premières places alors qu'il y en a une de
 * disponible, elle prend la dernière (Doomsday : VisionQuest à la place du
 * premier Avengers, le plus ancien de la saga).
 */
export function choisirLies<T extends { type: string; plateformes: number[] }>(detailles: (T | null)[], max = MAX_LIES): T[] {
  const dispo = detailles.filter((t): t is T => t !== null && t.plateformes.length > 0);
  const choisis = dispo.slice(0, max);
  const serie = dispo.find((t) => t.type === "serie");
  if (serie && max > 0 && !choisis.includes(serie)) choisis[choisis.length - 1] = serie;
  return choisis;
}

/** Films avec des titres liés d'abord, l'ordre d'origine (popularité) conservé dans chaque groupe */
export function trierSorties<T extends { lies: unknown[] }>(films: T[]): T[] {
  return [...films.filter((f) => f.lies.length > 0), ...films.filter((f) => f.lies.length === 0)];
}
