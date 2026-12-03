import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enregistrerPitch, getCached, lirePitch, reinitialiser, type Requete } from "./pitch-cache";

/** Fausse base : une table en mémoire, et le journal des requêtes */
function fausseBase() {
  const table = new Map<string, string>();
  const appels: string[] = [];
  const requete = (async (sql: string, valeurs: unknown[]) => {
    appels.push(sql.split(" ")[0]);
    const cle = `${valeurs[0]}:${valeurs[1]}`;
    if (sql.startsWith("SELECT")) return table.has(cle) ? [{ texte: table.get(cle) }] : [];
    table.set(cle, valeurs[2] as string);
    return [];
  }) as Requete;
  return { table, appels, requete };
}

const enPanne = (async () => null) as Requete;

beforeEach(() => reinitialiser());
afterEach(() => vi.useRealTimers());

describe("lirePitch / enregistrerPitch", () => {
  it("un texte enregistré est relu depuis la base après un redémarrage (mémoire vidée)", async () => {
    const b = fausseBase();
    await enregistrerPitch("film:27205", "Un rêve dans un rêve.", b.requete);
    expect(b.table.get("film:27205")).toBe("Un rêve dans un rêve.");
    reinitialiser();
    expect(await lirePitch("film:27205", b.requete)).toBe("Un rêve dans un rêve.");
    // Remis en mémoire : la lecture suivante ne touche plus la base
    const avant = b.appels.length;
    expect(await lirePitch("film:27205", b.requete)).toBe("Un rêve dans un rêve.");
    expect(b.appels.length).toBe(avant);
  });

  it("absent de la mémoire et de la base → undefined", async () => {
    expect(await lirePitch("serie:1399", fausseBase().requete)).toBeUndefined();
  });

  it("base injoignable : la mémoire seule fonctionne", async () => {
    await enregistrerPitch("film:1", "Texte", enPanne);
    expect(getCached("film:1")).toBe("Texte");
    expect(await lirePitch("film:1", enPanne)).toBe("Texte");
    expect(await lirePitch("film:2", enPanne)).toBeUndefined();
  });

  it("après un échec, la base est laissée de côté une minute", async () => {
    vi.useFakeTimers();
    const b = fausseBase();
    let panne = true;
    const requete = (async (sql: string, v: unknown[]) => (panne ? null : b.requete(sql, v))) as Requete;
    expect(await lirePitch("film:1", requete)).toBeUndefined();
    panne = false;
    b.table.set("film:1", "Texte");
    expect(await lirePitch("film:1", requete)).toBeUndefined();
    vi.advanceTimersByTime(61_000);
    expect(await lirePitch("film:1", requete)).toBe("Texte");
  });

  it("une base qui ne répond pas ne retient pas la demande plus de 1,5 s", async () => {
    vi.useFakeTimers();
    const bloquee = (() => new Promise(() => {})) as Requete;
    const lecture = lirePitch("film:1", bloquee);
    vi.advanceTimersByTime(1500);
    expect(await lecture).toBeUndefined();
  });

  it("une requête qui lève une erreur est traitée comme une panne", async () => {
    const erreur = (async () => {
      throw new Error("ECONNREFUSED");
    }) as Requete;
    await expect(enregistrerPitch("film:1", "Texte", erreur)).resolves.toBeUndefined();
    expect(getCached("film:1")).toBe("Texte");
  });

  it("clé inattendue : mémoire seule, pas de requête", async () => {
    const b = fausseBase();
    await enregistrerPitch("autre:1", "Texte", b.requete);
    expect(await lirePitch("autre:2", b.requete)).toBeUndefined();
    expect(b.appels).toEqual([]);
  });
});
