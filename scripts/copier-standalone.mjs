/**
 * Après `next build` (output: "standalone") : copie public/ et .next/static/
 * dans .next/standalone/, d'où le serveur sert le CSS, le JS et les images.
 *
 * Sans cette copie, le site répond mais sans CSS ni JS (404 sur /_next/static).
 * Arrivé les 27/09/2026, 3/10/2026, 1/01/2027 et 2/01/2027 : l'extension
 * Node.js de Plesk relance `npm run build` APRÈS les actions de déploiement,
 * qui faisaient la copie ; le second build recréait .next/standalone sans elle.
 * En la faisant dans le build lui-même, n'importe quel build donne un dossier
 * complet. Les actions Plesk peuvent garder leur copie : elle ne fait que
 * refaire celle-ci.
 */
import { cpSync, existsSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const racine = process.cwd();
const standalone = join(racine, ".next", "standalone");

if (!existsSync(standalone)) {
  console.error("[copier-standalone] .next/standalone absent : le build n'a pas produit de sortie standalone.");
  process.exit(1);
}

for (const [source, cible] of [
  [join(racine, "public"), join(standalone, "public")],
  [join(racine, ".next", "static"), join(standalone, ".next", "static")],
]) {
  rmSync(cible, { recursive: true, force: true });
  cpSync(source, cible, { recursive: true });
}

// Même contrôle que le diagnostic du 1/01/2027 : autant de chunks des deux côtés
const chunks = (d) => readdirSync(join(d, ".next", "static", "chunks")).length;
const [attendu, copie] = [chunks(racine), chunks(standalone)];
if (attendu !== copie) {
  console.error(`[copier-standalone] chunks copiés incomplets : ${copie} sur ${attendu}.`);
  process.exit(1);
}
console.log(`[copier-standalone] public/ et .next/static/ copiés dans .next/standalone (${copie} chunks).`);
