import { beforeEach, describe, expect, it, vi } from "vitest";

const getTopAnnee = vi.fn();
const getNouveautesAnnee = vi.fn();
vi.mock("./tmdb", () => ({
  getTopAnnee: (...a: unknown[]) => getTopAnnee(...a),
  getNouveautesAnnee: (...a: unknown[]) => getNouveautesAnnee(...a),
}));

const { anneeRecap, anneeTop, recapPret, MIN_CONTENUS_TOP } = await import("./annee-liens");

const DEBUT_JANVIER = new Date("2027-01-02T10:00:00Z");
const titres = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i }));

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  getTopAnnee.mockReset();
  getNouveautesAnnee.mockReset();
});

describe("anneeTop", () => {
  it("l'année précédente tant que le top de l'année en cours a moins de 5 titres", async () => {
    getTopAnnee.mockResolvedValue(titres(MIN_CONTENUS_TOP - 1));
    expect(await anneeTop("serie", DEBUT_JANVIER)).toBe(2026);
    expect(getTopAnnee).toHaveBeenCalledWith("serie", 2027);
  });

  it("l'année en cours dès que son top a 5 titres", async () => {
    getTopAnnee.mockResolvedValue(titres(MIN_CONTENUS_TOP));
    expect(await anneeTop("film", new Date("2027-04-10T10:00:00Z"))).toBe(2027);
  });

  it("l'année précédente si TMDB ne répond pas", async () => {
    getTopAnnee.mockRejectedValue(new Error("TMDB 503"));
    expect(await anneeTop("serie", DEBUT_JANVIER)).toBe(2026);
  });
});

describe("récaps de l'année", () => {
  it("une plateforme sans sortie depuis le 1er janvier renvoie vers l'année précédente", async () => {
    getNouveautesAnnee.mockResolvedValue({ totalSeries: 0, totalFilms: 0 });
    expect(await anneeRecap(350, DEBUT_JANVIER)).toBe(2026);
  });

  it("une plateforme qui a déjà des sorties garde l'année en cours", async () => {
    getNouveautesAnnee.mockResolvedValue({ totalSeries: 3, totalFilms: 0 });
    expect(await anneeRecap(8, DEBUT_JANVIER)).toBe(2027);
    expect(getNouveautesAnnee).toHaveBeenCalledWith(8, 2027);
  });

  it("pas de récap si les données manquent ou si TMDB échoue", async () => {
    getNouveautesAnnee.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error("TMDB 503"));
    expect(await recapPret(350, 2027)).toBe(false);
    expect(await recapPret(350, 2027)).toBe(false);
  });
});
