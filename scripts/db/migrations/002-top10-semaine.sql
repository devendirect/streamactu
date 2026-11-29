-- Archive du Top 10 StreamActu des séries (plan docs/seo-geo/plan-donnees-publiques.md, lot 10).
-- Classement propre au site (accueil), relevé chaque lundi pour la semaine ISO écoulée
-- par scripts/archiver-top10.mjs. Conservé sans limite : ce sont nos rangs et des identifiants.

CREATE TABLE top10_semaine (
  annee SMALLINT UNSIGNED NOT NULL,
  semaine TINYINT UNSIGNED NOT NULL,
  rang TINYINT UNSIGNED NOT NULL,
  type ENUM('film', 'serie') NOT NULL,
  tmdb_id INT UNSIGNED NOT NULL,
  -- Identifiant TMDB de la plateforme sous laquelle le titre était classé (8 = Netflix…)
  plateforme SMALLINT UNSIGNED NULL,
  -- Lundi de la semaine : pour dire « la semaine du 10 novembre »
  lundi DATE NOT NULL,
  releve_le DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (annee, semaine, rang),
  KEY titre (type, tmdb_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
