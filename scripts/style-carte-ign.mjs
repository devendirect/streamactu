/**
 * Fond sombre de la carte /lieux-de-tournage, tiré du style « épuré » du
 * Plan IGN (Géoplateforme, Licence Ouverte 2.0). On garde peu de couches
 * (fond, eau, zones bâties, limites, grandes villes) et on les recolore aux
 * teintes du site ; les filtres et les zooms restent ceux de l'IGN.
 *
 *   node scripts/style-carte-ign.mjs
 *
 * Écrit components/carte/style-ign-sombre.json. À relancer si l'IGN change ses
 * couches (la carte affiche alors un fond vide ou des erreurs en console).
 */

import { writeFileSync } from "node:fs";
import path from "node:path";

const SOURCE = "https://data.geopf.fr/annexes/ressources/vectorTiles/styles/PLAN.IGN/epure.json";
const SORTIE = path.join(import.meta.dirname, "..", "components", "carte", "style-ign-sombre.json");

const FOND = "#0A0A0B";
const TERRE = "#1C1C20";
// Proche de TERRE : en outre-mer, la mer de l'IGN ne couvre qu'un rectangle autour de l'île
const EAU = "#131418";
const BATI = "#26262B";
const LIMITE = "#4A4A52";
const TEXTE = "#A1A1A8";

const r = await fetch(SOURCE);
if (!r.ok) throw new Error(`${SOURCE} : HTTP ${r.status}`);
const ign = await r.json();

/** Couche gardée → peinture sombre (null = couche écartée) */
function peinture(l) {
  const sl = l["source-layer"];
  if (l.id === "bckgrd") return { "fill-color": TERRE };
  if (sl === "hydro_surf" && /^hydro surfacique( Lagon)?$/.test(l.id)) return { "fill-color": EAU };
  if (sl === "bati_zone_surf" && l.id === "zone batie") return { "fill-color": BATI, "fill-opacity": 0.8 };
  if (sl === "limite_lin") {
    if (/limite etat 1|limite de région bandeau|limite de département bandeau/.test(l.id))
      return {
        "line-color": LIMITE,
        "line-width": /etat/.test(l.id) ? 1.2 : /région/.test(l.id) ? 0.9 : 0.5,
        "line-opacity": /département/.test(l.id) ? 0.6 : 1,
      };
    return null;
  }
  // Noms des villes, aux petits zooms seulement (importance 1 à 4)
  if (sl === "toponyme_localite_ponc" && /^toponyme localite importance [1-4]/.test(l.id))
    return { "text-color": TEXTE, "text-halo-color": FOND, "text-halo-width": 1.2 };
  return null;
}

const couches = [];
for (const l of ign.layers) {
  const paint = peinture(l);
  if (!paint) continue;
  const c = { id: l.id, type: l.type, source: l.source, paint };
  if (l["source-layer"]) c["source-layer"] = l["source-layer"];
  if (l.filter) c.filter = l.filter;
  if (l.minzoom !== undefined) c.minzoom = l.minzoom;
  if (l.maxzoom !== undefined) c.maxzoom = l.maxzoom;
  if (l.layout) {
    // Sans pictogramme : pas de sprite à charger
    const layout = { ...l.layout };
    delete layout["icon-image"];
    delete layout["icon-size"];
    if (l.type === "symbol") layout["text-anchor"] = "center";
    if (l.type === "symbol") delete layout["text-offset"];
    c.layout = layout;
  }
  couches.push(c);
}
if (couches.length < 10) throw new Error(`Trop peu de couches gardées (${couches.length}) : le style IGN a changé`);

const style = {
  version: 8,
  name: "Plan IGN sombre (StreamActu)",
  glyphs: ign.glyphs,
  sources: {
    [Object.keys(ign.sources)[0]]: {
      ...Object.values(ign.sources)[0],
      // Licence Ouverte 2.0 (fiche IGNF_PLAN-IGN de la Géoplateforme) : la source et
      // la date de dernière mise à jour ; le flux est mis à jour en continu
      attribution:
        '<a href="https://cartes.gouv.fr/rechercher-une-donnee/dataset/IGNF_PLAN-IGN" target="_blank" rel="noopener noreferrer">Plan IGN</a> © IGN, mis à jour en continu · <a href="https://www.etalab.gouv.fr/licence-ouverte-open-licence/" target="_blank" rel="noopener noreferrer">Licence Ouverte 2.0</a>',
    },
  },
  layers: [{ id: "fond", type: "background", paint: { "background-color": EAU } }, ...couches],
};
// Pas de « url » (metadata.json) : les tuiles suffisent et évitent une requête
delete style.sources[Object.keys(style.sources)[0]].url;
writeFileSync(SORTIE, JSON.stringify(style, null, 1) + "\n");
console.log(`${couches.length} couches → ${path.relative(process.cwd(), SORTIE)}`);
