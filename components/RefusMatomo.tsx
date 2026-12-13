"use client";

import { useSyncExternalStore } from "react";
import { CLE_REFUS_MATOMO } from "@/components/Matomo";

const EVT = "sa-matomo-refus-change";

function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  return () => window.removeEventListener(EVT, cb);
}

/**
 * Opposition à la mesure Matomo (condition de l'exemption CNIL). Le choix est
 * gardé dans le localStorage : il prend effet au prochain chargement de page.
 */
export default function RefusMatomo({ className }: { className?: string }) {
  const refuse = useSyncExternalStore<boolean | undefined>(
    subscribe,
    () => localStorage.getItem(CLE_REFUS_MATOMO) === "1",
    () => undefined
  );
  if (refuse === undefined) return null;

  const basculer = () => {
    if (refuse) localStorage.removeItem(CLE_REFUS_MATOMO);
    else localStorage.setItem(CLE_REFUS_MATOMO, "1");
    window.dispatchEvent(new Event(EVT));
  };

  return (
    <span className="mt-1 flex flex-wrap items-center gap-3">
      <span>
        {refuse
          ? "Vos visites ne sont plus comptées par Matomo sur ce navigateur."
          : "Vos visites sont actuellement comptées par Matomo, de façon anonyme."}
      </span>
      <button type="button" onClick={basculer} className={className}>
        {refuse ? "Être de nouveau compté" : "Ne plus être compté"}
      </button>
    </span>
  );
}
