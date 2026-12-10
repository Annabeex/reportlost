-- org-support-chat.sql — conversation entre l'administrateur d'un établissement
-- et l'équipe ReportLost (questions, bugs, demandes d'intégration).
-- À exécuter AVANT de déployer. Relançable sans risque.
--
-- Lue et écrite uniquement par le serveur (clé service_role) :
--   /api/org/support         côté établissement (administrateurs seulement)
--   /api/admin/org-support   côté ReportLost (mot de passe admin)
-- La protection par ligne est activée sans aucune règle : la clé publique du
-- site ne peut ni lire ni écrire cette table.

create table if not exists org_support_messages (
  id           bigserial primary key,
  org_id       uuid not null references organizations(id) on delete cascade,
  author       text not null check (author in ('org', 'reportlost')),
  author_email text,
  kind         text check (kind is null or kind in ('question', 'bug', 'integration')),
  body         text not null check (char_length(body) between 1 and 4000),
  page         text,
  created_at   timestamptz not null default now(),
  read_at      timestamptz          -- lu par l'autre côté
);

create index if not exists org_support_messages_org_idx
  on org_support_messages (org_id, created_at);

alter table org_support_messages enable row level security;

select count(*) as messages from org_support_messages;
