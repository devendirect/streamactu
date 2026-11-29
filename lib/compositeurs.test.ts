import { describe, expect, it } from "vitest";
import { compositeursFilm, compositeursSerie } from "./compositeurs";

describe("compositeursFilm", () => {
  it("garde seulement le compositeur de la musique originale", () => {
    expect(
      compositeursFilm([
        { name: "Dave Jordan", job: "Music Supervisor" },
        { name: "Ramin Djawadi", job: "Original Music Composer" },
        { name: "Hans Zimmer", job: "Executive Music Producer" },
        { name: "Lorne Balfe", job: "Additional Music" },
      ])
    ).toEqual(["Ramin Djawadi"]);
  });

  it("rien si TMDB ne le renseigne pas ; sans doublon", () => {
    expect(compositeursFilm(undefined)).toEqual([]);
    expect(compositeursFilm([{ name: "Réalisatrice", job: "Director" }])).toEqual([]);
    expect(
      compositeursFilm([
        { name: "A", job: "Original Music Composer" },
        { name: "A", job: "Original Music Composer" },
      ])
    ).toEqual(["A"]);
  });
});

describe("compositeursSerie", () => {
  const c = (name: string, episode_count: number, job = "Original Music Composer") => ({ name, jobs: [{ job, episode_count }] });

  it("écarte un compositeur d'un seul épisode", () => {
    expect(compositeursSerie([c("Dan Romer", 1), c("Kyle Dixon", 42), c("Michael Stein", 42)])).toEqual([
      "Kyle Dixon",
      "Michael Stein",
    ]);
  });

  it("garde un second compositeur présent sur au moins un tiers des épisodes", () => {
    expect(compositeursSerie([c("Chris Alan Lee", 30), c("Gabriel Mann", 20)])).toEqual(["Chris Alan Lee", "Gabriel Mann"]);
  });

  it("ignore les autres métiers ; rien si aucun compositeur", () => {
    expect(compositeursSerie([c("Monteur", 40, "Music Editor")])).toEqual([]);
    expect(compositeursSerie(undefined)).toEqual([]);
  });
});
