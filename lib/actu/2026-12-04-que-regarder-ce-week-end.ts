import type { Article } from "../actu";

/**
 * Données TMDB relevées le vendredi 2026-12-04 (séries par réseau d'origine
 * et par plateforme en France, films par sortie numérique française ; dates
 * des épisodes par /tv/{id}/season/{n}). BROUILLON : à relire par l'éditeur
 * avant publication (passer `brouillon` à false).
 *
 * Vérifications du 4/12 :
 * - Orgueil et Préjugés : six épisodes le jeudi 3 (TMDB, gameblog.fr,
 *   serie-news.com, leclaireur.fnac.com). Dolly Alderton au scénario, Euros Lyn
 *   à la réalisation. Pas de plateforme FR sur TMDB ce matin ; note TMDB
 *   5,3/10 sur 10 votes : non citée. Durées TMDB 47 à 55 min.
 * - Alice : trois épisodes le vendredi 4, trois le 11 (TMDB, serie-news.com
 *   du 15/11, sortiraparis.com) ; coproduction HBO Max et France Télévisions,
 *   diffusion France Télévisions en 2027 (sortiraparis.com).
 * - L'Homme à la Hotte : Prime Video le mercredi 2 (TMDB FR type 4, plateforme
 *   FR Prime Video) ; Adam Shankman ; durée TMDB désormais 114 min.
 * - Trinity : sept épisodes le mardi 1er (TMDB, vérifié le 27/11 pour
 *   l'article de décembre). Note TMDB 5,7/10 sur 36 votes : non citée.
 * - Loups garous saison 3 (TMDB 270963) : deux épisodes le vendredi 4 à 21 h,
 *   puis un par semaine, deux premiers gratuits sur l'application Canal+
 *   (vérifié le 27/11 : journaldugeek.com, serie-news.com, ozap.com).
 * - The Devil's Hour saison 3 : cinq épisodes le vendredi 4 (TMDB, annonce
 *   Amazon reprise par sorrisi.com). « Dernière saison » : une seule source
 *   (serienjunkies.de), non reprise.
 * - Percy Jackson : épisodes 5 et 6 le vendredi 4, 7 et 8 le 11 (TMDB).
 * - Jumpers : Disney+ le vendredi 4 (vérifié le 27/11) ; pas encore de
 *   plateforme FR sur TMDB ce matin.
 * - Bad Monkey saison 2 : mercredi 2, un épisode par semaine (vérifié le 27/11).
 * - Obsession (Curry Barker) : vérifié le 4/12. Diffusé sur Canal+ dans la nuit
 *   du 28 au 29 novembre, à la demande pour les abonnés depuis, rediffusé le
 *   jeudi 3 et dans la nuit du 6 au 7 décembre à 2 h 21 (jechange.fr du 1/12).
 *   Pas une sortie de la semaine : gardé en « Et aussi », retiré du short.
 * - The Gilded Age : épisode 6 le dimanche 6 aux États-Unis, HBO Max le lundi 7.
 * - Écartés : Selling Sunset saison 10 (téléréalité), Strike saison 7 (BBC le
 *   6, date HBO Max France inconnue), Tulsa King (épisode 8 seulement).
 */
export const ARTICLE_2026_12_04_WEEKEND: Article = {
  slug: "que-regarder-ce-week-end-4-decembre-2026",
  format: "week-end",
  titre: "Que regarder ce week-end : 4 au 6 décembre 2026",
  description:
    "Orgueil et Préjugés et Trinity sur Netflix, Alice sur HBO Max, Schwarzenegger en Père Noël sur Prime Video : que regarder ce week-end.",
  chapo:
    "Netflix a mis en ligne jeudi 3 décembre Orgueil et Préjugés, avec Emma Corrin et Jack Lowden, après Trinity, le thriller politique de Jed Mercurio, mardi. HBO Max lance ce vendredi 4 Alice, avec Bérénice Bejo en pionnière du cinéma, et Canal+ la troisième saison de Loups garous. Sur Prime Video, Arnold Schwarzenegger joue le Père Noël dans L'Homme à la Hotte.",
  publie: "2026-12-04",
  misAJour: "2026-12-04",
  brouillon: false,
  sections: [
    {
      titre: "Orgueil et Préjugés, sur Netflix",
      oeuvre: { type: "serie", id: 288672 },
      blocs: [
        {
          p: "Les six épisodes sont en ligne depuis le jeudi 3 décembre. Dolly Alderton adapte le roman de Jane Austen : Elizabeth Bennet, deuxième des cinq filles de la famille, doit faire un bon mariage, car la maison des Bennet ne peut revenir qu'à un homme ; elle croise M. Darcy, un homme d'apparence bourrue et souvent incompris. Emma Corrin joue Elizabeth et Jack Lowden Darcy, avec Olivia Colman et Rufus Sewell en parents Bennet, Fiona Shaw en Lady Catherine et Louis Partridge en Wickham. Des épisodes d'environ 50 minutes, réalisés par Euros Lyn.",
        },
      ],
    },
    {
      titre: "Alice, sur HBO Max",
      oeuvre: { type: "serie", id: 300398 },
      blocs: [
        {
          p: "Les trois premiers épisodes de cette série française sortent ce vendredi 4 décembre, les trois derniers le 11. Elle retrace la vie d'Alice Guy, considérée comme la première femme à avoir réalisé un film de fiction, de Paris à New York : artiste, épouse, mère et entrepreneuse, en quête de reconnaissance pendant que s'invente le langage du cinéma. Bérénice Bejo joue Alice, Thibaut Évrard Léon Gaumont, Yannick Choirat Charles Pathé, Oscar Lesage son mari Herbert Blaché et Irène Jacob sa mère. Coproduite avec France Télévisions, la série y sera diffusée en 2027.",
        },
      ],
    },
    {
      titre: "L'Homme à la Hotte, sur Prime Video",
      oeuvre: { type: "film", id: 1137888 },
      blocs: [
        {
          p: "Disponible depuis le mercredi 2 décembre, la comédie de Noël d'Adam Shankman part d'un vol : une elfe rancunière dérobe la hotte du Père Noël à l'approche de sa plus grosse nuit de l'année. Le Père Noël recrute alors un voleur de sa liste des vilains, qui monte une équipe de marginaux, aidée des elfes et du renne, pour un braquage. Arnold Schwarzenegger joue le Père Noël, Alan Ritchson le voleur, avec Awkwafina et Liza Koshy. Le film dure 1 h 54.",
        },
      ],
    },
    {
      titre: "Trinity, sur Netflix",
      oeuvre: { type: "serie", id: 294607 },
      blocs: [
        {
          p: "Les sept épisodes sont en ligne depuis le mardi 1er décembre. Le créateur de Bodyguard et Line of Duty, Jed Mercurio, suit une officière de la Marine américaine qui entame une relation avec le secrétaire à la Défense, avant de découvrir qu'il pourrait être au cœur d'une conspiration. Gugu Mbatha-Raw et Richard Madden, qui retrouve Mercurio après Bodyguard, mènent la distribution, avec Marcia Gay Harden. Des épisodes courts, de 32 à 51 minutes : la saison se regarde en un week-end.",
        },
      ],
    },
    {
      titre: "Loups garous, saison 3, sur Canal+",
      oeuvre: { type: "serie", id: 270963 },
      blocs: [
        {
          p: "Le jeu revient ce vendredi 4 décembre à 21 h avec deux épisodes, puis un par semaine ; ces deux premiers épisodes sont gratuits sur l'application Canal+, même sans abonnement. Canal+ transforme Les Loups-Garous de Thiercelieux, le jeu de société, en expérience grandeur nature : quinze joueurs spécialistes de la stratégie et de la dissimulation s'affrontent en temps réel. Fary et Panayotis Pascot sont à l'origine du programme.",
        },
      ],
    },
    {
      titre: "Et aussi cette semaine",
      blocs: [
        {
          ul: [
            "[The Devil's Hour](/serie/the-devil-s-hour-157061), saison 3 (Prime Video, vendredi 4 décembre) : les cinq épisodes d'un coup, avec Jessica Raine et Peter Capaldi.",
            "[Percy Jackson et les Olympiens](/serie/percy-jackson-et-les-olympiens-103540), saison 3 (Disney+, vendredi 4 décembre) : épisodes 5 et 6, le final le 11.",
            "[Jumpers](/film/jumpers-1327819) (Disney+, vendredi 4 décembre) : le film Pixar sorti au cinéma en mars ; Mabel transfère sa conscience dans un robot-castor pour parler aux animaux (1 h 44).",
            "[Le Journal d'un dégonflé Noël : Sauve qui peut !](/film/le-journal-d-un-degonfle-noel-sauve-qui-peut-1519780) (Disney+, vendredi 4 décembre) : la famille Heffley fuit le stress des fêtes dans un hôtel « tout compris » sur une île.",
            "[Bad Monkey](/serie/carl-hiaasen-s-bad-monkey-130853), saison 2 (Apple TV, mercredi 2 décembre) : Vince Vaughn revient, un épisode chaque mercredi jusqu'au 3 février.",
            "[Obsession](/film/obsession-1339713) (Canal+, à la demande depuis le 29 novembre, rediffusion dans la nuit du 6 au 7 décembre à 2 h 21) : le film d'horreur de Curry Barker, où un jeune homme trouve un objet qui exauce les vœux ; la fille qu'il aime tombe amoureuse de lui, jusqu'à l'obsession (1 h 48).",
            "[The Gilded Age](/serie/the-gilded-age-81723), saison 4 (HBO Max) : épisode 6 le lundi 7 décembre.",
          ],
        },
        {
          p: "Tout ce qui sort chaque jour est sur les pages [Netflix](/netflix), [Prime Video](/prime-video), [Canal+](/canal-plus), [Disney+](/disney-plus) et [Apple TV+](/apple-tv-plus), et ce qui arrive dans les quatre prochaines semaines dans le [calendrier des sorties](/prochaines-sorties). Les nouveautés de décembre sont dans [notre sélection du mois](/actu/nouveautes-streaming-du-mois).",
        },
      ],
    },
  ],
};
