/**
 * Base MariaDB du site, côté serveur uniquement (mêmes variables que
 * scripts/lib/db.mjs : DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD).
 *
 * Tout ce qui la lit est un bonus : si elle n'est pas configurée ou ne répond
 * pas, `requete` renvoie null et la page s'affiche sans.
 */

import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";

// Une seule réserve de connexions par processus (le rechargement à chaud du
// développement réévalue le module : on la garde sur globalThis)
const globale = globalThis as typeof globalThis & { __reserveDb?: Pool | null };

function reserve(): Pool | null {
  if (globale.__reserveDb !== undefined) return globale.__reserveDb;
  const { DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD } = process.env;
  globale.__reserveDb =
    !DB_HOST || !DB_NAME || !DB_USER || DB_PASSWORD === undefined
      ? null
      : mysql.createPool({
          host: DB_HOST,
          port: Number(DB_PORT || 3306),
          database: DB_NAME,
          user: DB_USER,
          password: DB_PASSWORD,
          // Colonnes DATE en chaînes AAAA-MM-JJ : pas de fuseau horaire en jeu
          dateStrings: true,
          charset: "utf8mb4",
          connectionLimit: 4,
          // Une base injoignable ne doit pas retenir la page
          connectTimeout: 3000,
        });
  return globale.__reserveDb;
}

/** Lignes de la requête, ou null si la base n'est pas configurée ou en erreur */
export async function requete<T>(sql: string, valeurs: unknown[]): Promise<T[] | null> {
  const db = reserve();
  if (!db) return null;
  try {
    // Délai de la requête elle-même : une base qui accepte la connexion puis ne
    // répond plus ne doit pas garder une connexion de la réserve indéfiniment
    const [lignes] = await db.query<RowDataPacket[]>({ sql, values: valeurs, timeout: 5000 });
    return lignes as T[];
  } catch (err) {
    console.error("[db]", err instanceof Error ? err.message : err);
    return null;
  }
}
