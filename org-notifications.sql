-- org-notifications.sql — préférence d'e-mail de chaque établissement.
--   each  : un e-mail par réclamation (comportement d'origine, par défaut)
--   daily : un seul e-mail par jour, s'il y a du nouveau (/api/org-digest)
--   off   : rien par e-mail, tout dans le portail
-- À exécuter AVANT de déployer : lib/orgAuth.ts lit cette colonne à chaque
-- connexion au portail. Relançable sans risque.
alter table organizations
  add column if not exists notify_mode text not null default 'each';
alter table organizations drop constraint if exists organizations_notify_mode_check;
alter table organizations add constraint organizations_notify_mode_check
  check (notify_mode in ('each', 'daily', 'off'));
alter table organizations
  add column if not exists notify_digest_at timestamptz;

select notify_mode, count(*) from organizations group by notify_mode;
