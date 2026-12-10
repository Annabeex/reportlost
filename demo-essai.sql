-- demo-essai.sql — essai réel dans les démos et démos « photos réelles seulement ».
-- À lancer AVANT la mise en ligne du code (les routes de démo lisent ces colonnes).
-- Relançable sans risque. Après un nouveau passage de demo-campus.sql ou de
-- demo-organization.sql, relancer ce fichier (section 2).

-- ── 1. Objets d'essai (voir lib/demoTrial.ts) ───────────────────────────────
-- demo_token  : jeton du navigateur qui a créé l'objet ; NULL pour tout le reste.
-- demo_listed : choix « listé sur la page publique » du visiteur. L'objet est
--               stocké avec public_visible = false : il n'est public pour personne.
alter table found_items add column if not exists demo_token text;
alter table found_items add column if not exists demo_listed boolean;
create index if not exists found_items_demo_token_idx on found_items (demo_token) where demo_token is not null;

-- ── 2. Démos : seulement des objets avec une vraie photo ────────────────────
delete from org_matches
 where found_item_id in (
   select f.id::text from found_items f join organizations o on o.id = f.org_id
    where o.slug in ('demo-organization', 'demo-campus-safety')
      and f.demo_token is null and f.image_url is null);
delete from org_item_events
 where item_id in (
   select f.id::text from found_items f join organizations o on o.id = f.org_id
    where o.slug in ('demo-organization', 'demo-campus-safety')
      and f.demo_token is null and f.image_url is null);
delete from found_items
 where org_id in (select id from organizations where slug in ('demo-organization', 'demo-campus-safety'))
   and demo_token is null and image_url is null;

-- Objets « gardés par la personne qui les a trouvés » sans photo
delete from org_intakes
 where org_id in (select id from organizations where slug in ('demo-organization', 'demo-campus-safety'))
   and photo_url is null;

-- Campus : la réclamation en cours portait sur l'ordinateur (sans photo, supprimé).
-- Elle passe sur le téléphone, avec son historique.
update found_items set status = 'claim_pending'
 where org_id = (select id from organizations where slug = 'demo-campus-safety')
   and org_ref = 'F-0009';

delete from org_item_events
 where org_id = (select id from organizations where slug = 'demo-campus-safety')
   and item_id = (select id::text from found_items
                   where org_id = (select id from organizations where slug = 'demo-campus-safety')
                     and org_ref = 'F-0009');

insert into org_item_events (org_id, item_id, type, note, actor_email, created_at)
select f.org_id, f.id::text, v.type, v.note, v.actor, now() - (v.hours_ago || ' hours')::interval
  from found_items f
  join organizations o on o.id = f.org_id
       cross join (values
         ('created',        'Logged at the Campus Safety desk', 'desk@demo-university.example', 240),
         ('claim_received', 'Student described the scratched screen and the dark blue case — matches. Asked to bring a student ID.', 'demo-visitor1@example.com', 30),
         ('note',           'Handover scheduled at the front desk.', 'desk@demo-university.example', 5)
       ) as v(type, note, actor, hours_ago)
 where o.slug = 'demo-campus-safety'
   and f.org_ref = 'F-0009';

-- Lieux courts : la page publique tient sur une ligne par objet.
update found_items set dropoff_location = 'Coat check'
 where org_id = (select id from organizations where slug = 'demo-organization')
   and dropoff_location = 'Coat check, unclaimed at closing';
update found_items set dropoff_location = 'Waiting area'
 where org_id = (select id from organizations where slug = 'demo-organization')
   and dropoff_location = 'Waiting area, bench';

-- ── 3. Vérification ─────────────────────────────────────────────────────────
select o.slug,
       (select count(*) from found_items f where f.org_id = o.id and f.demo_token is null)                          as objets,
       (select count(*) from found_items f where f.org_id = o.id and f.demo_token is null and f.image_url is null)  as sans_photo,
       (select count(*) from found_items f where f.org_id = o.id and f.status = 'claim_pending')                     as reclamations,
       (select count(*) from org_intakes i where i.org_id = o.id)                                                    as gardes_par_trouveur
  from organizations o
 where o.slug in ('demo-organization', 'demo-campus-safety')
 order by o.slug;
