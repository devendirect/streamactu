/**
 * Archive hebdomadaire du Top 10 StreamActu des séries (plan
 * docs/seo-geo/plan-donnees-publiques.md, lot 10). Tâche Plesk du lundi matin :
 *
 *   node --env-file=<httpdocs>/.env.production scripts/archiver-top10.mjs
 *   node … scripts/archiver-top10.mjs --semaine=48 --annee=2026   (une semaine précise)
 *   node … scripts/archiver-top10.mjs --dry-run                     (affiche sans écrire)
 *
 * Lit le classement final de la semaine ISO écoulée sur le site
 * (/api/top10-semaine, même calcul que l'accueil) et l'écrit dans la table
 * top10_semaine. Une semaine déjà archivée n'est pas réécrite : relancer le
 * script ne change rien. Code de sortie 1 en cas d'échec (notification Plesk).
 */

import { connecter } from "./lib/db.mjs";
import { lignesTop10, semainePrecedente } from "./lib/top10-logique.mjs";

const SITE = process.env.SITE_URL ?? "https://streamactu.fr";
const DRY_RUN = process.argv.includes("--dry-run");
const option = (nom) => process.argv.find((a) => a.startsWith(`--${nom}=`))?.split("=")[1];

async function main() {
  const auto = semainePrecedente();
  const semaine = Number(option("semaine") ?? auto.semaine);
  const annee = Number(option("annee") ?? auto.annee);
  const attendue = { semaine, annee };

  const url = `${SITE}/api/top10-semaine?semaine=${semaine}&annee=${annee}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status} ${await res.text()}`);
  const lignes = lignesTop10(await res.json(), attendue);

  const resume = lignes.map((l) => `${l.rang}. ${l.type} ${l.tmdbId}`).join(", ");
  if (DRY_RUN) {
    console.log(`[top10] semaine ${annee}-${semaine} (lundi ${lignes[0].lundi}) : ${resume}`);
    return;
  }

  const db = await connecter();
  try {
    const [[{ n }]] = await db.query("SELECT COUNT(*) AS n FROM top10_semaine WHERE annee = ? AND semaine = ?", [
      annee,
      semaine,
    ]);
    if (n > 0) {
      console.log(`[top10] semaine ${annee}-${semaine} déjà archivée (${n} titres), rien à faire`);
      return;
    }
    await db.beginTransaction();
    await db.query(
      "INSERT INTO top10_semaine (annee, semaine, rang, type, tmdb_id, plateforme, lundi) VALUES ?",
      [lignes.map((l) => [l.annee, l.semaine, l.rang, l.type, l.tmdbId, l.plateforme, l.lundi])]
    );
    await db.commit();
    console.log(`[top10] semaine ${annee}-${semaine} archivée : ${resume}`);
  } catch (err) {
    await db.rollback().catch(() => {});
    throw err;
  } finally {
    await db.end();
  }
}

main().catch((err) => {
  console.error("[top10]", err instanceof Error ? err.message : err);
  process.exit(1);
});
