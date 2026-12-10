-- portail-comptes-test.sql — retire les pages publiques des comptes de TEST.
-- « Arizona police » (Tucson) et « Demo » (New York) étaient validés : leurs
-- pages publiques étaient en ligne et indexables, et la première se présentait
-- comme le service d'objets trouvés d'une vraie police.
-- Réversible : verified = true les remet en ligne. Rien n'est supprimé.
update organizations set verified = false, public_listing = false
 where slug in ('arizona-police-tucson', 'test-new-york');

select slug, name, verified, public_listing from organizations
 where slug in ('arizona-police-tucson', 'test-new-york');
