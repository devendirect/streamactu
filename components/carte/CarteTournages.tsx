"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import "./carte.css";
import { useEffect, useRef, useState } from "react";
import type { LngLatBoundsLike, Map as CarteMapLibre, MapGeoJSONFeature } from "maplibre-gl";
import type { PointCarte } from "@/lib/lieux-tournage";

/**
 * Carte des lieux de tournage (MapLibre, fond Plan IGN sombre, voir
 * scripts/style-carte-ign.mjs). La bibliothèque (~250 Ko gzip) n'est chargée
 * qu'à l'approche de la carte. La liste de la page reste le contenu principal :
 * sans JavaScript ou sans WebGL, la carte n'apparaît pas et rien ne manque.
 */

interface Vue {
  nom: string;
  bornes: LngLatBoundsLike;
  /** Régions comptées pour le bouton */
  regions: string[];
}

const VUES: Vue[] = [
  { nom: "Métropole", bornes: [[-5.2, 41.3], [9.6, 51.1]], regions: [] },
  { nom: "Guadeloupe", bornes: [[-61.85, 15.83], [-61.0, 16.52]], regions: ["Guadeloupe"] },
  { nom: "Martinique", bornes: [[-61.25, 14.38], [-60.8, 14.89]], regions: ["Martinique"] },
  { nom: "Guyane", bornes: [[-54.6, 2.1], [-51.6, 5.8]], regions: ["Guyane"] },
  { nom: "La Réunion", bornes: [[55.2, -21.4], [55.85, -20.85]], regions: ["La Réunion"] },
  { nom: "Mayotte", bornes: [[44.95, -13.03], [45.32, -12.62]], regions: ["Mayotte"] },
];

const LOCALE = {
  "AttributionControl.ToggleAttribution": "Afficher les sources de la carte",
  "CooperativeGesturesHandler.MacHelpText": "⌘ + molette pour zoomer sur la carte",
  "CooperativeGesturesHandler.WindowsHelpText": "Ctrl + molette pour zoomer sur la carte",
  "CooperativeGesturesHandler.MobileHelpText": "Deux doigts pour déplacer la carte",
  "Map.Title": "Carte des lieux de tournage",
  "NavigationControl.ZoomIn": "Zoomer",
  "NavigationControl.ZoomOut": "Dézoomer",
  "Popup.Close": "Fermer",
};

function enGeoJson(points: PointCarte[]) {
  return {
    type: "FeatureCollection" as const,
    features: points.map((p, i) => ({
      type: "Feature" as const,
      id: i,
      geometry: { type: "Point" as const, coordinates: p.coord },
      properties: { i, nom: p.nom, n: p.nbTitres },
    })),
  };
}

/** Contenu de la bulle, en nœuds DOM (titres venus de Wikidata et TMDB : jamais en HTML) */
function bulle(p: PointCarte): HTMLElement {
  const div = document.createElement("div");
  const nom = document.createElement("p");
  nom.className = "carte-bulle__nom";
  nom.textContent = `${p.nom} · ${p.nbTitres} titre${p.nbTitres > 1 ? "s" : ""}`;
  const ex = document.createElement("p");
  ex.className = "carte-bulle__ex";
  ex.textContent = p.exemples.join(", ") + (p.nbTitres > p.exemples.length ? "…" : "");
  const lien = document.createElement("a");
  lien.href = `#${p.ancre}`;
  lien.className = "carte-bulle__lien";
  lien.textContent = "Voir les titres";
  div.append(nom, ex, lien);
  return div;
}

export default function CarteTournages({ points, parRegion }: { points: PointCarte[]; parRegion: Record<string, number> }) {
  const conteneur = useRef<HTMLDivElement>(null);
  const carte = useRef<CarteMapLibre | null>(null);
  const [etat, setEtat] = useState<"attente" | "chargement" | "prete" | "erreur">("attente");
  const [vue, setVue] = useState("Métropole");

  useEffect(() => {
    const el = conteneur.current;
    if (!el) return;
    let annule = false;

    const charger = async () => {
      setEtat("chargement");
      try {
        const [{ default: maplibregl }, { default: style }] = await Promise.all([
          import("maplibre-gl"),
          import("./style-ign-sombre.json"),
        ]);
        if (annule) return;
        const m = new maplibregl.Map({
          container: el,
          // Le JSON importé est typé large ; c'est bien un StyleSpecification
          style: style as unknown as maplibregl.StyleSpecification,
          bounds: VUES[0].bornes,
          fitBoundsOptions: { padding: 16 },
          minZoom: 2,
          maxZoom: 13,
          dragRotate: false,
          touchPitch: false,
          pitchWithRotate: false,
          // La page défile : la molette seule ne zoome pas la carte
          cooperativeGestures: true,
          attributionControl: { compact: true },
          locale: LOCALE,
        });
        carte.current = m;
        m.touchZoomRotate.disableRotation();
        m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

        m.on("load", () => {
          if (annule) return;
          m.addSource("lieux", { type: "geojson", data: enGeoJson(points) });
          m.addLayer({
            id: "lieux-points",
            type: "circle",
            source: "lieux",
            paint: {
              // Surface proportionnelle au nombre de titres
              "circle-radius": ["interpolate", ["linear"], ["sqrt", ["get", "n"]], 1, 4.5, 13, 26],
              "circle-color": "#E3A53A",
              "circle-opacity": ["case", ["boolean", ["feature-state", "survol"], false], 1, 0.78],
              "circle-stroke-color": "#0A0A0B",
              "circle-stroke-width": 1.2,
            },
          });
          m.addLayer({
            id: "lieux-noms",
            type: "symbol",
            source: "lieux",
            filter: [">=", ["get", "n"], 3],
            layout: {
              "text-field": ["concat", ["get", "nom"], " ", ["to-string", ["get", "n"]]],
              "text-font": ["Source Sans Pro Bold"],
              "text-size": 12.5,
              "text-offset": [0, 1.3],
              "text-anchor": "top",
              "symbol-sort-key": ["-", 0, ["get", "n"]],
            },
            paint: { "text-color": "#F5F5F7", "text-halo-color": "#0A0A0B", "text-halo-width": 1.4 },
          });

          const popup = new maplibregl.Popup({ closeButton: true, maxWidth: "260px", className: "carte-bulle" });
          let survole: number | string | undefined;
          m.on("mousemove", "lieux-points", (e) => {
            const f = e.features?.[0];
            if (!f) return;
            if (survole !== undefined) m.setFeatureState({ source: "lieux", id: survole }, { survol: false });
            survole = f.id;
            m.setFeatureState({ source: "lieux", id: f.id }, { survol: true });
            m.getCanvas().style.cursor = "pointer";
          });
          m.on("mouseleave", "lieux-points", () => {
            if (survole !== undefined) m.setFeatureState({ source: "lieux", id: survole }, { survol: false });
            survole = undefined;
            m.getCanvas().style.cursor = "";
          });
          m.on("click", "lieux-points", (e) => {
            const f = e.features?.[0] as MapGeoJSONFeature | undefined;
            const p = f ? points[f.properties.i as number] : undefined;
            if (!p) return;
            popup.setLngLat(p.coord).setDOMContent(bulle(p)).addTo(m);
          });
          setEtat("prete");
        });
        // Une tuile qui manque n'empêche pas la carte : on le note seulement
        m.on("error", (e) => console.warn("[carte]", e.error?.message));
      } catch (e) {
        // WebGL absent ou bibliothèque non chargée : la liste suffit
        console.warn("[carte]", e);
        if (!annule) setEtat("erreur");
      }
    };

    const observateur = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          observateur.disconnect();
          void charger();
        }
      },
      { rootMargin: "300px 0px" }
    );
    observateur.observe(el);
    return () => {
      annule = true;
      observateur.disconnect();
      carte.current?.remove();
      carte.current = null;
    };
  }, [points]);

  const allerA = (v: Vue) => {
    setVue(v.nom);
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    carte.current?.fitBounds(v.bornes, { padding: 16, duration: reduit ? 0 : 1200 });
  };

  if (etat === "erreur") return null;
  return (
    <figure className="max-w-[1100px]">
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Zone de la carte">
        {VUES.map((v) => {
          const n = v.regions.reduce((s, r) => s + (parRegion[r] ?? 0), 0);
          return (
            <button
              key={v.nom}
              type="button"
              onClick={() => allerA(v)}
              disabled={etat !== "prete"}
              aria-pressed={vue === v.nom}
              className="puce aria-pressed:border-ambre aria-pressed:text-white disabled:opacity-60"
            >
              {v.nom}
              {v.regions.length > 0 && <span className="tabular text-texte-2">{n}</span>}
            </button>
          );
        })}
      </div>
      <div
        ref={conteneur}
        className="carte-tournages relative h-[440px] w-full overflow-hidden rounded-[14px] border border-trait bg-surface sm:h-[560px]"
      >
        {etat !== "prete" && (
          <p className="absolute inset-0 grid place-items-center text-[14px] text-texte-2">Chargement de la carte…</p>
        )}
      </div>
      <figcaption className="mt-2 text-[13.5px] text-texte-2">
        Un point par ville ou par lieu, de taille proportionnelle au nombre de titres. Cliquer sur un point pour voir les
        titres ; la liste complète suit la carte.
      </figcaption>
    </figure>
  );
}
