"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import "./carte.css";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { GeoJSONSource, LngLatBoundsLike, Map as CarteMapLibre, MapGeoJSONFeature } from "maplibre-gl";
import { prepositionLieu, productionsEtrangeres, type PointCarte, type TitreCarte } from "@/lib/lieux-tournage";
import { EVENEMENT_FILTRE_TOURNAGES, filtreCourant, passeFiltre, type DetailFiltreTournages } from "./FiltresTournages";

/**
 * Carte des lieux de tournage (MapLibre, fond Plan IGN sombre, voir
 * scripts/style-carte-ign.mjs). La bibliothèque (~250 Ko gzip) n'est chargée
 * qu'à l'approche de la carte. La liste de la page reste le contenu principal :
 * sans JavaScript ou sans WebGL, la carte n'apparaît pas et rien ne manque.
 * Le panneau à côté montre les titres du lieu choisi et suit les filtres de la page.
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
};

/** Points qui ont au moins un titre passant le filtre, avec ce nombre (taille du rond, étiquette) */
function enGeoJson(points: PointCarte[], compte: number[]) {
  return {
    type: "FeatureCollection" as const,
    features: points.flatMap((p, i) =>
      compte[i] > 0
        ? [
            {
              type: "Feature" as const,
              id: i,
              geometry: { type: "Point" as const, coordinates: p.coord },
              properties: { i, nom: p.nom, n: compte[i] },
            },
          ]
        : []
    ),
  };
}

const AFFICHES_PANNEAU = 24;
/** Même hôte que TMDB_IMG (lib/tmdb, module serveur) */
const AFFICHE_W185 = "https://image.tmdb.org/t/p/w185";
const reduit = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Props {
  points: PointCarte[];
  parRegion: Record<string, number>;
  /** Titres des points, par clé « film-123 » */
  titres: Record<string, TitreCarte>;
}

export default function CarteTournages({ points, parRegion, titres }: Props) {
  const conteneur = useRef<HTMLDivElement>(null);
  const panneau = useRef<HTMLElement>(null);
  const carte = useRef<CarteMapLibre | null>(null);
  const [etat, setEtat] = useState<"attente" | "chargement" | "prete" | "erreur">("attente");
  const [vue, setVue] = useState("Métropole");
  const [filtre, setFiltre] = useState<DetailFiltreTournages>(filtreCourant);
  const [choisi, setChoisi] = useState(0);

  // Filtres de la page (barre du haut) : la carte et le panneau les suivent
  useEffect(() => {
    const suivre = (e: Event) => setFiltre((e as CustomEvent<DetailFiltreTournages>).detail);
    window.addEventListener(EVENEMENT_FILTRE_TOURNAGES, suivre);
    return () => window.removeEventListener(EVENEMENT_FILTRE_TOURNAGES, suivre);
  }, []);

  // Titres de chaque point qui passent le filtre
  const visibles = useMemo(
    () =>
      points.map((p) =>
        p.cles.flatMap((k) => {
          const t = titres[k];
          return t && passeFiltre(t.origine, t.pfs, filtre) ? [t] : [];
        })
      ),
    [points, titres, filtre]
  );
  // Lieu montré : celui choisi, ou le plus fourni si le filtre l'a vidé
  const montre = useMemo(() => {
    if (visibles[choisi]?.length) return choisi;
    let meilleur = -1;
    visibles.forEach((v, i) => {
      if (v.length > 0 && (meilleur < 0 || v.length > visibles[meilleur].length)) meilleur = i;
    });
    return meilleur;
  }, [visibles, choisi]);
  const listeLieux = useMemo(
    () =>
      points
        .map((p, i) => ({ i, nom: p.nom, n: visibles[i].length }))
        .filter((x) => x.n > 0)
        .sort((a, b) => b.n - a.n || a.nom.localeCompare(b.nom, "fr")),
    [points, visibles]
  );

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
          // Tous les titres d'abord ; l'effet du filtre redessine aussitôt si besoin
          m.addSource("lieux", { type: "geojson", data: enGeoJson(points, points.map((p) => p.nbTitres)) });
          m.addLayer({
            id: "lieux-points",
            type: "circle",
            source: "lieux",
            paint: {
              // Surface proportionnelle au nombre de titres
              "circle-radius": ["interpolate", ["linear"], ["sqrt", ["get", "n"]], 1, 4.5, 13, 26],
              "circle-color": "#E3A53A",
              "circle-opacity": [
                "case",
                ["any", ["boolean", ["feature-state", "survol"], false], ["boolean", ["feature-state", "choisi"], false]],
                1,
                0.78,
              ],
              "circle-stroke-color": ["case", ["boolean", ["feature-state", "choisi"], false], "#FFF1D2", "#0A0A0B"],
              "circle-stroke-width": ["case", ["boolean", ["feature-state", "choisi"], false], 3, 1.2],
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
            if (!f) return;
            setChoisi(f.properties.i as number);
            // Sur mobile, le panneau est sous la carte : on l'amène à l'écran s'il n'y est pas
            const p = panneau.current;
            if (p && p.getBoundingClientRect().top > window.innerHeight - 160) {
              p.scrollIntoView({ block: "nearest", behavior: reduit() ? "auto" : "smooth" });
            }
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

  // Le filtre redessine les points : absents s'ils n'ont plus de titre, plus petits sinon
  useEffect(() => {
    if (etat !== "prete") return;
    carte.current?.getSource<GeoJSONSource>("lieux")?.setData(enGeoJson(points, visibles.map((v) => v.length)));
  }, [etat, points, visibles]);

  // Lieu du panneau entouré sur la carte
  useEffect(() => {
    const m = carte.current;
    if (etat !== "prete" || !m || montre < 0) return;
    m.setFeatureState({ source: "lieux", id: montre }, { choisi: true });
    return () => {
      // En quittant la page, la carte est déjà détruite (effet de création, nettoyé avant)
      if (carte.current === m && m.getSource("lieux")) m.setFeatureState({ source: "lieux", id: montre }, { choisi: false });
    };
  }, [etat, montre, visibles]);

  const allerA = (v: Vue) => {
    setVue(v.nom);
    carte.current?.fitBounds(v.bornes, { padding: 16, duration: reduit() ? 0 : 1200 });
  };

  if (etat === "erreur") return null;
  const p = montre >= 0 ? points[montre] : undefined;
  const liste = montre >= 0 ? visibles[montre] : [];
  const etrangers = liste.filter((t) => t.origine === "etr").length;
  return (
    <figure>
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
              className="puce disabled:opacity-60"
            >
              {v.nom}
              {v.regions.length > 0 && <span className="tabular text-texte-2">{n}</span>}
            </button>
          );
        })}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(340px,410px)]">
        <div
          ref={conteneur}
          className="carte-tournages relative h-[440px] w-full overflow-hidden rounded-[14px] border border-trait bg-surface sm:h-[560px]"
        >
          {etat !== "prete" && (
            <p className="absolute inset-0 grid place-items-center text-[14px] text-texte-2">Chargement de la carte…</p>
          )}
        </div>
        {/* Rempli dans le navigateur seulement, à l'approche de la carte : ses titres sont déjà
            dans les chapitres de la page (HTML), inutile de les y répéter */}
        <aside
          ref={panneau}
          aria-label="Titres du lieu choisi"
          className="flex min-h-[200px] min-w-0 scroll-mt-40 flex-col rounded-[14px] border border-trait bg-surface p-4 lg:h-[560px]"
        >
          {etat === "attente" ? null : !p ? (
            <p className="m-auto text-[14.5px] text-texte-2">Aucun titre pour ce filtre.</p>
          ) : (
            <>
              <label className="flex items-center gap-2 text-[13px] text-texte-2">
                Lieu
                <select
                  value={montre}
                  onChange={(e) => setChoisi(Number(e.target.value))}
                  className="min-w-0 flex-1 rounded-lg border border-trait bg-surface-2 px-2 py-1.5 text-[14px] text-texte"
                >
                  {listeLieux.map((x) => (
                    <option key={x.i} value={x.i}>
                      {x.nom} ({x.n})
                    </option>
                  ))}
                </select>
              </label>
              <div aria-live="polite" className="mt-3.5">
                <p className="text-[12px] font-bold tracking-[0.06em] text-texte-2 uppercase">{p.region}</p>
                <p className="mt-0.5 text-[clamp(26px,2.4vw,32px)] leading-[1.05] font-black tracking-[-0.02em]">
                  {p.nom}
                </p>
                <p className="mt-1 text-[14px] text-texte-doux">
                  {/* Tous étrangers (filtre « Tournages étrangers ») : « 2 productions étrangères » seul */}
                  {etrangers === liste.length
                    ? productionsEtrangeres(etrangers)
                    : `${liste.length} titre${liste.length > 1 ? "s" : ""}${etrangers > 0 ? ` · ${productionsEtrangeres(etrangers)}` : ""}`}
                </p>
              </div>
              <ul className="mt-3.5 grid min-h-0 flex-1 grid-cols-3 content-start gap-x-2.5 gap-y-3.5 overflow-y-auto pr-1 [scrollbar-width:thin] max-lg:auto-cols-[min(30%,140px)] max-lg:grid-flow-col max-lg:grid-cols-none max-lg:overflow-x-auto max-lg:overflow-y-hidden max-lg:pb-2">
                {liste.slice(0, AFFICHES_PANNEAU).map((t) => (
                  <li key={t.href} className="min-w-0">
                    <Link href={t.href} prefetch={false} className="group block">
                      <span className="relative block aspect-[2/3] overflow-hidden rounded-lg bg-surface-2">
                        {t.affiche && (
                          <Image
                            src={`${AFFICHE_W185}${t.affiche}`}
                            alt=""
                            fill
                            sizes="128px"
                            className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                          />
                        )}
                        {t.etiquette && (
                          <span
                            className={`absolute top-1.5 left-1.5 max-w-[calc(100%-12px)] truncate rounded-md px-1.5 py-0.5 text-[10.5px] font-bold backdrop-blur-md ${
                              t.origine === "etr" ? "bg-ambre/90 text-fond" : "bg-black/60 text-texte"
                            }`}
                          >
                            {t.etiquette}
                          </span>
                        )}
                      </span>
                      <span className="mt-1.5 block truncate text-[13px] font-semibold group-hover:text-ambre">
                        {t.titre}
                      </span>
                      <span className="block text-[12px] text-texte-2">
                        {t.type === "serie" ? "Série" : "Film"}
                        {t.annee ? ` · ${t.annee}` : ""}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <a
                href={`#${p.ancre}`}
                className="mt-3 self-start text-[14.5px] font-semibold text-ambre underline underline-offset-[3px]"
              >
                {p.chapitre
                  ? `${liste.length > AFFICHES_PANNEAU ? `Les ${liste.length} titres : ` : ""}chapitre ${p.nom}`
                  : `Ailleurs ${prepositionLieu(p.region, true)}`}{" "}
                ↓
              </a>
            </>
          )}
        </aside>
      </div>
      <figcaption className="mt-2 text-[13.5px] text-texte-2">
        Un point par ville ou par lieu, de taille proportionnelle au nombre de titres. Cliquer sur un point, ou choisir
        un lieu dans la liste, affiche ses titres à côté de la carte ; tous les titres suivent, ville par ville.
      </figcaption>
    </figure>
  );
}
