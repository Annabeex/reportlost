-- demo-police-photos.sql — démo police : les mêmes vraies photos que les démos
-- établissement et campus, à la place des images génériques.
-- Ne touche qu'à l'organisation demo-police. Relançable sans risque.

-- ── 1. Sept objets reprennent titre, description, photo et libellé public des
--       objets de demo-organization ; lieux et rangements « police » conservés.
update found_items f
   set title        = src.title,
       description  = src.description,
       image_url    = src.image_url,
       public_label = src.public_label
  from (values
         ('F-0001', '/images/scarf-campus.jpg'),
         ('F-0002', '/images/coat-campus.jpeg'),
         ('F-0003', '/images/phone-campus.jpg'),
         ('F-0004', '/images/glasses-campus.jpg'),
         ('F-0005', '/images/gourde-campus.jpg'),
         ('F-0007', '/images/wallet-campus.jpeg'),
         ('F-0008', '/images/keys-campus.jpeg')
       ) as m(ref, img)
  join (select s.title, s.description, s.image_url, s.public_label
          from found_items s
          join organizations so on so.id = s.org_id
         where so.slug = 'demo-organization' and s.demo_token is null) src
    on src.image_url = m.img
 where f.org_id = (select id from organizations where slug = 'demo-police')
   and f.org_ref = m.ref;

-- ── 2. Les objets restés sans photo disparaissent de la démo.
delete from org_matches
 where found_item_id in (
   select f.id::text from found_items f join organizations o on o.id = f.org_id
    where o.slug = 'demo-police' and f.demo_token is null and f.image_url is null);
delete from org_item_events
 where item_id in (
   select f.id::text from found_items f join organizations o on o.id = f.org_id
    where o.slug = 'demo-police' and f.demo_token is null and f.image_url is null);
delete from found_items
 where org_id = (select id from organizations where slug = 'demo-police')
   and demo_token is null and image_url is null;

-- ── 3. Une réclamation en cours sur le téléphone, avec son historique, et une
--       ligne « Logged » pour chaque objet (le journal était vide).
update found_items set status = 'claim_pending'
 where org_id = (select id from organizations where slug = 'demo-police')
   and org_ref = 'F-0003';

delete from org_item_events
 where org_id = (select id from organizations where slug = 'demo-police');

insert into org_item_events (org_id, item_id, type, note, actor_email, created_at)
select f.org_id, f.id::text, 'created', 'Logged at the front desk', 'desk@demo-police.example',
       greatest(f.date::timestamp + interval '10 hours', now() - interval '60 days')
  from found_items f
  join organizations o on o.id = f.org_id
 where o.slug = 'demo-police' and f.demo_token is null;

insert into org_item_events (org_id, item_id, type, note, actor_email, created_at)
select f.org_id, f.id::text, v.type, v.note, v.actor, now() - (v.hours_ago || ' hours')::interval
  from found_items f
  join organizations o on o.id = f.org_id
       cross join (values
         ('claim_received', 'Caller described the dark case and the lock screen — matches. Asked for proof of purchase.', 'demo-visitor1@example.com', 36),
         ('note',           'Proof received, handover scheduled at the front desk.', 'desk@demo-police.example', 4)
       ) as v(type, note, actor, hours_ago)
 where o.slug = 'demo-police'
   and f.org_ref = 'F-0003';

-- ── 4. Vérification ────────────────────────────────────────────────────────
select f.org_ref, f.title, f.public_label, f.image_url, f.status, f.dropoff_location
  from found_items f
  join organizations o on o.id = f.org_id
 where o.slug = 'demo-police' and f.demo_token is null
 order by f.org_ref;
