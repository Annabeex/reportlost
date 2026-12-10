-- demo-campus-photos.sql — vraies photos sur 7 objets de la démo campus.
-- Les photos sont dans le site lui-même (public/images/*-campus.*) : aucune
-- dépendance à un autre compte. Elles ne s'affichent que dans le tableau de
-- bord de démo (/campus/demo) ; la page publique ne montre jamais de photo.
-- Les objets sont désignés par leur référence (ordre fixe de demo-campus.sql).
-- Relançable sans risque. Repris à la fin de demo-campus.sql.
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

select org_ref, title, public_label, image_url
  from found_items
 where org_id = (select id from organizations where slug = 'demo-campus-safety')
 order by org_ref;
