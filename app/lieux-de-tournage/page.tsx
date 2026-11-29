import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Contenu, Plateforme } from "@/types";
import { metadonnees } from "@/lib/meta";
import { ORG_ID, SITE_URL } from "@/lib/site";
import { formatDateFR, slugify } from "@/lib/utils";
import { TMDB_IMG } from "@/lib/tmdb";
import {
  ancre,
  ancreAilleurs,
  bilanTitres,
  etiquetteOrigine,
  nomPays,
  origineTitre,
  paysPrincipal,
  prepositionLieu,
  productionsEtrangeres,
  villesClassees,
  type RegionTournage,
  type TitreCarte,
  type TitreTournage,
  type VilleTournage,
} from "@/lib/lieux-tournage";
import { donneesLieuxTournage, type DonneesLieuxTournage } from "@/lib/lieux-tournage-donnees";
import EnTeteNouveautes from "@/components/EnTeteNouveautes";
import CarteAffiche, { CARTES_IMMEDIATES } from "@/components/CarteAffiche";
import Rangee from "@/components/Rangee";
import CarteTournages from "@/components/carte/CarteTournages";
import FiltresTournages from "@/components/carte/FiltresTournages";
import "./lieux.css";

// Plateformes relues une fois par jour ; lieux importés chaque trimestre
export const revalidate = 86400;

const CHEMIN = "/lieux-de-tournage";
const TITRE = "Lieux de tournage en France : films et séries";
const DESCRIPTION =
  "Où ont été tournés les films et séries disponibles en streaming : Paris, Marseille, Nice, Lyon, outre-mer, région par région, avec leurs plateformes.";

export function generateMetadata(): Metadata {
  return metadonnees(TITRE, DESCRIPTION, CHEMIN);
}

const H2 = "text-[clamp(22px,2vw,28px)] font-extrabold tracking-[-0.015em]";
/**
 * Affiches par rangée ; au-delà, les titres sont des liens texte (repliés).
 * Une affiche pèse environ 4 Ko de page (HTML et données React) : Paris seul en
 * a 165, la page passait de 0,9 à 2,1 Mo avec toutes les affiches.
 */
const AFFICHES_PAR_RANGEE = 18;
const ESPACE = "mt-[clamp(44px,6vw,72px)]";

function pluriel(n: number, mot: string): string {
  return `${n.toLocaleString("fr-FR")} ${mot}${n > 1 ? "s" : ""}`;
}
/** « 1 film ou série », « 319 films et séries » */
function filmsEtSeries(n: number): string {
  return n > 1 ? `${n.toLocaleString("fr-FR")} films et séries` : `${n} film ou série`;
}
const lienFiche = (t: TitreTournage) => `/${t.type}/${slugify(t.titre)}-${t.id}`;

/** Titre du fichier → contenu de la carte affiche du site (aperçu au survol, filtres) */
function contenuDe(t: TitreTournage, pf: Plateforme[]): Contenu {
  return {
    id: t.id,
    type: t.type,
    titre: t.titre,
    slug: `${slugify(t.titre)}-${t.id}`,
    poster: t.affiche ? `${TMDB_IMG}/w342${t.affiche}` : null,
    backdrop: t.fond ? `${TMDB_IMG}/w780${t.fond}` : null,
    note: 0,
    nbVotes: t.votes,
    annee: t.annee ?? 0,
    genres: [],
    synopsis: "",
    plateforme: pf[0],
  };
}

function Affiche({ t, d, i, ou }: { t: TitreTournage; d: DonneesLieuxTournage; i: number; ou?: string[] }) {
  const pf = d.plateformes.get(`${t.type}-${t.id}`) ?? [];
  const origine = origineTitre(t);
  const etiquette = etiquetteOrigine(t);
  const meta = [t.type === "serie" ? "Série" : "Film", t.annee, ou?.slice(0, 2).join(", ")].filter(Boolean).join(" · ");
  return (
    <CarteAffiche
      contenu={contenuDe(t, pf)}
      plateformes={pf.map((p) => p.id)}
      meta={meta}
      differee={i >= CARTES_IMMEDIATES}
      etiquette={etiquette ? { texte: etiquette, accent: origine === "etr" } : undefined}
      attributs={{ "data-origine": origine }}
      apercu={false}
    />
  );
}

/** Rangée d'affiches, puis les titres en trop en liens texte (filtrés comme les affiches) */
function RangeeTitres({
  titre,
  lieu,
  titres,
  d,
  className,
  avecLieu = false,
}: {
  titre: string;
  lieu: string;
  titres: (TitreTournage & { ou?: string[] })[];
  d: DonneesLieuxTournage;
  className?: string;
  /** Nom du lieu sous l'affiche (« Ailleurs en France ») ; inutile dans le chapitre d'une ville */
  avecLieu?: boolean;
}) {
  const affiches = titres.slice(0, AFFICHES_PAR_RANGEE);
  const reste = titres.slice(AFFICHES_PAR_RANGEE);
  return (
    <>
      <Rangee titre={titre} entete={false} className={className}>
        {affiches.map((t, i) => (
          <Affiche key={`${t.type}-${t.id}`} t={t} d={d} i={i} ou={avecLieu ? t.ou : undefined} />
        ))}
      </Rangee>
      {reste.length > 0 && (
        <details className="-mt-4 mb-2 px-gouttiere">
          <summary className="cursor-pointer text-[14.5px] text-texte-2 underline underline-offset-[3px] hover:text-ambre">
            Les {reste.length} autres titres tournés {lieu}
          </summary>
          <ul className="mt-3 columns-[16rem] gap-x-8 text-[14.5px] leading-[1.9]">
            {reste.map((t) => {
              const pf = d.plateformes.get(`${t.type}-${t.id}`) ?? [];
              return (
                <li
                  key={`${t.type}-${t.id}`}
                  data-carte=""
                  data-origine={origineTitre(t)}
                  data-pfs={pf.map((p) => p.id).join(" ")}
                  className="break-inside-avoid"
                >
                  <Link href={lienFiche(t)} prefetch={false} className="hover:text-ambre">
                    {t.titre}
                  </Link>
                  <span className="text-texte-2">
                    {" "}
                    · {t.annee ?? (t.type === "serie" ? "série" : "film")}
                    {avecLieu && t.ou && t.ou.length > 0 ? ` · ${t.ou.slice(0, 2).join(", ")}` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </>
  );
}

/** Titres des points de la carte, pour son panneau : le strict nécessaire, envoyé au navigateur */
function titresCarte(d: DonneesLieuxTournage): Record<string, TitreCarte> {
  const cles = new Set(d.points.flatMap((p) => p.cles));
  return Object.fromEntries(
    d.titres
      .filter((t) => cles.has(`${t.type}-${t.id}`))
      .map((t) => {
        const cle = `${t.type}-${t.id}`;
        return [
          cle,
          {
            titre: t.titre,
            annee: t.annee,
            type: t.type,
            href: lienFiche(t),
            affiche: t.affiche ?? null,
            origine: origineTitre(t),
            etiquette: etiquetteOrigine(t),
            pfs: (d.plateformes.get(cle) ?? []).map((p) => p.id),
          },
        ];
      })
  );
}

/** « 165 titres tournés à Paris sont en streaming aujourd'hui, dont 45 productions étrangères (surtout États-Unis). Les plus connus : … » */
function PhraseLieu({ lieu, titres }: { lieu: string; titres: TitreTournage[] }) {
  const b = bilanTitres(titres);
  const connus = titres.slice(0, 3);
  return (
    <p className="mt-3 max-w-[70ch] text-[16px] leading-[1.6] text-texte-doux">
      <strong className="text-texte">{pluriel(b.n, "titre")}</strong> tourné{b.n > 1 ? "s" : ""} {lieu}{" "}
      {b.n > 1 ? "sont" : "est"}
      {" en streaming aujourd'hui"}
      {b.etrangers > 0 && (
        <>
          , dont <strong className="text-texte">{productionsEtrangeres(b.etrangers)}</strong>
          {b.paysEtranger && ` (surtout ${nomPays(b.paysEtranger)})`}
        </>
      )}
      . {connus.length > 1 ? "Les plus connus" : "Le plus connu"} :{" "}
      {connus.map((t, i) => (
        <span key={`${t.type}-${t.id}`}>
          {i > 0 && ", "}
          <Link href={lienFiche(t)} prefetch={false} className="italic hover:text-ambre">
            {t.titre}
          </Link>
        </span>
      ))}
      .
    </p>
  );
}

/**
 * Bannière d'une section : image de fond d'un des titres, « Tourné à … » posé dessus.
 * h2 pour une ville, h3 pour une région dans « Ailleurs en France » (sous son h2).
 */
function Banniere({
  id,
  titre,
  sous,
  image,
  niveau,
}: {
  id: string;
  titre: string;
  sous: string;
  image: TitreTournage | null;
  niveau: "h2" | "h3";
}) {
  const Titre = niveau;
  const grande = niveau === "h2";
  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-surface ${grande ? "h-[clamp(180px,22vw,280px)]" : "h-[clamp(140px,16vw,210px)]"}`}
    >
      {image?.fond && (
        <Image
          src={`${TMDB_IMG}/w1280${image.fond}`}
          alt=""
          fill
          sizes="(max-width: 760px) 100vw, 90vw"
          loading="lazy"
          className="object-cover brightness-[0.55]"
        />
      )}
      <div className="absolute inset-0 bg-[linear-gradient(to_top,var(--sa-fond),transparent_70%),linear-gradient(to_right,rgba(10,10,11,0.85),transparent_60%)]" />
      <div className="absolute bottom-[clamp(14px,2.2vw,24px)] left-[clamp(16px,3vw,32px)] pr-4">
        <Titre
          id={id}
          className={`scroll-mt-40 leading-none font-black tracking-[-0.03em] ${grande ? "text-[clamp(30px,3.6vw,52px)]" : "text-[clamp(24px,2.6vw,38px)]"}`}
        >
          {titre}
        </Titre>
        <p className="mt-1.5 text-[15px] text-texte-doux">{sous}</p>
      </div>
      {image?.fond && (
        <span className="absolute right-3.5 bottom-3 text-xs text-texte-2 max-[760px]:hidden">Image : {image.titre}</span>
      )}
    </div>
  );
}

/** « Île-de-France · 165 titres · 45 productions étrangères » */
function sousTitre(debut: string | null, titres: TitreTournage[]): string {
  const b = bilanTitres(titres);
  return [debut, pluriel(b.n, "titre"), b.etrangers > 0 ? productionsEtrangeres(b.etrangers) : null]
    .filter(Boolean)
    .join(" · ");
}

/** Image de chaque bannière : le premier titre dont l'image de fond n'est pas déjà prise par une autre */
function fondsDeBannieres(groupes: TitreTournage[][]): (TitreTournage | null)[] {
  const pris = new Set<string>();
  return groupes.map((ts) => {
    const t = ts.find((x) => x.fond && !pris.has(x.fond)) ?? ts.find((x) => x.fond) ?? null;
    if (t?.fond) pris.add(t.fond);
    return t;
  });
}

function Chapitre({ v, d, image }: { v: VilleTournage; d: DonneesLieuxTournage; image: TitreTournage | null }) {
  return (
    <section data-rangee-bloc aria-labelledby={v.ancre} className={ESPACE}>
      <div className="px-gouttiere">
        <Banniere id={v.ancre} titre={`Tourné à ${v.nom}`} sous={sousTitre(v.region, v.titres)} image={image} niveau="h2" />
        <PhraseLieu lieu={`à ${v.nom}`} titres={v.titres} />
      </div>
      <RangeeTitres titre={`Tourné à ${v.nom}`} lieu={`à ${v.nom}`} titres={v.titres} d={d} className="mt-4" />
    </section>
  );
}

function TuileRegion({ r }: { r: RegionTournage }) {
  const paris = r.communes.find((c) => c.nom === "Paris");
  const villes = r.communes.map((c) => c.nom);
  const sous = paris
    ? [`dont ${paris.titres.length} à Paris`, ...villes.filter((n) => n !== "Paris").slice(0, 2)].join(" · ")
    : villes.length > 0
      ? villes.slice(0, 3).join(" · ")
      : r.autres
          .slice(0, 2)
          .map((t) => t.titre)
          .join(" · ");
  const vus = new Set<string>();
  const eventail = [...r.communes.flatMap((c) => c.titres), ...r.autres]
    .filter((t) => {
      const cle = `${t.type}-${t.id}`;
      if (!t.affiche || vus.has(cle)) return false;
      vus.add(cle);
      return true;
    })
    .slice(0, 3);
  const cible = r.communes.length > 0 ? ancre(`${r.region}-${r.communes[0].nom}`) : ancreAilleurs(r.region);
  const angles = eventail.length === 1 ? ["4deg"] : ["-8deg", "0deg", "8deg"];
  return (
    <a id={ancre(r.region)} href={`#${cible}`} className="tuile-region scroll-mt-40">
      <span className="tuile-region__eventail" aria-hidden="true">
        {eventail.map((t, i) => (
          <Image
            key={`${t.type}-${t.id}`}
            src={`${TMDB_IMG}/w154${t.affiche}`}
            alt=""
            width={78}
            height={117}
            loading="lazy"
            style={{ "--r": angles[i] } as CSSProperties}
          />
        ))}
      </span>
      <span className="tuile-region__n tabular">{r.nbTitres}</span>
      <span className="relative mt-2 block text-[19px] font-extrabold">{r.region}</span>
      <span className="relative mt-0.5 block text-[13.5px] text-texte-2">{sous}</span>
    </a>
  );
}

export default async function LieuxDeTournagePage() {
  const d = await donneesLieuxTournage();
  if (!d || d.regions.length === 0) notFound();

  const villes = villesClassees(d.regions);
  const metropole = d.regions.filter((r) => !r.outreMer);
  const outreMer = d.regions.filter((r) => r.outreMer);
  const paris = villes.find((v) => v.nom === "Paris");
  const bilan = bilanTitres(d.titres);
  const nbFrancaises = bilan.n - bilan.etrangers;
  const paysEtr = bilan.paysEtranger;
  const nbPaysEtr = paysEtr
    ? d.titres.filter((t) => origineTitre(t) === "etr" && paysPrincipal(t) === paysEtr).length
    : 0;
  const majFR = formatDateFR(d.maj);

  const intro =
    `${filmsEtSeries(d.nbTitres)} tournés en France sont disponibles aujourd'hui en streaming sur les sept plateformes suivies. ` +
    `${nbFrancaises} sont des productions ou coproductions françaises ; ${bilan.etrangers} sont des productions étrangères venues tourner en France` +
    (paysEtr ? ` (${nomPays(paysEtr)} en tête : ${nbPaysEtr})` : "") +
    `. Les villes les plus présentes sont ${villes
      .slice(0, 4)
      .map((v) => `${v.nom} (${v.titres.length})`)
      .join(", ")}.`;

  const url = `${SITE_URL}${CHEMIN}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: TITRE,
      description: DESCRIPTION,
      url,
      inLanguage: "fr-FR",
      dateModified: `${d.maj}T12:00:00Z`,
      publisher: { "@id": ORG_ID },
      isBasedOn: "https://www.wikidata.org/wiki/Property:P915",
      // Une liste par ville (ses 10 titres les plus connus), lue par les moteurs et les assistants
      hasPart: villes.slice(0, 12).map((v) => ({
        "@type": "ItemList",
        name: `Films et séries tournés à ${v.nom}`,
        url: `${url}#${v.ancre}`,
        numberOfItems: v.titres.length,
        itemListElement: v.titres.slice(0, 10).map((t, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": t.type === "film" ? "Movie" : "TVSeries",
            name: t.titre,
            url: `${SITE_URL}${lienFiche(t)}`,
          },
        })),
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "StreamActu.fr", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Lieux de tournage", item: url },
      ],
    },
  ];

  const podium = villes.slice(0, 3);
  const ailleurs = d.regions.filter((r) => r.autres.length > 0);
  // Une image différente par bannière, villes puis régions
  const fonds = fondsDeBannieres([...villes.map((v) => v.titres), ...ailleurs.map((r) => r.autres)]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <EnTeteNouveautes titre="Lieux de tournage en France" intro={intro}>
        <dl className="chiffres-lieux">
          <div>
            <dt>titres en streaming</dt>
            <dd className="tabular">{d.nbTitres}</dd>
          </div>
          <div>
            <dt>régions{outreMer.length > 0 ? " + l'outre-mer" : ""}</dt>
            <dd className="tabular">{metropole.length}</dd>
          </div>
          {paris && (
            <div>
              <dt>à Paris</dt>
              <dd className="tabular">{paris.titres.length}</dd>
            </div>
          )}
          <div className="chiffres-lieux__plein">
            <dt>tournages étrangers</dt>
            <dd className="tabular">{bilan.etrangers}</dd>
          </div>
        </dl>
      </EnTeteNouveautes>

      <div className="sticky top-entete z-20 border-b border-trait bg-fond/85 px-gouttiere py-3 backdrop-blur-[14px]">
        <FiltresTournages nombres={{ tous: bilan.n, francaises: nbFrancaises, etrangeres: bilan.etrangers }} />
      </div>

      <div data-tournages className="pb-10">
        <div className="px-gouttiere pt-8">
          <CarteTournages
            points={d.points}
            titres={titresCarte(d)}
            parRegion={Object.fromEntries(d.regions.map((r) => [r.region, r.nbTitres]))}
          />
        </div>

        {podium.length === 3 && (
          <section aria-labelledby="podium" className="px-gouttiere">
            <div className={`velours ${ESPACE} rounded-[18px] px-[clamp(18px,3vw,36px)] py-7`}>
              <h2
                id="podium"
                className="font-salle text-[clamp(22px,2vw,28px)] font-extrabold tracking-[0.01em] text-lumiere uppercase"
              >
                Les villes les plus filmées
              </h2>
              <ol className="mt-5 grid gap-5 md:grid-cols-3">
                {podium.map((v, i) => {
                  const b = bilanTitres(v.titres);
                  return (
                    <li key={v.id}>
                      <a href={`#${v.ancre}`} className="group flex items-end gap-3.5">
                        <span
                          aria-hidden="true"
                          className={`podium-lieux__rang tabular ${i === 0 ? "podium-lieux__rang--premier" : ""}`}
                        >
                          {i + 1}
                        </span>
                        <span>
                          <span className="block text-[20px] font-extrabold group-hover:text-lumiere">{v.nom}</span>
                          <span className="text-[13.5px] text-velours-texte">
                            {pluriel(b.n, "titre")}
                            {b.etrangers > 0 && ` · ${pluriel(b.etrangers, "étranger")}`}
                          </span>
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>
        )}

        <section aria-labelledby="regions" className={`${ESPACE} px-gouttiere`}>
          <h2 id="regions" className={H2}>
            Région par région
          </h2>
          <nav aria-label="Régions" className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3.5">
            {d.regions.map((r) => (
              <TuileRegion key={r.region} r={r} />
            ))}
          </nav>
        </section>

        {villes.map((v, i) => (
          <Chapitre key={v.ancre} v={v} d={d} image={fonds[i]} />
        ))}

        <section aria-labelledby="ailleurs" className={ESPACE}>
          <div className="px-gouttiere">
            <h2 id="ailleurs" className={H2}>
              Ailleurs en France
            </h2>
            <p className="mt-2 max-w-[70ch] text-[16px] leading-[1.6] text-texte-doux">
              Les villes et les lieux de moins de trois titres, région par région, avec le nom du lieu sous
              l&apos;affiche.
              {outreMer.length > 0 &&
                " En outre-mer, peu de titres disponibles en streaming ont un lieu de tournage renseigné : ceux-ci sont ceux que recense Wikidata."}
            </p>
          </div>
          {ailleurs.map((r, i) => {
            // « ailleurs en Provence-Alpes-Côte d'Azur » si la région a des chapitres, sinon « en Bretagne »
            const lieu = `${r.communes.length > 0 ? "ailleurs " : ""}${prepositionLieu(r.region, true)}`;
            return (
              <div key={r.region} data-rangee-bloc className="mt-9">
                <div className="px-gouttiere">
                  <Banniere
                    id={ancreAilleurs(r.region)}
                    titre={`Tourné ${lieu}`}
                    sous={sousTitre(null, r.autres)}
                    image={fonds[villes.length + i]}
                    niveau="h3"
                  />
                  <PhraseLieu lieu={lieu} titres={r.autres} />
                </div>
                <RangeeTitres titre={`Tourné ${lieu}`} lieu={lieu} titres={r.autres} d={d} className="mt-4" avecLieu />
              </div>
            );
          })}
        </section>

        <section aria-labelledby="methode" className={`${ESPACE} max-w-[68ch] px-gouttiere`}>
          <h2 id="methode" className={H2}>
            D&apos;où viennent ces lieux
          </h2>
          <div className="mt-3.5 space-y-3 text-[16px] leading-[1.65] text-texte-doux">
            <p>
              Les lieux de tournage viennent de{" "}
              <a
                href="https://www.wikidata.org/wiki/Property:P915"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-[3px]"
              >
                Wikidata
              </a>{" "}
              (base libre, domaine public), qui recense {filmsEtSeries(d.nbTitresWikidata)} ayant au moins un lieu de
              tournage en France. Seuls ceux disponibles aujourd&apos;hui en streaming par abonnement sur Netflix, Prime
              Video, Disney+, Apple TV+, Canal+, HBO Max ou Paramount+ sont listés ici. Chaque lieu est rattaché à sa
              commune et à sa région par le découpage administratif de Wikidata.
            </p>
            <p>
              L&apos;origine d&apos;un titre suit ses pays de production sur TMDB : « production française » compte
              aussi les coproductions avec la France ; « tournage étranger » désigne un titre produit sans la France.
              Wikidata n&apos;est pas exhaustif : les films connus y sont mieux renseignés que les productions récentes,
              et un lieu peut n&apos;y être qu&apos;une ville ou une région. Les plateformes sont relues chaque jour
              (JustWatch, via TMDB) ; la liste des lieux a été mise à jour le {majFR}.
            </p>
            <p>
              Pour les séries tournées à Paris, rue par rue d&apos;après les autorisations de la Ville, voir le guide{" "}
              <Link
                href="/guides/series-tournees-paris"
                className="text-white underline decoration-ambre/60 underline-offset-4"
              >
                séries tournées à Paris
              </Link>
              . Deux autres guides font une sélection commentée :{" "}
              <Link
                href="/guides/films-tournes-cote-d-azur"
                className="text-white underline decoration-ambre/60 underline-offset-4"
              >
                la Côte d&apos;Azur
              </Link>{" "}
              et{" "}
              <Link
                href="/guides/films-tournes-marseille-provence"
                className="text-white underline decoration-ambre/60 underline-offset-4"
              >
                Marseille et la Provence
              </Link>
              . Pour corriger ou compléter un lieu, le plus utile est de le faire sur Wikidata : la page en tiendra
              compte à la mise à jour suivante. La méthode générale du site est décrite dans{" "}
              <Link href="/a-propos#methode" className="underline underline-offset-[3px]">
                À propos
              </Link>
              .
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
