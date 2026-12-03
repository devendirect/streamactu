import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { OG_BASE, titreAffiche, titreFiche, titreMeta } from "@/lib/meta";
import { getDetailFilm, getImagesUne } from "@/lib/tmdb";
import { idDepuisSlug } from "@/lib/utils";
import { descriptionFiche, fichePauvre, jsonLdFiche } from "@/lib/seo";
import { suggestionsFiche } from "@/lib/suggestions";
import FicheDetail from "@/components/FicheDetail";
import { getFaitsWikidata } from "@/lib/wikidata";
import { visaFilm } from "@/lib/visas-donnees";
import { tournagesParis } from "@/lib/tournages-donnees";
import { regionsDeTournage } from "@/lib/lieux-tournage-donnees";
import { entreesFilm } from "@/lib/entrees-donnees";
import { sortieSalleFilm } from "@/lib/sorties-donnees";
import { agrementFilm } from "@/lib/agrees-donnees";

export const revalidate = 3600;

// Liste vide : aucune fiche rendue au build, chacune l'est à sa première
// visite puis mise en cache une heure (ISR). Sans generateStaticParams, la
// route est rendue à chaque requête, robots compris (audit du 2026-10-14).
export async function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ slug: string }>;
}

async function getFilm(slug: string) {
  const id = idDepuisSlug(slug);
  if (!id) return null;
  try {
    return await getDetailFilm(id);
  } catch (err) {
    // Seul un identifiant inconnu de TMDB donne une 404. Une panne passagère
    // (429, 5xx, réseau) remonte en erreur : la page n'est pas mise en cache
    // comme introuvable, et l'ancienne version reste servie.
    if (err instanceof Error && err.message.startsWith("TMDB 404")) return null;
    throw err;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const film = await getFilm(slug);
  if (!film) return { title: "Film introuvable" };

  const description = descriptionFiche(film);
  const titre = titreFiche(film.titre, "film");
  // Donnée propre au site : la fiche reste indexée même sans plateforme (lib/seo.ts)
  const donneePropre = !!(
    visaFilm(film) ||
    entreesFilm(film) ||
    sortieSalleFilm(film, null) ||
    tournagesParis(film) ||
    regionsDeTournage("film", film.id).length
  );
  return {
    title: titreMeta(titre),
    description,
    alternates: { canonical: `/film/${film.slug}` },
    ...(fichePauvre(film, donneePropre) ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      ...OG_BASE,
      type: "video.movie",
      url: `/film/${film.slug}`,
      title: titreAffiche(titre),
      description,
      images: film.backdrop ? [{ url: film.backdrop }] : ["/og-default.png"],
    },
  };
}

export default async function FilmPage({ params }: Props) {
  const { slug } = await params;
  const film = await getFilm(slug);

  if (!film) notFound();
  const [suggestions, faits, images] = await Promise.all([
    suggestionsFiche(film),
    getFaitsWikidata(film.wikidataId, "film", film.id),
    getImagesUne("film", film.id),
  ]);

  const visa = visaFilm(film);
  const paris = tournagesParis(film);
  const entrees = entreesFilm(film);
  const sortieSalle = sortieSalleFilm(film, visa?.visa.numero ?? null);
  // Agrément : par le visa (fichier des visas, ou ligne de sortie pour les films récents)
  const agrement = agrementFilm(film, [visa?.visa.numero, sortieSalle?.sortie.visa]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdFiche(film) }}
      />
      <FicheDetail contenu={film} suggestions={suggestions} faits={faits} images={images} visa={visa} paris={paris} entrees={entrees} sortieSalle={sortieSalle} agrement={agrement} regionsTournage={regionsDeTournage("film", film.id)} />
    </>
  );
}
