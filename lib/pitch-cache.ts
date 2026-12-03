/**
 * Textes « Convaincs-moi » déjà écrits : en mémoire (rapide, perdu au
 * redémarrage) et en base MariaDB (table pitch_convaincs, gardés 30 jours),
 * pour ne pas repayer un appel Anthropic par fiche à chaque redémarrage.
 *
 * La base est un bonus : non configurée, injoignable ou lente → on fait comme
 * si le texte n'existait pas (nouvel appel Anthropic, cache mémoire seul).
 * Après un échec, elle est laissée de côté une minute pour ne pas faire
 * attendre chaque visiteur.
 */

import { requete as requeteDb } from "./db";

interface EntreeCache {
  texte: string;
  expireAt: number;
}

// LRU borné : évite toute croissance mémoire illimitée, même si un client
// envoie des clés en masse. Le TTL borne aussi la durée de vie d'un pitch.
const MAX_ENTREES = 500;
const TTL_MEMOIRE_MS = 24 * 60 * 60_000;
// En base : la note et le casting TMDB bougent peu en un mois
export const TTL_BASE_JOURS = 30;
// Au-delà, on n'attend plus la base (la page n'attend pas un texte déjà payé)
const DELAI_BASE_MS = 1500;
const PAUSE_APRES_ECHEC_MS = 60_000;

const cache = new Map<string, EntreeCache>();

export function getCached(cle: string): string | undefined {
  const entree = cache.get(cle);
  if (!entree) return undefined;
  if (Date.now() > entree.expireAt) {
    cache.delete(cle);
    return undefined;
  }
  // LRU : l'entrée consultée repasse en fin de Map
  cache.delete(cle);
  cache.set(cle, entree);
  return entree.texte;
}

export function setCached(cle: string, texte: string): void {
  if (cache.has(cle)) {
    cache.delete(cle);
  } else if (cache.size >= MAX_ENTREES) {
    // Éviction de l'entrée la moins récemment utilisée (tête de Map)
    const plusAncienne = cache.keys().next().value;
    if (plusAncienne !== undefined) cache.delete(plusAncienne);
  }
  cache.set(cle, { texte, expireAt: Date.now() + TTL_MEMOIRE_MS });
}

/** Signature de lib/db.ts `requete`, remplaçable dans les tests */
export type Requete = <T>(sql: string, valeurs: unknown[]) => Promise<T[] | null>;

let baseEnPauseJusqua = 0;

/** Pour les tests */
export function reinitialiser(): void {
  cache.clear();
  baseEnPauseJusqua = 0;
}

/** Requête avec délai maximal ; null (et base en pause une minute) si échec ou trop lente */
async function requeteBornee<T>(requete: Requete, sql: string, valeurs: unknown[]): Promise<T[] | null> {
  if (Date.now() < baseEnPauseJusqua) return null;
  let minuteur: ReturnType<typeof setTimeout> | undefined;
  const delai = new Promise<"delai">((r) => {
    minuteur = setTimeout(() => r("delai"), DELAI_BASE_MS);
  });
  try {
    const res = await Promise.race([requete<T>(sql, valeurs).catch(() => null), delai]);
    if (res === "delai" || res === null) {
      baseEnPauseJusqua = Date.now() + PAUSE_APRES_ECHEC_MS;
      return null;
    }
    return res;
  } finally {
    clearTimeout(minuteur);
  }
}

function cleBase(cle: string): [string, number] | null {
  const m = cle.match(/^(film|serie):(\d+)$/);
  return m ? [m[1], Number(m[2])] : null;
}

/** Texte déjà écrit pour `film:123` / `serie:456` : mémoire, puis base ; undefined sinon */
export async function lirePitch(cle: string, requete: Requete = requeteDb): Promise<string | undefined> {
  const enMemoire = getCached(cle);
  if (enMemoire) return enMemoire;
  const parts = cleBase(cle);
  if (!parts) return undefined;
  const lignes = await requeteBornee<{ texte: string }>(
    requete,
    "SELECT texte FROM pitch_convaincs WHERE type = ? AND tmdb_id = ? AND cree_le > NOW() - INTERVAL ? DAY",
    [...parts, TTL_BASE_JOURS]
  );
  const texte = lignes?.[0]?.texte;
  if (!texte) return undefined;
  setCached(cle, texte);
  return texte;
}

/** Garde un texte écrit : mémoire tout de suite, base sans attendre (échec ignoré) */
export async function enregistrerPitch(cle: string, texte: string, requete: Requete = requeteDb): Promise<void> {
  setCached(cle, texte);
  const parts = cleBase(cle);
  if (!parts) return;
  await requeteBornee(
    requete,
    "INSERT INTO pitch_convaincs (type, tmdb_id, texte) VALUES (?, ?, ?) " +
      "ON DUPLICATE KEY UPDATE texte = VALUES(texte), cree_le = CURRENT_TIMESTAMP",
    [...parts, texte]
  );
}

export function streamFromCache(text: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const words = text.split(" ");

  return new ReadableStream({
    async start(controller) {
      for (let i = 0; i < words.length; i++) {
        const chunk = i < words.length - 1 ? words[i] + " " : words[i];
        controller.enqueue(encoder.encode(chunk));
        await new Promise((r) => setTimeout(r, 25));
      }
      controller.close();
    },
  });
}
