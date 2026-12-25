import type { Article } from "../actu";

/**
 * Données TMDB relevées le vendredi 2026-12-25 (fenêtre du lundi 21 au
 * dimanche 27 ; séries par réseau d'origine et par plateforme en France, films
 * par sortie numérique française ; dates des épisodes par /tv/{id}/season/{n}).
 * Sorties en salle : getSortiesCinema() du site (semaine du mercredi 23 au
 * mardi 29). BROUILLON : à relire par l'éditeur avant publication (passer
 * `brouillon` à false).
 *
 * Vérifications du 25/12 :
 * - Harry Potter (série HBO) : épisodes 1 et 2 sur HBO Max le vendredi 25 à
 *   9 h, puis un épisode chaque lundi du 4 janvier au 8 février 2027, huit en
 *   tout (selectra.info, dexerto.fr, stephanelarue.com). TMDB : épisodes de
 *   62 et 66 min, Francesca Gardiner créatrice, distribution. Pas encore de
 *   plateforme FR sur TMDB ce matin : la fiche peut s'afficher sans plateforme
 *   pendant quelques jours.
 * - Les Nouvelles Mésaventures de Cliff Booth : Netflix le mercredi 23 après
 *   deux semaines en Imax à partir du 25 novembre (Tudum, Allociné). Réalisé
 *   par David Fincher, scénario de Quentin Tarantino, en 1977, huit ans après
 *   Once Upon a Time… in Hollywood (complex.com, Tudum). 2 h 23 (TMDB).
 * - Emily in Paris saison 6 : dernière saison, dix épisodes le jeudi 24
 *   (Tudum, TMDB, euronews.com).
 * - Disclosure Day : Canal+ le mardi 22 à 21 h 05 (stephanelarue.com, TMDB
 *   type 4 Canal+). En salle le 10 juin 2026 (Pathé). 2 h 25 (TMDB). Le
 *   résumé TMDB est très vague : le paragraphe reste prudent sur l'histoire.
 * - Des Minions et des Monstres : Canal+ le jeudi 24 à 21 h 04 (presse-citron,
 *   TMDB type 4). En salle le 24 juin 2026, Pierre Coffin et Patrick Delage
 *   (sortiraparis.com, Pathé). 1 h 30 (TMDB).
 * - Jumanji : Bienvenue dans notre monde : en salle en France le mercredi 23
 *   (Pathé, offi.fr ; deux sites donnent le 9 décembre, minoritaires). Titres
 *   liés et plateformes : sortie de getSortiesCinema() ce matin (Disney+ 337,
 *   HBO Max 1899, Canal+ 381). Dune : Troisième partie et Avengers : Doomsday :
 *   en salle depuis le mercredi 16 (guides mis à jour le 20/12).
 * - Saltimbanques : épisodes 16 à 22 le vendredi 25 (TMDB, vérifié le 18/12).
 *   Maxton Hall saison 3 : épisodes 5 et 6 le mercredi 23 (TMDB). Only
 *   Murders saison 6 : épisode 5 le mardi 22 (TMDB). L'Ultime Héritier :
 *   Canal+ le mercredi 23 (TMDB type 4), Glen Powell, John Patton Ford.
 * - Écartés : Dexter Résurrection et Yellowjackets (plateforme française
 *   incertaine entre Canal+ et Paramount+), The Shadow's Edge et The Criminals
 *   (Canal+, aucune autre source).
 */
export const ARTICLE_2026_12_25_WEEKEND: Article = {
  slug: "que-regarder-ce-week-end-25-decembre-2026",
  format: "week-end",
  titre: "Que regarder ce week-end : 25 au 27 décembre 2026",
  description:
    "La série Harry Potter sur HBO Max, Cliff Booth et la fin d'Emily in Paris sur Netflix, Disclosure Day et les Minions sur Canal+ : que regarder ce week-end.",
  chapo:
    "Le jour de Noël, HBO Max met en ligne les deux premiers épisodes de la série Harry Potter. Netflix a sorti cette semaine Les Nouvelles Mésaventures de Cliff Booth, de David Fincher avec Brad Pitt, et la dernière saison d'Emily in Paris. Canal+ propose Disclosure Day de Steven Spielberg et Des Minions et des Monstres.",
  publie: "2026-12-25",
  misAJour: "2026-12-25",
  brouillon: false,
  sections: [
    {
      titre: "Harry Potter, la série, sur HBO Max",
      oeuvre: { type: "serie", id: 224377 },
      blocs: [
        {
          p: "Les deux premiers épisodes sont en ligne ce vendredi 25 décembre à 9 heures. HBO adapte de nouveau les romans de J. K. Rowling, un roman par saison : la première, huit épisodes, raconte l'arrivée de Harry à Poudlard. Dominic McLaughlin, Arabella Stanton et Alastair Stout jouent Harry, Hermione et Ron, avec John Lithgow en Dumbledore, Janet McTeer en McGonagall, Paapa Essiedu en Rogue et Nick Frost en Hagrid. Les six épisodes suivants sortent un par un, chaque lundi du 4 janvier au 8 février. Pour revoir les films avant, ou dans quel ordre, voir notre guide [Harry Potter dans l'ordre](/guides/harry-potter-ordre).",
        },
      ],
    },
    {
      titre: "Les Nouvelles Mésaventures de Cliff Booth, sur Netflix",
      oeuvre: { type: "film", id: 1457866 },
      blocs: [
        {
          p: "Disponible depuis le mercredi 23 décembre, après deux semaines en salles Imax, le dernier film de David Fincher sur un scénario de Quentin Tarantino. Brad Pitt reprend le rôle de Cliff Booth en 1977, huit ans après Once Upon a Time… in Hollywood : l'ancienne doublure est devenue l'homme que les studios appellent pour faire disparaître scandales, chantages et stars encombrantes. Avec Elizabeth Debicki, Carla Gugino, Yahya Abdul-Mateen II et Scott Caan. Le film dure 2 h 23.",
        },
      ],
    },
    {
      titre: "Emily in Paris, saison 6, sur Netflix",
      oeuvre: { type: "serie", id: 82596 },
      blocs: [
        {
          p: "La série de Darren Star s'achève : les dix épisodes de la sixième et dernière saison sont en ligne depuis le jeudi 24 décembre. Lily Collins retrouve Philippine Leroy-Beaulieu en Sylvie et Ashley Park en Mindy pour la fin des aventures d'Emily. Des épisodes d'une demi-heure environ, de quoi la finir dans le week-end.",
        },
      ],
    },
    {
      titre: "Disclosure Day, sur Canal+",
      oeuvre: { type: "film", id: 1275779 },
      blocs: [
        {
          p: "Sorti en salles le 10 juin, le film de science-fiction de Steven Spielberg est sur Canal+ depuis le mardi 22 décembre. Le réalisateur de Rencontres du troisième type revient aux extraterrestres avec une question : et si quelqu'un vous prouvait que nous ne sommes pas seuls ? Emily Blunt, Josh O'Connor, Colin Firth et Colman Domingo tiennent les rôles principaux. Le film dure 2 h 25.",
        },
      ],
    },
    {
      titre: "Des Minions et des Monstres, sur Canal+",
      oeuvre: { type: "film", id: 1315772 },
      blocs: [
        {
          p: "Pour regarder en famille pendant les fêtes, le film d'animation d'Illumination, sorti en salles le 24 juin, est sur Canal+ depuis le jeudi 24 décembre. Partis à la conquête d'Hollywood, les Minions deviennent des stars de cinéma, puis perdent tout en libérant une bande de monstres, avant de s'unir pour sauver la planète. Réalisé par Pierre Coffin, qui leur prête toujours sa voix, et Patrick Delage. Le film dure 1 h 30.",
        },
      ],
    },
    {
      titre: "Au cinéma cette semaine",
      blocs: [
        {
          ul: [
            "[Jumanji : Bienvenue dans notre monde](/film/jumanji-bienvenue-dans-notre-monde-1260649) (en salle depuis le mercredi 23 décembre) : à revoir avant, [Jumanji : Bienvenue dans la jungle](/film/jumanji-bienvenue-dans-la-jungle-353486) sur Disney+, Canal+ et HBO Max, et [Jumanji : Next Level](/film/jumanji-next-level-512200) sur Disney+ et HBO Max.",
            "[Dune : Troisième partie](/film/dune-troisieme-partie-1170608) (en salle depuis le mercredi 16 décembre) : les films et la série à revoir avant sont dans notre guide [Dune dans l'ordre](/guides/dune-ordre).",
            "[Avengers : Doomsday](/film/avengers-doomsday-1003596) (en salle depuis le mercredi 16 décembre) : ce qu'il faut avoir vu est dans notre guide [Marvel dans l'ordre](/guides/marvel-ordre).",
          ],
        },
        {
          p: "Toutes les sorties en salle de la semaine, et ce qu'on peut revoir avant en streaming : [sorties cinéma de la semaine](/sorties-cinema).",
        },
      ],
    },
    {
      titre: "Et aussi cette semaine",
      blocs: [
        {
          ul: [
            "[Saltimbanques](/serie/saltimbanques-256726) (Netflix, vendredi 25 décembre) : les épisodes 16 à 22, les derniers de la série coréenne avec Song Hye-kyo et Gong Yoo.",
            "[Maxton Hall](/serie/maxton-hall-le-monde-qui-nous-separe-250670), saison 3 (Prime Video, mercredi 23 décembre) : les épisodes 5 et 6, qui terminent la saison.",
            "[L'Ultime Héritier](/film/l-ultime-heritier-467905) (Canal+, mercredi 23 décembre) : Glen Powell prêt à éliminer un par un les sept héritiers qui le séparent de la fortune familiale, dans une comédie noire de John Patton Ford.",
            "[Only Murders in the Building](/serie/only-murders-in-the-building-107113), saison 6 (Disney+, mardi 22 décembre) : épisode 5.",
          ],
        },
        {
          p: "Pour les soirées de fêtes, notre guide des [films de Noël en streaming](/guides/films-noel-streaming). Tout ce qui sort chaque jour est sur les pages [Netflix](/netflix), [Prime Video](/prime-video), [Canal+](/canal-plus), [Disney+](/disney-plus) et [HBO Max](/hbo-max), et ce qui arrive dans les quatre prochaines semaines dans le [calendrier des sorties](/prochaines-sorties).",
        },
      ],
    },
  ],
};
