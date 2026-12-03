/**
 * Import de la liste des films cinématographiques agréés (CNC, data.gouv.fr,
 * Licence Ouverte) :
 *   node scripts/import-agrees-cnc.mjs            télécharge et écrit le fichier
 *   node scripts/import-agrees-cnc.mjs --dry-run  affiche le bilan sans rien écrire
 *
 * Sortie : data/publiques/agrees-cnc.json.br, lu côté serveur par
 * lib/agrees-donnees.ts. Une ligne par film agréé depuis 2001 (une feuille
 * Excel par année d'agrément) : n° de visa, titre, réalisateur, devis (budget
 * prévu au moment de l'agrément, en euros), nationalités et parts, et les
 * colonnes de financement gardées telles quelles (chaînes, aides) en
 * attendant d'en lire le sens dans le bilan du CNC.
 *
 * Trois variantes d'en-têtes (2001-2018 « PAYANTE », 2019-2021 avec « BONUS
 * PARITE », 2022-2025 « PAYANT ») : les colonnes sont trouvées par leur nom.
 * Feuille 2001 : devis convertis des francs, en décimales → arrondis à l'euro.
 *
 * Le fichier est un .xlsx (zip de XML) : lu sans dépendance, avec zlib.
 * Mise à jour : annuelle côté CNC (juillet). Relancer le script, puis commiter.
 * Node ≥ 18 (fetch natif).
 */

import { mkdir, writeFile } from "node:fs/promises";
import { brotliCompressSync, constants, inflateRawSync } from "node:zlib";

const JEU = "liste-des-films-cinematographiques-agrees";
const PAGE_JEU = `https://www.data.gouv.fr/datasets/${JEU}`;
const SORTIE = new URL("../data/publiques/agrees-cnc.json.br", import.meta.url);
const DRY_RUN = process.argv.includes("--dry-run");

// En-têtes exigés ; « PAYANT » s'écrit « PAYANTE » jusqu'en 2018
const COLONNES = ["VISA", "TITRE", "REALISATEUR", "DEVIS", "NATIONALITE", "CLAIR", "SOFICA", "CREDIT D'IMPOT", "AIDE REGIONALE"];
const ALIAS = { PAYANTE: "PAYANT" };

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

const propre = (s) => (s ?? "").replace(/\s+/g, " ").trim();

async function main() {
  const meta = await fetch(`https://www.data.gouv.fr/api/1/datasets/${JEU}/`).then((r) => {
    if (!r.ok) throw new Error(`data.gouv.fr ${r.status}`);
    return r.json();
  });
  if (!/lo|ouverte/i.test(meta.license ?? "")) throw new Error(`Licence inattendue : ${meta.license}`);
  // Deux ressources : la liste des films agréés, et les premiers films (lien cassé : écarté)
  const ressource = meta.resources.find((r) => /agr/i.test(r.title ?? "") && !/premier/i.test(r.title ?? ""));
  if (!ressource) throw new Error("Ressource « Liste des films agréés » introuvable");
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
  const annees = [];
  for (const m of texte("xl/workbook.xml").matchAll(/<sheet\b([^>]*)\/>/g)) {
    const nom = entites(m[1].match(/name="([^"]+)"/)?.[1] ?? "").trim();
    if (!/^\d{4}$/.test(nom)) continue; // « Sommaire »
    const annee = Number(nom);
    annees.push(annee);
    const cible = cibles.get(m[1].match(/r:id="([^"]+)"/)?.[1]);
    const xml = texte(`xl/${cible.replace(/^\/?(xl\/)?/, "")}`);
    let entete = null; // nom d'en-tête → lettre de colonne
    for (const ligne of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const cellules = {};
      for (const c of ligne[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const v = c[3]?.match(/<v>([^<]*)<\/v>/)?.[1] ?? c[3]?.match(/<t[^>]*>([^<]*)<\/t>/)?.[1];
        if (v === undefined) continue;
        cellules[c[1]] = /t="s"/.test(c[2]) ? partages[Number(v)] : entites(v);
      }
      if (!entete) {
        if (Object.values(cellules).some((v) => propre(v) === "TITRE")) {
          entete = Object.fromEntries(
            Object.entries(cellules).map(([col, nomCol]) => [ALIAS[propre(nomCol)] ?? propre(nomCol), col])
          );
          const manquantes = [...COLONNES, "PAYANT"].filter((c) => !entete[c]);
          if (manquantes.length) throw new Error(`${nom} : colonnes absentes (${manquantes.join(", ")}) — le format du CNC a changé ?`);
        }
        continue;
      }
      const val = (col) => propre(cellules[entete[col]]);
      const titre = val("TITRE");
      const visa = Number(val("VISA"));
      const devis = Number(val("DEVIS"));
      if (!titre || !(visa > 0)) continue;
      lignes.push({
        visa,
        titre,
        realisateur: val("REALISATEUR"),
        devis: devis > 0 ? Math.round(devis) : null,
        nationalite: val("NATIONALITE"),
        annee,
        payant: val("PAYANT"),
        clair: val("CLAIR"),
        aides: [val("SOFICA") && "sofica", val("CREDIT D'IMPOT") && "credit", val("AIDE REGIONALE") && "region"].filter(Boolean).join(" "),
      });
    }
    if (!entete) throw new Error(`${nom} : ligne d'en-tête introuvable`);
  }
  if (lignes.length < 6000) throw new Error(`Seulement ${lignes.length} films : le format du CNC a changé ?`);

  const donnees = {
    source: {
      jeu: "Liste des films cinématographiques agréés (CNC)",
      page: PAGE_JEU,
      licence: "Licence Ouverte",
      maj: (ressource.last_modified ?? meta.last_update ?? "").slice(0, 10),
      importeLe: new Date().toISOString().slice(0, 10),
    },
    visa: lignes.map((l) => l.visa),
    titre: lignes.map((l) => l.titre),
    realisateur: lignes.map((l) => l.realisateur),
    devis: lignes.map((l) => l.devis),
    nationalite: lignes.map((l) => l.nationalite),
    annee: lignes.map((l) => l.annee),
    // Pas encore affichés (sens à lire dans le bilan du CNC)
    payant: lignes.map((l) => l.payant),
    clair: lignes.map((l) => l.clair),
    aides: lignes.map((l) => l.aides),
  };
  const br = brotliCompressSync(JSON.stringify(donnees), { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } });
  console.log(
    `${lignes.length} films agréés, ${Math.min(...annees)}-${Math.max(...annees)} ` +
      `(${lignes.filter((l) => !l.devis).length} sans devis). ` +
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
