import { describe, expect, it } from "vitest";
import { lignesTop10, semaineIso, semainePrecedente } from "./top10-logique.mjs";

const reponse = (titres, semaine = 48, annee = 2026) => ({ semaine, annee, debut: "2026-11-23", fin: "2026-11-29", titres });
const titre = (rang, id, plateforme = 8) => ({ rang, type: "serie", id, titre: `Série ${id}`, plateforme });

describe("semaines ISO", () => {
  it("lundi 30 novembre 2026 : la semaine écoulée est la 48", () => {
    expect(semaineIso(new Date("2026-11-30T04:00:00Z"))).toEqual({ semaine: 49, annee: 2026 });
    expect(semainePrecedente(new Date("2026-11-30T04:00:00Z"))).toEqual({ semaine: 48, annee: 2026 });
  });

  it("début janvier : la semaine écoulée appartient à l'année précédente", () => {
    // Lundi 4 janvier 2027 : semaine 1 de 2027 ; la précédente est la 53 de 2026
    expect(semainePrecedente(new Date("2027-01-04T04:00:00Z"))).toEqual({ semaine: 53, annee: 2026 });
  });
});

describe("lignesTop10", () => {
  const attendue = { semaine: 48, annee: 2026 };

  it("10 titres dans l'ordre → 10 lignes avec le lundi", () => {
    const lignes = lignesTop10(reponse(Array.from({ length: 10 }, (_, i) => titre(i + 1, 100 + i))), attendue);
    expect(lignes).toHaveLength(10);
    expect(lignes[0]).toEqual({ annee: 2026, semaine: 48, rang: 1, type: "serie", tmdbId: 100, plateforme: 8, lundi: "2026-11-23" });
  });

  it("moins de 10 titres (semaine creuse) accepté ; plateforme inconnue → null", () => {
    const lignes = lignesTop10(reponse([titre(1, 5, null), titre(2, 6)]), attendue);
    expect(lignes.map((l) => l.plateforme)).toEqual([null, 8]);
  });

  it("refuse une autre semaine, une liste vide, des rangs dans le désordre, un doublon", () => {
    expect(() => lignesTop10(reponse([titre(1, 5)], 47), attendue)).toThrow(/attendue/);
    expect(() => lignesTop10(reponse([]), attendue)).toThrow(/0 titres/);
    expect(() => lignesTop10(reponse([titre(2, 5), titre(1, 6)]), attendue)).toThrow(/rang 2/);
    expect(() => lignesTop10(reponse([titre(1, 5), titre(2, 5)]), attendue)).toThrow(/double/);
  });
});
