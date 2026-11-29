import { describe, expect, it } from "vitest";
import { phrasesPassages, resumerPassages } from "./archive-top10";

describe("resumerPassages", () => {
  it("aucune semaine → null", () => {
    expect(resumerPassages([])).toBeNull();
  });

  it("meilleur rang et dernière semaine à ce rang", () => {
    expect(
      resumerPassages([
        { rang: 3, lundi: "2026-11-02" },
        { rang: 1, lundi: "2026-11-09" },
        { rang: 1, lundi: "2026-11-16" },
        { rang: 2, lundi: "2026-11-23" },
      ])
    ).toEqual({ semaines: 4, meilleurRang: 1, foisMeilleur: 2, lundiMeilleur: "2026-11-16" });
  });
});

describe("phrasesPassages", () => {
  it("une seule semaine", () => {
    expect(phrasesPassages({ semaines: 1, meilleurRang: 4, foisMeilleur: 1, lundiMeilleur: "2026-11-16" })).toEqual({
      principale: "1 semaine dans le Top 10 StreamActu des séries",
      detail: "n° 4 la semaine du 16 novembre 2026",
    });
  });

  it("plusieurs semaines, meilleur rang atteint une fois", () => {
    expect(phrasesPassages({ semaines: 3, meilleurRang: 1, foisMeilleur: 1, lundiMeilleur: "2026-06-01" }).detail).toBe(
      "meilleur rang : n° 1 la semaine du 1er juin 2026"
    );
  });

  it("meilleur rang atteint plusieurs fois", () => {
    expect(phrasesPassages({ semaines: 4, meilleurRang: 1, foisMeilleur: 2, lundiMeilleur: "2026-11-16" }).detail).toBe(
      "n° 1 pendant 2 semaines, la dernière celle du 16 novembre 2026"
    );
  });
});
