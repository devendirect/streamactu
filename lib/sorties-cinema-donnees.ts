/**
 * Sorties en salle de la semaine avec leurs titres liés en streaming
 * (plan-sorties-cinema.md, groupes 1 et 2). Règles : lib/sorties-cinema.ts ;
 * appels : lib/tmdb.ts (sorties, saga, titres) et lib/wikidata.ts (groupes).
 * Une panne de Wikidata ou de TMDB sur un film le laisse sans titres liés.
 */

import type { Contenu } from "@/types";
import { getSagaFilm, getSortiesCinemaSemaine, getTitreLie, type TitreLie } from "@/lib/tmdb";
import { getGroupesWikidata } from "@/lib/wikidata";
import {
  choisirLies,
  ordonnerCandidats,
  semaineCinema,
  titresDesGroupes,
  trierSorties,
  type SemaineCinema,
} from "@/lib/sorties-cinema";

export interface SortieCinema {
  film: Contenu & { dateSortie: string };
  /** Titres liés disponibles en streaming en France, MAX_LIES au plus */
  lies: TitreLie[];
}

async function titresLies(film: Contenu & { dateSortie: string }): Promise<TitreLie[]> {
  const { saga, wikidataId } = await getSagaFilm(film.id);
  const groupes = await getGroupesWikidata(wikidataId, film.id);
  const candidats = ordonnerCandidats(film, saga, titresDesGroupes(groupes));
  const detailles = await Promise.all(candidats.map((c) => getTitreLie(c.type, c.id)));
  return choisirLies(detailles);
}

/** Sorties de la semaine de cinéma en cours (ou de `semaine`), films liés d'abord */
export async function getSortiesCinema(
  semaine: SemaineCinema = semaineCinema()
): Promise<{ semaine: SemaineCinema; sorties: SortieCinema[] }> {
  const films = await getSortiesCinemaSemaine(semaine.debut, semaine.fin);
  const sorties = await Promise.all(films.map(async (film) => ({ film, lies: await titresLies(film) })));
  return { semaine, sorties: trierSorties(sorties) };
}
