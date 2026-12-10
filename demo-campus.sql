-- demo-campus.sql — établissement de démonstration pour la prospection des
-- universités. Même principe que demo-police.sql : UN établissement fictif,
-- générique, jamais au nom d'une vraie université.
--
-- Tableau de bord sans compte : https://reportlost.org/campus/demo
-- Page publique : https://reportlost.org/campus/demo-campus-safety
-- Le slug commence par « demo- » : la page publique est en noindex.
--
-- À exécuter APRÈS org-portal-10.sql (colonne auto_match).
-- Relançable sans risque (l'inventaire est recréé à neuf à chaque passage).

-- ── 1. L'établissement ──────────────────────────────────────────────────────
-- Il existe déjà (créé le 16/09/2026). On le rend fictif de bout en bout :
-- ville « Demo City », aucun État, et surtout AUCUN rapprochement automatique,
-- pour qu'aucun vrai signalement du site n'apparaisse dans la démo.
update organizations set
  name              = 'Demo University — Campus Safety',
  type              = 'university',
  city              = 'Demo City',
  state_id          = null,
  verified          = true,       -- sans verified = true, la page publique renvoie une 404
  public_listing    = true,
  auto_match        = false,
  public_email      = 'support@reportlost.org',  -- jamais un domaine tiers : les réclamations de la démo y sont envoyées
  retention_days    = 60,
  retention_set_at  = now(),
  public_intro      = 'Demonstration page. The items below are made up — nothing here is a real lost and found record. This is what students see; the campus office sees the same list with descriptions, photos, storage locations and holding deadlines.',
  public_hours      = E'Mon–Fri 8:30 am – 6:00 pm\nClosed on university holidays',
  public_location   = E'Campus Safety office, Student Center, ground floor\nAsk at the front desk',
  public_show_date  = true,
  public_show_place = true,
  deadline_tracking = true       -- montre les échéances de conservation
where slug = 'demo-campus-safety';

-- ── 2. Inventaire neuf ──────────────────────────────────────────────────────
delete from org_matches
 where org_id = (select id from organizations where slug = 'demo-campus-safety');
delete from found_items
 where org_id = (select id from organizations where slug = 'demo-campus-safety');
delete from org_intakes
 where org_id = (select id from organizations where slug = 'demo-campus-safety');
delete from org_lost_reports
 where org_id = (select id from organizations where slug = 'demo-campus-safety');
delete from org_item_events
 where org_id = (select id from organizations where slug = 'demo-campus-safety');
update organizations set ref_seq = 0 where slug = 'demo-campus-safety';

do $$
declare
  v_org  uuid;
  v_arr  text;
  v_type text;
  v_ref  integer;
  r      record;
begin
  select id into v_org from organizations where slug = 'demo-campus-safety';
  if v_org is null then raise exception 'organisation demo-campus-safety introuvable'; end if;

  select data_type into v_type from information_schema.columns
   where table_schema = 'public' and table_name = 'found_items' and column_name = 'labels';
  v_arr := case when v_type in ('jsonb', 'json') then '''[]''' else '''{}''' end;

  for r in
    select * from (values
      ('AirPods Pro, white charging case',                 'Headphones',          1,  'Main library, 3rd floor quiet room',  'Campus Safety · bin A'),
      ('TI-84 Plus calculator, name scratched off',         'Calculator',          2,  'Science building, lecture hall B',    'Campus Safety · bin A'),
      ('Student ID card',                                  'ID / document',       2,  'Dining hall, north entrance',         'Campus Safety · locked drawer'),
      ('Black backpack, laptop charger and notebooks',     'Backpack',            4,  'Recreation center, locker room',      'Campus Safety · shelf C'),
      ('Silver MacBook Air, sticker on the lid',           'Laptop',              6,  'Student center, study lounge',        'Campus Safety · safe'),
      ('Three keys on a university lanyard',               'Keys',                8,  'Residence hall lobby',                'Campus Safety · drawer 1'),
      ('Navy hoodie, size M',                              'Jacket',             11,  'Lecture hall B',                      'Campus Safety · shelf D'),
      ('Grey wool scarf',                                  'Hat / scarf / gloves', 13, 'Recreation center, main floor',       'Campus Safety · shelf D'),
      ('Organic chemistry textbook, highlighted',          'Book / notebook',    17,  'Main library, 2nd floor',             'Campus Safety · shelf B'),
      ('Prescription glasses in a black case',             'Glasses',            23,  'Bus stop outside the student center', 'Campus Safety · drawer 2'),
      ('Brown leather wallet, cards inside, no cash',      'Wallet',             38,  'Parking structure, level 3',          'Campus Safety · safe'),
      ('Sunglasses, black frame',                          'Glasses',            52,  'Arts building entrance',              'Campus Safety · drawer 2')
    ) as t(title, label, days_ago, place, storage)
  loop
    update organizations set ref_seq = ref_seq + 1
     where id = v_org
     returning ref_seq into v_ref;

    execute format(
      'insert into found_items (org_id, org_ref, title, description, date, city,
         dropoff_location, storage_location, status, legal_deadline,
         public_visible, public_label, labels, logos, objects, ocr_text)
       values (%L, %L, %L, %L, %L, %L, %L, %L, ''stored'', %L, true, %L, %s, %s, %s, '''')',
      v_org,
      'F-' || lpad(v_ref::text, 4, '0'),
      r.title,
      r.title,
      (current_date - r.days_ago)::date,
      'Demo City',
      r.place,
      r.storage,
      (current_date - r.days_ago + 60)::date,   -- 60 jours : retention_days ci-dessus
      r.label,
      v_arr, v_arr, v_arr
    );
  end loop;
end $$;

-- Un objet en cours de réclamation : la fiche reste listée pendant la vérification.
update found_items set status = 'claim_pending'
 where org_id = (select id from organizations where slug = 'demo-campus-safety')
   and title  = 'Silver MacBook Air, sticker on the lid';

-- Un objet rendu : montre la sortie et le journal.
update found_items set status = 'returned', returned_at = now() - interval '20 days',
       disposed_at = now() - interval '20 days', disposition = 'returned_owner'
 where org_id = (select id from organizations where slug = 'demo-campus-safety')
   and title  = 'Brown leather wallet, cards inside, no cash';

-- ── 3. Un objet gardé par l'étudiant qui l'a trouvé (parcours QR code) ──────
insert into org_intakes (org_id, code, title, description, found_location, found_at,
                         finder_name, finder_email, held_by, status,
                         public_visible, public_label)
select o.id, v.code, v.title, v.descr, v.place, (current_date - v.days_ago)::date,
       v.finder, v.femail, 'finder', 'pending', true, v.label
  from organizations o,
       (values
         ('DU-2207', 'Gold ring, engraved inside', 'Engraving kept out of the public listing — it is the proof of ownership.', 'Quad, near the fountain', 3, 'S. Patel', 'demo-finder1@example.com', 'Jewelry')
       ) as v(code, title, descr, place, days_ago, finder, femail, label)
 where o.slug = 'demo-campus-safety';

-- ── 4. Déclarations de perte reçues par la page publique ────────────────────
insert into org_lost_reports (org_id, code, title, description, lost_location, lost_at,
                              name, email, phone, status)
select o.id, v.code, v.title, v.descr, v.place, (current_date - v.days_ago)::date,
       v.name, v.email, v.phone, 'open'
  from organizations o,
       (values
         ('L-40112', 'White AirPods case',         'Pro model, small scratch on the lid, my initials inside the case.', 'Library, 3rd floor',     1, 'D. Kim',     'demo-student1@example.com', null),
         ('L-40127', 'MacBook Air with a sticker', 'Silver, a mountain sticker on the lid, charger not with it.',     'Student center lounge',  6, 'R. Okafor',  'demo-student2@example.com', '(555) 010-4471'),
         ('L-40135', 'Blue scarf',                 'Wool, knitted, long tassels.',                                      'Not sure, maybe the bus', 9, 'L. Moreau',  'demo-student3@example.com', null)
       ) as v(code, title, descr, place, days_ago, name, email, phone)
 where o.slug = 'demo-campus-safety';

-- ── 5. Journal de deux objets ───────────────────────────────────────────────
insert into org_item_events (org_id, item_id, type, note, actor_email, created_at)
select f.org_id, f.id::text, v.type, v.note, 'desk@demo-university.example', now() - (v.hours_ago || ' hours')::interval
  from found_items f
  join organizations o on o.id = f.org_id
       cross join (values
         ('created',        'Logged at the Campus Safety desk', 144),
         ('claim_received', 'Student described the mountain sticker and the missing charger — matches. Asked to bring a student ID.', 30),
         ('note',           'Handover scheduled at the front desk.', 5)
       ) as v(type, note, hours_ago)
 where o.slug = 'demo-campus-safety'
   and f.title = 'Silver MacBook Air, sticker on the lid';

insert into org_item_events (org_id, item_id, type, note, actor_email, created_at)
select f.org_id, f.id::text, v.type, v.note, 'desk@demo-university.example', now() - (v.hours_ago || ' hours')::interval
  from found_items f
  join organizations o on o.id = f.org_id
       cross join (values
         ('created',  'Handed in by a parking attendant', 912),
         ('returned', 'Returned to its owner · ID checked', 480)
       ) as v(type, note, hours_ago)
 where o.slug = 'demo-campus-safety'
   and f.title = 'Brown leather wallet, cards inside, no cash';

-- ── 5b. Vraies photos (voir demo-campus-photos.sql) ──────────────────────────
update found_items f
   set title = v.title, description = v.descr, public_label = v.label, image_url = v.img
  from (values
    ('F-0006', 'Five keys, black and red heads',   'Five keys on a plain ring: two with black heads, one with a red head, two brass.',          'Keys',                 '/images/keys-campus.jpeg'),
    ('F-0007', 'Black hooded rain jacket',         'Black waterproof jacket with a hood, small logo on the chest, zip pockets.',                 'Jacket',               '/images/coat-campus.jpeg'),
    ('F-0008', 'Plaid scarf with fringe trim',     'Burgundy, orange and white plaid scarf, fringe at both ends, small label tag.',             'Hat / scarf / gloves', '/images/scarf-campus.jpg'),
    ('F-0009', 'Smartphone in a dark case',        'Smartphone in a dark blue case, scratched screen, no SIM tray visible.',                    'Phone',                '/images/phone-campus.jpg'),
    ('F-0010', 'Tortoiseshell frame eyeglasses',   'Clear lenses, brown and black tortoiseshell frame.',                                         'Glasses',              '/images/glasses-campus.jpg'),
    ('F-0011', 'Grey suede bifold wallet',         'Grey suede bifold wallet, worn corners.',                                                     'Wallet',               '/images/wallet-campus.jpeg'),
    ('F-0012', 'Sage green insulated water bottle','Sage green insulated bottle with a carry handle in the lid, small logo near the base.',      'Water bottle',         '/images/gourde-campus.jpg')
  ) as v(ref, title, descr, label, img)
 where f.org_id = (select id from organizations where slug = 'demo-campus-safety')
   and f.org_ref = v.ref;


-- ── 6. Vérification ─────────────────────────────────────────────────────────
select o.slug, o.name, o.verified, o.auto_match, o.city, o.public_listing, o.short_code,
       (select count(*) from found_items f where f.org_id = o.id)      as objets,
       (select count(*) from org_intakes i where i.org_id = o.id)      as signalements,
       (select count(*) from org_lost_reports l where l.org_id = o.id) as pertes_declarees,
       (select count(*) from org_matches m where m.org_id = o.id)      as rapprochements
  from organizations o
 where o.slug = 'demo-campus-safety';
