import { unstable_cache } from "next/cache";
import type {
  Contenu,
  Serie,
  Film,
  PersonneCasting,
  Video,
  NouveautesParPlateforme,
  NouveautesAnnee,
  ResultatRecherche,
  ReponseTMDB,
  TMDBSerie,
  TMDBSerieDetail,
  TMDBSaisonDetail,
  SaisonEpisodes,
  TMDBFilm,
  TMDBReleaseDates,
  TMDBFilmDetail,
  TMDBAggregateCredits,
  TMDBCredits,
  TMDBVideos,
  TMDBGenreList,
  Genre,
  MediaType,
} from "@/types";
import { PLATEFORMES, PLATEFORME_PAR_ID, filtreFournisseurs, plateformesDepuisFournisseurs } from "@/lib/plateformes";
import { compositeursFilm, compositeursSerie } from "@/lib/compositeurs";
import { candidatsFilmographie, type CreditPersonne } from "@/lib/filmographie";
import { RESEAUX_PAR_PLATEFORME, plateformeDepuisNote, serieAnnonceeCredible } from "@/lib/calendrier";
import { calendrierSerie, saisonADetailler, type CalendrierSaison } from "@/lib/episodes";
import { sortieFrDansSemaine } from "@/lib/sorties-cinema";
import { classificationFilm, dureesSerie, normaliserClassification, statutSerie } from "@/lib/faits";
import {
  slugify,
  bornesMois,
  bornesSemaine,
  decalerSemaineISO,
  getISOWeek,
  scoreBayesien,
  toISO,
} from "@/lib/utils";

const BASE = "https://api.themoviedb.org/3";
export const TMDB_IMG = "https://image.tmdb.org/t/p";

// ──────────────────────────────────────────────
// Client HTTP
// ──────────────────────────────────────────────

function buildUrl(
  path: string,
  params: Record<string, string | number | boolean> = {}
): string {
  const url = new URL(`${BASE}${path}`);
  url.searchParams.set("language", "fr-FR");
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  return url.toString();
}

// ── Limiteur de concurrence global ────────────
// Le build Next parallélise fortement (workers × Promise.all de 14 requêtes) :
// sans garde-fou, des dizaines de connexions simultanées partent vers TMDB,
// qui répond 429 en rafale. On sérialise à N requêtes simultanées par
// processus (le build utilise plusieurs workers — les retries font le reste).
const MAX_CONCURRENCE = 4;
let requetesEnCours = 0;
const fileAttente: (() => void)[] = [];

async function acquerirSlot(): Promise<void> {
  if (requetesEnCours < MAX_CONCURRENCE) {
    requetesEnCours++;
    return;
  }
  await new Promise<void>((resolve) => fileAttente.push(resolve));
  // le slot est transmis directement par libererSlot, sans repasser par le compteur
}

function libererSlot(): void {
  const suivant = fileAttente.shift();
  if (suivant) suivant();
  else requetesEnCours--;
}

const MAX_TENTATIVES = 4;

async function tmdbGet<T>(
  path: string,
  params: Record<string, string | number | boolean> = {},
  ttl = 3600
): Promise<T> {
  // Authentification par Bearer token (API Read Access Token) : la clé ne
  // transite plus dans les URLs, donc plus dans les logs. Repli sur l'ancienne
  // clé v3 en query string si le token n'est pas configuré.
  const token = process.env.TMDB_API_TOKEN;
  const headers: Record<string, string> = { Accept: "application/json" };
  const url = new URL(buildUrl(path, params));
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    url.searchParams.set("api_key", process.env.TMDB_API_KEY!);
  }

  // Relances sur erreur transitoire (429, 5xx, réseau/timeout) : backoff
  // exponentiel avec jitter pour désynchroniser les vagues du build, et
  // respect du Retry-After envoyé par TMDB sur les 429.
  for (let tentative = 1; tentative <= MAX_TENTATIVES; tentative++) {
    let res: Response;
    await acquerirSlot();
    try {
      res = await fetch(url.toString(), {
        headers,
        next: { revalidate: ttl },
        signal: AbortSignal.timeout(10000),
      });
    } catch (err) {
      if (tentative === MAX_TENTATIVES) throw err;
      console.error(
        `[tmdb] échec réseau sur ${path} (tentative ${tentative}) :`,
        err instanceof Error ? err.message : err
      );
      await attendre(delaiBackoff(tentative));
      continue;
    } finally {
      libererSlot();
    }

    if (res.ok) return res.json() as Promise<T>;

    const transitoire = res.status === 429 || res.status >= 500;
    if (!transitoire || tentative === MAX_TENTATIVES) {
      throw new Error(`TMDB ${res.status} sur ${path}`);
    }

    const retryAfter = Number(res.headers.get("retry-after"));
    const delai =
      res.status === 429 && retryAfter > 0
        ? retryAfter * 1000 + Math.random() * 500
        : delaiBackoff(tentative);
    console.error(
      `[tmdb] ${res.status} sur ${path} (tentative ${tentative}/${MAX_TENTATIVES}), relance dans ${Math.round(delai)}ms`
    );
    await attendre(delai);
  }

  // Jamais atteint (la boucle lance ou retourne), mais TypeScript l'exige
  throw new Error(`TMDB inaccessible sur ${path}`);
}

/** Backoff exponentiel avec jitter : ~600ms, ~1,2s, ~2,4s */
function delaiBackoff(tentative: number): number {
  return 300 * 2 ** tentative + Math.random() * 400;
}

function attendre(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

// ──────────────────────────────────────────────
// Images
// ──────────────────────────────────────────────

export type PosterSize = "w185" | "w342" | "w500" | "w780" | "w1280" | "original";

export function posterUrl(
  path: string | null,
  size: PosterSize = "w342"
): string | null {
  return path ? `${TMDB_IMG}/${size}${path}` : null;
}

// ──────────────────────────────────────────────
// Genres (cache 7 jours)
// ──────────────────────────────────────────────

export const getGenresTv = unstable_cache(
  async (): Promise<Record<number, string>> => {
    const data = await tmdbGet<TMDBGenreList>("/genre/tv/list", {}, 604800);
    return Object.fromEntries(data.genres.map((g) => [g.id, g.name]));
  },
  ["genres-tv"],
  { revalidate: 604800 }
);

export const getGenresFilm = unstable_cache(
  async (): Promise<Record<number, string>> => {
    const data = await tmdbGet<TMDBGenreList>("/genre/movie/list", {}, 604800);
    return Object.fromEntries(data.genres.map((g) => [g.id, g.name]));
  },
  ["genres-film"],
  { revalidate: 604800 }
);

// ──────────────────────────────────────────────
// Mappers TMDB → types internes
// ──────────────────────────────────────────────

function mapGenreIds(ids: number[], ref: Record<number, string>): Genre[] {
  return ids.map((id) => ({ id, nom: ref[id] ?? "" })).filter((g) => g.nom);
}

function mapSerie(item: TMDBSerie, genres: Record<number, string>): Contenu {
  return {
    id: item.id,
    type: "serie",
    titre: item.name,
    slug: `${slugify(item.name)}-${item.id}`,
    poster: posterUrl(item.poster_path),
    backdrop: posterUrl(item.backdrop_path, "w780"),
    note: Math.round(item.vote_average * 10) / 10,
    nbVotes: item.vote_count,
    annee: item.first_air_date ? new Date(item.first_air_date).getFullYear() : 0,
    genres: mapGenreIds(item.genre_ids, genres),
    synopsis: item.overview,
    premiereDiffusion: item.first_air_date || undefined,
  };
}

function mapFilm(item: TMDBFilm, genres: Record<number, string>): Contenu {
  return {
    id: item.id,
    type: "film",
    titre: item.title,
    slug: `${slugify(item.title)}-${item.id}`,
    poster: posterUrl(item.poster_path),
    backdrop: posterUrl(item.backdrop_path, "w780"),
    note: Math.round(item.vote_average * 10) / 10,
    nbVotes: item.vote_count,
    annee: item.release_date ? new Date(item.release_date).getFullYear() : 0,
    genres: mapGenreIds(item.genre_ids, genres),
    synopsis: item.overview,
  };
}

// ──────────────────────────────────────────────
// Nouveautés par jour (cache 1h)
// ──────────────────────────────────────────────

export const getNouveautesJour = unstable_cache(
  async (dateISO: string): Promise<NouveautesParPlateforme[]> => {
    const [genresTv, genresFilm] = await Promise.all([
      getGenresTv(),
      getGenresFilm(),
    ]);

    const resultats = await Promise.all(
      PLATEFORMES.map(async (plateforme) => {
        const base = {
          with_watch_providers: filtreFournisseurs(plateforme.id),
          watch_region: "FR",
          "vote_count.gte": 5,
          sort_by: "popularity.desc",
        };

        const [tvData, filmData] = await Promise.all([
          tmdbGet<ReponseTMDB<TMDBSerie>>("/discover/tv", {
            ...base,
            "air_date.gte": dateISO,
            "air_date.lte": dateISO,
          }),
          tmdbGet<ReponseTMDB<TMDBFilm>>("/discover/movie", {
            ...base,
            "primary_release_date.gte": dateISO,
            "primary_release_date.lte": dateISO,
          }),
        ]);

        return {
          plateforme,
          series: tvData.results.slice(0, 12).map((s) => mapSerie(s, genresTv)),
          films: filmData.results.slice(0, 12).map((f) => mapFilm(f, genresFilm)),
        };
      })
    );

    return resultats.filter((r) => r.series.length > 0 || r.films.length > 0);
  },
  ["nouveautes-jour"],
  { revalidate: 3600 }
);

// ──────────────────────────────────────────────
// Compte des sorties d'un jour (cache 24h) — 2 appels légers, toutes
// plateformes confondues. Sert au sitemap pour écarter les jours creux.
// ──────────────────────────────────────────────

const TOUS_PROVIDERS = filtreFournisseurs(PLATEFORMES.map((p) => p.id));

export const getCompteJour = unstable_cache(
  async (dateISO: string): Promise<number> => {
    const base = {
      with_watch_providers: TOUS_PROVIDERS,
      watch_region: "FR",
      "vote_count.gte": 5,
    };
    const [tv, film] = await Promise.all([
      tmdbGet<ReponseTMDB<TMDBSerie>>("/discover/tv", {
        ...base,
        "air_date.gte": dateISO,
        "air_date.lte": dateISO,
      }, 86400),
      tmdbGet<ReponseTMDB<TMDBFilm>>("/discover/movie", {
        ...base,
        "primary_release_date.gte": dateISO,
        "primary_release_date.lte": dateISO,
      }, 86400),
    ]);
    return tv.total_results + film.total_results;
  },
  ["compte-jour"],
  { revalidate: 86400 }
);

// ──────────────────────────────────────────────
// Nouveautés par mois (cache 24h)
// ──────────────────────────────────────────────

/**
 * Nombre réel de séries et de films sortis sur une période, pour une ou
 * plusieurs plateformes. Les listes ne lisent que la première page de
 * /discover (20 titres) : leur longueur est un plafond, pas un total. Ici on
 * lit `total_results`, avec les mêmes filtres que les listes. Plusieurs
 * plateformes sont combinées en « OU » par TMDB : un titre présent sur deux
 * plateformes ne compte qu'une fois.
 */
export interface Totaux {
  series: number;
  films: number;
}

export const getTotaux = unstable_cache(
  async (debut: string, fin: string, plateformeIds: number[]): Promise<Totaux> => {
    const base = {
      with_watch_providers: filtreFournisseurs(plateformeIds),
      watch_region: "FR",
      "vote_count.gte": 5,
    };
    const [tvData, filmData] = await Promise.all([
      tmdbGet<ReponseTMDB<TMDBSerie>>("/discover/tv", {
        ...base,
        "air_date.gte": debut,
        "air_date.lte": fin,
      }),
      tmdbGet<ReponseTMDB<TMDBFilm>>("/discover/movie", {
        ...base,
        "primary_release_date.gte": debut,
        "primary_release_date.lte": fin,
      }),
    ]);
    return { series: tvData.total_results, films: filmData.total_results };
  },
  ["totaux-periode"],
  { revalidate: 3600 }
);

/** getTotaux avec repli (longueur des listes affichées) si TMDB ne répond pas */
export async function totauxOu(debut: string, fin: string, plateformeIds: number[], repli: Totaux): Promise<Totaux> {
  try {
    return await getTotaux(debut, fin, plateformeIds);
  } catch (err) {
    console.error(`[tmdb] totaux ${debut}→${fin} indisponibles :`, err instanceof Error ? err.message : err);
    return repli;
  }
}

/** Toutes les plateformes suivies, pour getTotaux */
export const IDS_PLATEFORMES = PLATEFORMES.map((p) => p.id);

/** Bornes ISO de la fenêtre « quatre dernières semaines » de getSortiesRecentesPlateforme */
export function bornesSortiesRecentes(nbSemaines = 4, depuis: Date = new Date()): { debut: string; fin: string } {
  const { semaine, annee } = getISOWeek(depuis);
  const plusAncienne = decalerSemaineISO(semaine, annee, -(nbSemaines - 1));
  return {
    debut: bornesSemaine(plusAncienne.semaine, plusAncienne.annee).debut,
    fin: bornesSemaine(semaine, annee).fin,
  };
}

export const getNouveautesMois = unstable_cache(
  async (mois: number, annee: number): Promise<NouveautesParPlateforme[]> => {
    const { debut, fin } = bornesMois(mois, annee);
    const [genresTv, genresFilm] = await Promise.all([
      getGenresTv(),
      getGenresFilm(),
    ]);

    return Promise.all(
      PLATEFORMES.map(async (plateforme) => {
        const base = {
          with_watch_providers: filtreFournisseurs(plateforme.id),
          watch_region: "FR",
          sort_by: "popularity.desc",
          "vote_count.gte": 5,
        };

        const [tvData, filmData] = await Promise.all([
          tmdbGet<ReponseTMDB<TMDBSerie>>("/discover/tv", {
            ...base,
            "air_date.gte": debut,
            "air_date.lte": fin,
          }),
          tmdbGet<ReponseTMDB<TMDBFilm>>("/discover/movie", {
            ...base,
            "primary_release_date.gte": debut,
            "primary_release_date.lte": fin,
          }),
        ]);

        return {
          plateforme,
          series: tvData.results.map((s) => mapSerie(s, genresTv)),
          films: filmData.results.map((f) => mapFilm(f, genresFilm)),
        };
      })
    );
  },
  ["nouveautes-mois"],
  { revalidate: 86400 }
);

/**
 * Vue « année » d'une plateforme : agrège les 12 mois de l'année (bornés au
 * mois en cours pour l'année courante) et en tire un palmarès annuel trié par
 * note pondérée, plus le détail mois par mois qui sert de maillage vers les
 * archives mensuelles.
 *
 * Réutilise les caches de getNouveautesMois — aucun appel TMDB supplémentaire
 * une fois les mois en cache, et le limiteur de concurrence encaisse la montée
 * en charge du premier rendu.
 */
export async function getNouveautesAnnee(
  plateformeId: number,
  annee: number,
  max = 20
): Promise<NouveautesAnnee | null> {
  const now = new Date();
  const dernierMois =
    annee === now.getUTCFullYear() ? now.getUTCMonth() + 1 : 12;
  if (annee > now.getUTCFullYear() || dernierMois < 1) return null;

  const parMois = await Promise.all(
    Array.from({ length: dernierMois }, (_, i) =>
      getNouveautesMois(i + 1, annee)
    )
  );

  const plateforme = PLATEFORME_PAR_ID[plateformeId];
  if (!plateforme) return null;

  const mois: NouveautesAnnee["mois"] = [];
  const series: Contenu[] = [];
  const films: Contenu[] = [];
  const vusSeries = new Set<number>();
  const vusFilms = new Set<number>();

  // Du plus récent au plus ancien : l'archive la plus fraîche en tête de liste.
  for (let i = parMois.length - 1; i >= 0; i--) {
    const data = parMois[i].find((p) => p.plateforme.id === plateformeId);
    if (!data) continue;
    if (data.series.length + data.films.length === 0) continue;

    mois.push({
      mois: i + 1,
      annee,
      nbSeries: data.series.length,
      nbFilms: data.films.length,
    });

    // Un titre peut ressortir sur deux mois consécutifs (date de sortie
    // révisée chez TMDB) : on ne le compte qu'une fois dans le palmarès.
    for (const s of data.series) {
      if (vusSeries.has(s.id)) continue;
      vusSeries.add(s.id);
      series.push(s);
    }
    for (const f of data.films) {
      if (vusFilms.has(f.id)) continue;
      vusFilms.add(f.id);
      films.push(f);
    }
  }

  const parNote = (a: Contenu, b: Contenu) =>
    scoreBayesien(b.note, b.nbVotes) - scoreBayesien(a.note, a.nbVotes);

  // Totaux exacts de l'année : additionner les mois compterait deux fois une
  // série diffusée sur deux mois, et chaque mois est plafonné à 20 titres.
  const finAnnee = annee === now.getUTCFullYear() ? toISO(now) : `${annee}-12-31`;
  let totaux: Totaux = { series: series.length, films: films.length };
  try {
    totaux = await getTotaux(`${annee}-01-01`, finAnnee, [plateformeId]);
  } catch (err) {
    console.error(`[tmdb] totaux ${plateformeId}/${annee} indisponibles :`, err instanceof Error ? err.message : err);
  }

  return {
    plateforme,
    annee,
    mois,
    series: [...series].sort(parNote).slice(0, max),
    films: [...films].sort(parNote).slice(0, max),
    totalSeries: totaux.series,
    totalFilms: totaux.films,
  };
}

// ──────────────────────────────────────────────
// Nouveautés par semaine (cache 1h)
// ──────────────────────────────────────────────

export const getNouveautesSemaine = unstable_cache(
  async (semaine: number, annee: number): Promise<NouveautesParPlateforme[]> => {
    const { debut, fin } = bornesSemaine(semaine, annee);
    const [genresTv, genresFilm] = await Promise.all([getGenresTv(), getGenresFilm()]);

    return Promise.all(
      PLATEFORMES.map(async (plateforme) => {
        const base = {
          with_watch_providers: filtreFournisseurs(plateforme.id),
          watch_region: "FR",
          sort_by: "popularity.desc",
          "vote_count.gte": 5,
        };
        const [tvData, filmData] = await Promise.all([
          tmdbGet<ReponseTMDB<TMDBSerie>>("/discover/tv", {
            ...base,
            "air_date.gte": debut,
            "air_date.lte": fin,
          }),
          tmdbGet<ReponseTMDB<TMDBFilm>>("/discover/movie", {
            ...base,
            "primary_release_date.gte": debut,
            "primary_release_date.lte": fin,
          }),
        ]);
        return {
          plateforme,
          series: tvData.results.map((s) => mapSerie(s, genresTv)),
          films: filmData.results.map((f) => mapFilm(f, genresFilm)),
        };
      })
    );
  },
  ["nouveautes-semaine"],
  { revalidate: 3600 }
);

// ──────────────────────────────────────────────
// Sorties récentes d'une plateforme (N dernières semaines, dédupliquées,
// récent d'abord). Réutilise les caches semaine — aucun appel propre.
// ──────────────────────────────────────────────

export async function getSortiesRecentesPlateforme(
  plateformeId: number,
  nbSemaines = 4
): Promise<{ series: Contenu[]; films: Contenu[] }> {
  const { semaine, annee } = getISOWeek(new Date());
  const semaines = Array.from({ length: nbSemaines }, (_, i) =>
    decalerSemaineISO(semaine, annee, -i)
  );
  const donnees = await Promise.all(
    semaines.map((s) => getNouveautesSemaine(s.semaine, s.annee))
  );

  const vus = new Set<number>();
  const series: Contenu[] = [];
  const films: Contenu[] = [];
  for (const plateformes of donnees) {
    const data = plateformes.find((p) => p.plateforme.id === plateformeId);
    if (!data) continue;
    for (const s of data.series) {
      if (!vus.has(s.id)) { vus.add(s.id); series.push(s); }
    }
    for (const f of data.films) {
      if (!vus.has(f.id)) { vus.add(f.id); films.push(f); }
    }
  }
  return { series, films };
}

// ──────────────────────────────────────────────
// Disponibilité streaming FR (watch providers)
// ──────────────────────────────────────────────

interface TMDBProviders {
  results: {
    FR?: {
      flatrate?: { provider_id: number; provider_name: string }[];
    };
  };
}

/** Plateformes FR (abonnement) où un contenu est disponible. [] si aucune ou en cas d'erreur. */
export async function getProvidersFR(
  media: "movie" | "tv",
  id: number
): Promise<string[]> {
  try {
    const providers = await tmdbGet<TMDBProviders>(`/${media}/${id}/watch/providers`);
    return providers.results?.FR?.flatrate?.map((p) => p.provider_name) ?? [];
  } catch (err) {
    console.error(`[tmdb] providers indisponibles pour ${media}/${id} :`, err instanceof Error ? err.message : err);
    return [];
  }
}

/** Titre d'une personne disponible en streaming en France (panneau acteur) */
export interface TitrePersonne {
  type: "film" | "serie";
  id: number;
  titre: string;
  annee: number | null;
  href: string;
  affiche: string | null;
  personnage: string | null;
  plateformes: { nom: string; slug: string; couleur: string }[];
}

/** Au plus, dans le panneau acteur */
const MAX_TITRES_PERSONNE = 10;

/**
 * Films et séries d'une personne disponibles aujourd'hui sur une plateforme
 * suivie, du plus connu au moins connu (hors titre de la fiche, filtré par
 * l'appelant). Plateformes relues au plus toutes les 12 h.
 */
export const getTitresPersonne = unstable_cache(
  async (personne: number): Promise<TitrePersonne[]> => {
    const credits = await tmdbGet<{ cast?: CreditPersonne[] }>(`/person/${personne}/combined_credits`);
    const candidats = candidatsFilmographie(credits.cast, null);
    const avecPlateformes = await Promise.all(
      candidats.map(async (c) => ({
        c,
        plateformes: plateformesDepuisFournisseurs(await getProvidersFR(c.type === "film" ? "movie" : "tv", c.id)),
      }))
    );
    return avecPlateformes
      .filter((x) => x.plateformes.length > 0)
      .slice(0, MAX_TITRES_PERSONNE + 1) // + 1 : le titre de la fiche, retiré ensuite
      .map(({ c, plateformes }) => ({
        type: c.type,
        id: c.id,
        titre: c.titre,
        annee: c.annee,
        href: `/${c.type}/${slugify(c.titre)}-${c.id}`,
        affiche: posterUrl(c.affiche, "w185"),
        personnage: c.personnage,
        plateformes: plateformes.map((p) => ({ nom: p.nom, slug: p.slug, couleur: p.couleur })),
      }));
  },
  ["titres-personne"],
  { revalidate: 43200 }
);

/**
 * Disponibilité d'un titre de Ma liste pour « Quel abonnement ce mois-ci ? » :
 * plateformes suivies (abonnement, France) et date du prochain épisode d'une
 * série (date d'origine TMDB). Un seul appel par titre, cache 12 h. Une erreur :
 * null, le titre est alors ignoré.
 */
export const getDispoTitre = unstable_cache(
  async (type: MediaType, id: number): Promise<{ plateformes: number[]; prochainEpisode: string | null } | null> => {
    try {
      const data = await tmdbGet<{ "watch/providers"?: TMDBProviders; next_episode_to_air?: { air_date: string | null } | null }>(
        `/${type === "serie" ? "tv" : "movie"}/${id}`,
        { append_to_response: "watch/providers" },
        43200
      );
      const noms = data["watch/providers"]?.results?.FR?.flatrate?.map((p) => p.provider_name) ?? [];
      return {
        plateformes: plateformesDepuisFournisseurs(noms).map((p) => p.id),
        prochainEpisode: data.next_episode_to_air?.air_date || null,
      };
    } catch (err) {
      console.error(`[tmdb] dispo de ${type}/${id} :`, err instanceof Error ? err.message : err);
      return null;
    }
  },
  ["dispo-titre"],
  { revalidate: 43200 }
);

export type AgendaTitre =
  | { type: "serie"; id: number; titre: string; slug: string; calendrier: (CalendrierSaison & { plateforme: number | null }) | null }
  | { type: "film"; id: number; titre: string; slug: string; sortieNumerique: { date: string; plateforme: number | null } | null };

/**
 * Ce qu'un titre de Ma liste met dans l'agenda : les épisodes de la saison en
 * cours (même calcul que la fiche, décalage français compris), ou la sortie
 * numérique française à venir d'un film. Une erreur : rien pour ce titre.
 */
export const getAgendaTitre = unstable_cache(
  async (type: MediaType, id: number): Promise<AgendaTitre | null> => {
    const aujourdhui = toISO(new Date());
    try {
      if (type === "serie") {
        const detail = await tmdbGet<TMDBSerieDetail & { "watch/providers"?: TMDBProviders }>(
          `/tv/${id}`,
          { append_to_response: "watch/providers" },
          43200
        );
        const noms = detail["watch/providers"]?.results?.FR?.flatrate?.map((p) => p.provider_name) ?? [];
        const episodes = await getEpisodesSaison(detail);
        return {
          type,
          id,
          titre: detail.name,
          slug: `${slugify(detail.name)}-${id}`,
          calendrier: calendrierSerie(
            episodes ?? undefined,
            (detail.networks ?? []).map((n) => n.id),
            plateformesDepuisFournisseurs(noms).map((p) => p.id),
            aujourdhui
          ),
        };
      }
      const film = await tmdbGet<{ title: string; release_dates?: TMDBReleaseDates }>(
        `/movie/${id}`,
        { append_to_response: "release_dates" },
        43200
      );
      const sortie = (film.release_dates?.results ?? [])
        .filter((r) => r.iso_3166_1 === "FR")
        .flatMap((r) => r.release_dates)
        .filter((d) => d.type === 4 && d.release_date.slice(0, 10) >= aujourdhui)
        .sort((a, b) => a.release_date.localeCompare(b.release_date))[0];
      return {
        type,
        id,
        titre: film.title,
        slug: `${slugify(film.title)}-${id}`,
        sortieNumerique: sortie ? { date: sortie.release_date.slice(0, 10), plateforme: plateformeDepuisNote(sortie.note) } : null,
      };
    } catch (err) {
      console.error(`[tmdb] agenda de ${type}/${id} :`, err instanceof Error ? err.message : err);
      return null;
    }
  },
  ["agenda-titre"],
  { revalidate: 21600 }
);

// ──────────────────────────────────────────────
// Images de mise en avant (une de l'accueil, cache 7 jours) : logo du titre
// (français, sinon anglais) et grande image de fond sans texte
// ──────────────────────────────────────────────

interface TMDBImage {
  file_path: string;
  iso_639_1: string | null;
  vote_average: number;
  /** largeur / hauteur */
  aspect_ratio?: number;
}

export const getImagesUne = unstable_cache(
  async (type: MediaType, id: number): Promise<{ logo: string | null; logoRatio: number | null; fond: string | null }> => {
    try {
      const data = await tmdbGet<{ logos: TMDBImage[]; backdrops: TMDBImage[] }>(
        `/${type === "serie" ? "tv" : "movie"}/${id}/images`,
        { include_image_language: "fr,en,null" },
        604800
      );
      const logo = data.logos.find((l) => l.iso_639_1 === "fr") ?? data.logos.find((l) => l.iso_639_1 === "en");
      // Fond sans texte d'abord (langue nulle), le mieux noté
      const fond = [...data.backdrops].sort(
        (a, b) => Number(a.iso_639_1 !== null) - Number(b.iso_639_1 !== null) || b.vote_average - a.vote_average
      )[0];
      return {
        logo: posterUrl(logo?.file_path ?? null, "w500"),
        logoRatio: logo?.aspect_ratio ?? null,
        fond: posterUrl(fond?.file_path ?? null, "w1280"),
      };
    } catch (err) {
      console.error(`[tmdb] images indisponibles pour ${type}/${id} :`, err instanceof Error ? err.message : err);
      return { logo: null, logoRatio: null, fond: null };
    }
  },
  ["images-une"],
  { revalidate: 604800 }
);

// ──────────────────────────────────────────────
// Détail série
// ──────────────────────────────────────────────

export const getDetailSerie = unstable_cache(
  async (id: number): Promise<Serie> => {
    const [detail, credits, videos, dispo, cumules] = await Promise.all([
      tmdbGet<TMDBSerieDetail>(`/tv/${id}`, { append_to_response: "content_ratings,external_ids" }),
      tmdbGet<TMDBCredits>(`/tv/${id}/credits`),
      tmdbGet<TMDBVideos>(`/tv/${id}/videos`),
      getProvidersFR("tv", id),
      // Compositeurs : un bonus, la fiche s'affiche sans
      tmdbGet<TMDBAggregateCredits>(`/tv/${id}/aggregate_credits`).catch(() => null),
    ]);

    const trailer = trouverTrailer(videos.results);
    const casting = mapCasting(credits.cast);
    const genres = detail.genres.map((g) => ({ id: g.id, nom: g.name }));

    const derniereS = detail.seasons.at(-1);
    const [episodesSaison, durees] = await Promise.all([getEpisodesSaison(detail), getDureesSerie(detail)]);

    return {
      id: detail.id,
      type: "serie",
      titre: detail.name,
      slug: `${slugify(detail.name)}-${detail.id}`,
      poster: posterUrl(detail.poster_path),
      backdrop: posterUrl(detail.backdrop_path, "w780"),
      note: Math.round(detail.vote_average * 10) / 10,
      nbVotes: detail.vote_count,
      annee: detail.first_air_date ? new Date(detail.first_air_date).getFullYear() : 0,
      dateSortie: detail.first_air_date || undefined,
      genres,
      synopsis: detail.overview,
      nbSaisons: detail.number_of_seasons,
      nbEpisodes: detail.number_of_episodes,
      saisonActuelle: derniereS?.season_number,
      saisons: detail.seasons.map((s) => ({
        numero: s.season_number,
        nom: s.name,
        nbEpisodes: s.episode_count,
        dateDiffusion: s.air_date,
      })),
      casting,
      trailer,
      dispo,
      reseaux: (detail.networks ?? []).map((n) => n.id),
      ...optionnels({
        classification: normaliserClassification(
          detail.content_ratings?.results.find((r) => r.iso_3166_1 === "FR")?.rating
        ),
        statut: statutSerie(detail.status),
        wikidataId: detail.external_ids?.wikidata_id || null,
        imdbId: detail.external_ids?.imdb_id || null,
        derniereDiffusion: detail.last_air_date || null,
        titreOriginal: detail.original_name && detail.original_name !== detail.name ? detail.original_name : null,
        createurs: detail.created_by?.length ? detail.created_by.map((c) => c.name) : null,
        societes: detail.production_companies?.length ? detail.production_companies.map((c) => c.name) : null,
        compositeurs: nonVide(compositeursSerie(cumules?.crew)),
      }),
      ...(episodesSaison ? { episodesSaison } : {}),
      ...(durees && durees.parSaison.length > 0 ? { dureesSaisons: durees.parSaison } : {}),
      ...(durees?.total ? { dureeTotale: durees.total } : {}),
    };
  },
  ["detail-serie"],
  { revalidate: 3600 }
);

/** Garde les champs renseignés : une fiche sans donnée n'a pas la clé (cache JSON plus léger) */
function optionnels<T extends Record<string, unknown>>(champs: T): { [K in keyof T]?: NonNullable<T[K]> } {
  return Object.fromEntries(Object.entries(champs).filter(([, v]) => v != null)) as { [K in keyof T]?: NonNullable<T[K]> };
}

/**
 * Épisodes datés de la saison en cours de diffusion (un appel de plus,
 * seulement pour les séries diffusées autour d'aujourd'hui). Une erreur ne
 * doit pas empêcher la fiche : pas de calendrier, c'est tout.
 */
async function getEpisodesSaison(detail: TMDBSerieDetail): Promise<SaisonEpisodes | null> {
  const n = saisonADetailler(detail.next_episode_to_air, detail.last_episode_to_air, toISO(new Date()));
  if (n === null) return null;
  try {
    const s = await tmdbGet<TMDBSaisonDetail>(`/tv/${detail.id}/season/${n}`);
    return {
      saison: n,
      ...(s.name ? { nom: s.name } : {}),
      episodes: (s.episodes ?? []).map((e) => ({
        numero: e.episode_number,
        date: e.air_date || null,
        duree: e.runtime || null,
      })),
    };
  } catch (err) {
    console.error(`[tmdb] saison ${n} de la série ${detail.id} :`, err);
    return null;
  }
}

/** TMDB refuse plus de 20 sous-requêtes append_to_response par appel (400, vérifié le 2026-10-28) */
const SAISONS_PAR_APPEL = 20;
/** Au-delà, pas de durée (feuilletons quotidiens : trop d'appels pour une ligne) */
const MAX_SAISONS_DUREE = 40;

/**
 * Durée des épisodes déjà diffusés, saison par saison, pour « combien de temps
 * pour tout voir ». Les saisons sont ajoutées à l'appel de la série par paquets
 * de 20 (un appel pour la plupart des séries). Une erreur : pas de durée.
 */
async function getDureesSerie(detail: TMDBSerieDetail): Promise<ReturnType<typeof dureesSerie> | null> {
  const numeros = detail.seasons.filter((s) => s.season_number > 0 && s.episode_count > 0).map((s) => s.season_number);
  if (numeros.length === 0 || numeros.length > MAX_SAISONS_DUREE) return null;
  const paquets: number[][] = [];
  for (let i = 0; i < numeros.length; i += SAISONS_PAR_APPEL) paquets.push(numeros.slice(i, i + SAISONS_PAR_APPEL));
  try {
    const reponses = await Promise.all(
      paquets.map((p) =>
        tmdbGet<Record<string, TMDBSaisonDetail | undefined>>(
          `/tv/${detail.id}`,
          { append_to_response: p.map((n) => `season/${n}`).join(",") },
          86400
        )
      )
    );
    const trouvees = numeros.map((n) => ({ saison: n, detail: reponses.map((r) => r[`season/${n}`]).find(Boolean) }));
    const saisons = trouvees.flatMap(({ saison, detail: s }) =>
      s ? [{ saison, episodes: s.episodes.map((e) => ({ numero: e.episode_number, date: e.air_date || null, duree: e.runtime || null })) }] : []
    );
    const durees = dureesSerie(saisons, toISO(new Date()));
    // Une saison absente de la réponse : les saisons connues restent, mais pas de total
    return saisons.length === numeros.length ? durees : { ...durees, total: null };
  } catch (err) {
    console.error(`[tmdb] durées de la série ${detail.id} :`, err);
    return null;
  }
}

// ──────────────────────────────────────────────
// Détail film
// ──────────────────────────────────────────────

export const getDetailFilm = unstable_cache(
  async (id: number): Promise<Film> => {
    const [detail, credits, videos, dispo] = await Promise.all([
      tmdbGet<TMDBFilmDetail>(`/movie/${id}`, { append_to_response: "release_dates,external_ids" }),
      tmdbGet<TMDBCredits>(`/movie/${id}/credits`),
      tmdbGet<TMDBVideos>(`/movie/${id}/videos`),
      getProvidersFR("movie", id),
    ]);

    const trailer = trouverTrailer(videos.results);
    const casting = mapCasting(credits.cast);
    const genres = detail.genres.map((g) => ({ id: g.id, nom: g.name }));
    const sortiesFR = detail.release_dates?.results.find((r) => r.iso_3166_1 === "FR")?.release_dates ?? [];
    const sortiesSalleFR = sortiesFR
      .filter((s) => s.type === 3 && s.release_date)
      .map((s) => s.release_date.slice(0, 10))
      .sort();

    return {
      id: detail.id,
      type: "film",
      titre: detail.title,
      slug: `${slugify(detail.title)}-${detail.id}`,
      poster: posterUrl(detail.poster_path),
      backdrop: posterUrl(detail.backdrop_path, "w780"),
      note: Math.round(detail.vote_average * 10) / 10,
      nbVotes: detail.vote_count,
      annee: detail.release_date ? new Date(detail.release_date).getFullYear() : 0,
      dateSortie: detail.release_date || undefined,
      genres,
      synopsis: detail.overview,
      duree: detail.runtime,
      casting,
      realisateurs: (credits.crew ?? [])
        .filter((c) => c.job === "Director")
        .map((c) => c.name),
      trailer,
      dispo,
      ...optionnels({
        classification: classificationFilm(sortiesFR),
        wikidataId: detail.external_ids?.wikidata_id || null,
        imdbId: detail.external_ids?.imdb_id || null,
        titreOriginal: detail.original_title && detail.original_title !== detail.title ? detail.original_title : null,
        anneeSalleFR: sortiesSalleFR.length > 0 ? Number(sortiesSalleFR[0].slice(0, 4)) : null,
        sortieSalleFR: sortiesSalleFR[0] ?? null,
        compositeurs: nonVide(compositeursFilm(credits.crew)),
      }),
    };
  },
  ["detail-film"],
  { revalidate: 3600 }
);

// ──────────────────────────────────────────────
// Recherche
// ──────────────────────────────────────────────

export async function rechercherContenu(query: string): Promise<ResultatRecherche[]> {
  if (!query.trim()) return [];

  const data = await tmdbGet<
    ReponseTMDB<(TMDBSerie | TMDBFilm) & { media_type: string }>
  >("/search/multi", { query, include_adult: false }, 0);

  return data.results
    .filter((r) => r.media_type === "tv" || r.media_type === "movie")
    .slice(0, 20)
    .map((r) => {
      if (r.media_type === "tv") {
        const s = r as TMDBSerie & { media_type: string };
        return {
          id: s.id,
          type: "serie" as const,
          titre: s.name,
          slug: `${slugify(s.name)}-${s.id}`,
          poster: posterUrl(s.poster_path),
          note: Math.round(s.vote_average * 10) / 10,
          annee: s.first_air_date ? new Date(s.first_air_date).getFullYear() : 0,
        };
      }
      const f = r as TMDBFilm & { media_type: string };
      return {
        id: f.id,
        type: "film" as const,
        titre: f.title,
        slug: `${slugify(f.title)}-${f.id}`,
        poster: posterUrl(f.poster_path),
        note: Math.round(f.vote_average * 10) / 10,
        annee: f.release_date ? new Date(f.release_date).getFullYear() : 0,
      };
    });
}

// ──────────────────────────────────────────────
// Sorties à venir (28 prochains jours, cache 6h)
// Périmètre : nouvelles séries (date du premier épisode) et films. Les
// retours de saisons sont exclus : leurs dates sont peu fiables.
// TMDB ne rattache un titre à une plateforme qu'une fois disponible : le
// filtre par plateforme seul ne trouve presque rien. On ajoute donc les
// séries annoncées par le réseau d'origine de la plateforme et les films dont
// la sortie numérique en France nomme la plateforme (règles : lib/calendrier.ts).
// Pas de filtre sur les votes : les contenus futurs n'en ont pas encore.
// ──────────────────────────────────────────────

/** Films lus parmi les sorties numériques françaises de la période */
const MAX_FILMS_NUMERIQUES = 60;

/** Films de la période avec une sortie numérique française qui nomme une plateforme suivie */
async function filmsNumeriquesFR(
  debutISO: string,
  finISO: string
): Promise<{ film: TMDBFilm; plateformeId: number; date: string }[]> {
  const films: TMDBFilm[] = [];
  for (let page = 1; page <= 3 && films.length < MAX_FILMS_NUMERIQUES; page++) {
    const data = await tmdbGet<ReponseTMDB<TMDBFilm>>("/discover/movie", {
      region: "FR",
      with_release_type: 4,
      sort_by: "popularity.desc",
      "release_date.gte": debutISO,
      "release_date.lte": finISO,
      page,
    }, 21600);
    films.push(...data.results);
    if (page >= data.total_pages) break;
  }

  const trouves = await Promise.all(
    films.slice(0, MAX_FILMS_NUMERIQUES).map(async (film) => {
      try {
        const rd = await tmdbGet<TMDBReleaseDates>(`/movie/${film.id}/release_dates`, {}, 21600);
        const sortie = rd.results
          .filter((r) => r.iso_3166_1 === "FR")
          .flatMap((r) => r.release_dates)
          .find((d) => d.type === 4 && d.release_date.slice(0, 10) >= debutISO && d.release_date.slice(0, 10) <= finISO);
        const plateformeId = plateformeDepuisNote(sortie?.note);
        return sortie && plateformeId ? { film, plateformeId, date: sortie.release_date.slice(0, 10) } : null;
      } catch (err) {
        console.error(`[tmdb] dates de sortie du film ${film.id} indisponibles :`, err instanceof Error ? err.message : err);
        return null;
      }
    })
  );
  return trouves.filter((t): t is { film: TMDBFilm; plateformeId: number; date: string } => t !== null);
}

export const getSortiesAVenir = unstable_cache(
  async (): Promise<NouveautesParPlateforme[]> => {
    const now = new Date();
    const demain = new Date(now);
    demain.setUTCDate(now.getUTCDate() + 1);
    const fin = new Date(now);
    fin.setUTCDate(now.getUTCDate() + 28);
    const debutISO = demain.toISOString().slice(0, 10);
    const finISO = fin.toISOString().slice(0, 10);

    const [genresTv, genresFilm, numeriques] = await Promise.all([
      getGenresTv(),
      getGenresFilm(),
      filmsNumeriquesFR(debutISO, finISO),
    ]);

    return Promise.all(
      PLATEFORMES.map(async (plateforme) => {
        const base = {
          with_watch_providers: filtreFournisseurs(plateforme.id),
          watch_region: "FR",
        };
        const reseaux = RESEAUX_PAR_PLATEFORME[plateforme.id] ?? [];
        const [tvData, tvReseau, filmData] = await Promise.all([
          tmdbGet<ReponseTMDB<TMDBSerie>>("/discover/tv", {
            ...base,
            sort_by: "first_air_date.asc",
            "first_air_date.gte": debutISO,
            "first_air_date.lte": finISO,
          }, 21600),
          reseaux.length > 0
            ? tmdbGet<ReponseTMDB<TMDBSerie>>("/discover/tv", {
                with_networks: reseaux.join("|"),
                sort_by: "first_air_date.asc",
                "first_air_date.gte": debutISO,
                "first_air_date.lte": finISO,
              }, 21600)
            : Promise.resolve({ page: 1, results: [], total_pages: 0, total_results: 0 }),
          tmdbGet<ReponseTMDB<TMDBFilm>>("/discover/movie", {
            ...base,
            sort_by: "primary_release_date.asc",
            "primary_release_date.gte": debutISO,
            "primary_release_date.lte": finISO,
          }, 21600),
        ]);

        // Séries : disponibilité déjà connue, puis annonces du réseau jugées crédibles
        const vusSeries = new Set<number>();
        const series = [...tvData.results, ...tvReseau.results.filter(serieAnnonceeCredible)]
          .filter((s) => (vusSeries.has(s.id) ? false : (vusSeries.add(s.id), true)))
          .slice(0, 20)
          .map((s) => ({
            ...mapSerie(s, genresTv),
            plateforme,
            dateSortie: s.first_air_date || undefined,
          }));

        // Films : disponibilité déjà connue, puis sorties numériques françaises
        // qui nomment la plateforme (date d'arrivée sur la plateforme)
        const vusFilms = new Set<number>();
        const films = [
          ...filmData.results.map((f) => ({ f, date: f.release_date })),
          ...numeriques.filter((n) => n.plateformeId === plateforme.id).map((n) => ({ f: n.film, date: n.date })),
        ]
          .filter(({ f }) => (vusFilms.has(f.id) ? false : (vusFilms.add(f.id), true)))
          .slice(0, 20)
          .map(({ f, date }) => ({
            ...mapFilm(f, genresFilm),
            plateforme,
            dateSortie: date || undefined,
          }));

        return { plateforme, series, films };
      })
    );
  },
  ["sorties-a-venir-v2"],
  { revalidate: 21600 }
);

// ──────────────────────────────────────────────
// Sorties en salle de la semaine en France (cache 6h)
// Semaine de cinéma et règles de date : lib/sorties-cinema.ts. La recherche
// par région remonte aussi des séances isolées : chaque film est relu dans
// ses dates de sortie françaises.
// ──────────────────────────────────────────────

/** Films lus pour une semaine (une semaine compte en général 15 à 20 sorties) */
const MAX_FILMS_SALLE = 60;

export const getSortiesCinemaSemaine = unstable_cache(
  async (debut: string, fin: string): Promise<(Contenu & { dateSortie: string })[]> => {
    const semaine = { debut, fin };
    const [genresFilm, candidats] = await Promise.all([
      getGenresFilm(),
      (async () => {
        const films: TMDBFilm[] = [];
        for (let page = 1; page <= 3 && films.length < MAX_FILMS_SALLE; page++) {
          const data = await tmdbGet<ReponseTMDB<TMDBFilm>>("/discover/movie", {
            region: "FR",
            with_release_type: "2|3",
            sort_by: "popularity.desc",
            "release_date.gte": debut,
            "release_date.lte": fin,
            page,
          }, 21600);
          films.push(...data.results);
          if (page >= data.total_pages) break;
        }
        return films.slice(0, MAX_FILMS_SALLE);
      })(),
    ]);

    const retenus = await Promise.all(
      candidats.map(async (film) => {
        try {
          const rd = await tmdbGet<TMDBReleaseDates>(`/movie/${film.id}/release_dates`, {}, 21600);
          const date = sortieFrDansSemaine(rd, semaine);
          return date ? { ...mapFilm(film, genresFilm), dateSortie: date } : null;
        } catch (err) {
          console.error(`[tmdb] dates de sortie du film ${film.id} indisponibles :`, err instanceof Error ? err.message : err);
          return null;
        }
      })
    );
    // ordre de popularité de TMDB conservé
    return retenus.filter((c): c is Contenu & { dateSortie: string } => c !== null);
  },
  ["sorties-cinema-semaine"],
  { revalidate: 21600 }
);

/**
 * Saga TMDB (collection) et identifiant Wikidata d'un film, pour les titres
 * liés des sorties cinéma (lib/sorties-cinema-donnees.ts). Cache 24 h ; une
 * erreur : rien, le film s'affiche sans titres liés.
 */
export const getSagaFilm = unstable_cache(
  async (id: number): Promise<{ saga: { id: number; date: string }[]; wikidataId: string | null }> => {
    try {
      const film = await tmdbGet<{
        belongs_to_collection?: { id: number } | null;
        external_ids?: { wikidata_id?: string | null };
      }>(`/movie/${id}`, { append_to_response: "external_ids" }, 86400);
      const wikidataId = film.external_ids?.wikidata_id || null;
      if (!film.belongs_to_collection) return { saga: [], wikidataId };
      const collection = await tmdbGet<{ parts?: { id: number; release_date?: string }[] }>(
        `/collection/${film.belongs_to_collection.id}`,
        {},
        86400
      );
      const saga = (collection.parts ?? []).map((p) => ({ id: p.id, date: p.release_date ?? "" }));
      return { saga, wikidataId };
    } catch (err) {
      console.error(`[tmdb] saga du film ${id} :`, err instanceof Error ? err.message : err);
      return { saga: [], wikidataId: null };
    }
  },
  ["saga-film"],
  { revalidate: 86400 }
);

/** Titre lié à une sortie cinéma : de quoi l'afficher, et ses plateformes suivies en France (abonnement) */
export interface TitreLie {
  type: MediaType;
  id: number;
  titre: string;
  slug: string;
  poster: string | null;
  annee: number;
  plateformes: number[];
}

/** Un appel par titre (fiche + plateformes), cache 12 h ; une erreur : null, le titre est ignoré */
export const getTitreLie = unstable_cache(
  async (type: MediaType, id: number): Promise<TitreLie | null> => {
    try {
      const d = await tmdbGet<{
        title?: string;
        name?: string;
        poster_path: string | null;
        release_date?: string;
        first_air_date?: string;
        "watch/providers"?: TMDBProviders;
      }>(`/${type === "serie" ? "tv" : "movie"}/${id}`, { append_to_response: "watch/providers" }, 43200);
      const titre = (type === "serie" ? d.name : d.title) ?? "";
      if (!titre) return null;
      const date = (type === "serie" ? d.first_air_date : d.release_date) || "";
      const noms = d["watch/providers"]?.results?.FR?.flatrate?.map((p) => p.provider_name) ?? [];
      return {
        type,
        id,
        titre,
        slug: `${slugify(titre)}-${id}`,
        poster: posterUrl(d.poster_path, "w185"),
        annee: date ? Number(date.slice(0, 4)) : 0,
        plateformes: plateformesDepuisFournisseurs(noms).map((p) => p.id),
      };
    } catch (err) {
      console.error(`[tmdb] titre lié ${type}/${id} :`, err instanceof Error ? err.message : err);
      return null;
    }
  },
  ["titre-lie"],
  { revalidate: 43200 }
);

// ──────────────────────────────────────────────
// Top annuel (cache 24h) — contenus les mieux notés de l'année,
// disponibles en streaming FR (abonnement)
// ──────────────────────────────────────────────

/** Pages de /discover lues pour le top annuel (20 titres chacune) */
const PAGES_TOP_ANNEE = 3;

export const getTopAnnee = unstable_cache(
  async (type: "serie" | "film", annee: number): Promise<Contenu[]> => {
    const [genresTv, genresFilm] = await Promise.all([getGenresTv(), getGenresFilm()]);
    // Mêmes sept plateformes que le reste du site (et que llms-full.txt)
    const base = {
      sort_by: "vote_average.desc",
      "vote_count.gte": 200,
      watch_region: "FR",
      with_watch_monetization_types: "flatrate",
      with_watch_providers: filtreFournisseurs(IDS_PLATEFORMES),
      ...(type === "serie" ? { first_air_date_year: annee } : { primary_release_year: annee }),
    };

    // TMDB trie par note brute : on lit plusieurs pages avant le re-tri
    // bayésien, sinon un titre très voté mais noté un peu plus bas que les 20
    // premiers n'entre jamais dans la sélection. Mesuré le 2026-09-26 sur
    // 2025 et 2026 : 2 pages suffisent à retrouver le top complet ; 3 par
    // marge.
    const contenus: Contenu[] = [];
    for (let page = 1; page <= PAGES_TOP_ANNEE; page++) {
      if (type === "serie") {
        const data = await tmdbGet<ReponseTMDB<TMDBSerie>>("/discover/tv", { ...base, page }, 86400);
        contenus.push(...data.results.map((s) => mapSerie(s, genresTv)));
        if (page >= data.total_pages) break;
      } else {
        const data = await tmdbGet<ReponseTMDB<TMDBFilm>>("/discover/movie", { ...base, page }, 86400);
        contenus.push(...data.results.map((f) => mapFilm(f, genresFilm)));
        if (page >= data.total_pages) break;
      }
    }

    // Re-tri bayésien : le tri brut de TMDB fait passer un 8,6 à 210 votes
    // devant un 8,4 à 50 000 (même logique que les tops mensuels)
    const vus = new Set<number>();
    return contenus
      .filter((c) => (vus.has(c.id) ? false : (vus.add(c.id), true)))
      .sort((a, b) => scoreBayesien(b.note, b.nbVotes) - scoreBayesien(a.note, a.nbVotes))
      .slice(0, 20);
  },
  ["top-annee-7-plateformes"],
  { revalidate: 86400 }
);

/**
 * Top du mois : agrège les nouveautés du mois toutes plateformes, note
 * pondérée. Réutilise les caches de getNouveautesMois — aucun appel TMDB
 * supplémentaire. Utilisé par la page top et llms-full.txt.
 */
export async function getTopMois(
  type: "serie" | "film",
  mois: number,
  annee: number,
  max = 20
): Promise<Contenu[]> {
  const plateformes = await getNouveautesMois(mois, annee);
  const vus = new Set<number>();
  const contenus: Contenu[] = [];

  for (const pf of plateformes) {
    for (const c of type === "serie" ? pf.series : pf.films) {
      if (vus.has(c.id)) continue;
      vus.add(c.id);
      contenus.push(c);
    }
  }

  return contenus
    .sort(
      (a, b) =>
        scoreBayesien(b.note, b.nbVotes) - scoreBayesien(a.note, a.nbVotes)
    )
    .slice(0, max);
}

// ──────────────────────────────────────────────
// Contenus par genre (cache 24h) — pages /genre/[slug]
// Catalogue disponible en streaming FR, trié par popularité.
// ──────────────────────────────────────────────

export const getContenusGenre = unstable_cache(
  async (
    idsTv: number[],
    idsFilm: number[],
    plateformeId?: number
  ): Promise<{ series: Contenu[]; films: Contenu[] }> => {
    const [genresTv, genresFilm] = await Promise.all([getGenresTv(), getGenresFilm()]);

    const provider: Record<string, string | number> = plateformeId
      ? { with_watch_providers: filtreFournisseurs(plateformeId) }
      : { with_watch_monetization_types: "flatrate" };
    const base = {
      watch_region: "FR",
      ...provider,
      sort_by: "popularity.desc",
      "vote_count.gte": 50,
    };

    const [tvData, filmData] = await Promise.all([
      idsTv.length > 0
        ? tmdbGet<ReponseTMDB<TMDBSerie>>("/discover/tv", {
            ...base,
            with_genres: idsTv.join("|"),
          }, 86400)
        : Promise.resolve({ results: [] as TMDBSerie[] }),
      idsFilm.length > 0
        ? tmdbGet<ReponseTMDB<TMDBFilm>>("/discover/movie", {
            ...base,
            with_genres: idsFilm.join("|"),
          }, 86400)
        : Promise.resolve({ results: [] as TMDBFilm[] }),
    ]);

    return {
      series: tvData.results.slice(0, 20).map((s) => mapSerie(s, genresTv)),
      films: filmData.results.slice(0, 20).map((f) => mapFilm(f, genresFilm)),
    };
  },
  ["contenus-genre"],
  { revalidate: 86400 }
);

// ──────────────────────────────────────────────
// Tendances de la semaine (cache 24h) — chips de la page recherche
// ──────────────────────────────────────────────

export const getTendancesSemaine = unstable_cache(
  async (): Promise<string[]> => {
    const data = await tmdbGet<
      ReponseTMDB<(TMDBSerie | TMDBFilm) & { media_type: string }>
    >("/trending/all/week", {}, 86400);

    return data.results
      .filter((r) => r.media_type === "tv" || r.media_type === "movie")
      .slice(0, 4)
      .map((r) => ("title" in r ? r.title : r.name));
  },
  ["tendances-semaine"],
  { revalidate: 86400 }
);

// ──────────────────────────────────────────────
// Contenu aléatoire (pour /surprise)
// ──────────────────────────────────────────────

export async function getContenuAleatoire(type: "serie" | "film" | "tous" = "tous"): Promise<Contenu> {
  const [genresTv, genresFilm] = await Promise.all([getGenresTv(), getGenresFilm()]);
  const isFilm = type === "film" || (type === "tous" && Math.random() > 0.5);
  const page = Math.floor(Math.random() * 5) + 1;

  if (isFilm) {
    const data = await tmdbGet<ReponseTMDB<TMDBFilm>>("/discover/movie", {
      sort_by: "popularity.desc",
      watch_region: "FR",
      with_watch_monetization_types: "flatrate",
      "vote_count.gte": 100,
      page,
    }, 0);
    const item = data.results[Math.floor(Math.random() * data.results.length)];
    return mapFilm(item, genresFilm);
  }

  const data = await tmdbGet<ReponseTMDB<TMDBSerie>>("/discover/tv", {
    sort_by: "popularity.desc",
    watch_region: "FR",
    with_watch_monetization_types: "flatrate",
    "vote_count.gte": 100,
    page,
  }, 0);
  const item = data.results[Math.floor(Math.random() * data.results.length)];
  return mapSerie(item, genresTv);
}

// ──────────────────────────────────────────────
// Contenus des jeux du jour — rotation quotidienne (cache 24h)
// ──────────────────────────────────────────────

export const getContenusJeuDuJour = unstable_cache(
  async (): Promise<Contenu[]> => {
    const [genresTv, genresFilm] = await Promise.all([getGenresTv(), getGenresFilm()]);
    const [tvData, filmData] = await Promise.all([
      tmdbGet<ReponseTMDB<TMDBSerie>>("/discover/tv", {
        sort_by: "popularity.desc",
        watch_region: "FR",
        with_watch_monetization_types: "flatrate",
        "vote_count.gte": 200,
      }),
      tmdbGet<ReponseTMDB<TMDBFilm>>("/discover/movie", {
        sort_by: "popularity.desc",
        watch_region: "FR",
        with_watch_monetization_types: "flatrate",
        "vote_count.gte": 200,
      }),
    ]);

    const series = tvData.results.map((s) => mapSerie(s, genresTv));
    const films = filmData.results.map((f) => mapFilm(f, genresFilm));
    return [...series, ...films];
  },
  ["contenus-jeu-du-jour"],
  { revalidate: 86400 }
);

// ──────────────────────────────────────────────
// Helpers internes
// ──────────────────────────────────────────────

function trouverTrailer(
  videos: TMDBVideos["results"]
): Video | null {
  const priorite = ["Trailer", "Teaser", "Clip"];
  for (const type of priorite) {
    const v = videos.find((v) => v.site === "YouTube" && v.type === type && v.official);
    if (v) return { key: v.key, nom: v.name, type: v.type, site: v.site };
  }
  // fallback : n'importe quelle vidéo YouTube
  const fallback = videos.find((v) => v.site === "YouTube");
  if (fallback) return { key: fallback.key, nom: fallback.name, type: fallback.type, site: fallback.site };
  return null;
}

/** null pour une liste vide : `optionnels` n'écrit alors pas la clé */
function nonVide<T>(liste: T[]): T[] | null {
  return liste.length > 0 ? liste : null;
}

function mapCasting(cast: TMDBCredits["cast"]): PersonneCasting[] {
  return cast.slice(0, 8).map((p) => ({
    id: p.id,
    nom: p.name,
    personnage: p.character,
    photo: posterUrl(p.profile_path, "w185"),
  }));
}

// ──────────────────────────────────────────────
// Retrouver — enrichissement TMDB d'un titre suggéré par Claude
// ──────────────────────────────────────────────

interface TMDBMultiResult {
  id: number;
  media_type: "movie" | "tv" | "person";
  title?: string;
  name?: string;
  poster_path: string | null;
  vote_average: number;
  vote_count: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids: number[];
}

export async function retrouverFiche(
  titre: string,
  typeHint: "film" | "serie",
  pourquoi: string
): Promise<import("@/types").RetrouveurResultat | null> {
  const search = await tmdbGet<{ results: TMDBMultiResult[] }>("/search/multi", {
    query: titre,
    include_adult: false,
  });

  const preferType = typeHint === "film" ? "movie" : "tv";
  const match =
    search.results.find((r) => r.media_type === preferType) ??
    search.results.find((r) => r.media_type === "movie" || r.media_type === "tv");

  if (!match || match.media_type === "person") return null;

  const isFilm = match.media_type === "movie";
  const [genresTv, genresFilm] = await Promise.all([getGenresTv(), getGenresFilm()]);
  const genreMap = isFilm ? genresFilm : genresTv;
  const genres = (match.genre_ids ?? []).map((id) => genreMap[id]).filter(Boolean);

  const dispo = await getProvidersFR(isFilm ? "movie" : "tv", match.id);

  const titreFinal = isFilm ? (match.title ?? titre) : (match.name ?? titre);

  return {
    titre: titreFinal,
    type: isFilm ? "film" : "serie",
    annee: new Date(isFilm ? (match.release_date ?? "") : (match.first_air_date ?? "")).getFullYear() || 0,
    note: Math.round(match.vote_average * 10) / 10,
    poster: posterUrl(match.poster_path, "w185"),
    genres,
    dispo,
    slug: `${slugify(titreFinal)}-${match.id}`,
    pourquoi,
  };
}
