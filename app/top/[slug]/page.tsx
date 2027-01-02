import { notFound } from "next/navigation";
import { MIN_CONTENUS_TOP } from "@/lib/annee-liens";
import type { Metadata } from "next";
import Link from "next/link";
import type { Contenu, MediaType } from "@/types";
import { getTopAnnee, getTopMois } from "@/lib/tmdb";
import {
  ANNEE_PLANCHER,
  altAffiche,
  bornesMois,
  formatMoisFR,
  formatMoisURL,
  parseMoisURL,
  toISO,
} from "@/lib/utils";
import { jsonLdClassement } from "@/lib/seo";
import { metadonnees, metaTop } from "@/lib/meta";
import EnTeteNouveautes from "@/components/EnTeteNouveautes";
import Image from "next/image";
import CarteContenu from "@/components/CarteContenu";
import Icone from "@/components/Icone";
import MaillagePlateformes from "@/components/MaillagePlateformes";

export const revalidate = 86400;

const MIN_CONTENUS = MIN_CONTENUS_TOP; // garde-fou anti-contenu maigre (partagé avec lib/annee-liens.ts)

type TopParams =
  | { type: MediaType; portee: "mois"; mois: number; annee: number }
  | { type: MediaType; portee: "annee"; annee: number };

/** "series-juin-2026" | "films-2026" → paramètres du top, sinon null */
function parseTopSlug(brut: string): TopParams | null {
  let slug = brut;
  try {
    slug = decodeURIComponent(brut);
  } catch {
    // segment déjà décodé
  }

  const m = slug.match(/^(series|films)-(.+)$/);
  if (!m) return null;
  const type: MediaType = m[1] === "series" ? "serie" : "film";

  if (/^\d{4}$/.test(m[2])) {
    const annee = parseInt(m[2], 10);
    if (annee < ANNEE_PLANCHER || annee > 2100) return null;
    return { type, portee: "annee", annee };
  }

  const mois = parseMoisURL(m[2]);
  if (mois) return { type, portee: "mois", ...mois };

  return null;
}

/** Paramètres du top → "series-aout-2026" | "films-2026" (forme canonique) */
function formatTopSlug(params: TopParams): string {
  const prefixe = params.type === "serie" ? "series" : "films";
  return params.portee === "mois"
    ? `${prefixe}-${formatMoisURL(params.mois, params.annee)}`
    : `${prefixe}-${params.annee}`;
}

function libelles(params: TopParams) {
  const estSeries = params.type === "serie";
  const nomType = estSeries ? "séries" : "films";
  const periode =
    params.portee === "mois"
      ? formatMoisFR(params.mois, params.annee).toLowerCase()
      : String(params.annee);
  return {
    titre: `Top ${nomType} ${periode}`,
    description:
      params.portee === "mois"
        ? `Le classement des ${nomType} sorti${estSeries ? "es" : "s"} en ${periode} les mieux noté${estSeries ? "es" : "s"} sur les plateformes de streaming en France.`
        : `Le classement des ${nomType} de ${periode} les mieux noté${estSeries ? "es" : "s"} disponibles en streaming en France.`,
  };
}

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const top = parseTopSlug(slug);
  if (!top) return { title: "Page non trouvée" };

  // Mêmes caches que le rendu : sert à citer le n° 1 dans la description
  let contenus: Contenu[] = [];
  try {
    contenus =
      top.portee === "mois"
        ? await getTopMois(top.type, top.mois, top.annee)
        : await getTopAnnee(top.type, top.annee);
  } catch (err) {
    console.error(`[metadata] top ${slug} indisponible :`, err instanceof Error ? err.message : err);
  }

  const { titre, description } = metaTop(top.type, top, contenus);
  return metadonnees(titre, description, `/top/${formatTopSlug(top)}`);
}

export async function generateStaticParams() {
  const params: { slug: string }[] = [];
  const now = new Date();

  // Tops des 3 derniers mois révolus
  for (let i = 1; i <= 3; i++) {
    const d = new Date(now);
    d.setUTCDate(15);
    d.setUTCMonth(d.getUTCMonth() - i);
    const mois = formatMoisURL(d.getUTCMonth() + 1, d.getUTCFullYear());
    params.push({ slug: `series-${mois}` }, { slug: `films-${mois}` });
  }

  // Tops de l'année en cours
  const annee = now.getUTCFullYear();
  params.push({ slug: `series-${annee}` }, { slug: `films-${annee}` });

  return params;
}

export default async function TopPage({ params }: Props) {
  const { slug } = await params;
  const top = parseTopSlug(slug);
  if (!top) notFound();

  const now = new Date();

  let contenus: Contenu[];
  if (top.portee === "mois") {
    // Pas de top pour un mois qui n'a pas commencé
    if (bornesMois(top.mois, top.annee).debut > toISO(now)) notFound();
    contenus = await getTopMois(top.type, top.mois, top.annee);
  } else {
    if (top.annee > now.getUTCFullYear()) notFound();
    contenus = await getTopAnnee(top.type, top.annee);
  }

  if (contenus.length < MIN_CONTENUS) notFound();

  const { titre, description } = libelles(top);
  const estSeries = top.type === "serie";
  const anneeEnCours = top.portee === "annee" && top.annee === now.getUTCFullYear();

  // Liens croisés : type opposé sur la même période, et top annuel
  const slugOppose = formatTopSlug({ ...top, type: estSeries ? "film" : "serie" });

  return (
    <>
      <EnTeteNouveautes
        titre={titre}
        intro={`${description} Classement établi d'après la note des spectateurs sur TMDB, pondérée par le nombre de votes.${anneeEnCours ? " Classement de l'année en cours, mis à jour chaque jour." : ""}`}
      />
      <div className="space-y-section px-gouttiere pt-8 pb-10">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdClassement(titre, `/top/${formatTopSlug(top)}`, contenus),
          }}
        />

        <nav aria-label="Autres classements" className="flex items-center gap-4 flex-wrap">
          <Link
            href={`/top/${slugOppose}`}
            className="puce"
          >
            {estSeries ? "Top films" : "Top séries"} de la même période
          </Link>
          {top.portee === "mois" && (
            <Link
              href={`/top/${estSeries ? "series" : "films"}-${top.annee}`}
              className="puce"
            >
              Top {estSeries ? "séries" : "films"} {top.annee}
            </Link>
          )}
          <Link
            href="/guides/classement-tops"
            className="puce"
          >
            Comment ce classement est fait
          </Link>
        </nav>

        {/* Podium sur le velours : les trois premiers, chiffres détourés de lumière */}
        <ol className="podium velours -mx-gouttiere grid grid-cols-3 gap-[clamp(12px,2vw,28px)] px-gouttiere py-[34px] max-[640px]:grid-cols-1">
          {contenus.slice(0, 3).map((c, i) => (
            <li key={c.id} className="top10__carte">
              <Link href={`/${c.type}/${c.slug}`} className="grid grid-cols-[42%_58%] items-end">
                <span
                  aria-hidden="true"
                  className={`font-salle text-right text-[clamp(96px,11vw,200px)] leading-[0.78] font-black tracking-[-0.04em] text-velours tabular -mr-3 ${
                    i === 0 ? "[-webkit-text-stroke:2px_var(--sa-lumiere)]" : "[-webkit-text-stroke:2px_rgba(255,241,210,0.55)]"
                  }`}
                >
                  {i + 1}
                </span>
                <span className="top10__affiche relative block aspect-[2/3] overflow-hidden rounded-lg bg-surface shadow-[0_14px_24px_-12px_rgba(0,0,0,0.9)]">
                  {c.poster && (
                    <Image src={c.poster} alt={altAffiche(c.titre, c.type)} fill sizes="(max-width: 640px) 50vw, 20vw" preload={i === 0} className="object-cover" />
                  )}
                </span>
                <span className="col-span-2 block pt-3">
                  <span className="block truncate text-[17px] font-bold">
                    <span className="sr-only">Numéro {i + 1} : </span>
                    {c.titre}
                  </span>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-sm text-velours-texte">
                    <Icone nom="etoile" taille={13} className="fill-current text-ambre" />
                    {c.note.toFixed(1).replace(".", ",")}
                    {c.annee ? ` · ${c.annee}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>

        {/* Suite du classement, en lignes numérotées */}
        {contenus.length > 3 && (
          <ol start={4} className="m-0 list-none p-0">
            {contenus.slice(3).map((c, i) => (
              <li key={c.id} className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="font-salle tabular w-14 shrink-0 text-right text-[56px] leading-none font-black text-transparent [-webkit-text-stroke:1.5px_rgba(255,241,210,0.5)]"
                >
                  {i + 4}
                </span>
                <span className="sr-only">Numéro {i + 4} :</span>
                <div className="min-w-0 flex-1">
                  <CarteContenu contenu={c} />
                </div>
              </li>
            ))}
          </ol>
        )}

        <MaillagePlateformes />
      </div>
    </>
  );
}
