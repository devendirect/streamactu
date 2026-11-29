import type { Guide, OeuvreGuide } from "../guides";

/**
 * Données : lieux de tournage de Wikidata (P915, CC0) importés dans
 * data/publiques/tournages-france.json.br (import du 2026-11-28), titres
 * disponibles ce jour-là sur une des sept plateformes suivies en France ;
 * plateformes revérifiées sur TMDB le 2026-11-29. Les plateformes affichées
 * dans les listes sont relues chaque jour sur les fiches, le texte n'en fige
 * aucune. Résumés tirés des synopsis TMDB, lieux repris tels que Wikidata les
 * donne (Bouches-du-Rhône, Vaucluse, Alpes-de-Haute-Provence).
 *
 * Écartés : Chouchou et La Grande Vie ! (Marseille renseignée, mais l'histoire
 * se passe surtout à Paris et rien ne le confirme), On se quitte plus (seule la
 * gare Saint-Charles), Deux moi (Villar-d'Arêne, non confirmé), Une grande année (seule Marseille est renseignée, alors que l'histoire se passe dans un vignoble), Le Transporteur
 * (déjà dans le guide Côte d'Azur).
 *
 * Révision : à chaque réimport trimestriel de scripts/import-tournages-france.mjs.
 */

const f = (id: number, titre: string, repere: string): OeuvreGuide => ({ type: "film", id, titre, repere });

export const GUIDE_FILMS_TOURNES_MARSEILLE_PROVENCE: Guide = {
  slug: "films-tournes-marseille-provence",
  titre: "Films tournés à Marseille et en Provence",
  description:
    "French Connection, La French, Les Trois Frères : les films tournés à Marseille, Aix et en Provence, avec leurs lieux et où les voir en streaming en France.",
  chapo:
    "Marseille est, après Paris, la ville de France où ont été tournés le plus de films et séries disponibles en streaming, d'après les lieux de tournage recensés par Wikidata : 14 titres. Le polar y domine, de French Connection à La French. Autour, Aix-en-Provence, Aubagne et le Vaucluse ont accueilli comédies et films d'époque. Voici une sélection, avec leurs lieux et où les voir.",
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
          p: "Parmi ces titres, les communes de Provence les plus citées sont les suivantes :",
        },
        {
          table: {
            entetes: ["Commune", "Titres disponibles en streaming"],
            lignes: [
              ["Marseille", "14"],
              ["Aix-en-Provence", "5"],
              ["Aubagne", "3"],
            ],
          },
        },
        {
          p: "Toutes les communes sont sur la [carte des lieux de tournage en France](/lieux-de-tournage#provence-alpes-cote-d-azur-marseille), qui se met à jour avec les plateformes.",
        },
      ],
    },
    {
      titre: "Marseille, ville de polars",
      blocs: [
        {
          p: "Trafic d'héroïne, flics usés et voyous : Marseille est d'abord un décor de polar, américain comme français.",
        },
        {
          ordre: "sortie",
          sommaire: "Polars à Marseille",
          oeuvres: [
            f(1051, "French Connection", "William Friedkin, avec Gene Hackman : deux policiers new-yorkais remontent une filière d'héroïne venue de France. Tourné à Marseille."),
            f(4386, "Les Assassins de l'ordre", "Marcel Carné, avec Jacques Brel en juge qui enquête sur la mort d'un suspect en garde à vue. Tourné à Marseille."),
            f(14765, "MR 73", "Olivier Marchal, avec Daniel Auteuil : un policier alcoolique traque un tueur en série. Tourné à Marseille."),
            f(13387, "Le Transporteur 3", "Jason Statham doit conduire une jeune Ukrainienne de Marseille à Odessa. Tourné à Marseille et à Paris."),
            f(197950, "La French", "Cédric Jimenez, avec Jean Dujardin en juge Michel face à Gaëtan Zampa (Gilles Lellouche), dans le Marseille de 1975. Tourné à Marseille et à Digne-les-Bains."),
          ],
        },
      ],
    },
    {
      titre: "Comédies marseillaises",
      blocs: [
        {
          p: "Le port, L'Estaque et la rivalité avec Paris.",
        },
        {
          ordre: "sortie",
          sommaire: "Comédies à Marseille",
          oeuvres: [
            f(55976, "Marche à l'ombre", "Michel Blanc et Gérard Lanvin, deux routards qui débarquent au port de Marseille avant de monter à Paris. Tourné à Marseille, à L'Estaque et au grand port maritime."),
            f(963116, "Classico", "Un supporter marseillais qui a égaré la Coupe des champions doit se faire passer pour un Parisien. Tourné à Marseille et à Paris."),
          ],
        },
      ],
    },
    {
      titre: "Aix, Aubagne et le pays d'Aix",
      blocs: [
        {
          p: "Comédies françaises et productions étrangères entre Aix-en-Provence, Aubagne et Tarascon.",
        },
        {
          ordre: "sortie",
          sommaire: "Aix et Aubagne",
          oeuvres: [
            f(163752, "Les Arnaud", "Bourvil en juge pour enfants d'Aix-en-Provence, face à un étudiant meurtrier. Tourné à Aix-en-Provence."),
            f(37653, "Les Trois Frères", "Les Inconnus : trois frères qui s'ignoraient héritent, puis perdent, trois millions de francs. Tourné à Aix-en-Provence et à Aubagne."),
            f(508, "Love Actually", "Comédie romantique chorale de Richard Curtis : l'histoire de l'écrivain réfugié dans le sud de la France. Tourné à Marseille et à Aix-en-Provence, selon Wikidata."),
            f(671043, "Pourris gâtés", "Gérard Jugnot fait croire à ses enfants qu'ils sont ruinés pour les mettre au travail. Tourné à Aubagne."),
            f(968051, "La Nonne : La Malédiction de Sainte-Lucie", "Horreur, suite de La Nonne : en 1956, un prêtre est tué dans un internat français. Tourné à Tarascon et au couvent des Prêcheurs d'Aix-en-Provence."),
          ],
        },
      ],
    },
    {
      titre: "Vaucluse et Haute-Provence",
      blocs: [
        {
          p: "Villages perchés, vignobles et routes de campagne, d'Avignon au pays de Forcalquier.",
        },
        {
          ordre: "sortie",
          sommaire: "Vaucluse et Haute-Provence",
          oeuvres: [
            f(72262, "Quand tu seras débloqué... fais-moi signe !", "Christian Clavier dans une communauté très libérée, le temps des vacances. Tourné à Simiane-la-Rotonde."),
            f(10798, "Les Chevaliers du ciel", "Benoît Magimel et Clovis Cornillac en pilotes de Mirage 2000. Tourné notamment à la base aérienne d'Orange-Caritat."),
            f(1268, "Les Vacances de Mr. Bean", "Mr. Bean en route vers le Festival de Cannes. Tourné à Avignon, Cavaillon, Oppède et Sault, en plus de la Côte d'Azur et de Marseille."),
            f(294663, "Couleur locale", "Coline Serreau, avec Isabelle Nanty en patronne d'entreprise du Sud qui accueille son petit-fils. Tourné à Sablet, Beaumont-du-Ventoux et Vaison-la-Romaine."),
            f(888082, "Sur les chemins noirs", "Jean Dujardin traverse la France à pied, d'après Sylvain Tesson. Tourné notamment à Séguret et à Tende."),
          ],
        },
      ],
    },
    {
      titre: "Les limites de ces données",
      blocs: [
        {
          ul: [
            "Wikidata n'est pas exhaustif : les films connus y sont mieux renseignés que les productions récentes, et un lieu peut n'être qu'une ville. Un film peut avoir été tourné à Marseille sans y figurer.",
            "Un lieu cité ne dit pas la part du film qui y a été tournée : une scène ou tout le film.",
            "Les séries manquent : aucune série tournée en Provence n'est à la fois renseignée sur Wikidata et disponible en streaming aujourd'hui.",
          ],
        },
        {
          p: "Pour Nice, Cannes et Saint-Tropez, voir le guide [films et séries tournés sur la Côte d'Azur](/guides/films-tournes-cote-d-azur). Toutes les régions sont sur la page des [lieux de tournage en France](/lieux-de-tournage).",
        },
      ],
    },
  ],
  faq: [
    {
      q: "Quels films ont été tournés à Marseille ?",
      r: "Parmi les films disponibles en streaming en France : French Connection, La French, MR 73, Les Assassins de l'ordre, Le Transporteur et Le Transporteur 3, Marche à l'ombre et Classico, d'après les lieux de tournage recensés par Wikidata.",
    },
    {
      q: "Où a été tourné Les Trois Frères ?",
      r: "En partie à Aix-en-Provence et à Aubagne, d'après Wikidata.",
    },
    {
      q: "Où a été tourné La French ?",
      r: "À Marseille, où se passe l'histoire, et à Digne-les-Bains, d'après Wikidata.",
    },
    {
      q: "D'où viennent ces lieux de tournage ?",
      r: "De Wikidata (propriété « lieu de tournage », données sous licence CC0), croisée avec les disponibilités en streaming en France relues chaque jour.",
    },
  ],
  sources: [{ titre: "Wikidata, propriété « lieu de tournage » (P915, CC0)", url: "https://www.wikidata.org/wiki/Property:P915" }],
};
