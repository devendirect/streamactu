/**
 * Requête en base qui ne retient jamais un visiteur : au plus 1,5 s, et après
 * un échec (erreur, base non configurée ou trop lente) la base est laissée de
 * côté une minute pour toutes les fonctions qui passent par ici. L'appelant
 * reçoit null et se rabat sur la mémoire du processus.
 *
 * Utilisé par lib/pitch-cache.ts (textes « Convaincs-moi ») et
 * lib/rate-limit.ts (plafonds quotidiens d'IA).
 */

/** Signature de lib/db.ts `requete`, remplaçable dans les tests */
export type Requete = <T>(sql: string, valeurs: unknown[]) => Promise<T[] | null>;

const DELAI_MS = 1500;
const PAUSE_APRES_ECHEC_MS = 60_000;

let enPauseJusqua = 0;

/** Pour les tests */
export function reinitialiserPauseBase(): void {
  enPauseJusqua = 0;
}

export async function requeteBornee<T>(requete: Requete, sql: string, valeurs: unknown[]): Promise<T[] | null> {
  if (Date.now() < enPauseJusqua) return null;
  let minuteur: ReturnType<typeof setTimeout> | undefined;
  const delai = new Promise<"delai">((r) => {
    minuteur = setTimeout(() => r("delai"), DELAI_MS);
  });
  try {
    const res = await Promise.race([requete<T>(sql, valeurs).catch(() => null), delai]);
    if (res === "delai" || res === null) {
      enPauseJusqua = Date.now() + PAUSE_APRES_ECHEC_MS;
      return null;
    }
    return res;
  } finally {
    clearTimeout(minuteur);
  }
}
