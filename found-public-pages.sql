-- found-public-pages.sql
-- À lancer dans Supabase (SQL Editor) AVANT le déploiement.
--
-- 1) found_items.slug : adresse publique /found/<slug> des objets trouvés
--    déposés par le public (org_id IS NULL). Les inventaires d'établissement
--    n'en reçoivent jamais.
-- 2) found_claims : chaque « Is this yours? » envoyé depuis une page publique,
--    pour garder une trace même quand le trouveur n'a pas laissé d'e-mail.
--
-- Les slugs des objets DÉJÀ en base ne sont pas générés ici : après le
-- déploiement, ouvrir une fois https://reportlost.org/api/admin/found-slugs
-- (accès admin). La même règle de nommage sert alors aux anciens et aux
-- nouveaux dépôts.

alter table found_items add column if not exists slug text;

create unique index if not exists found_items_slug_key
  on found_items (slug)
  where slug is not null;

create table if not exists found_claims (
  id uuid primary key default gen_random_uuid(),
  found_item_id text not null,
  found_slug text,
  claimant_email text not null,
  message text not null,
  sent_to text,
  created_at timestamptz not null default now()
);

create index if not exists found_claims_item_idx on found_claims (found_item_id);

-- Lecture et écriture réservées au serveur (clé service role).
alter table found_claims enable row level security;
