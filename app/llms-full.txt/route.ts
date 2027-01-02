import type { Contenu } from "@/types";
import { getTopAnnee, getTopMois } from "@/lib/tmdb";
import { anneeRecap, anneeTop } from "@/lib/annee-liens";
import { ARCOM_PORTAIL, ARCOM_VERIFIE_LE, PLATEFORMES } from "@/lib/plateformes";
import { GUIDES } from "@/lib/guides";
import { ACTU_PUBLIEE, cheminFixe, editionCourante } from "@/lib/actu";
import { formatDateFR, formatMoisFR } from "@/lib/utils";

// 24h : mêmes caches que les pages top (getTopAnnee / getNouveautesMois)
export const revalidate = 86400;

const SITE_URL = process.env.SITE_URL ?? "https://streamactu.fr";

function ligne(c: Contenu, position: number): string {
  const note = c.nbVotes > 0 ? ` — ${c.note.toFixed(1)}/10 (${c.nbVotes.toLocaleString("fr-FR")} votes TMDB)` : "";
  return `${position}. [${c.titre}](${SITE_URL}/${c.type}/${c.slug})${note}`;
}

function section(titre: string, contenus: Contenu[]): string {
  if (contenus.length === 0) return "";
  return `## ${titre}\n\n${contenus.map((c, i) => ligne(c, i + 1)).join("\n")}\n`;
}

export async function GET() {
  const now = new Date();

  // Dernier mois révolu — même choix que llms.txt et le footer
  const dernierMois = new Date(now);
  dernierMois.setUTCDate(15);
  dernierMois.setUTCMonth(dernierMois.getUTCMonth() - 1);
  const mois = dernierMois.getUTCMonth() + 1;
  const anneeMois = dernierMois.getUTCFullYear();
  const moisFR = formatMoisFR(mois, anneeMois);

  // Année dont le top existe (début janvier : l'année précédente)
  const [anneeSeries, anneeFilms, anneesRecaps] = await Promise.all([
    anneeTop("serie", now),
    anneeTop("film", now),
    Promise.all(PLATEFORMES.map((pf) => anneeRecap(pf.id, now))),
  ]);

  let seriesAnnee: Contenu[] = [];
  let filmsAnnee: Contenu[] = [];
  let seriesMois: Contenu[] = [];
  let filmsMois: Contenu[] = [];
  try {
    [seriesAnnee, filmsAnnee, seriesMois, filmsMois] = await Promise.all([
      getTopAnnee("serie", anneeSeries),
      getTopAnnee("film", anneeFilms),
      getTopMois("serie", mois, anneeMois),
      getTopMois("film", mois, anneeMois),
    ]);
  } catch (err) {
    console.error("[llms-full] tops indisponibles :", err instanceof Error ? err.message : err);
  }

  const texte = `# StreamActu.fr — classements en cours

> Les séries et films les mieux notés disponibles en streaming par abonnement en France
> (Netflix, Prime Video, Disney+, Apple TV, Canal+, HBO Max, Paramount+).
> Classements établis d'après la note des spectateurs sur TMDB, pondérée par le
> nombre de votes. Mise à jour quotidienne. Version condensée : ${SITE_URL}/llms.txt

${section(`Top séries ${anneeSeries}`, seriesAnnee)}
${section(`Top films ${anneeFilms}`, filmsAnnee)}
${section(`Top séries ${moisFR}`, seriesMois)}
${section(`Top films ${moisFR}`, filmsMois)}
## Récaps annuels par plateforme

Inventaire de l'année, mois par mois, à distinguer des classements ci-dessus,
qui sont sélectifs et toutes plateformes confondues.

${PLATEFORMES.map((pf, i) => `- [Nouveautés ${pf.nom} ${anneesRecaps[i]}](${SITE_URL}/${pf.slug}/${anneesRecaps[i]})`).join("\n")}

## Sources des données

- Titres, notes, casting, dates : TMDB. Disponibilités par plateforme en France : JustWatch, via TMDB.
- Fiches films : visa d'exploitation et classification (liste des visas du CNC, Licence Ouverte) ; entrées en salle en France pour les films ayant dépassé le million sur une année depuis 2003 (CNC, Licence Ouverte).
- Fiches films et séries : lieux de tournage à Paris (Ville de Paris, ODbL) ; récompenses, œuvre adaptée et son auteur (Wikidata, CC0) ; lien vers la notice BnF du livre adapté.
- Pages plateforme : référencement de l'offre par l'Arcom comme offre légale (${ARCOM_PORTAIL}), vérifié le ${formatDateFR(ARCOM_VERIFIE_LE)}.
- Ces bases n'ont pas d'identifiant commun avec TMDB : une donnée n'est affichée que si le rapprochement est sûr (titre, année, réalisateur ou date de sortie). Détails : ${SITE_URL}/a-propos#methode

## Autres ressources

- [Sitemap](${SITE_URL}/sitemap.xml) : toutes les fiches films et séries
- [Flux RSS](${SITE_URL}/flux.xml) : les nouveautés des 7 derniers jours
- [Sorties cinéma de la semaine](${SITE_URL}/sorties-cinema) : les films qui sortent en salle en France du mercredi au mardi (dates françaises de TMDB, sans avant-premières, séances isolées ni ressorties) ; pour chacun, jusqu'à 4 films et séries de la même saga (TMDB) ou du même univers (Wikidata, groupes de 15 titres au plus) disponibles en streaming par abonnement en France
- [Lieux de tournage en France](${SITE_URL}/lieux-de-tournage) : films et séries disponibles en streaming tournés en France, par région et par ville (Paris, Marseille, Nice, Lyon…), outre-mer compris, avec une carte (fond Plan IGN), les villes les plus filmées et l'origine des titres (productions françaises ou tournages étrangers, surtout américains) ; lieux tirés de Wikidata, plateformes relues chaque jour
- [Calendrier des sorties](${SITE_URL}/calendrier/prochaines-sorties.ics) : les sorties à venir au format iCalendar, à ajouter à son agenda ; une adresse par plateforme (${SITE_URL}/calendrier/netflix.ics, …)
- [À propos](${SITE_URL}/a-propos) : éditeur, sources, méthode de classement, limites, financement
${GUIDES.map((g) => `- [${g.titre}](${SITE_URL}/guides/${g.slug}) : ${g.description}`).join("\n")}
${editionCourante("week-end") ? `- [Que regarder ce week-end](${SITE_URL}${cheminFixe("week-end")}) : l'édition de la semaine, mise à jour chaque vendredi à cette adresse
` : ""}${editionCourante("mois") ? `- [Nouveautés streaming du mois](${SITE_URL}${cheminFixe("mois")}) : les nouveautés du mois suivant, plateforme par plateforme, publiées en fin de mois à cette adresse
` : ""}${ACTU_PUBLIEE ? `- [Actu](${SITE_URL}/actu) : toutes les éditions, de la plus récente à la plus ancienne (flux : ${SITE_URL}/actu/flux.xml)
` : ""}- [Retrouveur](${SITE_URL}/retrouver) : retrouver un film ou une série oubliés à partir d'une description (Claude Haiku)
- [Contact](${SITE_URL}/contact) : signaler une erreur de disponibilité ou de fiche
`;

  return new Response(texte, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
