-- Textes « Convaincs-moi » déjà écrits (plan docs/seo-geo/plan-donnees-publiques.md, lot 10).
-- Un texte par fiche, resservi 30 jours (lib/pitch-cache.ts) au lieu d'un nouvel appel
-- Anthropic à chaque redémarrage. Aucune donnée personnelle : un titre et un texte.
-- Un texte plus vieux que 30 jours est ignoré, puis remplacé par le suivant.

CREATE TABLE pitch_convaincs (
  type ENUM('film', 'serie') NOT NULL,
  tmdb_id INT UNSIGNED NOT NULL,
  texte TEXT NOT NULL,
  cree_le DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (type, tmdb_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
