/**
 * Lieux de tournage en France (page /lieux-de-tournage) : regroupement des
 * titres par région, puis par commune. Module pur, testé ; le chargement et
 * les plateformes du jour sont dans lib/lieux-tournage-donnees.ts.
 *
 * Données : scripts/import-tournages-france.mjs (Wikidata P915, CC0), titres
 * disponibles en streaming le jour de l'import.
 */

/** Fichier écrit par scripts/import-tournages-france.mjs */
export interface FichierTournagesFrance {
  source: { jeu: string; page: string; licence: string; maj: string; importeLe: string; titresWikidata: number };
  titres: TitreTournage[];
  lieux: Record<string, LieuTournage>;
}

export interface TitreTournage {
  type: "film" | "serie";
  id: number;
  titre: string;
  annee: number | null;
  votes: number;
  /** Identifiants Wikidata des lieux de tournage en France */
  lieux: string[];
  /** Chemin TMDB de l'affiche (2:3) et de l'image de fond (16:9) */
  affiche?: string | null;
  fond?: string | null;
  /** Pays de production (films) ou d'origine (séries), codes ISO, dans l'ordre de TMDB */
  pays?: string[];
}

export interface LieuTournage {
  nom: string;
  coord: [number, number] | null;
  commune: { id: string; nom: string; coord: [number, number] | null } | null;
  region: string | null;
}

/** Régions et départements d'outre-mer : section à part, en fin de page */
export const OUTRE_MER = ["La Réunion", "Guadeloupe", "Martinique", "Guyane", "Mayotte"];

export interface TitreGroupe extends TitreTournage {
  /** Lieux du titre dans ce groupe (communes, ou lieux sans commune), pour « autres lieux » */
  ou: string[];
}

export interface GroupeCommune {
  id: string;
  nom: string;
  coord: [number, number] | null;
  titres: TitreGroupe[];
}

export interface RegionTournage {
  region: string;
  outreMer: boolean;
  /** Titres distincts tournés dans la région */
  nbTitres: number;
  /** Communes d'au moins `seuil` titres, de la plus filmée à la moins filmée */
  communes: GroupeCommune[];
  /** Titres de la région tournés ailleurs que dans ces communes */
  autres: TitreGroupe[];
}

/** Ancre d'une région ou d'une commune (« provence-alpes-cote-d-azur ») */
export function ancre(nom: string): string {
  return nom
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Ancre de la région dans « Ailleurs en France » (lieux de moins de `seuil` titres) */
export function ancreAilleurs(region: string): string {
  return `ailleurs-${ancre(region)}`;
}

const parVotes = (a: TitreTournage, b: TitreTournage) => b.votes - a.votes || a.titre.localeCompare(b.titre, "fr");

/**
 * Titres par région, puis par commune. Un titre tourné dans plusieurs régions
 * ou communes apparaît dans chacune. Une commune n'a sa propre liste qu'à partir
 * de `seuil` titres ; les autres titres de la région vont dans « autres », avec
 * le nom de leurs lieux.
 */
export function grouperParRegion(
  titres: TitreTournage[],
  lieux: Record<string, LieuTournage>,
  seuil = 3
): RegionTournage[] {
  const regions = new Map<string, Map<string, { nom: string; coord: [number, number] | null; titres: Map<string, TitreGroupe> }>>();
  const sansCommune = new Map<string, Map<string, TitreGroupe>>();
  const parRegion = new Map<string, Set<string>>();

  for (const t of titres) {
    const cleTitre = `${t.type}-${t.id}`;
    for (const q of t.lieux) {
      const l = lieux[q];
      if (!l?.region) continue;
      (parRegion.get(l.region) ?? parRegion.set(l.region, new Set()).get(l.region)!).add(cleTitre);
      if (l.commune) {
        const communes = regions.get(l.region) ?? regions.set(l.region, new Map()).get(l.region)!;
        const c = communes.get(l.commune.id) ?? communes.set(l.commune.id, { nom: l.commune.nom, coord: l.commune.coord, titres: new Map() }).get(l.commune.id)!;
        const g = c.titres.get(cleTitre) ?? { ...t, ou: [] };
        if (!g.ou.includes(l.commune.nom)) g.ou.push(l.commune.nom);
        c.titres.set(cleTitre, g);
      } else {
        const autres = sansCommune.get(l.region) ?? sansCommune.set(l.region, new Map()).get(l.region)!;
        const g = autres.get(cleTitre) ?? { ...t, ou: [] };
        if (!g.ou.includes(l.nom)) g.ou.push(l.nom);
        autres.set(cleTitre, g);
      }
    }
  }

  const resultat: RegionTournage[] = [];
  for (const [region, cles] of parRegion) {
    const communes = [...(regions.get(region) ?? new Map())];
    const grandes = communes
      .filter(([, c]) => c.titres.size >= seuil)
      .map(([id, c]) => ({ id, nom: c.nom, coord: c.coord, titres: [...c.titres.values()].sort(parVotes) }))
      .sort((a, b) => b.titres.length - a.titres.length || a.nom.localeCompare(b.nom, "fr"));
    const dansGrandes = new Set(grandes.flatMap((c) => c.titres.map((t) => `${t.type}-${t.id}`)));

    // Autres : petites communes et lieux sans commune, hors titres déjà listés dans une grande commune
    const autres = new Map<string, TitreGroupe>();
    const ajouter = (cle: string, g: TitreGroupe) => {
      if (dansGrandes.has(cle)) return;
      const deja = autres.get(cle);
      if (deja) for (const o of g.ou) { if (!deja.ou.includes(o)) deja.ou.push(o); }
      else autres.set(cle, { ...g, ou: [...g.ou] });
    };
    for (const [, c] of communes) if (c.titres.size < seuil) for (const [cle, g] of c.titres) ajouter(cle, g);
    for (const [cle, g] of sansCommune.get(region) ?? new Map()) ajouter(cle, g);

    resultat.push({
      region,
      outreMer: OUTRE_MER.includes(region),
      nbTitres: cles.size,
      communes: grandes,
      autres: [...autres.values()].sort(parVotes),
    });
  }
  return resultat.sort(
    (a, b) => Number(a.outreMer) - Number(b.outreMer) || b.nbTitres - a.nbTitres || a.region.localeCompare(b.region, "fr")
  );
}

/** Nombre de titres distincts ayant au moins un lieu de tournage rattaché à une région */
export function nbTitresLocalises(titres: TitreTournage[], lieux: Record<string, LieuTournage>): number {
  return titres.filter((t) => t.lieux.some((q) => lieux[q]?.region)).length;
}

/**
 * Lieux trop étendus pour un point (départements, régions, pays) : leur
 * centre ne dit rien du tournage. Ils restent listés dans la page.
 */
const DEPARTEMENTS =
  "Ain|Aisne|Allier|Alpes-de-Haute-Provence|Hautes-Alpes|Alpes-Maritimes|Ardèche|Ardennes|Ariège|Aube|Aude|Aveyron|Bouches-du-Rhône|Calvados|Cantal|Charente|Charente-Maritime|Cher|Corrèze|Corse-du-Sud|Haute-Corse|Côte-d'Or|Côtes-d'Armor|Creuse|Dordogne|Doubs|Drôme|Eure|Eure-et-Loir|Finistère|Gard|Haute-Garonne|Gers|Gironde|Hérault|Ille-et-Vilaine|Indre|Indre-et-Loire|Isère|Jura|Landes|Loir-et-Cher|Loire|Haute-Loire|Loire-Atlantique|Loiret|Lot|Lot-et-Garonne|Lozère|Maine-et-Loire|Manche|Marne|Haute-Marne|Mayenne|Meurthe-et-Moselle|Meuse|Morbihan|Moselle|Nièvre|Nord|Oise|Orne|Pas-de-Calais|Puy-de-Dôme|Pyrénées-Atlantiques|Hautes-Pyrénées|Pyrénées-Orientales|Bas-Rhin|Haut-Rhin|Rhône|Haute-Saône|Saône-et-Loire|Sarthe|Savoie|Haute-Savoie|Seine-Maritime|Seine-et-Marne|Yvelines|Deux-Sèvres|Somme|Tarn|Tarn-et-Garonne|Var|Vaucluse|Vendée|Vienne|Haute-Vienne|Vosges|Yonne|Territoire de Belfort|Essonne|Hauts-de-Seine|Seine-Saint-Denis|Val-de-Marne|Val-d'Oise";
const ANCIENNES_REGIONS =
  "Alsace|Aquitaine|Auvergne|Basse-Normandie|Haute-Normandie|Bourgogne|Champagne-Ardenne|Franche-Comté|Languedoc-Roussillon|Limousin|Lorraine|Midi-Pyrénées|Nord-Pas-de-Calais|Picardie|Poitou-Charentes|Rhône-Alpes|Périgord|France";
const ETENDUS = new Set([...DEPARTEMENTS.split("|"), ...ANCIENNES_REGIONS.split("|")]);

/**
 * Lieu trop étendu pour être un point de la carte (département, région). En
 * outre-mer, l'île entière est gardée : à l'échelle de la carte, c'est un point.
 */
export function lieuEtendu(l: LieuTournage): boolean {
  if (l.commune || (l.region && OUTRE_MER.includes(l.region))) return false;
  return ETENDUS.has(l.nom) || l.nom === l.region || l.nom === "Corse";
}

/** Point de la carte : une commune (ou un lieu sans commune) et ses titres */
export interface PointCarte {
  nom: string;
  /** [longitude, latitude] */
  coord: [number, number];
  nbTitres: number;
  /** Titres du lieu (clés « film-123 »), du plus connu au moins connu, pour le panneau */
  cles: string[];
  region: string;
  /** Ancre de la section de la page où le lieu est listé */
  ancre: string;
  /** Le lieu a son chapitre « Tourné à … » (sinon : « Ailleurs en France ») */
  chapitre: boolean;
  outreMer: boolean;
}

/** Titre affiché dans le panneau de la carte : le strict nécessaire (données envoyées au navigateur) */
export interface TitreCarte {
  titre: string;
  annee: number | null;
  type: "film" | "serie";
  href: string;
  /** Chemin TMDB de l'affiche (le panneau y ajoute l'adresse) */
  affiche: string | null;
  origine: Origine;
  /** « États-Unis », « Coprod. FR », ou rien pour une production française */
  etiquette: string | null;
  pfs: number[];
}

/**
 * Points de la carte : un par commune (ou par lieu quand il n'a pas de commune
 * mais des coordonnées). L'ancre mène au sous-titre de la commune quand elle a sa
 * propre liste (même `seuil` que grouperParRegion), sinon à sa région dans
 * « Ailleurs en France ».
 */
export function pointsCarte(
  titres: TitreTournage[],
  lieux: Record<string, LieuTournage>,
  seuil = 3
): PointCarte[] {
  const points = new Map<string, { nom: string; coord: [number, number]; region: string; titres: Map<string, TitreTournage> }>();
  for (const t of titres) {
    for (const q of t.lieux) {
      const l = lieux[q];
      if (!l?.region || lieuEtendu(l)) continue;
      const ileEntiere = !l.commune && OUTRE_MER.includes(l.region);
      const [cle, nom, coord]: [string, string, [number, number] | null] = l.commune
        ? [l.commune.id, l.commune.nom, l.commune.coord ?? l.coord]
        : ileEntiere
          ? // « La Réunion » et « île de la Réunion » : un seul point
            [l.region, l.region, l.coord]
          : [q, l.nom, l.coord];
      if (!coord) continue;
      const p = points.get(cle) ?? points.set(cle, { nom, coord, region: l.region, titres: new Map() }).get(cle)!;
      p.titres.set(`${t.type}-${t.id}`, t);
    }
  }
  // Une commune a sa liste si elle compte `seuil` titres, coordonnées ou non : on recompte comme grouperParRegion
  const grandes = new Set(
    grouperParRegion(titres, lieux, seuil).flatMap((r) => r.communes.map((c) => c.id))
  );
  return [...points]
    .map(([cle, p]) => {
      const liste = [...p.titres.values()].sort(parVotes);
      return {
        nom: p.nom,
        coord: p.coord,
        nbTitres: liste.length,
        cles: liste.map((t) => `${t.type}-${t.id}`),
        region: p.region,
        ancre: grandes.has(cle) ? ancre(`${p.region}-${p.nom}`) : ancreAilleurs(p.region),
        chapitre: grandes.has(cle),
        outreMer: OUTRE_MER.includes(p.region),
      };
    })
    .sort((a, b) => b.nbTitres - a.nbTitres || a.nom.localeCompare(b.nom, "fr"));
}

/** fr : production française ; copro : coproduction avec la France ; etr : production étrangère */
export type Origine = "fr" | "copro" | "etr";

/** Origine d'un titre ; sans pays connu, on le compte comme français (cas rare, prudent) */
export function origineTitre(t: Pick<TitreTournage, "pays">): Origine {
  const pays = t.pays ?? [];
  if (pays.length === 0 || (pays.length === 1 && pays[0] === "FR")) return "fr";
  return pays.includes("FR") ? "copro" : "etr";
}

/**
 * Pays mis en avant pour une production étrangère. TMDB range les pays de
 * production par ordre alphabétique de code (GB avant US) : les États-Unis,
 * quand ils coproduisent, sont presque toujours le pays principal.
 */
export function paysPrincipal(t: Pick<TitreTournage, "pays">): string | null {
  const pays = (t.pays ?? []).filter((p) => p !== "FR");
  return pays.includes("US") ? "US" : (pays[0] ?? null);
}

const NOMS_PAYS = new Intl.DisplayNames(["fr"], { type: "region" });
/** Étiquette d'origine d'une affiche : pays principal d'une production étrangère, « Coprod. FR », ou rien */
export function etiquetteOrigine(t: Pick<TitreTournage, "pays">): string | null {
  const o = origineTitre(t);
  if (o === "copro") return "Coprod. FR";
  const pays = o === "etr" ? paysPrincipal(t) : null;
  return pays ? nomPays(pays) : null;
}

/** « US » → « États-Unis » */
export function nomPays(code: string): string {
  try {
    return NOMS_PAYS.of(code) ?? code;
  } catch {
    return code;
  }
}

export interface BilanTitres {
  n: number;
  etrangers: number;
  /** Pays le plus représenté parmi les productions étrangères */
  paysEtranger: string | null;
}

export function bilanTitres(liste: Pick<TitreTournage, "pays">[]): BilanTitres {
  const etr = liste.filter((t) => origineTitre(t) === "etr");
  const compte = new Map<string, number>();
  for (const t of etr) {
    const p = paysPrincipal(t);
    if (p) compte.set(p, (compte.get(p) ?? 0) + 1);
  }
  const paysEtranger = [...compte].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;
  return { n: liste.length, etrangers: etr.length, paysEtranger };
}

/** « 1 production étrangère », « 45 productions étrangères » */
export function productionsEtrangeres(n: number): string {
  return `${n.toLocaleString("fr-FR")} production${n > 1 ? "s" : ""} étrangère${n > 1 ? "s" : ""}`;
}

/** Ville ayant sa propre liste, avec sa région, de la plus filmée à la moins filmée */
export interface VilleTournage extends GroupeCommune {
  region: string;
  ancre: string;
}

export function villesClassees(regions: RegionTournage[]): VilleTournage[] {
  return regions
    .flatMap((r) => r.communes.map((c) => ({ ...c, region: r.region, ancre: ancre(`${r.region}-${c.nom}`) })))
    .sort((a, b) => b.titres.length - a.titres.length || a.nom.localeCompare(b.nom, "fr"));
}

/** « à Paris », « en Provence-Alpes-Côte d'Azur », « à La Réunion » */
export function prepositionLieu(nom: string, region: boolean): string {
  if (!region || /^(La Réunion|Mayotte)$/.test(nom)) return `à ${nom}`;
  return `en ${nom}`;
}
