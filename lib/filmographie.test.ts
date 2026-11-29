import { describe, expect, it } from "vitest";
import { candidatsFilmographie, type CreditPersonne } from "./filmographie";

const film = (id: number, votes: number, extra: Partial<CreditPersonne> = {}): CreditPersonne => ({
  media_type: "movie",
  id,
  title: `Film ${id}`,
  release_date: "2020-05-01",
  vote_count: votes,
  character: "Rôle",
  ...extra,
});
const serie = (id: number, votes: number, episodes: number, extra: Partial<CreditPersonne> = {}): CreditPersonne => ({
  media_type: "tv",
  id,
  name: `Série ${id}`,
  first_air_date: "2021-01-08",
  vote_count: votes,
  episode_count: episodes,
  character: "Rôle",
  ...extra,
});

describe("candidatsFilmographie", () => {
  it("trie par nombre de votes, sans doublon ni le titre de la fiche", () => {
    const r = candidatsFilmographie([film(1, 100), film(2, 5000), film(2, 5000), serie(3, 800, 10)], { type: "film", id: 1 });
    expect(r.map((c) => `${c.type}-${c.id}`)).toEqual(["film-2", "serie-3"]);
    expect(r[0]).toMatchObject({ titre: "Film 2", annee: 2020, personnage: "Rôle" });
  });

  it("écarte émissions, propre rôle, passages et titres confidentiels", () => {
    const r = candidatsFilmographie(
      [
        serie(10, 900, 50, { genre_ids: [10767] }), // talk-show
        film(11, 900, { character: "Himself" }),
        film(12, 900, { character: "Lui-même" }),
        serie(13, 900, 1), // un épisode
        film(14, 3), // confidentiel
        film(15, 900),
      ],
      null
    );
    expect(r.map((c) => c.id)).toEqual([15]);
  });

  it("garde un même identifiant en film et en série (deux titres différents)", () => {
    expect(candidatsFilmographie([film(7, 50), serie(7, 60, 8)], null)).toHaveLength(2);
  });

  it("limite le nombre de candidats", () => {
    const credits = Array.from({ length: 50 }, (_, i) => film(i + 1, 100 + i));
    expect(candidatsFilmographie(credits, null, 30)).toHaveLength(30);
  });
});
