import { readFileSync } from "node:fs";
import path from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  construireIndex,
  formatDistributeur,
  phraseEtablissements,
  trouverSortie,
  type FichierSorties,
} from "./sorties";

type Ligne = [visa: number | null, titre: string, distributeur: string, sortie: string, artEssai: 0 | 1, etab: number | null];

/** Petit fichier au format de scripts/import-sorties-cnc.mjs */
function fichier(lignes: Ligne[]): FichierSorties {
  return {
    source: { jeu: "", page: "", licence: "", maj: "2026-05-13", importeLe: "2026-12-02" },
    visa: lignes.map((l) => l[0]),
    titre: lignes.map((l) => l[1]),
    distributeur: lignes.map((l) => l[2]),
    sortie: lignes.map((l) => l[3]),
    artEssai: lignes.map((l) => l[4]),
    etab: lignes.map((l) => l[5]),
  };
}

// Lignes recopiées du fichier du CNC (mise à jour du 13/05/2026)
const INDEX = construireIndex(
  fichier([
    [158738, "COMTE DE MONTE-CRISTO (LE)", "PATHE FILMS", "2024-06-28", 0, 723],
    [158568, "MÉTÉORS", "PYRAMIDE", "2025-10-08", 1, 189],
    [150985, "PARASITE", "LES BOOKMAKERS", "2019-06-05", 1, 199],
    [94183, "LES PARASITES", "UFD", "1999-01-20", 0, 166],
    [134185, "LES ENFANTS LOUPS", "EUROZOOM", "2012-08-29", 0, 49],
    // Visa mal attribué dans le fichier du CNC (c'est celui du Larbin)
    [157455, "KHOLOP - SON OF A RICH", "ARTHOUSE", "2024-03-06", 0, 12],
    [null, "VOUS N'ETES PAS SEULS", "LA NOUVELLE DIMENSION", "2025-10-08", 0, 1],
    // Deux homonymes sortis la même semaine (cas construit)
    [1, "JUMEAUX", "A", "2020-01-01", 0, 10],
    [2, "JUMEAUX", "B", "2020-01-03", 0, 20],
  ])
);

describe("trouverSortie", () => {
  it("rapproche par le visa et la date, même si le titre diffère", () => {
    const s = trouverSortie(INDEX, { titre: "Parasite", titreOriginal: "기생충", sortieSalleFR: "2019-06-05", visa: 150985 });
    expect(s).toEqual({ date: "2019-06-05", distributeur: "LES BOOKMAKERS", etablissements: 199, artEssai: true, visa: 150985 });
  });

  it("rapproche par le titre (article rejeté, accents) et la date, sans visa", () => {
    expect(trouverSortie(INDEX, { titre: "Le Comte de Monte-Cristo", sortieSalleFR: "2024-06-28" })?.etablissements).toBe(723);
    expect(trouverSortie(INDEX, { titre: "Météors", sortieSalleFR: "2025-10-08" })?.distributeur).toBe("PYRAMIDE");
  });

  it("exige la date à 7 jours près, même avec le bon visa", () => {
    expect(trouverSortie(INDEX, { titre: "Parasite", sortieSalleFR: "2019-06-20", visa: 150985 })).toBeNull();
  });

  it("garde une ligne au bon titre et à la bonne date malgré un autre visa (faute de frappe du CNC)", () => {
    expect(trouverSortie(INDEX, { titre: "Parasite", sortieSalleFR: "2019-06-05", visa: 114161 })?.etablissements).toBe(199);
  });

  it("titre plus long ou plus court : mots inclus à 3 jours près", () => {
    expect(trouverSortie(INDEX, { titre: "Les Enfants loups, Ame & Yuki", sortieSalleFR: "2012-08-29" })?.distributeur).toBe("EUROZOOM");
    expect(trouverSortie(INDEX, { titre: "Les Enfants loups, Ame & Yuki", sortieSalleFR: "2012-09-03" })).toBeNull();
    // Un seul mot significatif : pas assez sûr
    expect(trouverSortie(INDEX, { titre: "Parasite : la suite", sortieSalleFR: "2019-06-05" })).toBeNull();
  });

  it("n'accepte pas un visa mal attribué quand le titre ne correspond pas et que le film n'a pas ce visa", () => {
    expect(trouverSortie(INDEX, { titre: "Le Larbin", sortieSalleFR: "2024-03-06" })).toBeNull();
  });

  it("sans date française : date générale et titre identique exigé", () => {
    expect(trouverSortie(INDEX, { titre: "Météors", sortie: "2025-10-06" })?.etablissements).toBe(189);
    expect(trouverSortie(INDEX, { titre: "Meteors (titre de travail)", sortie: "2025-10-06", visa: 158568 })).toBeNull();
  });

  it("rien si deux candidats, si le film est absent ou sans date", () => {
    expect(trouverSortie(INDEX, { titre: "Jumeaux", sortieSalleFR: "2020-01-02" })).toBeNull();
    expect(trouverSortie(INDEX, { titre: "Inconnu", sortieSalleFR: "2020-01-02" })).toBeNull();
    expect(trouverSortie(INDEX, { titre: "Météors" })).toBeNull();
  });
});

describe("formatDistributeur", () => {
  it("met en forme les noms en majuscules", () => {
    expect(formatDistributeur("PARAMOUNT PICTURES FRANCE")).toBe("Paramount Pictures France");
    expect(formatDistributeur("UGC DISTRIBUTION")).toBe("UGC Distribution");
    expect(formatDistributeur("PATHE FILMS")).toBe("Pathé Films");
    expect(formatDistributeur("LES FILMS DU LOSANGE")).toBe("Les Films du Losange");
    expect(formatDistributeur("PAN-DISTRIBUTION")).toBe("Pan-Distribution");
    expect(formatDistributeur("AFMD")).toBe("AFMD");
    expect(formatDistributeur("THE JOKERS FILMS / LES BOOKMAKERS")).toBe("The Jokers Films / Les Bookmakers");
    expect(formatDistributeur("SOCIETE D’EXPLOITATION DES FILMS MAJESTIC")).toBe("Société d’Exploitation des Films Majestic");
  });

  it("retire les formes juridiques et les espaces en trop", () => {
    expect(formatDistributeur("UNIVERSAL PICTURES INTERNATIONAL FRANCE SAS")).toBe("Universal Pictures International France");
    expect(formatDistributeur("TWENTIETH CENTURY FOX FRANCE INC   ")).toBe("Twentieth Century Fox France");
    expect(formatDistributeur("SONY PICTURES RELEASING (FRANCE)")).toBe("Sony Pictures Releasing (France)");
  });

  it("utilise le nom courant des distributeurs connus", () => {
    expect(formatDistributeur("SOCIETE NOUVELLE DE DISTRIBUTION")).toBe("SND");
    expect(formatDistributeur("STUDIOCANAL")).toBe("StudioCanal");
    expect(formatDistributeur("JOUR 2 FETE")).toBe("Jour2Fête");
  });
});

describe("phraseEtablissements", () => {
  it("accorde le pluriel", () => {
    expect(phraseEtablissements(1)).toBe("1 cinéma la première semaine");
    expect(phraseEtablissements(687)).toBe("687 cinémas la première semaine");
    expect(phraseEtablissements(1024)).toBe("1 024 cinémas la première semaine");
  });
});

// Fiches témoins sur le vrai fichier ; dates de sortie en France relevées sur TMDB le 2026-12-02
describe("fichier réel du CNC", () => {
  const brut = readFileSync(path.join(__dirname, "..", "data", "publiques", "sorties-cnc.json.br"));
  const vrai = construireIndex(JSON.parse(brotliDecompressSync(brut).toString("utf-8")) as FichierSorties);

  it.each([
    ["Un p'tit truc en plus", "2024-05-01", 157339, "PAN-DISTRIBUTION", 478],
    ["Le Comte de Monte-Cristo", "2024-06-28", 158738, "PATHE FILMS", 723],
    ["Iron Man", "2008-04-30", 119820, "SOCIETE NOUVELLE DE DISTRIBUTION", 618],
    ["Avatar : La Voie de l'eau", "2022-12-14", 158274, "THE WALT DISNEY COMPANY FRANCE", 821],
    ["Bienvenue chez les Ch'tis", "2008-02-27", 117982, "PATHE DISTRIBUTION", 809],
    ["Star Wars : Le Réveil de la Force", "2015-12-16", 143529, "THE WALT DISNEY COMPANY FRANCE", 863],
  ])("%s", (titre, sortieSalleFR, visa, distributeur, etab) => {
    const s = trouverSortie(vrai, { titre, sortieSalleFR, visa });
    expect(s?.distributeur).toBe(distributeur);
    expect(s?.etablissements).toBe(etab);
    expect(s?.date).toBe(sortieSalleFR);
  });

  it("Météors (absent du fichier des visas) par le titre et la date", () => {
    expect(trouverSortie(vrai, { titre: "Météors", sortieSalleFR: "2025-10-08", visa: null })?.distributeur).toBe("PYRAMIDE");
  });

  it("Terra Willy : visa différent d'un chiffre entre les deux fichiers du CNC", () => {
    expect(trouverSortie(vrai, { titre: "Terra Willy, planète inconnue", sortieSalleFR: "2019-04-03", visa: 114161 })?.etablissements).toBe(317);
  });

  it("Astérix & Obélix : L'Empire du Milieu (titre écrit autrement, sans visa)", () => {
    expect(trouverSortie(vrai, { titre: "Astérix & Obélix : L'Empire du Milieu", sortieSalleFR: "2023-02-01", visa: null })?.etablissements).toBe(935);
  });

  it("Parasite : Art et essai", () => {
    expect(trouverSortie(vrai, { titre: "Parasite", sortieSalleFR: "2019-06-05", visa: 150985 })?.artEssai).toBe(true);
  });

  it("films sortis en 2026 ou avant 1996 : rien", () => {
    expect(trouverSortie(vrai, { titre: "La Maison des Femmes", sortieSalleFR: "2026-03-04", visa: null })).toBeNull();
    expect(trouverSortie(vrai, { titre: "La Maison du docteur Edwardes", sortieSalleFR: "1948-03-19", visa: null })).toBeNull();
  });
});
