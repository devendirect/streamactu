/**
 * Budget (devis) et coproduction des films agréés par le CNC (depuis 2001) :
 * rapprochement d'une fiche film TMDB et mise en forme. Module pur, testé ;
 * le chargement est dans lib/agrees-donnees.ts.
 *
 * Le fichier n'a ni identifiant TMDB ni date de sortie : pas de rapprochement
 * par le titre. Le n° de visa vient du fichier des visas (lib/visas.ts) ou de
 * la ligne de sortie en salle (lib/sorties.ts), puis le réalisateur doit
 * concorder (un même visa figure parfois sur deux films : La Zone et La Nuit
 * du 12). Plus d'un candidat → rien (un film agréé deux fois : Mon amour).
 *
 * « DEVIS » est le budget prévu au moment de l'agrément, pas le coût final :
 * l'affichage doit le dire.
 */

import { motsRealisation, normaliser } from "./visas";

/** Fichier écrit par scripts/import-agrees-cnc.mjs (rangé par colonne) */
export interface FichierAgrees {
  source: { jeu: string; page: string; licence: string; maj: string; importeLe: string };
  visa: number[];
  titre: string[];
  realisateur: string[];
  devis: (number | null)[];
  nationalite: string[];
  annee: number[];
  payant: string[];
  clair: string[];
  aides: string[];
}

export interface PartPays {
  pays: string;
  /** Pourcentage */
  part: number;
}

export interface Agrement {
  /** Devis en euros */
  devis: number | null;
  /** Année d'agrément */
  annee: number;
  /** null si la nationalité n'a pas pu être lue sans doute */
  nationalites: PartPays[] | null;
}

interface LigneAgrement extends Agrement {
  realisation: Set<string>;
}

export type IndexAgrees = Map<number, LigneAgrement[]>;

export function construireIndex(f: FichierAgrees): IndexAgrees {
  const index: IndexAgrees = new Map();
  for (let i = 0; i < f.visa.length; i++) {
    const l: LigneAgrement = {
      devis: f.devis[i],
      annee: f.annee[i],
      nationalites: lireNationalites(f.nationalite[i]),
      realisation: motsRealisation(f.realisateur[i]),
    };
    const liste = index.get(f.visa[i]);
    if (liste) liste.push(l);
    else index.set(f.visa[i], [l]);
  }
  return index;
}

export interface FilmARapprocher {
  /** N° de visa connus pour le film (fichier des visas, ligne de sortie) */
  visas: (number | null | undefined)[];
  realisateurs: string[];
}

/** Agrément du film, ou null si absent, réalisateur différent ou ambigu */
export function trouverAgrement(index: IndexAgrees, film: FilmARapprocher): Agrement | null {
  const motsFilm = film.realisateurs.map(motsRealisation).filter((m) => m.size > 0);
  if (!motsFilm.length) return null;
  const candidats = new Set<LigneAgrement>();
  for (const v of new Set(film.visas)) {
    if (!v) continue;
    for (const l of index.get(v) ?? []) {
      if (motsFilm.some((mots) => [...mots].some((m) => l.realisation.has(m)))) candidats.add(l);
    }
  }
  if (candidats.size !== 1) return null;
  const [l] = candidats;
  return { devis: l.devis, annee: l.annee, nationalites: l.nationalites };
}

// Noms de pays tels que saisis par le CNC (abrégés, majuscules, sans accents) → nom affiché
const PAYS: Record<string, string> = {};
for (const [nom, variantes] of Object.entries({
  France: ["fr", "france"],
  Belgique: ["be", "bel", "belg", "belgique"],
  Allemagne: ["all", "allemagne"],
  Italie: ["it", "italie"],
  "Royaume-Uni": ["gb", "grande bretagne", "r u", "royaume uni"],
  Suisse: ["suisse"],
  Espagne: ["es", "esp", "espagne"],
  Canada: ["can", "canada"],
  Luxembourg: ["lux", "luxembourg"],
  Grèce: ["grece"],
  Israël: ["isr", "israel"],
  Portugal: ["port", "portugal"],
  Tunisie: ["tunisie"],
  Roumanie: ["roum", "roumanie"],
  Maroc: ["maroc"],
  "Pays-Bas": ["pays bas"],
  Brésil: ["bresil"],
  Suède: ["suede"],
  Pologne: ["pol", "pologne"],
  Turquie: ["turquie", "turquiee"],
  Autriche: ["autriche"],
  Danemark: ["dan", "danemark"],
  Bulgarie: ["bulg", "bulgarie"],
  Liban: ["liban"],
  Russie: ["russie"],
  Chili: ["chili"],
  Colombie: ["colombie"],
  Argentine: ["arg", "argentine"],
  Algérie: ["algerie"],
  Serbie: ["serbie"],
  Chine: ["chine"],
  Lituanie: ["lituanie"],
  Géorgie: ["georgie"],
  Irlande: ["irl", "irlande"],
  Hongrie: ["hongrie"],
  Norvège: ["norv", "norvege"],
  Croatie: ["croatie"],
  Inde: ["inde"],
  Sénégal: ["senegal"],
  Islande: ["islande"],
  "Burkina Faso": ["burkina faso"],
  "République tchèque": ["republique tcheque", "rep tch", "rep tcheque", "rep tcheq"],
  Mexique: ["mex", "mexique"],
  Lettonie: ["lettonie"],
  Slovaquie: ["slovaquie"],
  Ukraine: ["ukraine"],
  Slovénie: ["slovenie"],
  Palestine: ["palestine"],
  Finlande: ["fin", "finlande"],
  Chypre: ["chypre"],
  Estonie: ["estonie"],
  Arménie: ["armenie"],
  Égypte: ["egypte"],
  Cambodge: ["cambodge"],
  "Afrique du Sud": ["afrique du sud", "af du sud"],
  Cameroun: ["cameroun"],
  "Côte d’Ivoire": ["cote d ivoire"],
  "Bosnie-Herzégovine": ["bosnie", "bosnie herz", "bosnie herzegovine"],
  Albanie: ["albanie"],
  "Macédoine du Nord": ["macedoine", "macedoine du n"],
  Australie: ["australie"],
  "Corée du Sud": ["coree", "republique de coree du sud"],
  "États-Unis": ["etats unis"],
  Kirghizistan: ["kirghiztan", "kirghizistan"],
  Yougoslavie: ["yougoslavie"],
  Taïwan: ["taiwan"],
  Équateur: ["equateur"],
  Malaisie: ["malaisie"],
  Monténégro: ["montenegro"],
  Bolivie: ["bolivie"],
  Kosovo: ["kosovo"],
  Uruguay: ["uruguay"],
  Mongolie: ["mongolie"],
  Vatican: ["vatican"],
  "Nouvelle-Zélande": ["nouvelle zelande"],
  Philippines: ["philippines"],
  Mozambique: ["mozambique"],
  Cuba: ["cuba"],
  Mali: ["mali"],
  Kazakhstan: ["kazakhstan"],
  Japon: ["japon"],
  "Hong Kong": ["hong kong"],
  Namibie: ["namibie"],
  Syrie: ["syrie"],
  Guinée: ["guinee"],
})) {
  for (const v of variantes) PAYS[v] = nom;
}

/**
 * « Fr-100 », « FRANCE-100 », « It-90 / Fr-10 », « Suède-58 / Allemagne-21 / Fr-20 »
 * → parts par pays, de la plus grande à la plus petite. null si un pays est
 * inconnu ou si le total sort de 95-101 (le CNC tronque les parts : « Fr-62 /
 * Belgique-24 / Luxembourg-10 » fait 96).
 */
export function lireNationalites(brut: string): PartPays[] | null {
  const parts: PartPays[] = [];
  for (const morceau of brut.split("/")) {
    if (!morceau.trim()) continue; // « It-93 / Fr-7 / / »
    const m = morceau.trim().match(/^(.+?)\s*-\s*(\d+(?:[.,]\d+)?)\s*%?$/);
    if (!m) return null;
    const pays = PAYS[normaliser(m[1])];
    const part = Number(m[2].replace(",", "."));
    if (!pays || !(part > 0)) return null;
    const deja = parts.find((p) => p.pays === pays);
    if (deja) deja.part += part;
    else parts.push({ pays, part });
  }
  const total = parts.reduce((s, p) => s + p.part, 0);
  if (!parts.length || total < 95 || total > 101) return null;
  return parts.sort((a, b) => b.part - a.part);
}

/** « France 60 %, Belgique 40 % » ; null pour un film 100 % d'un seul pays */
export function phraseCoproduction(parts: PartPays[] | null): string | null {
  if (!parts || parts.length < 2) return null;
  return parts.map((p) => `${p.pays} ${p.part.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`).join(", ");
}

/** 6 712 345 → « 6,7 M€ » ; 197 000 000 → « 197 M€ » ; 856 347 → « 856 000 € » */
export function formatDevis(euros: number): string {
  if (euros >= 1_000_000) {
    const m = euros / 1_000_000;
    return `${m.toLocaleString("fr-FR", { maximumFractionDigits: m >= 100 ? 0 : 1 })} M€`;
  }
  return `${(Math.round(euros / 1000) * 1000).toLocaleString("fr-FR")} €`;
}
