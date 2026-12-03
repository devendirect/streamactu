/**
 * Import de la liste des films en première exclusivité (CNC / ministère de la
 * Culture, data.gouv.fr, Licence Ouverte) :
 *   node scripts/import-sorties-cnc.mjs            télécharge et écrit le fichier
 *   node scripts/import-sorties-cnc.mjs --dry-run  affiche le bilan sans rien écrire
 *
 * Sortie : data/publiques/sorties-cnc.json.br, lu côté serveur par
 * lib/sorties-donnees.ts. Une ligne par film sorti en salle en France depuis
 * 1996 (une feuille Excel « SortiesAAAA » par année) : n° de visa, titre,
 * distributeur, date de sortie, label Art et essai, nombre d'établissements
 * la première semaine.
 *
 * Définitions du CNC (feuille « Définitions ») : un film en première
 * exclusivité est un long métrage inédit en salles (pas de ressorties) ;
 * « ETAB. S1 » est le nombre d'établissements ayant projeté le film lors de
 * sa première semaine d'exploitation.
 *
 * Le fichier est un .xlsx (zip de XML, ≈ 15 Mo) : lu sans dépendance, avec zlib.
 * Mise à jour : annuelle côté CNC (mai). Relancer le script, puis commiter.
 * Node ≥ 18 (fetch natif).
 */

import { mkdir, writeFile } from "node:fs/promises";
import { brotliCompressSync, constants, inflateRawSync } from "node:zlib";

const JEU = "liste-des-films-en-premiere-exclusivite";
const PAGE_JEU = `https://www.data.gouv.fr/datasets/${JEU}`;
const SORTIE = new URL("../data/publiques/sorties-cnc.json.br", import.meta.url);
const DRY_RUN = process.argv.includes("--dry-run");

// En-têtes attendus (identiques sur toutes les feuilles au 2026-12-02)
const COLONNES = ["VISA", "TITRE", "DISTRIBUTEUR", "SORTIE", "ART ET ESSAI", "ETAB. S1"];

/** Fichiers d'une archive zip (méthodes « stocké » et « deflate ») */
function lireZip(buf) {
  let fin = buf.length - 22;
  while (fin >= 0 && buf.readUInt32LE(fin) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error("Archive zip illisible");
  const nb = buf.readUInt16LE(fin + 10);
  let p = buf.readUInt32LE(fin + 16);
  const fichiers = new Map();
  for (let i = 0; i < nb; i++) {
    const methode = buf.readUInt16LE(p + 10);
    const taille = buf.readUInt32LE(p + 20);
    const lgNom = buf.readUInt16LE(p + 28);
    const lgExtra = buf.readUInt16LE(p + 30);
    const lgComm = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const nom = buf.toString("utf8", p + 46, p + 46 + lgNom);
    const debut = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const brut = buf.subarray(debut, debut + taille);
    fichiers.set(nom, methode === 0 ? brut : inflateRawSync(brut));
    p += 46 + lgNom + lgExtra + lgComm;
  }
  return fichiers;
}

const entites = (s) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");

/** Numéro de série Excel → AAAA-MM-JJ */
function dateExcel(n) {
  const d = new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 86400000);
  return d.toISOString().slice(0, 10);
}

const propre = (s) => (s ?? "").replace(/\s+/g, " ").trim();

async function main() {
  const meta = await fetch(`https://www.data.gouv.fr/api/1/datasets/${JEU}/`).then((r) => {
    if (!r.ok) throw new Error(`data.gouv.fr ${r.status}`);
    return r.json();
  });
  if (!/lo|ouverte/i.test(meta.license ?? "")) throw new Error(`Licence inattendue : ${meta.license}`);
  // Deux ressources : la liste des films, et des statistiques (écartées)
  const ressource = meta.resources.find((r) => /liste/i.test(r.title ?? "") && !/statisti/i.test(r.title ?? ""));
  if (!ressource) throw new Error("Ressource « Liste des films en première exclusivité » introuvable");
  const rep = await fetch(ressource.url, { redirect: "follow" });
  if (!rep.ok) throw new Error(`xlsx ${rep.status}`);
  const zip = lireZip(Buffer.from(await rep.arrayBuffer()));

  const texte = (nom) => zip.get(nom)?.toString("utf8") ?? "";
  const partages = [...texte("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
    entites(m[1].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim()
  );
  const cibles = new Map(
    [...texte("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\b([^>]*)\/?>/g)].map((m) => [
      m[1].match(/Id="([^"]+)"/)?.[1],
      m[1].match(/Target="([^"]+)"/)?.[1],
    ])
  );

  const lignes = [];
  const feuilles = [];
  for (const m of texte("xl/workbook.xml").matchAll(/<sheet\b([^>]*)\/>/g)) {
    const nom = entites(m[1].match(/name="([^"]+)"/)?.[1] ?? "");
    if (!/^Sorties\d{4}$/.test(nom)) continue; // « Sommaire », « Définitions », feuilles techniques
    feuilles.push(nom);
    const cible = cibles.get(m[1].match(/r:id="([^"]+)"/)?.[1]);
    const xml = texte(`xl/${cible.replace(/^\/?(xl\/)?/, "")}`);
    let entete = null; // lettre de colonne → nom d'en-tête
    for (const ligne of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const cellules = {};
      for (const c of ligne[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const v = c[3]?.match(/<v>([^<]*)<\/v>/)?.[1] ?? c[3]?.match(/<t[^>]*>([^<]*)<\/t>/)?.[1];
        if (v === undefined) continue;
        cellules[c[1]] = /t="s"/.test(c[2]) ? partages[Number(v)] : entites(v);
      }
      if (!entete) {
        if (Object.values(cellules).includes("TITRE")) {
          entete = Object.fromEntries(Object.entries(cellules).map(([col, nomCol]) => [propre(nomCol), col]));
          const manquantes = COLONNES.filter((c) => !entete[c]);
          if (manquantes.length) throw new Error(`${nom} : colonnes absentes (${manquantes.join(", ")}) — le format du CNC a changé ?`);
        }
        continue;
      }
      const val = (col) => propre(cellules[entete[col]]);
      const titre = val("TITRE");
      const serie = Number(val("SORTIE"));
      if (!titre || !(serie > 30000)) continue;
      const visa = Number(val("VISA"));
      const etab = Number(val("ETAB. S1"));
      lignes.push({
        visa: visa > 0 ? visa : null,
        titre,
        distributeur: val("DISTRIBUTEUR"),
        sortie: dateExcel(serie),
        artEssai: /^oui$/i.test(val("ART ET ESSAI")),
        etab: etab > 0 ? etab : null,
      });
    }
    if (!entete) throw new Error(`${nom} : ligne d'en-tête introuvable`);
  }
  if (lignes.length < 15000) throw new Error(`Seulement ${lignes.length} films : le format du CNC a changé ?`);

  const donnees = {
    source: {
      jeu: "Liste des films en première exclusivité (CNC)",
      page: PAGE_JEU,
      licence: "Licence Ouverte",
      maj: (ressource.last_modified ?? meta.last_update ?? "").slice(0, 10),
      importeLe: new Date().toISOString().slice(0, 10),
    },
    visa: lignes.map((l) => l.visa),
    titre: lignes.map((l) => l.titre),
    distributeur: lignes.map((l) => l.distributeur),
    sortie: lignes.map((l) => l.sortie),
    artEssai: lignes.map((l) => (l.artEssai ? 1 : 0)),
    etab: lignes.map((l) => l.etab),
  };
  const br = brotliCompressSync(JSON.stringify(donnees), { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } });
  const annees = feuilles.map((f) => Number(f.slice(7)));
  console.log(
    `${lignes.length} films, ${Math.min(...annees)}-${Math.max(...annees)} ` +
      `(${lignes.filter((l) => !l.visa).length} sans visa). ` +
      `Mise à jour CNC : ${donnees.source.maj}. Fichier : ${(br.length / 1024).toFixed(0)} Ko.`
  );
  if (DRY_RUN) return;
  await mkdir(new URL(".", SORTIE), { recursive: true });
  await writeFile(SORTIE, br);
  console.log(`Écrit : ${SORTIE.pathname}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
