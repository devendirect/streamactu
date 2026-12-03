-- Plafonds quotidiens des appels à l'IA (plan docs/seo-geo/plan-donnees-publiques.md, lot 10).
-- Un compteur par jour (heure de Paris) et par fonction, tous visiteurs confondus
-- (lib/rate-limit.ts) : le plafond tient malgré un redémarrage. Aucune donnée personnelle.
-- Deux lignes par jour : pas de purge nécessaire.

CREATE TABLE ia_compteur_jour (
  jour DATE NOT NULL,
  fonction VARCHAR(32) NOT NULL,
  n INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (jour, fonction)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
