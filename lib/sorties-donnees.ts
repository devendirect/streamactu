/**
 * Sortie en salle d'une fiche film, à partir de data/publiques/sorties-cnc.json.br
 * (scripts/import-sorties-cnc.mjs). Fichier absent → null : pas de ligne.
 */

import type { Film } from "@/types";
import { chargerDonneesPubliques } from "@/lib/donnees-publiques";
import { construireIndex, trouverSortie, type FichierSorties, type SortieSalle } from "@/lib/sorties";

export interface SourceSorties {
  page: string;
  maj: string;
}

/** `visa` : n° de visa du film s'il a été rapproché (lib/visas-donnees.ts) */
export function sortieSalleFilm(film: Film, visa: number | null): { sortie: SortieSalle; source: SourceSorties } | null {
  const donnees = chargerDonneesPubliques("sorties-cnc.json.br", (f: FichierSorties) => ({
    index: construireIndex(f),
    source: { page: f.source.page, maj: f.source.maj },
  }));
  if (!donnees) return null;
  const sortie = trouverSortie(donnees.index, {
    titre: film.titre,
    titreOriginal: film.titreOriginal,
    sortieSalleFR: film.sortieSalleFR,
    sortie: film.dateSortie,
    visa,
  });
  return sortie ? { sortie, source: donnees.source } : null;
}
