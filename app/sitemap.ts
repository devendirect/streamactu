import type { MetadataRoute } from "next";
import type { NouveautesParPlateforme } from "@/types";
import { anneeTop, recapPret } from "@/lib/annee-liens";
import {
  getNouveautesMois,
  getNouveautesSemaine,
  getSortiesAVenir,
} from "@/lib/tmdb";
import { PLATEFORMES } from "@/lib/plateformes";
import { GENRES_SEO } from "@/lib/genres";
import { GUIDES, MIN_GUIDES_INDEX, horodatageGuide } from "@/lib/guides";
import { ARTICLES, EDITIONS_COURANTES, MIN_ARTICLES_INDEX, NB_PAGES_ACTU, cheminFixe, horodatageArticle } from "@/lib/actu";
import {
  decalerSemaineISO,
  formatMoisURL,
  formatSemaineURL,
  getISOWeek,
  slugify,
} from "@/lib/utils";
import { donneesLieuxTournage } from "@/lib/lieux-tournage-donnees";

const BASE = process.env.SITE_URL ?? "https://streamactu.fr";

// Régénération quotidienne garantie, indépendamment des déploiements :
// les fenêtres (30 jours, semaines, mois) doivent glisser chaque jour.
export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  // ── Accueil (aujourd'hui) ──
  entries.push({
    url: BASE,
    changeFrequency: "daily",
    priority: 1.0,
    lastModified: now,
  });

  // ── Pages jour : plus au sitemap (diagnostic d'indexation du 2026-12-03,
  // docs/seo-geo/diagnostic-indexation-2026-12-03.md) ──
  // ≈ 190 mots dont 40 % communs aux autres jours, et les mêmes titres que la
  // semaine et le mois. Elles restent en ligne, indexables et reliées depuis
  // l'accueil et les semaines : seul le signal « page importante » disparaît.

  // ── 12 dernières semaines ──
  const { semaine: semCur, annee: anneeCur } = getISOWeek(now);
  for (let i = 0; i < 12; i++) {
    const { semaine, annee } = decalerSemaineISO(semCur, anneeCur, -i);
    entries.push({
      url: `${BASE}/${formatSemaineURL(semaine, annee)}`,
      changeFrequency: "weekly",
      priority: i === 0 ? 0.8 : 0.6,
    });
  }

  // ── 6 derniers mois ──
  for (let i = 1; i <= 6; i++) {
    const d = new Date(now);
    d.setUTCDate(15); // évite le débordement de fin de mois (ex. 31 → mois suivant)
    d.setUTCMonth(d.getUTCMonth() - i);
    entries.push({
      url: `${BASE}/${formatMoisURL(d.getUTCMonth() + 1, d.getUTCFullYear())}`,
      changeFrequency: "monthly",
      priority: i === 1 ? 0.7 : 0.5,
    });
  }

  // ── Prochaines sorties ──
  entries.push({
    url: `${BASE}/lieux-de-tournage`,
    changeFrequency: "weekly",
    priority: 0.6,
  });
  entries.push({
    url: `${BASE}/prochaines-sorties`,
    changeFrequency: "daily",
    priority: 0.8,
    lastModified: now,
  });
  // Sorties en salle de la semaine (change chaque mercredi)
  entries.push({
    url: `${BASE}/sorties-cinema`,
    changeFrequency: "weekly",
    priority: 0.7,
  });

  // ── Tops (3 derniers mois révolus + année en cours) ──
  for (let i = 1; i <= 3; i++) {
    const d = new Date(now);
    d.setUTCDate(15);
    d.setUTCMonth(d.getUTCMonth() - i);
    const mois = formatMoisURL(d.getUTCMonth() + 1, d.getUTCFullYear());
    entries.push(
      { url: `${BASE}/top/series-${mois}`, changeFrequency: "monthly", priority: i === 1 ? 0.7 : 0.5 },
      { url: `${BASE}/top/films-${mois}`, changeFrequency: "monthly", priority: i === 1 ? 0.7 : 0.5 }
    );
  }
  // Tops annuels : l'année précédente (recherchée toute l'année) et l'année en
  // cours dès que son top a de quoi remplir la page (la route 404 sinon ;
  // début janvier, il faut plusieurs semaines). Voir lib/annee-liens.ts.
  const anneeCourante = now.getUTCFullYear();
  const [anneeSeries, anneeFilms] = await Promise.all([anneeTop("serie", now), anneeTop("film", now)]);
  for (const [type, anneeTopType] of [["series", anneeSeries], ["films", anneeFilms]] as const) {
    if (anneeTopType === anneeCourante) {
      entries.push({ url: `${BASE}/top/${type}-${anneeCourante}`, changeFrequency: "weekly", priority: 0.7 });
    }
    entries.push({ url: `${BASE}/top/${type}-${anneeCourante - 1}`, changeFrequency: "monthly", priority: 0.6 });
  }

  // ── Pages plateforme (hub + types + prochaines sorties + archives + récaps) ──
  // Les prochaines-sorties d'une plateforme sans rien d'annoncé sont exclues
  // (elles sont noindex) ; en cas d'échec du fetch, on inclut tout (fail-open).
  let aVenir: NouveautesParPlateforme[] = [];
  try {
    aVenir = await getSortiesAVenir();
  } catch (err) {
    console.error("[sitemap] sorties à venir indisponibles (fail-open) :", err instanceof Error ? err.message : err);
  }

  // ── Archives mensuelles : 13 mois, filtrés par contenu réel ──
  // Le trafic des requêtes datées (« nouveautés netflix janvier 2026 ») est
  // saisonnier : il revient chaque année. La fenêtre de 3 mois laissait ces
  // pages sortir de l'index entre deux saisons.
  //
  // On déclare donc 13 mois, mais seulement les couples plateforme×mois qui
  // ont du contenu : la route 404 les autres (garde-fou anti-page-maigre) et
  // un sitemap qui pointe vers des 404 est un mauvais signal. 14 appels
  // partagés par les sept plateformes, déjà en cache si une page mois ou
  // année a été rendue (getNouveautesMois, cache 24h).
  const NB_MOIS_ARCHIVES = 13;
  const moisArchives = await Promise.all(
    // k = 0 est le mois en cours : jamais déclaré comme archive, mais il
    // compte pour décider si l'année en cours a de quoi remplir une page.
    Array.from({ length: NB_MOIS_ARCHIVES + 1 }, (_, k) => {
      const d = new Date(now);
      d.setUTCDate(15); // évite le débordement de fin de mois
      d.setUTCMonth(d.getUTCMonth() - k);
      const mois = d.getUTCMonth() + 1;
      const annee = d.getUTCFullYear();
      return getNouveautesMois(mois, annee)
        .then((par) => ({ mois, annee, position: k, par }))
        .catch(() => ({ mois, annee, position: k, par: null }));
    })
  );

  /** Nombre de sorties d'une plateforme sur un mois ; null = comptage indisponible */
  const compteMois = (
    entree: (typeof moisArchives)[number],
    plateformeId: number
  ): number | null => {
    if (entree.par === null) return null; // fail-open, comme pour les jours
    const data = entree.par.find((p) => p.plateforme.id === plateformeId);
    return (data?.series.length ?? 0) + (data?.films.length ?? 0);
  };

  for (const pf of PLATEFORMES) {
    entries.push({
      url: `${BASE}/${pf.slug}`,
      changeFrequency: "daily",
      priority: 0.9,
      lastModified: now,
    });
    entries.push(
      { url: `${BASE}/${pf.slug}/series`, changeFrequency: "weekly", priority: 0.7 },
      { url: `${BASE}/${pf.slug}/films`, changeFrequency: "weekly", priority: 0.7 }
    );

    const pfAVenir = aVenir.find((p) => p.plateforme.id === pf.id);
    const aDesSortiesAVenir =
      aVenir.length === 0 || // comptage indisponible → fail-open
      (pfAVenir?.series.length ?? 0) + (pfAVenir?.films.length ?? 0) > 0;
    if (aDesSortiesAVenir) {
      entries.push({
        url: `${BASE}/${pf.slug}/prochaines-sorties`,
        changeFrequency: "daily",
        priority: 0.6,
      });
    }
    for (const entree of moisArchives) {
      if (entree.position === 0) continue; // mois en cours : pas une archive
      const compte = compteMois(entree, pf.id);
      if (compte === 0) continue; // la route 404 cette page
      entries.push({
        url: `${BASE}/${pf.slug}/${formatMoisURL(entree.mois, entree.annee)}`,
        // Le trimestre récent bouge encore (TMDB complète les fiches) ;
        // au-delà, le mois est figé.
        changeFrequency: entree.position <= 3 ? "monthly" : "yearly",
        priority: entree.position <= 3 ? 0.5 : 0.4,
      });
    }

    // Récaps annuels : l'année en cours (encore alimentée) et la précédente
    // (figée mais recherchée toute l'année). Les années plus anciennes restent
    // atteignables par le maillage — comme les croisements genre×plateforme.
    //
    // Même filtre que les mois : une année dont aucun mois connu n'a de
    // contenu ne remplirait pas une page. Le test peut être faussement négatif
    // sur l'année précédente, dont la fenêtre de 13 mois ne couvre pas le
    // début — on omet alors une page valide du sitemap, ce qui est moins
    // coûteux que d'en déclarer une qui 404.
    // Année en cours : même test que la route (sorties jusqu'à aujourd'hui).
    // Les comptes mensuels incluent les sorties annoncées plus tard dans le
    // mois : le 2/01/2027, ils déclaraient /apple-tv-plus/2027, qui répondait 404.
    if (await recapPret(pf.id, anneeCourante)) {
      entries.push({ url: `${BASE}/${pf.slug}/${anneeCourante}`, changeFrequency: "weekly", priority: 0.6 });
    }
    for (const annee of [anneeCourante - 1]) {
      const comptes = moisArchives
        .filter((e) => e.annee === annee)
        .map((e) => compteMois(e, pf.id));
      const connu = comptes.some((c) => c !== null);
      if (connu && !comptes.some((c) => c !== null && c > 0)) continue;
      entries.push({ url: `${BASE}/${pf.slug}/${annee}`, changeFrequency: "monthly", priority: 0.5 });
    }
  }

  // ── Genres (hubs uniquement — les croisements genre×plateforme sont
  // découverts par le maillage interne et se 404-ent quand ils sont maigres) ──
  for (const g of GENRES_SEO) {
    entries.push({
      url: `${BASE}/genre/${g.slug}`,
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  // ── Pages statiques ──
  entries.push(
    { url: `${BASE}/a-propos`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/mentions-legales`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${BASE}/contact`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${BASE}/jeux`, changeFrequency: "daily", priority: 0.5 },
    { url: `${BASE}/retrouver`, changeFrequency: "monthly", priority: 0.5 }
  );

  // ── Actu (rien tant qu'aucun article n'est publié ; la liste à partir de MIN_ARTICLES_INDEX) ──
  if (ARTICLES.length >= MIN_ARTICLES_INDEX) {
    entries.push({ url: `${BASE}/actu`, changeFrequency: "weekly", priority: 0.6 });
  }
  for (let n = 2; n <= NB_PAGES_ACTU; n++) {
    entries.push({ url: `${BASE}/actu/page/${n}`, changeFrequency: "weekly", priority: 0.3 });
  }
  // Édition courante de chaque format à son adresse fixe ; son adresse datée
  // (canonical vers l'adresse fixe) n'entre qu'une fois archivée
  for (const a of EDITIONS_COURANTES) {
    entries.push({
      url: `${BASE}${cheminFixe(a.format)}`,
      lastModified: new Date(horodatageArticle(a.misAJour)),
      changeFrequency: a.format === "mois" ? "monthly" : "weekly",
      priority: 0.7,
    });
  }
  for (const a of ARTICLES.filter((a) => !EDITIONS_COURANTES.includes(a))) {
    entries.push({
      url: `${BASE}/actu/${a.slug}`,
      lastModified: new Date(horodatageArticle(a.misAJour)),
      changeFrequency: "yearly",
      priority: 0.5,
    });
  }

  // ── Guides (la liste /guides n'entre qu'à partir de MIN_GUIDES_INDEX guides) ──
  if (GUIDES.length >= MIN_GUIDES_INDEX) {
    entries.push({ url: `${BASE}/guides`, changeFrequency: "monthly", priority: 0.5 });
  }
  for (const g of GUIDES) {
    entries.push({
      url: `${BASE}/guides/${g.slug}`,
      lastModified: new Date(horodatageGuide(g.misAJour)),
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  // ── Fiches ──
  // Seulement celles qui apportent quelque chose en plus de TMDB (diagnostic
  // d'indexation du 2026-12-03) :
  // - séries sorties ces 4 dernières semaines : dates des épisodes en France ;
  // - titres tournés en France et disponibles en streaming (/lieux-de-tournage).
  // Les films des sorties récentes n'y sont plus : synopsis, distribution et
  // plateformes, comme partout ailleurs. Ils restent indexables, et IndexNow
  // les envoie toujours (flux RSS).
  const vues = new Set<string>();
  // Réutilise le cache des pages semaine ; en cas d'échec TMDB, le sitemap
  // de base reste servi.
  try {
    const semaines = [0, 1, 2, 3].map((i) => decalerSemaineISO(semCur, anneeCur, -i));
    const donnees = await Promise.all(
      semaines.map((s) => getNouveautesSemaine(s.semaine, s.annee))
    );

    for (const plateformes of donnees) {
      for (const pf of plateformes) {
        for (const contenu of pf.series) {
          const url = `${BASE}/${contenu.type}/${contenu.slug}`;
          if (vues.has(url)) continue;
          vues.add(url);
          entries.push({ url, changeFrequency: "weekly", priority: 0.6 });
        }
      }
    }
  } catch (err) {
    // TMDB indisponible — on n'ajoute pas les fiches cette fois-ci.
    console.error("[sitemap] fiches récentes indisponibles :", err instanceof Error ? err.message : err);
  }

  // Titres tournés en France, disponibles aujourd'hui (mêmes données et même
  // cache que /lieux-de-tournage ; même adresse que les liens de cette page)
  try {
    const tournages = await donneesLieuxTournage();
    for (const t of tournages?.titres ?? []) {
      const url = `${BASE}/${t.type}/${slugify(t.titre)}-${t.id}`;
      if (vues.has(url)) continue;
      vues.add(url);
      entries.push({ url, changeFrequency: "monthly", priority: 0.6 });
    }
  } catch (err) {
    console.error("[sitemap] fiches des lieux de tournage indisponibles :", err instanceof Error ? err.message : err);
  }

  return entries;
}
