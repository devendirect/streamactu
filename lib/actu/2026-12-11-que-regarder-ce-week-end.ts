import type { Article } from "../actu";

/**
 * Données TMDB relevées le vendredi 2026-12-11 (séries par réseau d'origine
 * et par plateforme en France, films par sortie numérique française ; dates
 * des épisodes par /tv/{id}/season/{n}). BROUILLON : à relire par l'éditeur
 * avant publication (passer `brouillon` à false).
 *
 * Vérifications du 11/12 :
 * - Le Meurtre de JonBenét Ramsey : Netflix le jeudi 10, « now streaming
 *   globally » (Tudum). Showrunner Richard LaGravenese (Tudum), scénario
 *   Harrison Query et Tommy Wallach (TMDB). D'abord prévue sur Paramount+
 *   (thewrap.com, hollywoodreporter.com). Nombre d'épisodes : 6 sur TMDB,
 *   8 selon une autre source, absent de Tudum : non cité. Le cadre de
 *   l'affaire (Boulder, 26 décembre 1996, jamais résolue) est connu de tous
 *   mais n'a pas été relu sur une page ce matin : À VÉRIFIER.
 * - Tantara : Netflix le vendredi 11, épisodes 1 à 8 ; 9 à 15 le 18, 16 à 22
 *   le 25 (koreatimes.co.kr du 8/12 ; what's-on-netflix donne les trois dates).
 *   Époque : « des années 1960 aux années 1980 » (Korea Times) contre « années
 *   1950 » (what's-on-netflix) : on écrit seulement « jusqu'aux années 1980 ».
 *   Pas encore de plateforme FR sur TMDB ce matin.
 * - Only Murders in the Building saison 6 : Disney+ le mardi 8, deux
 *   épisodes, dix au total, puis le mardi, final le 26 janvier (dexerto.fr,
 *   serie-news.com du 6/12, TMDB). Londres (sortiraparis.com, Disney).
 *   Meryl Streep et Tina Fey au casting (dexerto.fr). Olivia Colman : une
 *   seule source, non reprise.
 * - Bad Day : Netflix le vendredi 11, 1 h 43 (Tudum), Jake Szymanski. TMDB
 *   dit 100 min : on suit Netflix.
 * - Maxton Hall saison 3 : deux épisodes le mercredi 9, deux le 16, deux le 23
 *   (TMDB, vérifié le 27/11 pour l'article de décembre). « Dernière saison » :
 *   gameblog.fr et tv-direct.fr (27/11).
 * - Alice : épisodes 4 à 6 le vendredi 11 (TMDB, serie-news.com du 15/11).
 * - Percy Jackson : épisodes 7 et 8, le final, le vendredi 11 (TMDB).
 * - La Révolte (Bunt) : six épisodes le mercredi 9 sur Netflix (TMDB, FR:
 *   Netflix).
 * - Loups garous saison 3 : épisode 3 le vendredi 11 (TMDB).
 * - L'Être aimé (Sorogoyen) : Canal+ le mardi 8 selon TMDB, « courant
 *   décembre » selon gameblog.fr : À VÉRIFIER sur myCanal avant publication.
 * - Écartés : Mortal Kombat II, Le Réveil de la Momie et Pour l'éternité
 *   (Canal+ selon TMDB, aucune autre source ce matin), Signal saison 2 (date
 *   et plateforme française non confirmées), Un si grand soleil (feuilleton).
 */
export const ARTICLE_2026_12_11_WEEKEND: Article = {
  slug: "que-regarder-ce-week-end-11-decembre-2026",
  format: "week-end",
  titre: "Que regarder ce week-end : 11 au 13 décembre 2026",
  description:
    "Le Meurtre de JonBenét Ramsey, Tantara et Bad Day sur Netflix, Only Murders in the Building à Londres sur Disney+ : que regarder ce week-end.",
  chapo:
    "Netflix a mis en ligne jeudi 10 décembre Le Meurtre de JonBenét Ramsey, avec Melissa McCarthy et Clive Owen, et lance ce vendredi 11 Tantara, avec Song Hye-kyo et Gong Yoo, et Bad Day, une comédie d'action avec Cameron Diaz. Sur Disney+, Only Murders in the Building part enquêter à Londres, et Prime Video ouvre la dernière saison de Maxton Hall.",
  publie: "2026-12-11",
  misAJour: "2026-12-11",
  brouillon: false,
  sections: [
    {
      titre: "Le Meurtre de JonBenét Ramsey, sur Netflix",
      oeuvre: { type: "serie", id: 270596 },
      blocs: [
        {
          p: "Toute la mini-série est en ligne depuis le jeudi 10 décembre. Elle revient sur l'une des affaires criminelles les plus médiatisées des États-Unis, jamais résolue : la mort de JonBenét Ramsey, six ans, retrouvée dans la maison familiale de Boulder, au Colorado, le lendemain de Noël 1996. Après le meurtre, Patsy et John Ramsey affrontent le deuil et l'opinion publique, tandis qu'une enquête mal menée s'enlise dans la frénésie médiatique. Melissa McCarthy et Clive Owen jouent les parents, avec Garrett Hedlund, Alison Pill et Shea Whigham. Richard LaGravenese en est le showrunner ; la série, d'abord prévue sur Paramount+, a été reprise par Netflix.",
        },
      ],
    },
    {
      titre: "Tantara, sur Netflix",
      oeuvre: { type: "serie", id: 256726 },
      blocs: [
        {
          p: "Les huit premiers épisodes de cette série coréenne arrivent ce vendredi 11 décembre, les épisodes 9 à 15 le 18 et les sept derniers le 25 : 22 épisodes en tout. Song Hye-kyo et Gong Yoo jouent Min-ja et Dong-gu, deux amis d'enfance nés pauvres qui rêvent de percer dans l'industrie musicale ; la série suit la naissance du monde du spectacle sud-coréen, jusqu'aux années 1980. Elle est écrite par Noh Hee-kyung, l'autrice d'Our Blues, et réalisée par Lee Yoon-jung, avec Kim Seol-hyun, Cha Seung-won et Lee Hanee.",
        },
      ],
    },
    {
      titre: "Only Murders in the Building, saison 6, sur Disney+",
      oeuvre: { type: "serie", id: 107113 },
      blocs: [
        {
          p: "Les deux premiers épisodes sont en ligne depuis le mardi 8 décembre, la suite arrive chaque mardi jusqu'au final du 26 janvier, pour dix épisodes. Pour la première fois, le trio quitte son immeuble new-yorkais : Steve Martin, Martin Short et Selena Gomez partent enquêter à Londres. Meryl Streep et Tina Fey sont de retour. Des épisodes de moins de 40 minutes, idéaux pour rattraper le début ce week-end.",
        },
      ],
    },
    {
      titre: "Bad Day, sur Netflix",
      oeuvre: { type: "film", id: 1515392 },
      blocs: [
        {
          p: "Disponible ce vendredi 11 décembre, la comédie d'action de Jake Szymanski confie à Cameron Diaz le rôle de Joy, une mère célibataire qui se bat pour tenir une petite promesse faite à sa fille, le pire jour de sa vie. Autour d'elle, Ed O'Neill, Danielle Brooks, Rob Corddry et Mark Duplass. Le film dure 1 h 43.",
        },
      ],
    },
    {
      titre: "Maxton Hall, saison 3, sur Prime Video",
      oeuvre: { type: "serie", id: 250670 },
      blocs: [
        {
          p: "La troisième et dernière saison a commencé le mercredi 9 décembre avec deux épisodes ; deux autres suivent le 16 et les deux derniers le 23. Ruby, suspendue du lycée privé Maxton Hall, voit son rêve d'Oxford s'éloigner ; avec James à ses côtés, elle se bat pour prouver son innocence. Damian Hardung et Harriet Herbig-Matten reprennent les rôles du couple de cette série allemande.",
        },
      ],
    },
    {
      titre: "Et aussi cette semaine",
      blocs: [
        {
          ul: [
            "[Alice](/serie/alice-300398) (HBO Max, vendredi 11 décembre) : les trois derniers épisodes de la série sur Alice Guy, avec Bérénice Bejo.",
            "[Percy Jackson et les Olympiens](/serie/percy-jackson-et-les-olympiens-103540), saison 3 (Disney+, vendredi 11 décembre) : les épisodes 7 et 8, le final de la saison.",
            "[La Révolte](/serie/la-revolte-338215) (Netflix, mercredi 9 décembre) : six épisodes dans une prison polonaise en 1989, où la démocratie s'installe mais où les vieilles méthodes persistent.",
            "[L'Être aimé](/film/l-etre-aime-1074074) (Canal+, mardi 8 décembre) : Rodrigo Sorogoyen filme Javier Bardem en cinéaste célèbre qui offre un rôle à sa fille, présenté à Cannes en 2026 (2 h 15).",
            "[Loups garous](/serie/loups-garous-270963), saison 3 (Canal+, vendredi 11 décembre) : épisode 3.",
          ],
        },
        {
          p: "Tout ce qui sort chaque jour est sur les pages [Netflix](/netflix), [Prime Video](/prime-video), [Canal+](/canal-plus), [Disney+](/disney-plus) et [HBO Max](/hbo-max), et ce qui arrive dans les quatre prochaines semaines dans le [calendrier des sorties](/prochaines-sorties). Les nouveautés de décembre sont dans [notre sélection du mois](/actu/nouveautes-streaming-du-mois).",
        },
      ],
    },
  ],
};
