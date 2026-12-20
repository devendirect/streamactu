import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { metadonnees, metaSortiesCinema } from "@/lib/meta";
import { getSortiesCinema, type SortieCinema } from "@/lib/sorties-cinema-donnees";
import { PLATEFORME_PAR_ID } from "@/lib/plateformes";
import { jsonLdClassement } from "@/lib/seo";
import { formatDateFR, formatJourSemaineFR } from "@/lib/utils";
import type { TitreLie } from "@/lib/tmdb";
import EnTeteNouveautes from "@/components/EnTeteNouveautes";
import EnTeteSection from "@/components/EnTeteSection";
import GrilleAffiches from "@/components/GrilleAffiches";
import TexteEditorial from "@/components/TexteEditorial";
import MaillagePlateformes from "@/components/MaillagePlateformes";
import { Plateformes } from "@/components/PiecesOrdre";

/**
 * Sorties en salle de la semaine en France (mercredi → mardi), avec pour
 * chaque film les titres de sa saga ou de son univers à revoir en streaming
 * (plan-sorties-cinema.md, groupe 3). Adresse fixe : la page change chaque
 * mercredi, sans archive des semaines passées.
 */

export const revalidate = 21600;

const CHEMIN = "/sorties-cinema";

export async function generateMetadata(): Promise<Metadata> {
  // Semaine vide → noindex (même cache que le rendu, aucun appel en plus)
  let vide = false;
  try {
    vide = (await getSortiesCinema()).sorties.length === 0;
  } catch (err) {
    // au doute, on laisse indexable
    console.error("[metadata] sorties cinéma indisponibles :", err instanceof Error ? err.message : err);
  }
  const { titre, description } = metaSortiesCinema();
  return metadonnees(titre, description, CHEMIN, vide ? { robots: { index: false } } : {});
}

/** « du mercredi 16 au mardi 22 décembre 2026 » (mois et année répétés seulement s'ils changent) */
function periode(debut: string, fin: string): string {
  const [d, f] = [formatDateFR(debut).split(" "), formatDateFR(fin).split(" ")];
  const debutCourt = d[2] !== f[2] ? d.join(" ") : d[1] !== f[1] ? `${d[0]} ${d[1]}` : d[0];
  return `du mercredi ${debutCourt} au mardi ${f.join(" ")}`;
}

function TitreLieLigne({ t }: { t: TitreLie }) {
  const plateformes = t.plateformes.map((id) => PLATEFORME_PAR_ID[id]).filter(Boolean);
  return (
    <li className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-3">
      <Link href={`/${t.type}/${t.slug}`} aria-hidden="true" tabIndex={-1} className="relative block h-[60px] w-10 overflow-hidden rounded bg-surface">
        {t.poster && <Image src={t.poster} alt="" fill sizes="40px" className="object-cover" />}
      </Link>
      <div className="flex min-w-0 flex-col gap-1">
        <Link href={`/${t.type}/${t.slug}`} className="font-semibold leading-tight text-texte transition-colors hover:text-ambre">
          {t.titre}
        </Link>
        <span className="text-[13px] uppercase tracking-[0.06em] text-texte-2">
          {t.type === "serie" ? "Série" : "Film"}
          {t.annee ? ` · ${t.annee}` : ""}
        </span>
        <Plateformes plateformes={plateformes} />
      </div>
    </li>
  );
}

function FilmAvecLies({ sortie, priorite }: { sortie: SortieCinema; priorite: boolean }) {
  const { film, lies } = sortie;
  const href = `/film/${film.slug}`;
  return (
    <article className="grid grid-cols-[96px_minmax(0,1fr)] gap-5 border-t border-trait pt-6 sm:grid-cols-[132px_minmax(0,1fr)]">
      <Link href={href} aria-hidden="true" tabIndex={-1} className="relative block aspect-[2/3] overflow-hidden rounded-lg bg-surface">
        {film.poster && <Image src={film.poster} alt="" fill sizes="132px" priority={priorite} className="object-cover" />}
      </Link>
      <div className="flex min-w-0 flex-col gap-4">
        <div>
          <h3 className="text-[clamp(20px,1.8vw,26px)] font-extrabold leading-tight tracking-[-0.015em]">
            <Link href={href} className="transition-colors hover:text-ambre">
              {film.titre}
            </Link>
          </h3>
          <p className="mt-1 text-[13px] uppercase tracking-[0.06em] text-ambre">Au cinéma depuis le {formatJourSemaineFR(film.dateSortie).toLowerCase()}</p>
        </div>
        <div>
          <h4 className="mb-2.5 text-[15px] font-bold text-texte-doux">À revoir en streaming avant d&apos;y aller</h4>
          <ul className="grid gap-3 sm:grid-cols-2">
            {lies.map((t) => (
              <TitreLieLigne key={`${t.type}-${t.id}`} t={t} />
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}

export default async function SortiesCinemaPage() {
  const { semaine, sorties } = await getSortiesCinema();
  const avecLies = sorties.filter((s) => s.lies.length > 0);
  const autres = sorties.filter((s) => s.lies.length === 0).map((s) => s.film);
  const fond = avecLies[0]?.film.backdrop ?? sorties[0]?.film.backdrop ?? null;
  const { titre } = metaSortiesCinema();

  const intro =
    sorties.length > 0
      ? `${sorties.length} film${sorties.length > 1 ? "s sortent" : " sort"} en salle en France ${periode(semaine.debut, semaine.fin)}.${
          avecLies.length > 0
            ? ` Pour ${avecLies.length > 1 ? `${avecLies.length} d'entre eux` : "l'un d'eux"}, les films et séries de la même saga sont déjà disponibles en streaming : de quoi les revoir avant la séance.`
            : ""
        }`
      : `Aucune sortie en salle trouvée ${periode(semaine.debut, semaine.fin)} pour l'instant. La page est actualisée plusieurs fois par jour.`;

  return (
    <>
      <EnTeteNouveautes titre="Sorties cinéma de la semaine" intro={intro} fond={fond} />
      <div className="space-y-section px-gouttiere pt-8 pb-10">
        {sorties.length > 0 && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: jsonLdClassement(titre, CHEMIN, sorties.map((s) => s.film)) }}
          />
        )}

        {avecLies.length > 0 && (
          <section aria-labelledby="a-revoir">
            <EnTeteSection id="a-revoir" titre="À revoir avant la séance" compte={avecLies.length} compteLabel="film" />
            <div className="space-y-6">
              {avecLies.map((s, i) => (
                <FilmAvecLies key={s.film.id} sortie={s} priorite={i < 2} />
              ))}
            </div>
          </section>
        )}

        {autres.length > 0 && (
          <section aria-labelledby="autres-sorties">
            <EnTeteSection
              id="autres-sorties"
              titre={avecLies.length > 0 ? "Les autres sorties de la semaine" : "Les sorties de la semaine"}
              compte={autres.length}
              compteLabel="film"
            />
            <GrilleAffiches contenus={autres} priorite={avecLies.length === 0} />
          </section>
        )}

        <TexteEditorial
          titre="Comment cette liste est faite"
          paragraphes={[
            "La liste reprend les films qui sortent en salle en France du mercredi au mardi, d'après les dates de sortie françaises de TMDB. Les avant-premières, les séances isolées (festivals, ciné-clubs) et les ressorties ne sont pas comptées.",
            "Pour chaque film, StreamActu.fr cherche les films de la même saga sur TMDB, puis les films et séries du même univers sur Wikidata, et ne garde que ceux disponibles aujourd'hui sur une plateforme d'abonnement en France. Un univers trop vaste, comme celui de Marvel, n'est pas repris en entier : seuls les titres les plus proches du film sont retenus.",
            "Un film sorti en salle n'arrive pas tout de suite en streaming : la chronologie des médias fixe le délai, de 4 mois pour l'achat et la location à 17 mois pour la plupart des plateformes.",
          ]}
          liens={[
            { href: "/prochaines-sorties", label: "Les prochaines sorties streaming" },
            { href: "/guides/film-quitte-plateforme", label: "La chronologie des médias" },
          ]}
        />

        <MaillagePlateformes />
      </div>
    </>
  );
}
