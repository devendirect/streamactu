import { describe, expect, it } from "vitest";
import type { Film, Serie } from "@/types";
import { fichePauvre } from "./seo";

const AUJOURDHUI = new Date("2026-12-03T12:00:00Z");

const film = (p: Partial<Film>): Film =>
  ({
    id: 1, type: "film", titre: "T", slug: "t-1", poster: null, backdrop: null, note: 7, nbVotes: 100, annee: 2020,
    genres: [], synopsis: "Un résumé.", dispo: [], duree: 100, casting: [], realisateurs: [], trailer: null, ...p,
  }) as Film;

const serie = (p: Partial<Serie>): Serie =>
  ({
    id: 2, type: "serie", titre: "S", slug: "s-2", poster: null, backdrop: null, note: 7, nbVotes: 100, annee: 2020,
    genres: [], synopsis: "Un résumé.", dispo: [], nbSaisons: 1, nbEpisodes: 8, saisons: [], casting: [], trailer: null, ...p,
  }) as Serie;

describe("fichePauvre", () => {
  it("indexée dès qu'une plateforme d'abonnement existe en France", () => {
    expect(fichePauvre(film({ dispo: ["Netflix"], dateSortie: "2004-01-01" }), false, AUJOURDHUI)).toBe(false);
    expect(fichePauvre(serie({ dispo: ["Canal+"] }), false, AUJOURDHUI)).toBe(false);
  });

  it("sans plateforme et sortie ancienne : pas indexée", () => {
    expect(fichePauvre(film({ dateSortie: "2003-10-22" }), false, AUJOURDHUI)).toBe(true);
    expect(fichePauvre(serie({ dateSortie: "2015-01-01" }), false, AUJOURDHUI)).toBe(true);
    // Date inconnue : pas indexée non plus
    expect(fichePauvre(film({}), false, AUJOURDHUI)).toBe(true);
  });

  it("sans plateforme mais sortie récente ou à venir (moins de 60 jours) : indexée", () => {
    expect(fichePauvre(film({ dateSortie: "2026-12-20" }), false, AUJOURDHUI)).toBe(false);
    expect(fichePauvre(film({ dateSortie: "2026-10-05" }), false, AUJOURDHUI)).toBe(false);
    expect(fichePauvre(film({ dateSortie: "2026-10-03" }), false, AUJOURDHUI)).toBe(true);
  });

  it("sans plateforme mais avec une donnée propre (CNC, tournage) : indexée", () => {
    expect(fichePauvre(film({ dateSortie: "2024-05-01" }), true, AUJOURDHUI)).toBe(false);
    // Sauf fiche vide
    expect(fichePauvre(film({ synopsis: "", nbVotes: 0 }), true, AUJOURDHUI)).toBe(true);
  });

  it("série en cours de diffusion sans plateforme connue : indexée", () => {
    expect(
      fichePauvre(serie({ dateSortie: "2019-01-01", episodesSaison: { saison: 3, episodes: [] } }), false, AUJOURDHUI)
    ).toBe(false);
  });

  it("fiche vide (ni résumé, ni plateforme, ni vote) : pas indexée, même récente", () => {
    expect(fichePauvre(film({ synopsis: "", nbVotes: 0, dateSortie: "2026-12-01" }), false, AUJOURDHUI)).toBe(true);
  });
});
