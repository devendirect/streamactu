import type { Metadata } from "next";
import { metadonnees, metaProchainesSorties } from "@/lib/meta";
import Link from "next/link";
import { getSortiesAVenir } from "@/lib/tmdb";
import { PLATEFORMES } from "@/lib/plateformes";
import EnTeteNouveautes from "@/components/EnTeteNouveautes";
import PastillePlateforme from "@/components/PastillePlateforme";
import ListeSortiesParJour, { agregerSortiesParJour } from "@/components/ListeSortiesParJour";
import MaillagePlateformes from "@/components/MaillagePlateformes";
import TexteEditorial from "@/components/TexteEditorial";
import { dernierMois, phraseFrequentation } from "@/lib/frequentation";
import AjouterAgenda from "@/components/AjouterAgenda";
import { methodeCalendrier } from "@/lib/plateformes-contenu";
import { syntheseCalendrier } from "@/lib/syntheses";

export const revalidate = 21600;


export async function generateMetadata(): Promise<Metadata> {
  // Calendrier vide → noindex (même cache que le rendu, aucun appel en plus)
  let vide = false;
  try {
    const donnees = await getSortiesAVenir();
    vide = agregerSortiesParJour(donnees).length === 0;
  } catch (err) {
    // au doute, on laisse indexable
    console.error("[metadata] sorties à venir indisponibles :", err instanceof Error ? err.message : err);
  }

  const { titre, description } = metaProchainesSorties();
  return metadonnees(titre, description, "/prochaines-sorties", {
    ...(vide ? { robots: { index: false } } : {}),
  });
}

export default async function ProchainesSortiesPage() {
  const donnees = await getSortiesAVenir();
  const jours = agregerSortiesParJour(donnees);
  const total = jours.reduce((n, j) => n + j.contenus.length, 0);
  const frequentation = dernierMois();

  return (
    <>
      <EnTeteNouveautes
        titre="Prochaines sorties streaming"
        intro={
          total > 0
            ? `${total} sortie${total > 1 ? "s" : ""} annoncée${total > 1 ? "s" : ""} (nouvelles séries et films) sur les quatre prochaines semaines, jour par jour. Les dates peuvent bouger : la page est actualisée plusieurs fois par jour.`
            : "Aucune sortie annoncée sur les quatre prochaines semaines pour l'instant. Revenez bientôt : la page est actualisée plusieurs fois par jour."
        }
      />
      <div className="space-y-section px-gouttiere pt-8 pb-10">
        {/* Déclinaisons par plateforme */}
        <nav aria-label="Prochaines sorties par plateforme" className="flex flex-wrap gap-2">
          {PLATEFORMES.map((pf) => (
            <Link key={pf.id} href={`/${pf.slug}/prochaines-sorties`} className="puce">
              <PastillePlateforme pf={pf} />
            </Link>
          ))}
        </nav>

        <ListeSortiesParJour jours={jours} />

        <AjouterAgenda chemin="/calendrier/prochaines-sorties.ics" texte="Recevoir ces sorties dans votre agenda, mises à jour chaque jour." />

        <TexteEditorial
          titre="Lire ce calendrier"
          paragraphes={[
            syntheseCalendrier(jours),
            methodeCalendrier("les sept plateformes suivies"),
            "Pour les séries en cours, les nouveaux épisodes arrivent chaque jour dans les nouveautés de chaque plateforme, qui restent la meilleure façon de ne rien manquer.",
            // Contexte : les films sortis en salle arrivent ensuite en streaming
            frequentation && phraseFrequentation(frequentation),
          ]}
          liens={[
            { href: "/", label: "Les sorties du jour" },
            { href: "/sorties-cinema", label: "Les sorties cinéma de la semaine" },
            { href: "/guides/choisir-plateforme", label: "Quelle plateforme choisir" },
            ...(frequentation ? [{ href: frequentation.source, label: "Fréquentation des salles (CNC)" }] : []),
          ]}
        />

        <MaillagePlateformes />
      </div>
    </>
  );
}
