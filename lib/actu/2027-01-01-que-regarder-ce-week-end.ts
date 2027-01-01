import type { Article } from "../actu";

/**
 * Données TMDB relevées le jeudi 2026-12-31 (fenêtre du lundi 28 décembre au
 * dimanche 3 janvier ; séries par réseau d'origine et par plateforme en
 * France, films par sortie numérique française ; dates des épisodes par
 * /tv/{id}/season/{n}). Sorties en salle : getSortiesCinema() du site
 * (semaine du mercredi 30 décembre au mardi 5 janvier). Relu par l'éditeur
 * et publié le vendredi 1er janvier 2027.
 *
 * Semaine creuse (Nouvel An) : une seule vraie nouveauté, Le Jumeau.
 *
 * Vérifications du 31/12 :
 * - Le Jumeau (The Twin) : les six épisodes sur Netflix le vendredi 1er
 *   janvier, dans le monde entier (Tudum, netflix-news.com, whats-on-netflix,
 *   TMDB). Jamie Dornan joue les jumeaux Adam et Lee, Mackenzie Davis joue
 *   Nicola ; remake de la série norvégienne Twin de Kristoffer Metcalfe ;
 *   tourné dans les Highlands écossais et sur l'île de Mull. Titre TMDB FR
 *   encore « The Twin » (d'où l'adresse de la fiche).
 * - Compostelle : Canal+ le mardi 29 décembre à 21 h 05 (TMDB type 4 Canal+,
 *   stephanelarue.com). En salle le 1er avril 2026, Yann Samuell, Alexandra
 *   Lamy et Julien Le Berre, 1 h 53 (TMDB). Inspiré d'une histoire vraie
 *   (TMDB) ; l'adolescent est un personnage inventé (stephanelarue.com) :
 *   le paragraphe dit seulement « inspiré d'une histoire vraie ».
 * - Harry Potter : épisode 3 le lundi 4 janvier en France (TMDB le date du
 *   dimanche 3, date américaine), puis chaque lundi jusqu'au 8 février
 *   (vérifié le 25/12, article du 25/12).
 * - Soul : Netflix le vendredi 1er janvier (TMDB type 4 Netflix, listes
 *   justgeek.fr, tv-direct.fr), toujours sur Disney+. Pete Docter, 1 h 40,
 *   Oscar du meilleur film d'animation 2021.
 * - Avis de tempête (Christian Clavier, Elsa Zylberstein, d'après la BD « Le
 *   Ministre et la Joconde », Casterman 2022) et L'Homme qui s'envola (Yvan
 *   Attal, Charlotte Gainsbourg, d'après le roman d'Antoine Bello, Gallimard
 *   2017) : en salle le mercredi 30 décembre (getSortiesCinema, vérifié le
 *   29/12 pour le short ciné). Titres à revoir : Une heure de tranquillité
 *   (Patrice Leconte, Disney+, TMDB 298614) et Le Brio (Yvan Attal, HBO Max,
 *   TMDB 452187). Revérifié le 1/01 : Le père Noël est une ordure n'est plus
 *   sur Canal+ (TMDB : seulement INA madelen via Amazon), d'où le changement.
 * - Revérifié le 1/01 au matin : Le Jumeau et Soul pas encore listés sur
 *   Netflix par TMDB (retard habituel le jour de sortie) ; la fiche du Jumeau
 *   peut s'afficher sans plateforme quelques jours.
 * - Et aussi (TMDB) : Only Murders saison 6 épisode 6 le mardi 29 ; Stick
 *   saison 2 épisode 10 (dernier) le mardi 29 ; Beast Games saison 3
 *   épisodes 6 et 7 le mercredi 30 ; Bad Monkey saison 2 épisode 5 le
 *   mardi 29.
 * - Écartés : Black Snow saison 3 et Unforgotten saison 7 (date française et
 *   Canal+ non confirmés), Sorcières de Mayfair saison 3 (plateforme française
 *   incertaine), Dexter Résurrection et Yellowjackets (Canal+ ou Paramount+),
 *   « Beaux-parents » des listes Netflix (titre TMDB ambigu).
 */
export const ARTICLE_2027_01_01_WEEKEND: Article = {
  slug: "que-regarder-ce-week-end-1er-janvier-2027",
  format: "week-end",
  titre: "Que regarder ce week-end : 1er au 3 janvier 2027",
  description:
    "Le Jumeau avec Jamie Dornan et Soul sur Netflix, Compostelle sur Canal+, Harry Potter à rattraper sur HBO Max : que regarder ce premier week-end de 2027.",
  chapo:
    "Netflix ouvre l'année avec Le Jumeau, une mini-série en six épisodes où Jamie Dornan joue deux frères. Canal+ propose Compostelle, avec Alexandra Lamy, et il reste le week-end pour rattraper les deux premiers épisodes de la série Harry Potter avant le troisième, lundi.",
  publie: "2027-01-01",
  misAJour: "2027-01-01",
  brouillon: false,
  sections: [
    {
      titre: "Le Jumeau, sur Netflix",
      oeuvre: { type: "serie", id: 249037 },
      blocs: [
        {
          p: "Les six épisodes sont en ligne ce vendredi 1er janvier. Nicola, jouée par Mackenzie Davis, étouffe dans son mariage avec Adam, quand Lee, le jumeau de son mari, revient dans sa vie et ravive leur ancienne histoire d'amour. Jamie Dornan joue les deux frères. La mini-série reprend une série norvégienne, Twin, de Kristoffer Metcalfe, et a été tournée dans les Highlands écossais et sur l'île de Mull. Six épisodes : de quoi la finir dans le week-end.",
        },
      ],
    },
    {
      titre: "Compostelle, sur Canal+",
      oeuvre: { type: "film", id: 1404604 },
      blocs: [
        {
          p: "Sorti en salles le 1er avril, le film de Yann Samuell est sur Canal+ depuis le mardi 29 décembre. Fred, jouée par Alexandra Lamy, et Adam, un adolescent en rupture joué par Julien Le Berre, ne se connaissent pas quand une association les envoie ensemble sur le chemin de Saint-Jacques-de-Compostelle. Elle cherche à apaiser son passé, lui à canaliser sa colère ; au fil des kilomètres, un lien se tisse. Inspiré d'une histoire vraie, le film dure 1 h 53.",
        },
      ],
    },
    {
      titre: "Harry Potter, à rattraper sur HBO Max",
      oeuvre: { type: "serie", id: 224377 },
      blocs: [
        {
          p: "Les deux premiers épisodes de la série HBO sont en ligne depuis Noël, le troisième arrive le lundi 4 janvier, puis un par semaine, chaque lundi, jusqu'au 8 février. La première saison adapte le premier roman de J. K. Rowling, l'arrivée de Harry à Poudlard, avec Dominic McLaughlin, Arabella Stanton et Alastair Stout dans les rôles de Harry, Hermione et Ron, et John Lithgow en Dumbledore. Pour revoir les films, ou savoir dans quel ordre, voir notre guide [Harry Potter dans l'ordre](/guides/harry-potter-ordre).",
        },
      ],
    },
    {
      titre: "Soul, sur Netflix",
      oeuvre: { type: "film", id: 508442 },
      blocs: [
        {
          p: "Pour un jour de l'An en famille, le film de Pixar arrive sur Netflix ce vendredi 1er janvier, en plus de Disney+. Professeur de musique passionné de jazz, Joe Gardner décroche enfin un concert dans un grand club de New York, puis une chute le projette dans le « Grand Avant », où les âmes prennent leur personnalité avant de naître. Il y fait équipe avec 22, une âme qui ne voit pas l'intérêt de vivre. Réalisé par Pete Docter, Oscar du meilleur film d'animation, il dure 1 h 40.",
        },
      ],
    },
    {
      titre: "Au cinéma cette semaine",
      blocs: [
        {
          ul: [
            "[Avis de tempête](/film/avis-de-tempete-1552265) (en salle depuis le mercredi 30 décembre) : Christian Clavier et Elsa Zylberstein, d'après la bande dessinée « Le Ministre et la Joconde ». À revoir avant, Christian Clavier dans [Une heure de tranquillité](/film/une-heure-de-tranquillite-298614), la comédie de Patrice Leconte, sur Disney+.",
            "[L'Homme qui s'envola](/film/l-homme-qui-s-envola-1588900) (en salle depuis le mercredi 30 décembre) : Yvan Attal et Charlotte Gainsbourg, d'après le roman d'Antoine Bello. À revoir avant, [Le Brio](/film/le-brio-452187), réalisé par Yvan Attal, sur HBO Max.",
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
            "[Stick](/serie/stick-248830), saison 2 (Apple TV, mardi 29 décembre) : le dixième et dernier épisode de la saison, avec Owen Wilson en ancien golfeur devenu entraîneur.",
            "[Only Murders in the Building](/serie/only-murders-in-the-building-107113), saison 6 (Disney+, mardi 29 décembre) : épisode 6.",
            "[Beast Games](/serie/beast-games-249522), saison 3 (Prime Video, mercredi 30 décembre) : les épisodes 6 et 7 du jeu de MrBeast.",
            "[Bad Monkey](/serie/carl-hiaasen-s-bad-monkey-130853), saison 2 (Apple TV, mardi 29 décembre) : épisode 5, avec Vince Vaughn.",
          ],
        },
        {
          p: "Pour tout le mois, notre sélection des [nouveautés streaming de janvier](/actu/nouveautes-streaming-du-mois). Tout ce qui sort chaque jour est sur les pages [Netflix](/netflix), [Prime Video](/prime-video), [Canal+](/canal-plus), [Disney+](/disney-plus) et [HBO Max](/hbo-max), et ce qui arrive dans les quatre prochaines semaines dans le [calendrier des sorties](/prochaines-sorties).",
        },
      ],
    },
  ],
};
