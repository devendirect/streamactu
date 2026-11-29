/**
 * Compositeurs d'un film ou d'une série d'après les crédits TMDB (ligne
 * « Musique » des Repères, `musicBy` du JSON-LD). Module pur, testé.
 *
 * Films : métier « Original Music Composer » des crédits.
 * Séries : crédits cumulés de tous les épisodes (aggregate_credits) ; on garde
 * les compositeurs présents sur au moins un tiers des épisodes du principal,
 * pour écarter celui d'un seul épisode.
 */

const METIER = "Original Music Composer";
const MAX = 3;

/** Compositeurs d'un film, dans l'ordre de TMDB, sans doublon */
export function compositeursFilm(crew: { name: string; job: string }[] | undefined): string[] {
  const noms = (crew ?? []).filter((c) => c.job === METIER).map((c) => c.name);
  return [...new Set(noms)].slice(0, MAX);
}

/** Compositeurs d'une série, du plus présent au moins présent */
export function compositeursSerie(
  crew: { name: string; jobs?: { job: string; episode_count: number }[] }[] | undefined
): string[] {
  const presents = (crew ?? [])
    .map((c) => ({
      nom: c.name,
      episodes: (c.jobs ?? []).filter((j) => j.job === METIER).reduce((n, j) => n + j.episode_count, 0),
    }))
    .filter((c) => c.episodes > 0)
    .sort((a, b) => b.episodes - a.episodes);
  if (presents.length === 0) return [];
  const seuil = presents[0].episodes / 3;
  return [...new Set(presents.filter((c) => c.episodes >= seuil).map((c) => c.nom))].slice(0, MAX);
}
