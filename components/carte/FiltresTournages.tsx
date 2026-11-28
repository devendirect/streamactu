"use client";
import { useEffect, useState } from "react";
import PastillePlateforme from "@/components/PastillePlateforme";
import { EVENEMENT_ABONNEMENTS, ecrireAbonnements, lireAbonnements } from "@/lib/abonnements";
import { PLATEFORMES } from "@/lib/plateformes";

export type FiltreOrigine = "tous" | "francaises" | "etrangeres";

/** Événement lu par la carte : { origine, pfs } */
export const EVENEMENT_FILTRE_TOURNAGES = "lieux-tournage:filtre";
export interface DetailFiltreTournages {
  origine: FiltreOrigine;
  pfs: number[];
}

/** Dernier filtre appliqué : la carte, chargée plus tard, part de celui-ci */
let dernierFiltre: DetailFiltreTournages = { origine: "tous", pfs: [] };
export const filtreCourant = () => dernierFiltre;

/** Une carte passe-t-elle le filtre ? (`origine` : fr, copro ou etr) */
export function passeFiltre(origine: string, pfsCarte: number[], f: DetailFiltreTournages): boolean {
  if (f.origine === "francaises" && origine === "etr") return false;
  if (f.origine === "etrangeres" && origine !== "etr") return false;
  return f.pfs.length === 0 || pfsCarte.length === 0 || pfsCarte.some((p) => f.pfs.includes(p));
}

/**
 * Filtres de /lieux-de-tournage : origine (Tous, productions françaises,
 * tournages étrangers) et plateformes (« Mes abonnements », communs au site).
 * Ils masquent les affiches de la zone `[data-tournages]` et les chapitres
 * devenus vides ; rien n'est retiré du HTML, l'adresse ne change pas (pas de
 * page filtrée à indexer). Les chiffres de la page restent ceux de tous les titres.
 */
export default function FiltresTournages({ nombres }: { nombres: Record<FiltreOrigine, number> }) {
  const [origine, setOrigine] = useState<FiltreOrigine>("tous");
  const [pfs, setPfs] = useState<number[]>([]);

  useEffect(() => {
    const sync = () => setPfs(lireAbonnements());
    sync();
    window.addEventListener(EVENEMENT_ABONNEMENTS, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENEMENT_ABONNEMENTS, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    const f: DetailFiltreTournages = { origine, pfs };
    dernierFiltre = f;
    const zone = document.querySelector("[data-tournages]");
    if (zone) {
      zone.querySelectorAll<HTMLElement>("[data-carte]").forEach((c) => {
        const pfsCarte = (c.dataset.pfs ?? "").split(" ").filter(Boolean).map(Number);
        c.hidden = !passeFiltre(c.dataset.origine ?? "fr", pfsCarte, f);
      });
      // Une rangée (ou la liste repliée des titres en trop) sans titre visible disparaît,
      // et son chapitre s'il n'a plus rien
      zone.querySelectorAll<HTMLElement>("[data-rangee], details").forEach((r) => {
        r.hidden = r.querySelector("[data-carte]:not([hidden])") === null;
      });
      zone.querySelectorAll<HTMLElement>("[data-rangee-bloc]").forEach((b) => {
        b.hidden = b.querySelector("[data-carte]:not([hidden])") === null;
      });
    }
    window.dispatchEvent(new CustomEvent<DetailFiltreTournages>(EVENEMENT_FILTRE_TOURNAGES, { detail: f }));
  }, [origine, pfs]);

  const basculer = (id: number) => ecrireAbonnements(pfs.includes(id) ? pfs.filter((x) => x !== id) : [...pfs, id]);
  const choix: [FiltreOrigine, string][] = [
    ["tous", "Tous"],
    ["francaises", "Productions françaises"],
    ["etrangeres", "Tournages étrangers"],
  ];

  return (
    <div role="toolbar" aria-label="Filtrer les titres" className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
      <div role="group" aria-label="Origine" className="segments max-w-full flex-none overflow-x-auto [scrollbar-width:none]">
        {choix.map(([v, label]) => (
          <button key={v} type="button" aria-pressed={origine === v} onClick={() => setOrigine(v)}>
            {label}
            <span className="tabular ml-1.5 opacity-60">{nombres[v]}</span>
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] max-[760px]:w-full [&::-webkit-scrollbar]:hidden">
        {PLATEFORMES.map((pf) => (
          <button
            key={pf.id}
            type="button"
            aria-pressed={pfs.includes(pf.id)}
            onClick={() => basculer(pf.id)}
            className="puce puce--filtre"
          >
            <PastillePlateforme pf={pf} />
          </button>
        ))}
        {pfs.length > 0 && (
          <button
            type="button"
            onClick={() => ecrireAbonnements([])}
            className="flex-none px-1.5 text-sm font-semibold whitespace-nowrap text-ambre"
          >
            Toutes les plateformes
          </button>
        )}
      </div>
    </div>
  );
}
