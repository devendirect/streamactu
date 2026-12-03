/**
 * Budget (devis) et coproduction d'une fiche film, à partir de
 * data/publiques/agrees-cnc.json.br (scripts/import-agrees-cnc.mjs).
 * Fichier absent → null : pas de ligne.
 */

import type { Film } from "@/types";
import { chargerDonneesPubliques } from "@/lib/donnees-publiques";
import { construireIndex, trouverAgrement, type Agrement, type FichierAgrees } from "@/lib/agrees";

export interface SourceAgrees {
  page: string;
  maj: string;
}

/** `visas` : n° du fichier des visas et de la ligne de sortie en salle, s'ils sont connus */
export function agrementFilm(film: Film, visas: (number | null | undefined)[]): { agrement: Agrement; source: SourceAgrees } | null {
  const donnees = chargerDonneesPubliques("agrees-cnc.json.br", (f: FichierAgrees) => ({
    index: construireIndex(f),
    source: { page: f.source.page, maj: f.source.maj },
  }));
  if (!donnees) return null;
  const agrement = trouverAgrement(donnees.index, { visas, realisateurs: film.realisateurs });
  return agrement ? { agrement, source: donnees.source } : null;
}
