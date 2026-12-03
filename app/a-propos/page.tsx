import type { Metadata } from "next";
import Link from "next/link";
import { ARCOM_PORTAIL, PLATEFORMES } from "@/lib/plateformes";
import { metadonnees } from "@/lib/meta";
import { CHAINES_VIDEO, CONTACT_EMAIL, ORG_ID, REPO_URL, SITE_URL } from "@/lib/site";
import { formatDateFR } from "@/lib/utils";
import { GUIDES } from "@/lib/guides";
import TeteLecture from "@/components/lecture/TeteLecture";
import SommaireLecture from "@/components/lecture/SommaireLecture";

const DESCRIPTION =
  "Qui édite StreamActu.fr, d'où viennent les données, comment sont faits les classements, ce que le site ne sait pas faire et comment il est financé.";

export const metadata: Metadata = metadonnees("À propos", DESCRIPTION, "/a-propos");

/** Dates affichées et déclarées dans le JSON-LD : mettre à jour MIS_A_JOUR à chaque modification du texte */
const EN_LIGNE_DEPUIS = "juin 2026";
const MIS_A_JOUR = "2026-10-14";

const classeProse = "text-[17px] leading-[1.7] text-texte-doux";
const classeLien = "text-white underline decoration-ambre/60 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-ambre";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  name: "À propos de StreamActu.fr",
  url: `${SITE_URL}/a-propos`,
  description: DESCRIPTION,
  inLanguage: "fr-FR",
  dateModified: MIS_A_JOUR,
  about: { "@id": ORG_ID },
  publisher: { "@id": ORG_ID },
};

function Section({ id, titre, children }: { id: string; titre: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 space-y-3.5">
      <h2 className="text-[clamp(22px,2vw,28px)] leading-[1.2] font-extrabold tracking-[-0.02em]">{titre}</h2>
      {children}
    </section>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return (
    <p className={classeProse}>
      {children}
    </p>
  );
}

/** Sommaire collant : une entrée par section */
const SOMMAIRE = [
  { id: "site", label: "Ce que fait StreamActu.fr" },
  { id: "qui", label: "Qui édite le site" },
  { id: "methode", label: "D'où viennent les données, et comment elles sont classées" },
  { id: "limites", label: "Ce que le site ne sait pas faire" },
  { id: "ia", label: "Intelligence artificielle" },
  { id: "financement", label: "Financement" },
  { id: "suivre", label: "Suivre les nouveautés" },
];

export default function AProposPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <TeteLecture
        ariane={[{ href: "/", label: "Accueil" }]}
        titre="À propos de StreamActu.fr"
        meta={
          <p>
            En ligne depuis {EN_LIGNE_DEPUIS} · Page mise à jour le {formatDateFR(MIS_A_JOUR)}
          </p>
        }
      />
      <div className="lecture">
        <SommaireLecture liens={SOMMAIRE} />
        <div className="space-y-12">

          <Section id="site" titre="Ce que fait StreamActu.fr">
            <P>
              StreamActu.fr recense chaque jour les nouvelles séries et films disponibles en
              streaming par abonnement en France, sur les sept grandes plateformes :{" "}
              {PLATEFORMES.map((pf) => pf.nom).join(", ")}. Chaque fiche indique la note des
              spectateurs, le casting, la bande-annonce et les plateformes où regarder le titre.
              Le site ne diffuse aucun contenu : il indique où regarder légalement chaque titre.
            </P>
          </Section>

          <Section id="qui" titre="Qui édite le site">
            <P>
              StreamActu.fr est un projet personnel, tenu par un développeur web indépendant sur
              son temps libre. Il n&apos;est affilié à aucune
              plateforme de diffusion. L&apos;éditeur reste anonyme, comme la loi le permet aux
              éditeurs non professionnels ; son identité est connue de l&apos;hébergeur (voir les{" "}
              <Link href="/mentions-legales" className={classeLien}>
                mentions légales
              </Link>
              ). Pour le joindre :{" "}
              <Link href="/contact" className={classeLien}>
                page contact
              </Link>{" "}
              ou <a href={`mailto:${CONTACT_EMAIL}`} className={classeLien}>{CONTACT_EMAIL}</a>.
            </P>
          </Section>

          <Section id="methode" titre="D'où viennent les données, et comment elles sont classées">
            <P>
              Les informations sur les titres (synopsis, affiches, notes, casting, dates)
              proviennent de{" "}
              <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" className={classeLien}>
                The Movie Database (TMDB)
              </a>
              , une base collaborative. Les disponibilités par plateforme viennent de JustWatch,
              via TMDB. Le périmètre est le catalogue français, par abonnement uniquement : ni
              location, ni achat. Rien n&apos;est saisi à la main : les pages du jour et de la
              semaine sont recalculées toutes les heures, le calendrier des sorties toutes les six
              heures, les archives et les classements une fois par jour.
            </P>
            <P>
              <strong className="text-texte">Les données publiques</strong> complètent les
              fiches, avec leur source sous chaque bloc. Le numéro de visa et la classification
              d&apos;un film viennent de la{" "}
              <a
                href="https://www.data.gouv.fr/datasets/6311c164ebfb165ddc828ded"
                target="_blank"
                rel="noopener noreferrer"
                className={classeLien}
              >
                liste des visas d&apos;exploitation du CNC
              </a>{" "}
              (Licence Ouverte), les entrées en salle de sa liste des{" "}
              <a
                href="https://www.data.gouv.fr/datasets/films-ayant-realise-plus-dun-million-dentrees"
                target="_blank"
                rel="noopener noreferrer"
                className={classeLien}
              >
                films ayant dépassé le million d&apos;entrées
              </a>{" "}
              sur une année, depuis 2003 (les autres films n&apos;ont pas de chiffre), la date de
              sortie, le distributeur et le nombre de cinémas de la première semaine de sa{" "}
              <a
                href="https://www.data.gouv.fr/datasets/liste-des-films-en-premiere-exclusivite"
                target="_blank"
                rel="noopener noreferrer"
                className={classeLien}
              >
                liste des films en première exclusivité
              </a>{" "}
              (films sortis depuis 1996), et le budget prévu (devis) et les pays coproducteurs de sa{" "}
              <a
                href="https://www.data.gouv.fr/datasets/liste-des-films-cinematographiques-agrees"
                target="_blank"
                rel="noopener noreferrer"
                className={classeLien}
              >
                liste des films agréés
              </a>{" "}
              (films d&apos;initiative française agréés depuis 2001 ; le devis est le budget annoncé
              avant le tournage, pas le coût final). Les lieux
              de tournage à Paris viennent de la base{" "}
              <a
                href="https://opendata.paris.fr/explore/dataset/lieux-de-tournage-a-paris/"
                target="_blank"
                rel="noopener noreferrer"
                className={classeLien}
              >
                Lieux de tournage à Paris
              </a>{" "}
              de la Ville de Paris, sous licence{" "}
              <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noopener noreferrer" className={classeLien}>
                ODbL
              </a>
              . Ces bases n&apos;ont pas d&apos;identifiant commun avec TMDB : un titre n&apos;est
              relié que si le titre, l&apos;année et le réalisateur (pour une série, le
              créateur ou la société de production ; pour les entrées et la sortie en salle, la date de
              sortie et le numéro de visa ; pour le budget, le numéro de visa et le réalisateur) concordent. Dans le doute, rien n&apos;est
              affiché. Les adresses de tournage sont données sans numéro de rue.
            </P>
            <P>
              Les récompenses, l&apos;œuvre adaptée (avec son auteur) et les liens vers AlloCiné,
              SensCritique et UniFrance viennent de{" "}
              <a href="https://www.wikidata.org" target="_blank" rel="noopener noreferrer" className={classeLien}>
                Wikidata
              </a>{" "}
              (domaine public), après contrôle de l&apos;identifiant TMDB de l&apos;œuvre, comme les
              lieux de la carte des{" "}
              <Link href="/lieux-de-tournage" className={classeLien}>
                tournages en France
              </Link>{" "}
              (fond de carte : Plan IGN). Le
              lien « notice BnF » mène au catalogue de la Bibliothèque nationale de France.
              Chaque page plateforme indique si l&apos;offre figure dans la{" "}
              <a href={ARCOM_PORTAIL} target="_blank" rel="noopener noreferrer" className={classeLien}>
                liste des offres légales de l&apos;Arcom
              </a>
              , avec la date de notre dernière vérification.
            </P>
            <P>
              <strong className="text-texte">Les listes de nouveautés</strong> sont triées
              par note des spectateurs TMDB.{" "}
              <strong className="text-texte">Les classements</strong> (tops du mois et de
              l&apos;année) utilisent une note pondérée par le nombre de votes. Sans elle, un
              titre noté 9/10 par 12 personnes passerait devant un classique noté 8,5 par
              20 000 personnes. Chaque note est donc mélangée à une note de référence de 7/10,
              comme si le titre avait reçu 100 votes de plus à 7 : (note × votes + 7 × 100) ÷
              (votes + 100). Le 9/10 à 12 votes tombe à 7,2 ; le 8,5 à 20 000 votes reste à 8,5.
              Le top de l&apos;année ne retient en plus que les titres ayant au moins 200 votes.
              Le détail, avec des exemples réels, est dans le guide{" "}
              <Link href="/guides/classement-tops" className={classeLien}>
                comment sont classés les tops
              </Link>
              .
            </P>
            <P>
              Pour éviter les pages presque vides, certaines ne sont pas publiées : un croisement
              genre × plateforme de moins de cinq titres, un top de moins de cinq titres, une
              archive mensuelle sans aucune sortie. Les jours de moins de trois sorties restent
              consultables mais ne sont pas proposés aux moteurs de recherche.
            </P>
          </Section>

          <Section id="limites" titre="Ce que le site ne sait pas faire">
            <P>
              Une nouveauté est datée par sa date de diffusion (épisode d&apos;une série) ou de
              sortie (film) selon TMDB, pas par sa date d&apos;arrivée sur la plateforme. Un film
              sorti au cinéma il y a un an et ajouté à Netflix aujourd&apos;hui n&apos;apparaît donc
              pas dans les nouveautés du jour ; il reste trouvable par la recherche et sur sa fiche.
            </P>
            <P>
              Les disponibilités peuvent avoir quelques jours de décalage avec la plateforme,
              dans un sens ou dans l&apos;autre. Un titre tout juste sorti, avec moins de cinq
              votes sur TMDB, n&apos;apparaît pas encore. Les offres gratuites avec publicité, la
              location et l&apos;achat ne sont pas couverts. Si vous voyez une erreur,{" "}
              <Link href="/contact" className={classeLien}>
                signalez-la
              </Link>
              .
            </P>
          </Section>

          <Section id="ia" titre="Intelligence artificielle">
            <P>
              Deux fonctions utilisent Claude Haiku, un modèle d&apos;Anthropic.{" "}
              <strong className="text-texte">Convaincs-moi</strong> rédige un court texte
              pour donner envie de regarder un titre, à partir de ses données TMDB.{" "}
              <strong className="text-texte">Le Retrouveur</strong> propose des titres à partir
              d&apos;une description libre ; le texte que vous tapez est envoyé à Anthropic pour
              cela (détails dans les{" "}
              <Link href="/mentions-legales#rgpd" className={classeLien}>
                mentions légales
              </Link>
              ). Ces textes sont générés automatiquement : ce ne sont pas des avis de
              l&apos;éditeur, et ils peuvent se tromper.
            </P>
            <P>
              Le site lui-même a été développé avec l&apos;aide de Claude, utilisé comme binôme
              pour le code et pour les premières versions des textes des pages, vérifiés avant
              publication. Les listes, fiches et classements ne sont pas rédigés par une IA : ils
              sont calculés à partir des données TMDB. Le code du site est public, sous licence MIT :
              on peut y vérifier la méthode de classement et tout le reste, sur{" "}
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={classeLien}>
                GitHub
              </a>
              .
            </P>
          </Section>

          <Section id="financement" titre="Financement">
            <P>
              Aucun. Le site n&apos;affiche pas de publicité, ne contient pas de lien affilié et
              ne reçoit rien des plateformes : les liens vers Netflix ou Disney+ ne rapportent
              rien. C&apos;est aussi une condition d&apos;utilisation de l&apos;API TMDB, réservée
              aux usages non commerciaux. Les frais (serveur, appels à l&apos;IA) sont payés par
              l&apos;éditeur.
            </P>
          </Section>

          <Section id="suivre" titre="Suivre les nouveautés">
            <P>
              Les sorties des sept derniers jours sont disponibles dans le{" "}
              <a href="/flux.xml" className={classeLien}>
                flux RSS
              </a>
              , et le calendrier des sorties annoncées sur la page{" "}
              <Link href="/prochaines-sorties" className={classeLien}>
                prochaines sorties
              </Link>
              .
            </P>
            <P>
              Chaque vendredi, l&apos;article{" "}
              <Link href="/actu/que-regarder-ce-week-end" className={classeLien}>
                Que regarder ce week-end
              </Link>{" "}
              existe aussi en vidéo courte, publiée par l&apos;éditeur sur{" "}
              {CHAINES_VIDEO.map((c, i) => (
                <span key={c.nom}>
                  {i > 0 && " et "}
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className={classeLien}>
                    {c.nom}
                  </a>
                </span>
              ))}
              .
            </P>
            <P>
              Les{" "}
              <Link href="/guides" className={classeLien}>
                guides
              </Link>{" "}
              répondent aux questions qui reviennent, sources à l&apos;appui :
            </P>
            <ul className={`${classeProse} list-disc pl-5 space-y-1`}>
              {GUIDES.map((g) => (
                <li key={g.slug}>
                  <Link href={`/guides/${g.slug}`} className={classeLien}>
                    {g.titre}
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </>
  );
}
