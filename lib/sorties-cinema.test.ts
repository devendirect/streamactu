import { describe, expect, it } from "vitest";
import type { TMDBReleaseDates } from "@/types";
import {
  choisirLies,
  ordonnerCandidats,
  semaineCinema,
  sortieFrDansSemaine,
  titresDesGroupes,
  trierSorties,
  type LigneGroupe,
} from "./sorties-cinema";

type Date_ = { type: number; release_date: string; note?: string };

function rd(fr: Date_[], autres: Date_[] = []): TMDBReleaseDates {
  return {
    results: [
      { iso_3166_1: "FR", release_dates: fr },
      { iso_3166_1: "US", release_dates: autres },
    ],
  };
}

const j = (iso: string) => `${iso}T00:00:00.000Z`;
const SEMAINE = { debut: "2026-12-16", fin: "2026-12-22" };

describe("semaineCinema", () => {
  it("part du mercredi pour chaque jour de la semaine", () => {
    expect(semaineCinema(new Date("2026-12-16T10:00:00Z"))).toEqual(SEMAINE); // mercredi
    expect(semaineCinema(new Date("2026-12-20T10:00:00Z"))).toEqual(SEMAINE); // dimanche
    expect(semaineCinema(new Date("2026-12-22T10:00:00Z"))).toEqual(SEMAINE); // mardi
    expect(semaineCinema(new Date("2026-12-23T10:00:00Z"))).toEqual({ debut: "2026-12-23", fin: "2026-12-29" });
  });

  it("suit l'heure de Paris, pas l'heure UTC", () => {
    // En décembre, Paris = UTC + 1 : 22 h 30 UTC = mardi 23 h 30, 23 h 30 UTC = mercredi 0 h 30
    expect(semaineCinema(new Date("2026-12-22T22:30:00Z"))).toEqual(SEMAINE);
    expect(semaineCinema(new Date("2026-12-22T23:30:00Z"))).toEqual({ debut: "2026-12-23", fin: "2026-12-29" });
  });

  it("passe d'un mois et d'une année à l'autre", () => {
    expect(semaineCinema(new Date("2026-12-31T12:00:00Z"))).toEqual({ debut: "2026-12-30", fin: "2027-01-05" });
    expect(semaineCinema(new Date("2027-03-01T12:00:00Z"))).toEqual({ debut: "2027-02-24", fin: "2027-03-02" });
  });
});

describe("sortieFrDansSemaine", () => {
  it("garde une sortie nationale de la semaine", () => {
    expect(sortieFrDansSemaine(rd([{ type: 3, release_date: j("2026-12-16") }]), SEMAINE)).toBe("2026-12-16");
  });

  it("ignore l'avant-première et garde la sortie nationale", () => {
    const r = rd([
      { type: 1, release_date: j("2026-12-07"), note: "Paris" },
      { type: 3, release_date: j("2026-12-16") },
    ]);
    expect(sortieFrDansSemaine(r, SEMAINE)).toBe("2026-12-16");
  });

  it("garde une sortie limitée sans note", () => {
    expect(sortieFrDansSemaine(rd([{ type: 2, release_date: j("2026-12-18") }]), SEMAINE)).toBe("2026-12-18");
  });

  it("écarte une séance isolée (sortie limitée avec un lieu ou un événement)", () => {
    expect(sortieFrDansSemaine(rd([{ type: 2, release_date: j("2026-12-21"), note: "Le Jour le plus court" }]), SEMAINE)).toBeNull();
  });

  it("écarte une ressortie ou une tournée commencée avant la semaine", () => {
    const tournee = rd([
      { type: 2, release_date: j("2026-10-28"), note: "Christine Cinema Club, Paris" },
      { type: 2, release_date: j("2026-12-17"), note: "Théâtre Bernard Blier, Pontarlier" },
    ]);
    expect(sortieFrDansSemaine(tournee, SEMAINE)).toBeNull();
    const ressortie = rd([
      { type: 3, release_date: j("1999-06-30") },
      { type: 3, release_date: j("2026-12-16") },
    ]);
    expect(sortieFrDansSemaine(ressortie, SEMAINE)).toBeNull();
  });

  it("écarte un film sans date française, ou daté hors de la semaine", () => {
    expect(sortieFrDansSemaine(rd([], [{ type: 3, release_date: j("2026-12-18") }]), SEMAINE)).toBeNull();
    expect(sortieFrDansSemaine(rd([{ type: 3, release_date: j("2026-12-23") }]), SEMAINE)).toBeNull();
  });

  it("ne compte ni la sortie numérique ni la télévision", () => {
    const r = rd([
      { type: 4, release_date: j("2026-12-16"), note: "Netflix" },
      { type: 6, release_date: j("2026-12-20") },
    ]);
    expect(sortieFrDansSemaine(r, SEMAINE)).toBeNull();
  });
});

describe("titresDesGroupes", () => {
  const franchiseDune: LigneGroupe[] = [
    { groupe: "Q18011049", oeuvre: "Q1", type: "film", tmdbId: 841 },
    { groupe: "Q18011049", oeuvre: "Q2", type: "film", tmdbId: 438631 },
    { groupe: "Q18011049", oeuvre: "Q3", type: "serie", tmdbId: 90228 },
  ];
  const univers = (n: number): LigneGroupe[] =>
    Array.from({ length: n }, (_, i) => ({ groupe: "Q642878", oeuvre: `QM${i}`, type: "film" as const, tmdbId: 1000 + i }));

  it("garde les titres d'un petit groupe", () => {
    expect(titresDesGroupes(franchiseDune)).toEqual([
      { type: "film", id: 841 },
      { type: "film", id: 438631 },
      { type: "serie", id: 90228 },
    ]);
  });

  it("écarte un groupe trop large, mais garde le titre qu'un petit groupe ramène", () => {
    const phase: LigneGroupe[] = [{ groupe: "Q113281347", oeuvre: "QM3", type: "film", tmdbId: 1003 }];
    expect(titresDesGroupes([...univers(81), ...phase])).toEqual([{ type: "film", id: 1003 }]);
  });

  it("compte un élément Wikidata une fois, même avec deux identifiants TMDB", () => {
    const doubles = univers(15).flatMap((l) => [l, { ...l, tmdbId: l.tmdbId + 5000 }]);
    expect(titresDesGroupes(doubles)).toHaveLength(30); // 15 éléments : sous le plafond
    expect(titresDesGroupes(univers(16))).toEqual([]);
  });

  it("retire les doublons d'un groupe à l'autre", () => {
    const deux = [...franchiseDune, { groupe: "Q109300883", oeuvre: "Q2", type: "film" as const, tmdbId: 438631 }];
    expect(titresDesGroupes(deux)).toHaveLength(3);
  });
});

describe("ordonnerCandidats", () => {
  const dune3 = { id: 1170608, dateSortie: "2026-12-16" };
  const saga = [
    { id: 438631, date: "2021-09-15" },
    { id: 693134, date: "2024-02-27" },
    { id: 1170608, date: "2026-12-15" },
  ];

  it("saga avant le film, du plus récent au plus ancien, puis séries, puis autres films", () => {
    const univers = [
      { type: "film" as const, id: 841 },
      { type: "serie" as const, id: 90228 },
      { type: "film" as const, id: 438631 },
    ];
    expect(ordonnerCandidats(dune3, saga, univers)).toEqual([
      { type: "film", id: 693134, origine: "saga" },
      { type: "film", id: 438631, origine: "saga" },
      { type: "serie", id: 90228, origine: "univers" },
      { type: "film", id: 841, origine: "univers" },
    ]);
  });

  it("retire le film lui-même, la suite à venir et les dates absentes", () => {
    const avecSuite = [...saga, { id: 1003598, date: "2027-12-15" }, { id: 5, date: "" }];
    expect(ordonnerCandidats(dune3, avecSuite, [{ type: "film", id: 1170608 }]).map((c) => c.id)).toEqual([693134, 438631]);
  });

  it("ne confond pas un film et une série de même identifiant", () => {
    const r = ordonnerCandidats({ id: 7, dateSortie: "2026-12-16" }, [], [{ type: "serie", id: 7 }]);
    expect(r).toEqual([{ type: "serie", id: 7, origine: "univers" }]);
  });

  it("plafonne le nombre de candidats", () => {
    const beaucoup = Array.from({ length: 20 }, (_, i) => ({ type: "serie" as const, id: i + 1 }));
    expect(ordonnerCandidats(dune3, [], beaucoup, 10)).toHaveLength(10);
  });
});

describe("choisirLies et trierSorties", () => {
  it("garde les titres disponibles, dans l'ordre, au plus 4", () => {
    const t = (id: number, plateformes: number[]) => ({ id, type: "film", plateformes });
    const r = choisirLies([t(1, [8]), null, t(2, []), t(3, [337]), t(4, [8]), t(5, [8]), t(6, [8])]);
    expect(r.map((x) => x.id)).toEqual([1, 3, 4, 5]);
  });

  it("réserve la dernière place à une série disponible", () => {
    const t = (id: number, type: string, plateformes: number[] = [337]) => ({ id, type, plateformes });
    const saga = [t(1, "film"), t(2, "film"), t(3, "film"), t(4, "film")];
    expect(choisirLies([...saga, t(5, "serie", []), t(6, "serie"), t(7, "film")]).map((x) => x.id)).toEqual([1, 2, 3, 6]);
    // série déjà dans les places : rien ne change
    expect(choisirLies([t(1, "film"), t(6, "serie"), t(2, "film"), t(3, "film"), t(4, "film")]).map((x) => x.id)).toEqual([1, 6, 2, 3]);
    // moins de 4 titres disponibles : la série est déjà dans la liste
    expect(choisirLies([t(1, "film"), t(6, "serie")]).map((x) => x.id)).toEqual([1, 6]);
  });

  it("met les films liés en tête sans changer l'ordre de popularité", () => {
    const f = (id: number, lies: number) => ({ id, lies: Array(lies).fill(0) });
    expect(trierSorties([f(1, 0), f(2, 2), f(3, 0), f(4, 1)]).map((x) => x.id)).toEqual([2, 4, 1, 3]);
  });
});
