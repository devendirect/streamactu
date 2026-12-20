import { describe, expect, it } from "vitest";
import type { TMDBReleaseDates } from "@/types";
import { semaineCinema, sortieFrDansSemaine } from "./sorties-cinema";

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
