import type { Guide, OeuvreGuide } from "../guides";

/**
 * Données : lieux de tournage de Wikidata (P915, CC0) importés dans
 * data/publiques/tournages-france.json.br (import du 2026-11-28), titres
 * disponibles ce jour-là sur une des sept plateformes suivies en France ;
 * plateformes revérifiées sur TMDB le 2026-11-29. Les plateformes affichées
 * dans les listes sont relues chaque jour sur les fiches, le texte n'en fige
 * aucune. Résumés tirés des synopsis TMDB, lieux repris tels que Wikidata les
 * donne (communes des Alpes-Maritimes et du Var).
 *
 * Écartés : Snow Therapy (« Les Arcs » rattaché au Var par Wikidata, alors que
 * le film a été tourné aux Arcs en Savoie), Six jours, ce printemps-là et
 * Maison de retraite 2 (lieu limité à la région), Comme mon fils (idem),
 * Une maman pour un cœur (téléfilm peu connu), On se quitte plus (seule la gare
 * Saint-Charles de Marseille est renseignée).
 *
 * Révision : à chaque réimport trimestriel de scripts/import-tournages-france.mjs
 * (titres sortis du streaming, nouveaux lieux).
 */

const f = (id: number, titre: string, repere: string): OeuvreGuide => ({ type: "film", id, titre, repere });
const s = (id: number, titre: string, repere: string): OeuvreGuide => ({ type: "serie", id, titre, repere });

export const GUIDE_FILMS_TOURNES_COTE_D_AZUR: Guide = {
  slug: "films-tournes-cote-d-azur",
  titre: "Films et séries tournés sur la Côte d'Azur",
  description:
    "Cannes, Saint-Tropez, Nice : les films et séries tournés sur la Côte d'Azur et visibles en streaming en France, de La Cité de la peur à Emily in Paris.",
  chapo:
    "Après l'Île-de-France, Provence-Alpes-Côte d'Azur est la région de France où ont été tournés le plus de films et séries disponibles en streaming, d'après les lieux de tournage recensés par Wikidata. Sur la Côte d'Azur, trois villes dominent : Nice, Saint-Tropez et Cannes. Voici une sélection de titres tournés de Toulon à l'arrière-pays niçois, avec leurs lieux et où les voir.",
  publie: "2026-11-29",
  misAJour: "2026-11-29",
  sections: [
    {
      titre: "D'où viennent ces lieux",
      blocs: [
        {
          p: "Les lieux de tournage de ce guide viennent de Wikidata, la base de connaissances libre liée à Wikipédia : pour chaque film ou série, les contributeurs y renseignent les communes, parfois les bâtiments, où il a été tourné. Seuls sont retenus les titres disponibles aujourd'hui en streaming par abonnement en France.",
        },
        {
          p: "Parmi ces titres, les communes de la Côte d'Azur les plus citées sont les suivantes :",
        },
        {
          table: {
            entetes: ["Commune", "Titres disponibles en streaming"],
            lignes: [
              ["Nice", "10"],
              ["Saint-Tropez", "8"],
              ["Cannes", "5"],
            ],
          },
        },
        {
          p: "Toutes les communes sont sur la [carte des lieux de tournage en France](/lieux-de-tournage#provence-alpes-cote-d-azur-nice), qui se met à jour avec les plateformes.",
        },
      ],
    },
    {
      titre: "Cannes et le Festival",
      blocs: [
        {
          p: "La Croisette sert de décor dès qu'un scénario touche au cinéma, mais pas seulement.",
        },
        {
          ordre: "sortie",
          sommaire: "Cannes",
          oeuvres: [
            f(15097, "La Cité de la peur", "Comédie des Nuls : pendant le Festival de Cannes, une attachée de presse profite de meurtres qui copient son film d'horreur. Tourné à Cannes."),
            f(397, "French Kiss", "Comédie romantique de Lawrence Kasdan, avec Meg Ryan et Kevin Kline : une Américaine traverse la France pour reconquérir son fiancé. Tourné à Cannes et à Paris."),
            f(1268, "Les Vacances de Mr. Bean", "Mr. Bean traverse la France en direction du Festival de Cannes avec un garçon perdu en route. Tourné à Cannes, Villefranche-sur-Mer, Saint-Vallier-de-Thiey et aux studios de la Victorine à Nice, mais aussi en Provence et à Paris."),
            f(41211, "L'Arnacœur", "Romain Duris en briseur de couples professionnel, face à Vanessa Paradis. Tourné à Cannes et à Paris."),
          ],
        },
      ],
    },
    {
      titre: "Saint-Tropez",
      blocs: [
        {
          p: "Du village de pêcheurs des années 1930 aux vacances des années 1980, Saint-Tropez traverse le cinéma français et étranger.",
        },
        {
          ordre: "sortie",
          sommaire: "Saint-Tropez",
          oeuvres: [
            f(5767, "Voyage à deux", "Stanley Donen suit douze ans d'un couple, Audrey Hepburn et Albert Finney, sur les routes du Midi. Tourné à Saint-Tropez, à Nice et à Paris."),
            f(11708, "Chitty Chitty Bang Bang", "Comédie musicale : un inventeur et une voiture qui roule, vole et flotte. Tourné en partie à Saint-Tropez."),
            f(62363, "Le Viager", "Pierre Tchernia, avec Michel Serrault : une famille achète en viager la maison d'un retraité à Saint-Tropez, qui refuse de mourir. Tourné à Saint-Tropez et à Paris."),
            f(51925, "Les Sous-doués en vacances", "Claude Zidi, avec Daniel Auteuil : vacances ratées et chassés-croisés amoureux. Tourné à Saint-Tropez."),
            f(192134, "Dom Hemingway", "Jude Law en perceur de coffres anglais, tout juste sorti de prison. Tourné en partie à Saint-Tropez."),
            s(82596, "Emily in Paris", "La série de Darren Star quitte Paris le temps de quelques épisodes. Tourné à Saint-Tropez, au Grand-Hôtel du Cap-Ferrat (Saint-Jean-Cap-Ferrat) et à Villefranche-sur-Mer, en plus de Paris."),
          ],
        },
      ],
    },
    {
      titre: "Nice et la Riviera",
      blocs: [
        {
          p: "Nice, ses studios de la Victorine et la côte jusqu'à l'arrière-pays : polars, comédies et séries.",
        },
        {
          ordre: "sortie",
          sommaire: "Nice et la Riviera",
          oeuvres: [
            f(74403, "L'Arbre de Noël", "Terence Young, avec William Holden et Bourvil : un père et son fils, irradié après un accident. Tourné à Saint-Tropez, aux studios de la Victorine et à Paris."),
            f(11843, "Le Retour de la Panthère rose", "Blake Edwards : l'inspecteur Clouseau, Peter Sellers, à la poursuite du diamant volé. Tourné à Nice."),
            f(4108, "Le Transporteur", "Jason Statham en chauffeur qui ne pose jamais de questions, jusqu'au jour où il ouvre le colis. Tourné à Nice, Cannes et Saint-Tropez, mais aussi à Marseille et dans les environs."),
            s(65438, "Section de recherches", "Série policière de TF1 : une unité de gendarmerie, installée à Nice à partir de 2014. Tourné à Antibes."),
            f(277230, "La Liste de mes envies", "Mathilde Seigner en mercière d'Arras qui gagne 18 millions au loto. Tourné à Nice."),
            f(287948, "Le Transporteur : Héritage", "Le Transporteur, avec Ed Skrein, sur la Riviera, face à la mafia russe. Tourné à Nice et à Paris."),
            f(401200, "Kursk", "Thomas Vinterberg : le naufrage du sous-marin russe en 2000. Tourné au port militaire de Toulon et à Brest."),
            s(110886, "Le Mensonge", "Mini-série avec Daniel Auteuil, maire accusé par son petit-fils. Tourné à Saint-Jean-Cap-Ferrat."),
            s(128068, "Disparu à jamais", "Série française d'après Harlan Coben : un homme cherche sa compagne disparue. Tourné à Nice."),
            f(989224, "Toni, en famille", "Camille Cottin en ancienne chanteuse qui élève seule ses cinq enfants. Tourné à Grasse."),
            f(749170, "Heads of State", "Action : le Premier ministre britannique et le président américain, John Cena et Idris Elba, en fuite. Tourné en partie à Sospel."),
            s(282651, "Offline Love", "Téléréalité japonaise : des célibataires sans téléphone à l'étranger. Tourné à Nice."),
          ],
        },
      ],
    },
    {
      titre: "Les limites de ces données",
      blocs: [
        {
          ul: [
            "Wikidata n'est pas exhaustif : les films connus y sont mieux renseignés que les productions récentes, et un lieu peut n'être qu'une ville. Un film peut avoir été tourné sur la Côte d'Azur sans y figurer.",
            "Un lieu cité ne dit pas la part du film qui y a été tournée : une scène ou tout le film.",
            "Certains lieux sont mal rattachés. Snow Therapy, tourné aux Arcs en Savoie, est relié aux Arcs du Var : il n'est pas dans ce guide.",
          ],
        },
        {
          p: "Pour Marseille, Aix et le reste de la Provence, voir le guide [films tournés à Marseille et en Provence](/guides/films-tournes-marseille-provence). Pour Paris, rue par rue d'après les autorisations de la Ville, voir les [séries tournées à Paris](/guides/series-tournees-paris).",
        },
      ],
    },
  ],
  faq: [
    {
      q: "Quels films ont été tournés à Saint-Tropez ?",
      r: "Parmi les films disponibles en streaming en France : Le Viager de Pierre Tchernia, Les Sous-doués en vacances de Claude Zidi, Voyage à deux de Stanley Donen, Chitty Chitty Bang Bang, Dom Hemingway et Le Transporteur, d'après les lieux de tournage recensés par Wikidata. La série Emily in Paris y a aussi tourné.",
    },
    {
      q: "Quels films ont été tournés à Cannes ?",
      r: "La Cité de la peur, French Kiss, Les Vacances de Mr. Bean, L'Arnacœur et Le Transporteur, pour ceux qui sont aujourd'hui en streaming en France, d'après Wikidata.",
    },
    {
      q: "Quelles séries ont été tournées à Nice ?",
      r: "Disparu à jamais, adaptée d'Harlan Coben, et Offline Love ; Section de recherches s'est installée sur la Côte d'Azur à partir de 2014 et a tourné à Antibes.",
    },
    {
      q: "D'où viennent ces lieux de tournage ?",
      r: "De Wikidata (propriété « lieu de tournage », données sous licence CC0), croisée avec les disponibilités en streaming en France relues chaque jour.",
    },
  ],
  sources: [{ titre: "Wikidata, propriété « lieu de tournage » (P915, CC0)", url: "https://www.wikidata.org/wiki/Property:P915" }],
};
