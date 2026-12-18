import type { Article } from "../actu";

/**
 * Données TMDB relevées le vendredi 2026-12-18 (fenêtre du lundi 14 au
 * dimanche 20 ; séries par réseau d'origine et par plateforme en France, films
 * par sortie numérique française ; dates des épisodes par /tv/{id}/season/{n}).
 * BROUILLON : à relire par l'éditeur avant publication (passer `brouillon` à
 * false).
 *
 * Vérifications du 18/12 :
 * - Ray Gunn : Netflix le vendredi 18 (Tudum, whats-on-netflix.com), après
 *   des séances en salles à partir du 4. Brad Bird, coécrit avec Matthew
 *   Robbins ; voix de Sam Rockwell, Scarlett Johansson, Tom Waits (TMDB,
 *   Wikipédia). 2 h (TMDB). Pas encore de plateforme FR sur TMDB ce matin :
 *   la fiche peut s'afficher sans plateforme pendant quelques jours.
 * - La Cage saison 2 : Netflix le mercredi 16, cinq épisodes d'un coup (TMDB,
 *   mediaterranee.com, sortiraparis.com). Amine Guedja joue Curtis, protégé de
 *   Boss (sortiraparis.com, ayther.fr). Le départ de Melvin Boomer n'est pas
 *   affirmé : sources contradictoires.
 * - Eddington : Prime Video le mercredi 16, inclus dans l'abonnement
 *   (sortiraparis.com du 5/12, TMDB). Une seule source : À VÉRIFIER sur Prime
 *   Video. Mai 2020, Nouveau-Mexique (TMDB), 2 h 28, Cannes 2025 (TMDB).
 * - The Drama : Canal+ le mardi 15 (TMDB, presse-citron.net). Kristoffer
 *   Borgli, en salles le 1er avril 2026 (Allociné), 1 h 45.
 * - Aucun autre choix : Canal+ le dimanche 20 (TMDB, presse-citron.net).
 *   Adapté du Couperet de Donald Westlake, déjà filmé par Costa-Gavras en 2005 ;
 *   en salles le 11 février 2026. 2 h 19 (TMDB).
 * - Saltimbanques (titre français de Tantara) : épisodes 9 à 15 le vendredi 18
 *   (TMDB, serie-news.com, dexerto.fr).
 * - Only Murders saison 6 : épisodes 3 et 4 le mardi 15 ; Maxton Hall
 *   saison 3 : épisodes 3 et 4 le mercredi 16, final le 23 ; Loups garous
 *   saison 3 : épisode 4 le vendredi 18 (TMDB).
 * - Le Sucre de la vie : Netflix le mercredi 16, Tasha Smith, Taraji P.
 *   Henson (TMDB, sortie numérique FR Netflix).
 * - Écartés : Dexter Résurrection et Yellowjackets (plateforme française
 *   incertaine entre Canal+ et Paramount+), Le Blues du maestro saison 4
 *   (un seul épisode daté sur TMDB), Opération Kaboul et Hold Ups (Canal+,
 *   aucune autre source).
 */
export const ARTICLE_2026_12_18_WEEKEND: Article = {
  slug: "que-regarder-ce-week-end-18-decembre-2026",
  format: "week-end",
  titre: "Que regarder ce week-end : 18 au 20 décembre 2026",
  description:
    "Ray Gunn de Brad Bird et La Cage saison 2 sur Netflix, Eddington sur Prime Video, The Drama et Aucun autre choix sur Canal+ : que regarder ce week-end.",
  chapo:
    "Netflix met en ligne ce vendredi 18 décembre Ray Gunn, le film d'animation de Brad Bird, deux jours après la saison 2 de La Cage. Prime Video ajoute Eddington d'Ari Aster, et Canal+ propose The Drama, avec Zendaya et Robert Pattinson, puis dimanche Aucun autre choix de Park Chan-wook.",
  publie: "2026-12-18",
  misAJour: "2026-12-18",
  brouillon: false,
  sections: [
    {
      titre: "Ray Gunn, sur Netflix",
      oeuvre: { type: "film", id: 940009 },
      blocs: [
        {
          p: "Disponible ce vendredi 18 décembre, après quelques séances en salles, le nouveau film de Brad Bird, le réalisateur des Indestructibles et du Géant de fer. Dans un futur où humains et extraterrestres cohabitent, Raymond Gunn, le dernier détective privé humain, est engagé pour enquêter sur la fidélité d'une pop star. Sam Rockwell prête sa voix au détective, Scarlett Johansson à la chanteuse Venus Nova, avec Tom Waits, Bobby Cannavale et Alan Tudyk. Brad Bird l'a écrit avec Matthew Robbins. Le film dure 2 heures.",
        },
      ],
    },
    {
      titre: "La Cage, saison 2, sur Netflix",
      oeuvre: { type: "serie", id: 230003 },
      blocs: [
        {
          p: "Les cinq épisodes de la nouvelle saison sont en ligne depuis le mercredi 16 décembre. La série de Franck Gastambide sur le MMA suit cette fois Curtis, joué par Amine Guedja, un combattant qui monte et devient le protégé de Boss. Franck Gastambide reprend le rôle de Boss, avec Camille de Sablet et Antoine Simony. Une saison courte, à regarder en un week-end.",
        },
      ],
    },
    {
      titre: "Eddington, sur Prime Video",
      oeuvre: { type: "film", id: 648878 },
      blocs: [
        {
          p: "Le western contemporain d'Ari Aster, présenté à Cannes en 2025, est inclus dans l'abonnement Prime Video depuis le mercredi 16 décembre. En mai 2020, dans une petite ville du Nouveau-Mexique, l'affrontement entre le shérif et le maire dresse les habitants les uns contre les autres. Joaquin Phoenix joue le shérif, Pedro Pascal le maire, avec Emma Stone. Le film dure 2 h 28.",
        },
      ],
    },
    {
      titre: "The Drama, sur Canal+",
      oeuvre: { type: "film", id: 1325734 },
      blocs: [
        {
          p: "Sorti en salles le 1er avril, le film de Kristoffer Borgli est sur Canal+ depuis le mardi 15 décembre. Zendaya et Robert Pattinson y jouent Emma et Charlie, un couple heureux dont le bonheur vacille à une semaine du mariage, après une révélation inattendue. Avec Alana Haim et Mamoudou Athie. Le film dure 1 h 45.",
        },
      ],
    },
    {
      titre: "Aucun autre choix, sur Canal+",
      oeuvre: { type: "film", id: 639988 },
      blocs: [
        {
          p: "Le film de Park Chan-wook, sorti en salles le 11 février, arrive sur Canal+ ce dimanche 20 décembre. Cadre dans une usine de papier, You Man-su est licencié et ne supporte pas de perdre sa place : pour retrouver un poste, il décide d'éliminer ses concurrents. Lee Byung-hun et Son Ye-jin tiennent les rôles principaux de cette adaptation du Couperet de Donald Westlake, déjà porté à l'écran par Costa-Gavras en 2005. Le film dure 2 h 19.",
        },
      ],
    },
    {
      titre: "Et aussi cette semaine",
      blocs: [
        {
          ul: [
            "[Saltimbanques](/serie/saltimbanques-256726) (Netflix, vendredi 18 décembre) : les épisodes 9 à 15 de la série coréenne avec Song Hye-kyo et Gong Yoo ; les sept derniers arrivent le 25.",
            "[Only Murders in the Building](/serie/only-murders-in-the-building-107113), saison 6 (Disney+, mardi 15 décembre) : les épisodes 3 et 4 de l'enquête à Londres.",
            "[Maxton Hall](/serie/maxton-hall-le-monde-qui-nous-separe-250670), saison 3 (Prime Video, mercredi 16 décembre) : les épisodes 3 et 4, avant les deux derniers le 23.",
            "[Le Sucre de la vie](/film/le-sucre-de-la-vie-1559982) (Netflix, mercredi 16 décembre) : Taraji P. Henson en patronne de boulangerie à Chicago, dans un film réalisé par Tasha Smith.",
            "[Loups garous](/serie/loups-garous-270963), saison 3 (Canal+, vendredi 18 décembre) : épisode 4.",
          ],
        },
        {
          p: "Tout ce qui sort chaque jour est sur les pages [Netflix](/netflix), [Prime Video](/prime-video), [Canal+](/canal-plus), [Disney+](/disney-plus) et [HBO Max](/hbo-max), et ce qui arrive dans les quatre prochaines semaines dans le [calendrier des sorties](/prochaines-sorties). Les nouveautés de décembre sont dans [notre sélection du mois](/actu/nouveautes-streaming-du-mois).",
        },
      ],
    },
  ],
};
