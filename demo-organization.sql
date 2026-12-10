-- demo-organization.sql — établissement de démonstration générique pour la
-- prospection hors campus : musées, salles, lieux recevant du public,
-- commerces. Même principe que demo-campus.sql : UN établissement fictif,
-- jamais au nom d'un vrai lieu. Ni le lien ni le contenu ne disent « musée ».
--
-- Tableau de bord sans compte : https://reportlost.org/institutions/demo
-- Page publique : https://reportlost.org/lost-property/demo-organization
-- Le slug commence par « demo- » : la page publique est en noindex.
--
-- Relançable sans risque (l'inventaire est recréé à neuf à chaque passage).

-- ── 1. L'établissement ──────────────────────────────────────────────────────
insert into organizations (slug, name, type, city, public_email)
select 'demo-organization', 'Demo Center — Guest Services', 'other', 'Demo City', 'support@reportlost.org'
 where not exists (select 1 from organizations where slug = 'demo-organization');

update organizations set
  name              = 'Demo Center — Guest Services',
  type              = 'other',
  city              = 'Demo City',
  state_id          = null,
  verified          = true,       -- sans verified = true, la page publique renvoie une 404
  public_listing    = true,
  auto_match        = false,      -- aucun vrai signalement du site dans la démo
  public_email      = 'support@reportlost.org',
  retention_days    = 60,
  retention_set_at  = now(),
  public_intro      = 'Demonstration page. The items below are made up — nothing here is a real lost and found record. This is what visitors see; your staff see the same list with descriptions, photos, storage locations and holding deadlines.',
  public_hours      = E'Mon–Sun 9:00 am – 6:00 pm',
  public_location   = E'Guest Services desk, main lobby\nAsk at the front desk',
  public_show_date  = true,
  public_show_place = true,
  deadline_tracking = true
where slug = 'demo-organization';

-- ── 2. Inventaire neuf ──────────────────────────────────────────────────────
delete from org_matches      where org_id = (select id from organizations where slug = 'demo-organization');
delete from found_items      where org_id = (select id from organizations where slug = 'demo-organization');
delete from org_intakes      where org_id = (select id from organizations where slug = 'demo-organization');
delete from org_lost_reports where org_id = (select id from organizations where slug = 'demo-organization');
delete from org_item_events  where org_id = (select id from organizations where slug = 'demo-organization');
update organizations set ref_seq = 0 where slug = 'demo-organization';

do $$
declare
  v_org  uuid;
  v_arr  text;
  v_type text;
  v_ref  integer;
  r      record;
begin
  select id into v_org from organizations where slug = 'demo-organization';
  if v_org is null then raise exception 'organisation demo-organization introuvable'; end if;

  select data_type into v_type from information_schema.columns
   where table_schema = 'public' and table_name = 'found_items' and column_name = 'labels';
  v_arr := case when v_type in ('jsonb', 'json') then '''[]''' else '''{}''' end;

  for r in
    select * from (values
      ('Black umbrella, wooden handle',      'Black compact umbrella with a curved wooden handle.',                                       'Umbrella',             1,  'Coat check',                       'Guest Services · rack A',      null),
      ('Grey plush rabbit',                  'Small grey plush rabbit, one ear sewn back on.',                                            'Toy',                  2,  'Family area',        'Guest Services · bin B',       null),
      ('Membership card',                    'Membership card, name visible on the front.',                                               'ID / document',        2,  'Front desk',                  'Guest Services · locked drawer', null),
      ('Wireless earbuds in a white case',   'White charging case, both earbuds inside.',                                                 'Headphones',           4,  'Event hall, row F',                'Guest Services · bin A',       null),
      ('Spiral notebook, handwritten notes', 'Spiral notebook with handwritten notes, a name on the inside cover.',                        'Book / notebook',      5,  'Lounge, bench',           'Guest Services · shelf C',     null),
      ('Five keys, black and red heads',     'Five keys on a plain ring: two with black heads, one with a red head, two brass.',          'Keys',                 6,  'Café',                      'Guest Services · drawer 1',    '/images/keys-campus.jpeg'),
      ('Black hooded rain jacket',           'Black waterproof jacket with a hood, small logo on the chest, zip pockets.',                 'Jacket',               8,  'Coat check, unclaimed at closing', 'Guest Services · rack A',      '/images/coat-campus.jpeg'),
      ('Plaid scarf with fringe trim',       'Burgundy, orange and white plaid scarf, fringe at both ends, small label tag.',             'Hat / scarf / gloves', 10, 'Waiting area, bench',     'Guest Services · shelf D',     '/images/scarf-campus.jpg'),
      ('Smartphone in a dark case',          'Smartphone in a dark blue case, cracked screen in the top corner.',                         'Phone',                12, 'Shop',                        'Guest Services · safe',        '/images/phone-campus.jpg'),
      ('Tortoiseshell frame eyeglasses',     'Clear lenses, brown and black tortoiseshell frame.',                                         'Glasses',              16, 'Outdoor terrace',                 'Guest Services · drawer 2',    '/images/glasses-campus.jpg'),
      ('Grey suede bifold wallet',           'Grey suede bifold wallet, worn corners.',                                                     'Wallet',               25, 'Main lobby, near the lockers',     'Guest Services · safe',        '/images/wallet-campus.jpeg'),
      ('Sage green insulated water bottle',  'Sage green insulated bottle with a carry handle in the lid, small logo near the base.',      'Water bottle',         40, 'Group entrance',            'Guest Services · shelf C',     '/images/gourde-campus.jpg')
    ) as t(title, descr, label, days_ago, place, storage, img)
  loop
    update organizations set ref_seq = ref_seq + 1
     where id = v_org
     returning ref_seq into v_ref;

    execute format(
      'insert into found_items (org_id, org_ref, title, description, image_url, date, city,
         dropoff_location, storage_location, status, legal_deadline,
         public_visible, public_label, labels, logos, objects, ocr_text)
       values (%L, %L, %L, %L, %L, %L, %L, %L, %L, ''stored'', %L, true, %L, %s, %s, %s, '''')',
      v_org,
      'F-' || lpad(v_ref::text, 4, '0'),
      r.title,
      r.descr,
      r.img,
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
 where org_id = (select id from organizations where slug = 'demo-organization')
   and title  = 'Smartphone in a dark case';

-- Un objet rendu : montre la sortie et le journal.
update found_items set status = 'returned', returned_at = now() - interval '18 days',
       disposed_at = now() - interval '18 days', disposition = 'returned_owner'
 where org_id = (select id from organizations where slug = 'demo-organization')
   and title  = 'Grey suede bifold wallet';

-- ── 3. Un objet gardé par le visiteur qui l'a trouvé (parcours QR code) ─────
insert into org_intakes (org_id, code, title, description, found_location, found_at,
                         finder_name, finder_email, held_by, status,
                         public_visible, public_label)
select o.id, v.code, v.title, v.descr, v.place, (current_date - v.days_ago)::date,
       v.finder, v.femail, 'finder', 'pending', true, v.label
  from organizations o,
       (values
         ('DO-3104', 'Silver bracelet with a small charm', 'Charm details kept out of the public listing — they are the proof of ownership.', 'Parking lot, near the main entrance', 2, 'J. Rivera', 'demo-finder1@example.com', 'Jewelry')
       ) as v(code, title, descr, place, days_ago, finder, femail, label)
 where o.slug = 'demo-organization';

-- ── 4. Déclarations de perte reçues par la page publique ────────────────────
insert into org_lost_reports (org_id, code, title, description, lost_location, lost_at,
                              name, email, phone, status)
select o.id, v.code, v.title, v.descr, v.place, (current_date - v.days_ago)::date,
       v.name, v.email, v.phone, 'open'
  from organizations o,
       (values
         ('L-51208', 'Phone in a dark blue case', 'Screen cracked in the top corner, the lock screen is a photo of a dog.', 'Shop or café',              12, 'M. Chen',   'demo-visitor1@example.com', null),
         ('L-51219', 'Grey toy rabbit',           'Soft toy, one ear sewn back on. My son is very attached to it.',         'Family area',                  2, 'A. Brooks', 'demo-visitor2@example.com', '(555) 010-2286'),
         ('L-51230', 'Black umbrella',            'Compact, wooden handle.',                                                'Not sure, maybe the coat check',  1, 'P. Novak',  'demo-visitor3@example.com', null)
       ) as v(code, title, descr, place, days_ago, name, email, phone)
 where o.slug = 'demo-organization';

-- ── 5. Journal de deux objets ───────────────────────────────────────────────
insert into org_item_events (org_id, item_id, type, note, actor_email, created_at)
select f.org_id, f.id::text, v.type, v.note, 'desk@demo-center.example', now() - (v.hours_ago || ' hours')::interval
  from found_items f
  join organizations o on o.id = f.org_id
       cross join (values
         ('created',        'Handed in by shop staff', 288),
         ('claim_received', 'Visitor described the cracked corner and the dog photo on the lock screen — matches. Asked to bring a photo ID.', 30),
         ('note',           'Pickup scheduled at the Guest Services desk.', 5)
       ) as v(type, note, hours_ago)
 where o.slug = 'demo-organization'
   and f.title = 'Smartphone in a dark case';

insert into org_item_events (org_id, item_id, type, note, actor_email, created_at)
select f.org_id, f.id::text, v.type, v.note, 'desk@demo-center.example', now() - (v.hours_ago || ' hours')::interval
  from found_items f
  join organizations o on o.id = f.org_id
       cross join (values
         ('created',  'Found by security during the closing round', 600),
         ('returned', 'Returned to its owner · ID checked', 432)
       ) as v(type, note, hours_ago)
 where o.slug = 'demo-organization'
   and f.title = 'Grey suede bifold wallet';

-- ── 6. Vérification ─────────────────────────────────────────────────────────
select o.slug, o.name, o.type, o.verified, o.auto_match, o.city, o.public_listing, o.short_code,
       (select count(*) from found_items f where f.org_id = o.id)      as objets,
       (select count(*) from org_intakes i where i.org_id = o.id)      as signalements,
       (select count(*) from org_lost_reports l where l.org_id = o.id) as pertes_declarees
  from organizations o
 where o.slug = 'demo-organization';
