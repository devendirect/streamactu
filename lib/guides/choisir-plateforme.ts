import type { Guide } from "../guides";

/**
 * Chiffres calculés le 2027-01-02 sur TMDB avec les filtres du site (catalogue
 * FR par abonnement, ≥ 5 votes) : séries ayant au moins un épisode diffusé et
 * films sortis entre le 1er janvier et le 31 décembre 2026 (total_results de
 * /discover, par plateforme ; with_origin_country=FR ; with_genres=16 et 99).
 * Première version le 2026-09-26 (chiffres au 26 septembre 2026).
 * Titres de janvier 2027 : ceux de l'article du mois (vérifiés le 30/12).
 * Pas de prix : ils changent trop souvent.
 */
export const GUIDE_CHOISIR_PLATEFORME: Guide = {
  slug: "choisir-plateforme",
  titre: "Quelle plateforme de streaming choisir en 2027",
  description:
    "Netflix, Prime Video, Disney+, Apple TV+, Canal+, HBO Max, Paramount+ : ce que chacune a sorti en 2026 et ce qui arrive en 2027, profil par profil.",
  chapo:
    "Il n'y a pas de meilleure plateforme dans l'absolu : il y a celle qui correspond à ce que vous regardez. En volume, Netflix domine largement : sur toute l'année 2026, 479 séries y ont eu de nouveaux épisodes et 320 films sortis dans l'année y sont disponibles. Pour le cinéma récent et les productions françaises, Canal+, qui reçoit les films six mois après la salle. Pour les séries américaines de prestige, HBO Max ; pour la famille et l'animation, Disney+.",
  publie: "2026-09-26",
  misAJour: "2027-01-02",
  sections: [
    {
      titre: "Le bilan de 2026",
      blocs: [
        {
          p: "Le tableau compte, pour chaque plateforme, les séries dont au moins un épisode a été diffusé en 2026 et les films sortis en 2026, disponibles en France par abonnement au 2 janvier 2027. Les données viennent de TMDB, avec les mêmes filtres que le reste du site.",
        },
        {
          table: {
            entetes: ["Plateforme", "Séries", "Films", "Dont français (séries + films)", "Dont animation (séries + films)"],
            lignes: [
              ["[Netflix](/netflix)", "479", "320", "28", "96"],
              ["[Prime Video](/prime-video)", "157", "96", "18", "27"],
              ["[Disney+](/disney-plus)", "144", "51", "10", "55"],
              ["[HBO Max](/hbo-max)", "123", "17", "4", "17"],
              ["[Paramount+](/paramount-plus)", "64", "19", "1", "20"],
              ["[Canal+](/canal-plus)", "43", "54", "35", "8"],
              ["[Apple TV+](/apple-tv-plus)", "41", "12", "2", "7"],
            ],
          },
        },
        {
          p: "Attention à ce que ces chiffres mesurent : des titres sortis en 2026, pas des titres ajoutés au catalogue en 2026. Un film sorti au cinéma en 2025 et arrivé sur Canal+ en 2026 n'y figure pas. Ils avantagent donc les plateformes qui produisent beaucoup, et sous-estiment celles qui reçoivent surtout du cinéma déjà sorti en salle, Canal+ en tête. Une série est comptée dès qu'un épisode est sorti dans l'année, qu'elle soit nouvelle ou non.",
        },
      ],
    },
    {
      titre: "Vous voulez beaucoup de nouveautés, de tout : Netflix",
      blocs: [
        {
          p: "Netflix sort plus de séries et de films que toutes les autres plateformes réunies ou presque. C'est aussi là qu'on trouve le plus de documentaires (124 titres sortis en 2026) et le plus d'animation (96), et la deuxième offre de productions françaises récentes (28), derrière Canal+. Les séries maison sortent en général d'un bloc, saison entière le même jour. Revers de la médaille : beaucoup de titres, dont une partie vite oubliée, et le cinéma récent n'y arrive que 17 mois après la salle.",
        },
      ],
    },
    {
      titre: "Vous voulez le cinéma récent : Canal+",
      blocs: [
        {
          p: "Canal+ est la seule plateforme qui peut diffuser un film six mois après sa sortie en salle, contre 9 mois pour Disney+ et 17 pour Netflix et Prime Video. C'est aussi la plateforme qui a le plus de productions françaises sorties en 2026 (35), soit plus d'un titre sur trois de son offre (97). Canal+ propose en outre des offres qui incluent d'autres plateformes ; ces offres, et leurs conditions d'engagement, sont à vérifier au moment de s'abonner. Le détail des délais est dans le guide [pourquoi un film quitte une plateforme](/guides/film-quitte-plateforme).",
        },
      ],
    },
    {
      titre: "Vous suivez les grandes séries américaines : HBO Max",
      blocs: [
        {
          p: "HBO Max rassemble les séries HBO (The Last of Us, House of the Dragon, The White Lotus), les films Warner Bros. et DC, et des documentaires, dont ceux de Discovery (41 sortis en 2026). Les épisodes sortent chaque semaine, ce qui convient à ceux qui aiment suivre une série au rythme de sa diffusion. L'histoire de ces droits en France est racontée dans le guide [où regarder les séries HBO](/guides/series-hbo-france).",
        },
      ],
    },
    {
      titre: "Vous regardez en famille : Disney+",
      blocs: [
        {
          p: "Disney+ réunit Disney, Pixar, Marvel, Star Wars et National Geographic. L'animation y représente près d'un tiers des séries sorties en 2026 (45 sur 144). Le catalogue Star ajoute des séries et films pour adultes. Les séries Marvel et Star Wars sortent en général un épisode par semaine.",
        },
      ],
    },
    {
      titre: "Vous êtes déjà client Amazon : Prime Video",
      blocs: [
        {
          p: "Prime Video est compris dans l'abonnement Amazon Prime, ce qui en fait souvent une plateforme qu'on a déjà sans l'avoir choisie. Le catalogue par abonnement est le deuxième en volume (157 séries et 96 films sortis en 2026). La même application vend et loue aussi des films hors abonnement, qui ne sont pas comptés ici. Elle sert aussi de porte d'entrée vers d'autres plateformes, proposées en chaînes payantes, comme HBO Max.",
        },
      ],
    },
    {
      titre: "Vous préférez peu de titres, choisis : Apple TV+",
      blocs: [
        {
          p: "Apple TV+ est la plus petite des sept plateformes en volume (41 séries et 12 films sortis en 2026), mais presque tout y est produit par Apple : Severance, Slow Horses, Ted Lasso, Pour toute l'humanité. C'est un choix pour qui regarde deux ou trois séries à la fois et veut éviter le tri.",
        },
      ],
    },
    {
      titre: "Vous aimez les westerns modernes ou Star Trek : Paramount+",
      blocs: [
        {
          p: "Paramount+ est connu pour les séries de Taylor Sheridan (1883, 1923, Tulsa King, Landman) et l'univers Star Trek. Son catalogue est plus petit (64 séries et 19 films sortis en 2026), avec une seule production française sur l'année. En France, il est aussi proposé dans certaines offres Canal+.",
        },
      ],
    },
    {
      titre: "Ce qui arrive en janvier 2027",
      blocs: [
        {
          p: "Les premières grandes sorties de l'année aident à choisir par où commencer. Sur Netflix, la saison 2 du Problème à 3 corps arrive d'un bloc le 14 janvier. Sur HBO Max, la saison 3 de The Pitt démarre le 8 janvier, un épisode par semaine jusqu'au 16 avril. Disney+ lance la saison 2 d'Ahsoka le 20 janvier, Prime Video la série Criminal le 13 janvier, Apple TV+ The Wanted Man, avec Hugh Laurie, le 6 janvier, et Canal+ la série policière Hit Point le 11 janvier.",
        },
        {
          p: "Le détail, plateforme par plateforme, est dans [notre sélection des nouveautés du mois](/actu/nouveautes-streaming-du-mois), et les sorties des quatre semaines à venir dans le [calendrier des prochaines sorties](/prochaines-sorties).",
        },
      ],
    },
    {
      titre: "Changer de plateforme au fil des mois",
      blocs: [
        {
          p: "Beaucoup d'abonnés gardent une plateforme principale et en ajoutent une seconde le temps d'une série. Pour savoir quand ça vaut le coup, le [calendrier des prochaines sorties](/prochaines-sorties) liste les nouvelles séries et les films annoncés sur les quatre semaines à venir, plateforme par plateforme, et les [tops de l'année](/top/series-2026) montrent où se trouvent les titres les mieux notés. Avant de résilier, vérifiez les conditions : la plupart des abonnements se résilient d'un mois sur l'autre, mais certaines offres groupées comportent un engagement.",
        },
      ],
    },
  ],
  faq: [
    {
      q: "Quelle est la plateforme de streaming avec le plus de nouveautés en France ?",
      r: "Netflix, de loin : sur l'année 2026, 479 séries y ont eu de nouveaux épisodes et 320 films sortis dans l'année y sont disponibles, contre 157 séries et 96 films pour Prime Video, deuxième.",
    },
    {
      q: "Quelle plateforme a les films de cinéma le plus tôt ?",
      r: "Canal+, qui peut diffuser un film six mois après sa sortie en salle. Disney+ suit à neuf mois pour ses propres films, puis Netflix, Prime Video et les autres à dix-sept mois.",
    },
    {
      q: "Quelle plateforme a le plus de séries et films français ?",
      r: "Canal+ : 35 productions françaises sorties en 2026 y sont disponibles par abonnement, devant Netflix (28) et Prime Video (18).",
    },
    {
      q: "Pourquoi StreamActu.fr ne donne-t-il pas les prix ?",
      r: "Parce qu'ils changent souvent et varient selon les offres groupées. Le site compare ce que les plateformes proposent, à partir de ses données ; les tarifs à jour sont sur le site de chaque plateforme.",
    },
  ],
  sources: [
    { titre: "The Movie Database (TMDB), données de disponibilité en France (JustWatch), consultées le 2 janvier 2027", url: "https://www.themoviedb.org" },
    { titre: "Selectra, « Pourquoi les films mettent 17 mois à arriver sur Netflix (et 9 sur Disney+) », mis à jour le 21 août 2026", url: "https://selectra.info/telecom/actualites/marche/netflix-france-17-mois-chronologie-medias-films-plus-tard" },
  ],
};
