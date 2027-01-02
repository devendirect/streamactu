import { PLATEFORMES } from "@/lib/plateformes";
import { GUIDES } from "@/lib/guides";
import { ACTU_PUBLIEE, ARTICLES, EDITIONS_COURANTES, cheminFixe } from "@/lib/actu";
import { formatMoisFR, formatMoisURL } from "@/lib/utils";
import { CHAINES_VIDEO } from "@/lib/site";
import { anneeRecap, anneeTop } from "@/lib/annee-liens";

// 24h : seuls les liens de classements (mois/année) changent
export const revalidate = 86400;

const SITE_URL = process.env.SITE_URL ?? "https://streamactu.fr";

export async function GET() {
  const now = new Date();
  const annee = now.getUTCFullYear();

  // Dernier mois révolu : le top du mois en cours peut être encore trop maigre (404)
  const dernierMois = new Date(now);
  dernierMois.setUTCDate(15);
  dernierMois.setUTCMonth(dernierMois.getUTCMonth() - 1);
  const mois = dernierMois.getUTCMonth() + 1;
  const anneeMois = dernierMois.getUTCFullYear();

  const plateformes = PLATEFORMES.map(
    (pf) => `- [Nouveautés ${pf.nom}](${SITE_URL}/${pf.slug}) : séries et films sortis cette semaine sur ${pf.nom} en France, nouveaux épisodes compris`
  ).join("\n");

  const moisURL = formatMoisURL(mois, anneeMois);
  const moisFR = formatMoisFR(mois, anneeMois);

  // Début janvier, l'année qui commence n'a ni top ni récap partout : année précédente (lib/annee-liens.ts)
  const [anneeSeries, anneeFilms, anneesRecaps] = await Promise.all([
    anneeTop("serie", now),
    anneeTop("film", now),
    Promise.all(PLATEFORMES.map((pf) => anneeRecap(pf.id, now))),
  ]);
  const recapsAnnuels = PLATEFORMES.map((pf, i) => {
    const a = anneesRecaps[i];
    return `- [Nouveautés ${pf.nom} ${a}](${SITE_URL}/${pf.slug}/${a}) : tout ce qui est sorti sur ${pf.nom} en ${a}, mois par mois`;
  }).join("\n");

  const texte = `# StreamActu.fr

> Les nouveautés séries et films du streaming en France, mises à jour chaque jour :
> Netflix, Prime Video, Disney+, Apple TV, Canal+, HBO Max et Paramount+.
> Chaque fiche indique la note des spectateurs, le casting, la bande-annonce
> et les plateformes où regarder le titre en France.

## Nouveautés par plateforme

${plateformes}

## Récaps annuels et mensuels

Chaque plateforme a une page par année et une page par mois :
\`/{plateforme}/{année}\` (ex. ${SITE_URL}/netflix/${annee}) et
\`/{plateforme}/{mois}-{année}\` (ex. ${SITE_URL}/netflix/${moisURL}).

${recapsAnnuels}

## Classements

- [Top films ${anneeFilms}](${SITE_URL}/top/films-${anneeFilms}) : les films de ${anneeFilms} les mieux notés${anneeFilms === annee ? ", mis à jour chaque jour" : ""}
- [Top séries ${anneeSeries}](${SITE_URL}/top/series-${anneeSeries}) : les séries de ${anneeSeries} les mieux notées${anneeSeries === annee ? ", mis à jour chaque jour" : ""}
- [Top films ${moisFR}](${SITE_URL}/top/films-${moisURL}) : le classement du dernier mois écoulé
- [Top séries ${moisFR}](${SITE_URL}/top/series-${moisURL}) : le classement du dernier mois écoulé

## Explorer

- [Accueil](${SITE_URL}/) : les sorties du jour, plateforme par plateforme
- [Prochaines sorties](${SITE_URL}/prochaines-sorties) : le calendrier des sorties à venir
- [Sorties cinéma de la semaine](${SITE_URL}/sorties-cinema) : les films qui sortent en salle en France du mercredi au mardi, et pour chacun les films et séries de la même saga à revoir en streaming
- [Lieux de tournage en France](${SITE_URL}/lieux-de-tournage) : les films et séries disponibles en streaming, classés par région et par ville de tournage (Wikidata)
- [Retrouveur](${SITE_URL}/retrouver) : retrouver un film ou une série à partir d'une description (IA)
- [Sitemap](${SITE_URL}/sitemap.xml) : toutes les fiches films et séries
- [Flux RSS](${SITE_URL}/flux.xml) : les nouveautés des 7 derniers jours
- [Calendrier des sorties](${SITE_URL}/calendrier/prochaines-sorties.ics) : les sorties à venir au format iCalendar, à ajouter à son agenda ; une adresse par plateforme (${SITE_URL}/calendrier/netflix.ics, …)
- [Version détaillée](${SITE_URL}/llms-full.txt) : les classements complets, titre par titre

## Guides

${GUIDES.map((g) => `- [${g.titre}](${SITE_URL}/guides/${g.slug}) : ${g.chapo.split(". ")[0]}.`).join("\n")}

${
  ACTU_PUBLIEE
    ? `## Actu

Chaque vendredi, les séries et films à regarder ce week-end ; en fin de mois, les nouveautés du mois suivant ([flux RSS](${SITE_URL}/actu/flux.xml)) :

${lignesActu()}

`
    : ""
}## À propos

- [Qui édite le site, d'où viennent les données et comment sont faits les classements](${SITE_URL}/a-propos)
- [Contact](${SITE_URL}/contact) : signaler une erreur de disponibilité ou de fiche
- [Mentions légales](${SITE_URL}/mentions-legales) : éditeur, hébergeur, données personnelles, usage de l'IA
- Données : TMDB (The Movie Database), disponibilités France uniquement
- [Code source](https://github.com/devendirect/streamactu) : public, licence MIT
- Vidéos courtes « Ce week-end », chaque vendredi : ${CHAINES_VIDEO.map((c) => `[${c.nom}](${c.url})`).join(", ")}
- Langue : français
- Mise à jour : quotidienne
`;

  return new Response(texte, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/** Rubrique Actu : les adresses fixes publiées (week-end, mois), puis les trois dernières archives */
function lignesActu(): string {
  const fixes = EDITIONS_COURANTES.map((a) =>
    a.format === "mois"
      ? `- [${a.titre}](${SITE_URL}${cheminFixe("mois")}) : les nouveautés du mois, plateforme par plateforme, toujours à cette adresse`
      : `- [Que regarder ce week-end](${SITE_URL}${cheminFixe("week-end")}) : l'édition de la semaine, toujours à cette adresse`
  );
  const archives = ARTICLES.filter((a) => !EDITIONS_COURANTES.includes(a))
    .slice(0, 3)
    .map((a) => `- [${a.titre}](${SITE_URL}/actu/${a.slug})`);
  return [...fixes, ...archives].join("\n");
}
