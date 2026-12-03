/**
 * Sortie en salle en France (CNC, liste des films en première exclusivité
 * depuis 1996) : rapprochement d'une fiche film TMDB et mise en forme.
 * Module pur, testé ; le chargement est dans lib/sorties-donnees.ts.
 *
 * Le fichier du CNC n'a ni identifiant TMDB ni réalisateur, mais il a le
 * n° de visa et la date de sortie exacte. Règles (lot 0 bis du plan des
 * données publiques : ≈ 2 % de visas mal attribués dans ce fichier) :
 * - la date de sortie doit concorder à 7 jours près avec la sortie en salle
 *   en France de TMDB (type 3), toujours ;
 * - et le n° de visa doit être celui du film (rapproché par lib/visas.ts),
 *   ou le titre identique (article rejeté remis en tête),
 *   ou, à 3 jours près, les mots significatifs de l'un tous dans l'autre
 *   (« LES ENFANTS LOUPS » ⊂ « Les Enfants loups, Ame & Yuki »), comme au lot 1 ;
 * - un n° de visa différent n'écarte pas une ligne au bon titre et à la bonne
 *   date : les deux fichiers du CNC ont des fautes de frappe (Terra Willy :
 *   114 161 d'un côté, 144 161 de l'autre) ;
 * - sans date française chez TMDB : date générale, titre identique exigé.
 * Plus d'un candidat → rien.
 */

import { titreCnc } from "./entrees";
import { normaliser } from "./visas";

/** Fichier écrit par scripts/import-sorties-cnc.mjs (rangé par colonne) */
export interface FichierSorties {
  source: { jeu: string; page: string; licence: string; maj: string; importeLe: string };
  visa: (number | null)[];
  titre: string[];
  distributeur: string[];
  sortie: string[];
  artEssai: number[];
  etab: (number | null)[];
}

export interface SortieSalle {
  /** AAAA-MM-JJ */
  date: string;
  /** Nom tel qu'écrit par le CNC (majuscules) : passer par formatDistributeur */
  distributeur: string;
  /** Établissements ayant projeté le film la première semaine */
  etablissements: number | null;
  artEssai: boolean;
  /** N° de visa de la ligne (sert à retrouver l'agrément, lib/agrees.ts) */
  visa: number | null;
}

interface LigneSortie extends SortieSalle {
  titre: string;
  mots: Set<string>;
}

export interface IndexSorties {
  parVisa: Map<number, LigneSortie[]>;
  parTitre: Map<string, LigneSortie[]>;
  /** Par mot significatif, pour la règle des mots inclus */
  parMot: Map<string, LigneSortie[]>;
}

const MOTS_VIDES = new Set(["le", "la", "les", "l", "un", "une", "des", "de", "du", "d", "et", "a", "the", "of"]);

function motsSignificatifs(titreNormalise: string): Set<string> {
  return new Set(titreNormalise.split(" ").filter((m) => m && !MOTS_VIDES.has(m)));
}

const inclus = (a: Set<string>, b: Set<string>) => [...a].every((m) => b.has(m));

function ajouter<K>(m: Map<K, LigneSortie[]>, cle: K, l: LigneSortie) {
  const liste = m.get(cle);
  if (liste) liste.push(l);
  else m.set(cle, [l]);
}

export function construireIndex(f: FichierSorties): IndexSorties {
  const index: IndexSorties = { parVisa: new Map(), parTitre: new Map(), parMot: new Map() };
  for (let i = 0; i < f.titre.length; i++) {
    const l: LigneSortie = {
      visa: f.visa[i],
      titre: titreCnc(f.titre[i]),
      mots: new Set(),
      date: f.sortie[i],
      distributeur: f.distributeur[i],
      etablissements: f.etab[i],
      artEssai: f.artEssai[i] === 1,
    };
    l.mots = motsSignificatifs(l.titre);
    if (l.visa) ajouter(index.parVisa, l.visa, l);
    if (l.titre) ajouter(index.parTitre, l.titre, l);
    for (const m of l.mots) ajouter(index.parMot, m, l);
  }
  return index;
}

export interface FilmARapprocher {
  titre: string;
  titreOriginal?: string;
  /** Première sortie en salle en France, AAAA-MM-JJ (TMDB, type 3) */
  sortieSalleFR?: string;
  /** Sortie TMDB générale : seulement en repli, titre identique exigé */
  sortie?: string;
  /** N° de visa du film, s'il a été rapproché du fichier des visas */
  visa?: number | null;
}

function ecartJours(a: string, b: string): number {
  return Math.abs(Date.parse(`${a}T12:00:00Z`) - Date.parse(`${b}T12:00:00Z`)) / 86400000;
}

/** Sortie en salle du film, ou null si absente ou ambiguë */
export function trouverSortie(index: IndexSorties, film: FilmARapprocher): SortieSalle | null {
  const repli = !film.sortieSalleFR;
  const reference = film.sortieSalleFR ?? film.sortie;
  if (!reference) return null;
  const titres = new Set([film.titre, film.titreOriginal ?? ""].map(normaliser).filter(Boolean));

  const motsFilm = [...titres].map(motsSignificatifs).filter((m) => m.size >= 2);

  const candidats = new Set<LigneSortie>();
  if (film.visa) for (const l of index.parVisa.get(film.visa) ?? []) candidats.add(l);
  for (const t of titres) for (const l of index.parTitre.get(t) ?? []) candidats.add(l);
  // Lignes qui partagent au moins un mot (la date les filtre ensuite)
  for (const mots of motsFilm) for (const m of mots) for (const l of index.parMot.get(m) ?? []) candidats.add(l);

  const retenus = [...candidats].filter((l) => {
    const ecart = ecartJours(l.date, reference);
    if (ecart > 7) return false;
    if (titres.has(l.titre)) return true;
    if (repli) return false;
    if (film.visa && l.visa === film.visa) return true;
    return (
      ecart <= 3 &&
      l.mots.size >= 2 &&
      motsFilm.some((mots) => inclus(mots, l.mots) || inclus(l.mots, mots))
    );
  });
  if (retenus.length !== 1) return null;
  const [l] = retenus;
  return { date: l.date, distributeur: l.distributeur, etablissements: l.etablissements, artEssai: l.artEssai, visa: l.visa };
}

// Noms courants des distributeurs les plus fréquents (sinon : mise en forme générique)
const NOMS: Record<string, string> = {
  "SOCIETE NOUVELLE DE DISTRIBUTION": "SND",
  STUDIOCANAL: "StudioCanal",
  "METROPOLITAN FILMEXPORT": "Metropolitan FilmExport",
  "EUROPACORP DISTRIBUTION": "EuropaCorp Distribution",
  "JOUR 2 FETE": "Jour2Fête",
  "MK2 FILMS": "mk2 Films",
  "MK2 DIFFUSION": "mk2 Diffusion",
};

// Sigles gardés en majuscules
const SIGLES = new Set(["AFMD", "UGC", "UFD", "ARP", "KMBO", "TFM", "AMLF", "BAC", "CTV", "UFO", "TF1", "CGR", "SND", "MK2", "TMC", "CNC", "USA", "UK", "II", "III"]);

// Mots dont l'accent a été perdu dans la saisie du CNC
const ACCENTS: Record<string, string> = {
  PATHE: "Pathé",
  SOCIETE: "Société",
  FETE: "Fête",
  CINEMA: "Cinéma",
  CINEMAS: "Cinémas",
  EDITIONS: "Éditions",
  EPICENTRE: "Épicentre",
  ETOILE: "Étoile",
  PREMIERE: "Première",
  CREATIONS: "Créations",
  ECRAN: "Écran",
  ECRANS: "Écrans",
  CINE: "Ciné",
};

const PETITS_MOTS = new Set(["de", "du", "des", "la", "le", "les", "et", "en", "of", "a", "au", "aux"]);

// Formes juridiques en fin de nom, sans intérêt pour le lecteur
const FORME_JURIDIQUE = /[\s,]+(SAS|SA|SARL|INC|LTD|LLC|EURL)\.?$/i;

function motCapitalise(mot: string, premier: boolean): string {
  if (SIGLES.has(mot)) return mot;
  if (ACCENTS[mot]) return ACCENTS[mot];
  const bas = mot.toLowerCase();
  if (!premier && PETITS_MOTS.has(bas)) return bas;
  // « D’EXPLOITATION » → « d’Exploitation » ; « PAN-DISTRIBUTION » → « Pan-Distribution »
  const elision = bas.match(/^([dl])['’](.+)$/);
  if (elision) return `${premier ? elision[1].toUpperCase() : elision[1]}’${motCapitalise(elision[2].toUpperCase(), true)}`;
  return bas.replace(/(^|[-(])(\p{L})/gu, (_, sep: string, c: string) => sep + c.toUpperCase());
}

/** « PARAMOUNT PICTURES FRANCE » → « Paramount Pictures France » ; « UGC DISTRIBUTION » → « UGC Distribution » */
export function formatDistributeur(nom: string): string {
  let n = nom.replace(/\s+/g, " ").trim();
  while (FORME_JURIDIQUE.test(n)) n = n.replace(FORME_JURIDIQUE, "");
  if (NOMS[n]) return NOMS[n];
  // Déjà en minuscules (saisie récente) : on n'y touche pas
  if (n !== n.toUpperCase()) return n;
  return n
    .split(" ")
    // Un nouveau nom commence après « / » (« THE JOKERS FILMS / LES BOOKMAKERS »)
    .map((mot, i, mots) => motCapitalise(mot, i === 0 || mots[i - 1] === "/"))
    .join(" ");
}

/** 687 → « 687 cinémas la première semaine » ; 1 → « 1 cinéma la première semaine » */
export function phraseEtablissements(n: number): string {
  return `${n.toLocaleString("fr-FR")} cinéma${n > 1 ? "s" : ""} la première semaine`;
}
