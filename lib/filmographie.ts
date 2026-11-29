/**
 * Autres titres d'une personne du casting (panneau acteur de la fiche) :
 * tri des crédits TMDB avant la vérification des plateformes. Module pur, testé.
 *
 * On écarte ce qui n'est pas un rôle : émissions (talk-shows, actualité,
 * téléréalité), apparitions « dans son propre rôle », passages d'un ou deux
 * épisodes dans une série, titres trop confidentiels pour être retrouvés.
 */

export interface CreditPersonne {
  media_type: "movie" | "tv" | string;
  id: number;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  character?: string;
  vote_count?: number;
  genre_ids?: number[];
  episode_count?: number;
}

export interface Candidat {
  type: "film" | "serie";
  id: number;
  titre: string;
  annee: number | null;
  affiche: string | null;
  personnage: string | null;
  votes: number;
}

/** Talk-show, actualité, téléréalité (identifiants de genre TMDB) */
const GENRES_EMISSIONS = new Set([10767, 10763, 10764]);
const PROPRE_ROLE = /^(self|himself|herself|themselves|lui-même|elle-même|soi-même)\b/i;
/** En dessous, un titre est trop confidentiel pour le panneau */
export const MIN_VOTES = 20;
/** Une série compte à partir de 3 épisodes : en dessous, c'est un passage */
export const MIN_EPISODES = 3;

export function candidatsFilmographie(
  credits: CreditPersonne[] | undefined,
  exclure: { type: "film" | "serie"; id: number } | null,
  max = 30
): Candidat[] {
  const vus = new Set<string>();
  const candidats: Candidat[] = [];
  for (const c of credits ?? []) {
    if (c.media_type !== "movie" && c.media_type !== "tv") continue;
    const type = c.media_type === "movie" ? "film" : "serie";
    const cle = `${type}-${c.id}`;
    if (vus.has(cle)) continue;
    if (exclure && exclure.type === type && exclure.id === c.id) continue;
    if ((c.genre_ids ?? []).some((g) => GENRES_EMISSIONS.has(g))) continue;
    if (c.character && PROPRE_ROLE.test(c.character.trim())) continue;
    if ((c.vote_count ?? 0) < MIN_VOTES) continue;
    if (type === "serie" && (c.episode_count ?? 0) < MIN_EPISODES) continue;
    const titre = (type === "film" ? c.title : c.name)?.trim();
    if (!titre) continue;
    vus.add(cle);
    const date = type === "film" ? c.release_date : c.first_air_date;
    candidats.push({
      type,
      id: c.id,
      titre,
      annee: date ? Number(date.slice(0, 4)) || null : null,
      affiche: c.poster_path ?? null,
      personnage: c.character?.trim() || null,
      votes: c.vote_count ?? 0,
    });
  }
  return candidats.sort((a, b) => b.votes - a.votes).slice(0, max);
}
