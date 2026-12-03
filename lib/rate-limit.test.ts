import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { Requete } from "./db-borne";

/** Fausse base : compteurs par jour et par fonction */
function fausseBase() {
  const compteurs = new Map<string, number>();
  const requete = (async (sql: string, valeurs: unknown[]) => {
    const cle = `${valeurs[0]}|${valeurs[1]}`;
    if (sql.startsWith("INSERT")) {
      compteurs.set(cle, (compteurs.get(cle) ?? 0) + 1);
      return [];
    }
    return compteurs.has(cle) ? [{ n: compteurs.get(cle) }] : [];
  }) as Requete;
  return { compteurs, requete };
}

const enPanne = (async () => null) as Requete;

async function charger(plafondRetrouver = "3") {
  vi.stubEnv("IA_PLAFOND_RETROUVER_JOUR", plafondRetrouver);
  vi.resetModules();
  const rl = await import("./rate-limit");
  const borne = await import("./db-borne");
  borne.reinitialiserPauseBase();
  return rl;
}

beforeEach(() => vi.unstubAllEnvs());
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("plafondIAAtteint", () => {
  it("base injoignable : compteur en mémoire, jusqu'au plafond puis bloque", async () => {
    const { plafondIAAtteint, PLAFONDS_IA_JOUR } = await charger();
    expect(PLAFONDS_IA_JOUR.retrouver).toBe(3);
    const res = [];
    for (let i = 0; i < 4; i++) res.push(await plafondIAAtteint("retrouver", enPanne));
    expect(res).toEqual([false, false, false, true]);
    // Les deux fonctions ont des compteurs séparés
    expect(await plafondIAAtteint("convaincs", enPanne)).toBe(false);
  });

  it("base disponible : le compteur du jour fait foi et survit à un redémarrage", async () => {
    const b = fausseBase();
    let { plafondIAAtteint } = await charger();
    expect(await plafondIAAtteint("retrouver", b.requete)).toBe(false);
    expect(await plafondIAAtteint("retrouver", b.requete)).toBe(false);
    // Redémarrage : la mémoire repart de zéro, pas la base
    ({ plafondIAAtteint } = await charger());
    expect(await plafondIAAtteint("retrouver", b.requete)).toBe(false);
    expect(await plafondIAAtteint("retrouver", b.requete)).toBe(true);
    expect([...b.compteurs.values()]).toEqual([4]);
  });

  it("compteur par jour civil à Paris", async () => {
    const { jourParis } = await charger();
    // 23 h 30 UTC le 31 décembre = 0 h 30 le 1er janvier à Paris
    expect(jourParis(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
    expect(jourParis(new Date("2026-07-14T21:59:00Z"))).toBe("2026-07-14");
  });

  it("base tombée en cours de journée : la mémoire a continué de compter", async () => {
    const b = fausseBase();
    const { plafondIAAtteint } = await charger();
    for (let i = 0; i < 3; i++) await plafondIAAtteint("retrouver", b.requete);
    expect(await plafondIAAtteint("retrouver", enPanne)).toBe(true);
  });

  it("base lente : réponse au plus tard après 1,5 s, avec la mémoire", async () => {
    vi.useFakeTimers();
    const { plafondIAAtteint } = await charger();
    const bloquee = (() => new Promise(() => {})) as Requete;
    const res = plafondIAAtteint("retrouver", bloquee);
    await vi.advanceTimersByTimeAsync(1500);
    expect(await res).toBe(false);
  });

  it("ignore une valeur d'environnement invalide", async () => {
    vi.stubEnv("IA_PLAFOND_CONVAINCS_JOUR", "abc");
    vi.resetModules();
    const { PLAFONDS_IA_JOUR } = await import("./rate-limit");
    expect(PLAFONDS_IA_JOUR.convaincs).toBe(1000);
  });
});
