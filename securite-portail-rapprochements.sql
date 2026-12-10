-- securite-portail-rapprochements.sql
-- Rapprochements déjà enregistrés entre des signalements du site (lost_items)
-- et des établissements NON vérifiés. Depuis le correctif du portail, ces
-- établissements ne reçoivent plus aucun signalement du site ; ceux qu'ils ont
-- reçus avant restent visibles dans leur onglet « To review » tant qu'on ne
-- les retire pas. Les déclarations faites à l'établissement lui-même
-- (préfixe « campus: ») ne sont pas concernées.

-- 1) Combien de rapprochements sont concernés, par établissement
SELECT o.slug, o.name, count(*) AS rapprochements_signalements_site
FROM org_matches m
JOIN organizations o ON o.id = m.org_id
WHERE o.verified IS NOT TRUE
  AND m.lost_item_id NOT LIKE 'campus:%'
GROUP BY o.slug, o.name
ORDER BY rapprochements_signalements_site DESC;

-- 2) Les retirer
DELETE FROM org_matches m
USING organizations o
WHERE o.id = m.org_id
  AND o.verified IS NOT TRUE
  AND m.lost_item_id NOT LIKE 'campus:%';

-- 3) Contrôle (doit afficher 0)
SELECT count(*) AS restants
FROM org_matches m
JOIN organizations o ON o.id = m.org_id
WHERE o.verified IS NOT TRUE
  AND m.lost_item_id NOT LIKE 'campus:%';
