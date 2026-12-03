import { readFileSync } from "node:fs";
import path from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  construireIndex,
  formatDevis,
  lireNationalites,
  phraseCoproduction,
  trouverAgrement,
  type FichierAgrees,
} from "./agrees";

type Ligne = [visa: number, titre: string, realisateur: string, devis: number | null, nationalite: string, annee: number];

/** Petit fichier au format de scripts/import-agrees-cnc.mjs */
function fichier(lignes: Ligne[]): FichierAgrees {
  return {
    source: { jeu: "", page: "", licence: "", maj: "2026-07-08", importeLe: "2026-12-03" },
    visa: lignes.map((l) => l[0]),
    titre: lignes.map((l) => l[1]),
    realisateur: lignes.map((l) => l[2]),
    devis: lignes.map((l) => l[3]),
    nationalite: lignes.map((l) => l[4]),
    annee: lignes.map((l) => l[5]),
    payant: lignes.map(() => ""),
    clair: lignes.map(() => ""),
    aides: lignes.map(() => ""),
  };
}

// Lignes recopiées du fichier du CNC (mise à jour du 08/07/2026)
const INDEX = construireIndex(
  fichier([
    [157339, "Un p'tit truc en plus", "SOLARO Victor Artus", 6714614, "Fr-100", 2023],
    [158738, "Comte de Monte-Cristo (Le)", "DELAPORTE Matthieu / DE LA PATELLIÈRE Alexandre", 42905442, "Fr-100", 2023],
    // Même visa pour deux films dans le fichier du CNC
    [155827, "Zone (La)", "DKHILI Lassaad", 433077, "Tunisie-68 / Fr-19 / All-14", 2022],
    [155827, "Nuit du 12 (La)", "MOLL Dominik", 4122072, "Fr-90 / Be-10", 2021],
    // Même film agréé deux fois
    [125891, "Mon amour", "TEBOUL David", 371310, "Fr-100", 2015],
    [125891, "MON AMOUR", "TEBOUL David", 655183, "FRANCE-100", 2011],
  ])
);

describe("trouverAgrement", () => {
  it("rapproche par le visa et le réalisateur", () => {
    expect(trouverAgrement(INDEX, { visas: [157339], realisateurs: ["Artus"] })).toEqual({
      devis: 6714614,
      annee: 2023,
      nationalites: [{ pays: "France", part: 100 }],
    });
    expect(trouverAgrement(INDEX, { visas: [null, 158738], realisateurs: ["Alexandre de La Patellière", "Matthieu Delaporte"] })?.devis).toBe(42905442);
  });

  it("exige le réalisateur", () => {
    expect(trouverAgrement(INDEX, { visas: [157339], realisateurs: ["Luc Besson"] })).toBeNull();
    expect(trouverAgrement(INDEX, { visas: [157339], realisateurs: [] })).toBeNull();
  });

  it("départage deux films au même visa par le réalisateur", () => {
    expect(trouverAgrement(INDEX, { visas: [155827], realisateurs: ["Dominik Moll"] })?.annee).toBe(2021);
    expect(trouverAgrement(INDEX, { visas: [155827], realisateurs: ["Lassaad Dkhili"] })?.annee).toBe(2022);
  });

  it("rien si le film est agréé deux fois, sans visa ou absent", () => {
    expect(trouverAgrement(INDEX, { visas: [125891], realisateurs: ["David Teboul"] })).toBeNull();
    expect(trouverAgrement(INDEX, { visas: [null, undefined], realisateurs: ["Artus"] })).toBeNull();
    expect(trouverAgrement(INDEX, { visas: [999999], realisateurs: ["Artus"] })).toBeNull();
  });

  it("les deux visas connus (fichier des visas et ligne de sortie) peuvent être identiques", () => {
    expect(trouverAgrement(INDEX, { visas: [157339, 157339], realisateurs: ["Artus"] })?.devis).toBe(6714614);
  });
});

describe("lireNationalites", () => {
  it("lit les abréviations, les majuscules et les accents perdus", () => {
    expect(lireNationalites("Fr-100")).toEqual([{ pays: "France", part: 100 }]);
    expect(lireNationalites("FRANCE-100")).toEqual([{ pays: "France", part: 100 }]);
    expect(lireNationalites("It-90 / Fr-10")).toEqual([
      { pays: "Italie", part: 90 },
      { pays: "France", part: 10 },
    ]);
    expect(lireNationalites("SUEDE-66 / NORVEGE-12 / ALLEMAGNE-10 / FRANCE-10")?.map((p) => p.pays)).toEqual([
      "Suède",
      "Norvège",
      "Allemagne",
      "France",
    ]);
    expect(lireNationalites("POLOGNE -69 / FRANCE-16 / PORTUGAL-13")?.[0]).toEqual({ pays: "Pologne", part: 69 });
    expect(lireNationalites("It-93 / Fr-7 / /")?.length).toBe(2);
  });

  it("accepte les parts tronquées par le CNC, pas un total faux ni un pays inconnu", () => {
    expect(lireNationalites("Fr-62 / Belgique-24 / Luxembourg-10")?.length).toBe(3);
    expect(lireNationalites("Belgique-45 / Fr-57")).toBeNull();
    expect(lireNationalites("Fr-50 / Atlantide-50")).toBeNull();
    expect(lireNationalites("")).toBeNull();
  });
});

describe("phraseCoproduction", () => {
  it("seulement quand plusieurs pays", () => {
    expect(phraseCoproduction(lireNationalites("Fr-90 / Be-10"))).toBe("France 90 %, Belgique 10 %");
    expect(phraseCoproduction(lireNationalites("Fr-100"))).toBeNull();
    expect(phraseCoproduction(null)).toBeNull();
  });
});

describe("formatDevis", () => {
  it("en millions au-dessus d'un million, arrondi au millier en dessous", () => {
    expect(formatDevis(6714614)).toBe("6,7 M€");
    expect(formatDevis(42905442)).toBe("42,9 M€");
    expect(formatDevis(4500000)).toBe("4,5 M€");
    expect(formatDevis(3000000)).toBe("3 M€");
    expect(formatDevis(197000000)).toBe("197 M€");
    expect(formatDevis(856347).replace(/\s/g, " ")).toBe("856 000 €");
  });
});

// Fiches témoins sur le vrai fichier
describe("fichier réel du CNC", () => {
  const brut = readFileSync(path.join(__dirname, "..", "data", "publiques", "agrees-cnc.json.br"));
  const vrai = construireIndex(JSON.parse(brotliDecompressSync(brut).toString("utf-8")) as FichierAgrees);

  it.each([
    ["Un p'tit truc en plus", 157339, ["Artus"], 6714614, 2023],
    ["Le Comte de Monte-Cristo", 158738, ["Matthieu Delaporte", "Alexandre de La Patellière"], 42905442, 2023],
    ["Météors", 158568, ["Hubert Charuel"], 4500000, 2024],
    ["La Dernière Lettre (feuille 2001, convertie des francs)", 87959, ["Frederick Wiseman"], 856347, 2001],
  ])("%s", (_titre, visa, realisateurs, devis, annee) => {
    const a = trouverAgrement(vrai, { visas: [visa], realisateurs });
    expect(a?.devis).toBe(devis);
    expect(a?.annee).toBe(annee);
  });

  it("toutes les nationalités sont lisibles, sauf deux saisies fautives", () => {
    const f = JSON.parse(brotliDecompressSync(brut).toString("utf-8")) as FichierAgrees;
    expect(f.nationalite.filter((n) => !lireNationalites(n)).length).toBeLessThanOrEqual(2);
  });
});
