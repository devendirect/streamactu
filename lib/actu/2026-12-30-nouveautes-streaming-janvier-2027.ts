import type { Article } from "../actu";

/**
 * BROUILLON du 2026-12-30 (article « mois » de janvier 2027), relevé TMDB du
 * jour (séries par réseau d'origine et par plateforme en France, films par
 * sortie numérique FR, dates d'épisodes par /tv/{id}/season/{n}) croisé avec
 * les listes de janvier publiées fin décembre. À publier après relecture
 * (brouillon: false), si possible avant le vendredi 1er janvier.
 *
 * Sources lues le 30/12 :
 * - Netflix : tv-direct.fr, gameblog.fr, netflix-news.com, selectra.info,
 *   sortiraparis.com (Chien 51 le 21/01). Le Problème à 3 corps saison 2 : 14/01
 *   dans les listes et dans les épisodes TMDB (la saison TMDB dit 13/01, date
 *   américaine) : 14 retenu. La Part du mal : 6 épisodes le 6/01, réalisée par
 *   Xavier Gens, adaptation libre de « Hiver » (Midvinterblod) de Mons
 *   Kallentoft (netflix-news.com, whats-on-netflix.com).
 * - Prime Video : gameblog.fr, sortiraparis.com, tv.fr. Criminal : 4 épisodes
 *   le 13/01, 4 le 27/01 (TMDB et tv.fr). Fallout Shelter : L'Expérience,
 *   4 épisodes le 13, 3 le 20, 3 le 27 (tv.fr, TMDB).
 * - Disney+ : dlgaming.fr, infinity-area.com, palais-des-goodies.fr. Ahsoka
 *   saison 2 : 2 épisodes le 20/01 (TMDB : 8 épisodes).
 * - Apple TV+ : The Wanted Man le 6/01, 2 épisodes puis un par semaine jusqu'au
 *   17/02 (iphonesoft.fr, communiqué Apple de septembre). Neuromancien : 22/01
 *   selon sortiraparis.com, 21/01 selon TMDB (date américaine probable).
 * - HBO Max : The Pitt saison 3 le vendredi 8/01 en France, 15 épisodes, un par
 *   semaine jusqu'au 16/04 (actuanews.fr d'après la bande-annonce HBO Max
 *   France, sortiraparis.com). TMDB donne aussi Canal+ en France : non repris.
 *
 * Vérifications de l'éditeur du 30/12 (sources officielles) :
 * - Hit Point le 11/01 : calendrier officiel Canal+.
 * - Le Jumeau le 1er/01, 6 épisodes : Netflix (about.netflix.com). La fiche
 *   du site dit encore « The Twin » (titre TMDB).
 * - La Femme la plus riche du monde le 29/01 et Des grandes personnes le
 *   14/01 : calendrier Netflix publié par Canal+. Des grandes personnes =
 *   Grown Ups sur TMDB (8 épisodes le 14/01).
 * - She's Fine le 27/01 : fiche Apple TV (TMDB dit 26/01, date américaine).
 * - Écartés : documentaire Manu Payet (megazap.fr seul), Bienvenue chez les
 *   Ch'tis (TF1 le 10/01, Netflix non confirmé), Le Palais des secrets
 *   (22/01 probable, non confirmé), High Potential saison 3 et The Rookie
 *   saison 9 (pas de date française), Unforgotten saison 7 et Black Snow
 *   saison 3 (dates d'origine seulement).
 */
export const ARTICLE_2026_12_30_JANVIER: Article = {
  slug: "nouveautes-streaming-janvier-2027",
  format: "mois",
  titre: "Nouveautés Netflix, Prime Video, Disney+ : janvier 2027",
  description:
    "The Pitt, Ahsoka, Le Problème à 3 corps, The Take, La Part du mal : les nouveautés de janvier 2027 sur Netflix, Prime Video, Disney+ et les autres.",
  chapo:
    "En janvier 2027, Netflix lance La Part du mal le 6, la saison 2 du Problème à 3 corps le 14 et le film The Take, avec Denzel Washington et Robert Pattinson, le 15. HBO Max reprend The Pitt le 8, Prime Video lance Criminal le 13, Disney+ la saison 2 d'Ahsoka le 20, et Apple TV+ ouvre l'année avec Hugh Laurie dans The Wanted Man.",
  publie: "2026-12-30",
  misAJour: "2026-12-30",
  brouillon: false,
  sections: [
    // ── Netflix ──
    {
      rubrique: "Netflix",
      titre: "Le Problème à 3 corps, saison 2",
      oeuvre: { type: "serie", id: 108545 },
      blocs: [
        {
          p: "Les huit épisodes de la deuxième saison arrivent d'un coup le jeudi 14 janvier, près de trois ans après la première. David Benioff et D.B. Weiss, les créateurs de Game of Thrones, adaptent avec Alexander Woo la trilogie de science-fiction de Liu Cixin : une décision prise dans la Chine des années 1960 menace aujourd'hui l'humanité entière. Jess Hong, Rosalind Chao, Liam Cunningham et Eiza González reprennent leurs rôles.",
        },
      ],
    },
    {
      rubrique: "Netflix",
      titre: "The Take",
      oeuvre: { type: "film", id: 701244 },
      blocs: [
        {
          p: "Le film de braquage du mois arrive le vendredi 15 janvier. Fernando Meirelles, le réalisateur de La Cité de Dieu, réunit Denzel Washington, Robert Pattinson et Daisy Edgar-Jones : un agent de sécurité, une employée de banque et un as du cambriolage pris dans un jeu de dupes et de trahisons (1 h 45).",
        },
      ],
    },
    {
      rubrique: "Netflix",
      titre: "La Part du mal",
      oeuvre: { type: "serie", id: 299258 },
      blocs: [
        {
          p: "Nouvelle série policière française en six épisodes, tous disponibles le mercredi 6 janvier. Cécile de France joue la commandante Malin Fors, qui enquête sur un meurtre en plein hiver dans l'est de la France, une affaire qui la renvoie à son propre passé. Xavier Gens (Sous la Seine) réalise cette adaptation libre d'un roman du Suédois Mons Kallentoft, avec Grégory Gadebois, Damien Bonnard, Simon Abkarian et Lubna Azabal.",
        },
      ],
    },
    {
      rubrique: "Netflix",
      titre: "Et aussi sur Netflix",
      blocs: [
        {
          ul: [
            "[Le Jumeau](/serie/the-twin-249037) (vendredi 1er janvier) : mini-série en six épisodes avec Jamie Dornan et Mackenzie Davis ; une femme étouffée par son mariage voit revenir le jumeau de son mari, son ancien amour.",
            "[Blue Eye Samurai](/serie/blue-eye-samurai-225180), saison 2 (mardi 19 janvier) : la série d'animation sur une guerrière en quête de vengeance dans le Japon d'Edo revient avec six épisodes.",
            "[Ginny & Georgia](/serie/ginny-georgia-117581), saison 4 (jeudi 21 janvier) : dix épisodes.",
            "[Chien 51](/film/chien-51-1266798) (jeudi 21 janvier) : le thriller d'anticipation de Cédric Jimenez, d'après le roman de Laurent Gaudé, avec Gilles Lellouche et Adèle Exarchopoulos, dans un Paris divisé en trois zones et surveillé par une intelligence artificielle (1 h 46).",
            "[Des grandes personnes](/serie/grown-ups-342613) (jeudi 14 janvier) : mini-série irlandaise en huit épisodes, d'après le roman de Marian Keyes, sur une famille dont les secrets éclatent pendant un dîner d'anniversaire, avec Sarah Greene, Aisling Bea et Robert Sheehan.",
            "[Pax Massilia](/serie/pax-massilia-216985), saison 3 (mercredi 27 janvier) : la série policière marseillaise d'Olivier Marchal revient avec six épisodes.",
            "[La Femme la plus riche du monde](/film/la-femme-la-plus-riche-du-monde-1309725) (vendredi 29 janvier) : le film de Thierry Klifa, librement inspiré de l'affaire Bettencourt, avec Isabelle Huppert, Laurent Lafitte et Marina Foïs (2 h 03).",
          ],
        },
        {
          p: "La liste complète, complétée au fil du mois : [nouveautés Netflix de janvier 2027](/netflix/janvier-2027).",
        },
      ],
    },

    // ── Prime Video ──
    {
      rubrique: "Prime Video",
      titre: "Criminal",
      oeuvre: { type: "serie", id: 243214 },
      blocs: [
        {
          p: "Nouvelle série en huit épisodes : quatre le mercredi 13 janvier, les quatre derniers le 27. Elle adapte les romans graphiques d'Ed Brubaker et Sean Phillips, qui croisent plusieurs générations de familles liées par d'anciens crimes. Charlie Hunnam, Emilia Clarke, Adria Arjona, Luke Evans et Richard Jenkins mènent la distribution.",
        },
      ],
    },
    {
      rubrique: "Prime Video",
      titre: "Et aussi sur Prime Video",
      blocs: [
        {
          ul: [
            "[Bloodaxe](/serie/bloodaxe-285887) (mercredi 20 janvier) : nouvelle saga viking de Michael Hirst, le créateur de Vikings, écrite avec son fils Horatio, sur Erik Hache-Sanglante et Gunnhild dans leur lutte pour le trône de Norvège.",
            "[Tempête](/film/tempete-1761856) (vendredi 15 janvier) : film catastrophe français d'Édouard Salier ; le 25 décembre 1999, une adolescente aveugle se retrouve piégée par la tempête du siècle (1 h 34).",
            "[Fallout Shelter : L'Expérience](/serie/fallout-shelter-l-experience-311379) (mercredi 13 janvier) : jeu de télé-réalité inspiré de Fallout, dans des abris antiatomiques ; quatre épisodes le 13, trois le 20 et trois le 27.",
            "[À Contre-Sens 3 : Londres](/film/a-contre-sens-3-londres-1477319) (vendredi 22 janvier) : dernier volet de la trilogie romantique britannique.",
            "[Vous êtes faits l'un pour l'autre](/film/vous-etes-faits-l-un-pour-l-autre-1506509) (mercredi 6 janvier) : comédie romantique avec Penn Badgley et Meghann Fahy, en couple qui tente chacun en secret de faire annuler le mariage (1 h 41).",
          ],
        },
        {
          p: "La liste complète, complétée au fil du mois : [nouveautés Prime Video de janvier 2027](/prime-video/janvier-2027).",
        },
      ],
    },

    // ── Disney+ ──
    {
      rubrique: "Disney+",
      titre: "Ahsoka, saison 2",
      oeuvre: { type: "serie", id: 114461 },
      blocs: [
        {
          p: "La série Star Wars de Dave Filoni revient le mercredi 20 janvier avec deux épisodes, puis un par semaine. Rosario Dawson reprend le rôle de l'ancienne Jedi Ahsoka Tano, avec Natasha Liu Bordizzo, Mary Elizabeth Winstead et Lars Mikkelsen en grand amiral Thrawn.",
        },
      ],
    },
    {
      rubrique: "Disney+",
      titre: "Et aussi sur Disney+",
      blocs: [
        {
          ul: [
            "[Votre fidèle serviteur Spider-Man](/serie/votre-fidele-serviteur-spider-man-138503), saison 2 (mercredi 13 janvier) : la série d'animation Marvel sur les débuts de Peter Parker.",
            "[Wedding Nightmare : Deuxième partie](/film/wedding-nightmare-deuxieme-partie-1266127) (vendredi 8 janvier) : la suite de la comédie horrifique, sortie au cinéma en mars.",
          ],
        },
        {
          p: "La liste complète, complétée au fil du mois : [nouveautés Disney+ de janvier 2027](/disney-plus/janvier-2027).",
        },
      ],
    },

    // ── Apple TV+ ──
    {
      rubrique: "Apple TV+",
      titre: "The Wanted Man",
      oeuvre: { type: "serie", id: 290825 },
      blocs: [
        {
          p: "Nouvelle série en huit épisodes : deux le mercredi 6 janvier, puis un chaque mercredi jusqu'au 17 février. Hugh Laurie joue Felix Carmichael, parrain du crime britannique trahi par les siens et envoyé en prison, prêt à tout pour reprendre son trône. Thandiwe Newton joue sa femme. La série est écrite par George Kay, cocréateur de Lupin.",
        },
      ],
    },
    {
      rubrique: "Apple TV+",
      titre: "Et aussi sur Apple TV+",
      blocs: [
        {
          ul: [
            "[Neuromancien](/serie/neuromancien-215528) (vendredi 22 janvier) : l'adaptation du roman culte de William Gibson, avec Callum Turner en hacker tombé en disgrâce et Briana Middleton en tueuse, recrutés pour voler une dynastie toute-puissante ; dix épisodes.",
            "[She's Fine](/serie/she-s-fine-320582) (mercredi 27 janvier) : comédie en dix épisodes avec Elizabeth Banks en divorcée qui se lie d'amitié avec un célibataire endurci, avec Ted Danson et Katey Sagal.",
          ],
        },
        {
          p: "La liste complète, complétée au fil du mois : [nouveautés Apple TV+ de janvier 2027](/apple-tv-plus/janvier-2027).",
        },
      ],
    },

    // ── HBO Max ──
    {
      rubrique: "HBO Max",
      titre: "The Pitt, saison 3",
      oeuvre: { type: "serie", id: 250307 },
      blocs: [
        {
          p: "La troisième saison démarre le vendredi 8 janvier en France, avec quinze épisodes, un par semaine jusqu'au 16 avril. Chaque épisode raconte une heure d'une même garde aux urgences d'un hôpital de Pittsburgh. Noah Wyle reprend le rôle du docteur Robby, avec Katherine LaNasa et Patrick Ball. La série tient 8,7/10 sur TMDB, avec plus de 1 000 votes.",
        },
        {
          p: "La liste complète, complétée au fil du mois : [nouveautés HBO Max de janvier 2027](/hbo-max/janvier-2027).",
        },
      ],
    },

    // ── Canal+ ──
    {
      rubrique: "Canal+",
      titre: "Hit Point",
      blocs: [
        {
          p: "Série policière britannique inédite en France à partir du lundi 11 janvier, écrite par Howard Overman et coproduite par Canal+. Nick Blood, Saffron Hocking et Peter Serafinowicz mènent la distribution.",
        },
        {
          p: "La liste complète, complétée au fil du mois : [nouveautés Canal+ de janvier 2027](/canal-plus/janvier-2027).",
        },
      ],
    },
  ],
};
