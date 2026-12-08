-- sitemap-villes-orphelines.sql
-- Guides de ville publiés dont la page renvoie une 404, faute de ville correspondante
-- dans us_cities (exemple : /lost-and-found/ct/milford-city). Ils figurent pourtant dans
-- sitemap-cities.xml, et Google les explore pour rien.
-- La page cherche la ville par son nom (tirets remplacés par des espaces), puis avec des
-- jokers entre les mots : la requête reprend ces deux essais.

-- 1) Liste des guides concernés (à regarder avant l'étape 2)
SELECT g.id, g.state_id, g.city_slug
FROM city_guides g
WHERE g.status = 'published'
  AND NOT EXISTS (
    SELECT 1 FROM us_cities c
    WHERE c.state_id = g.state_id
      AND (c.city_ascii ILIKE replace(g.city_slug, '-', ' ')
           OR c.city_ascii ILIKE replace(g.city_slug, '-', '%'))
  )
ORDER BY g.state_id, g.city_slug;

-- 2) Les repasser en brouillon : ils sortent du sitemap (la page était déjà en 404)
UPDATE city_guides g
SET status = 'draft'
WHERE g.status = 'published'
  AND NOT EXISTS (
    SELECT 1 FROM us_cities c
    WHERE c.state_id = g.state_id
      AND (c.city_ascii ILIKE replace(g.city_slug, '-', ' ')
           OR c.city_ascii ILIKE replace(g.city_slug, '-', '%'))
  );

-- 3) Contrôle (doit afficher 0)
SELECT count(*) AS guides_orphelins_restants
FROM city_guides g
WHERE g.status = 'published'
  AND NOT EXISTS (
    SELECT 1 FROM us_cities c
    WHERE c.state_id = g.state_id
      AND (c.city_ascii ILIKE replace(g.city_slug, '-', ' ')
           OR c.city_ascii ILIKE replace(g.city_slug, '-', '%'))
  );
