-- Schéma initial Sega DB (V1) : schéma Postgres isolé `sega` sur le projet Supabase partagé.

create schema if not exists sega;

create type sega.categorie_objet as enum (
  'sg-1000',
  'master-system',
  'mega-drive',
  'game-gear',
  'mega-cd-32x',
  'saturn',
  'dreamcast',
  'arcade',
  'multi'
);

create type sega.ere_sega as enum (
  'sonic',
  'yakuza',
  'phantasy-star',
  'shining',
  'persona-atlus',
  'virtua',
  'streets-of-rage',
  'shinobi',
  'arcade-classics',
  'autre'
);

create type sega.marche as enum ('JAP', 'US', 'EU');

create type sega.role_compte as enum ('proprietaire', 'collectionneur');

create table sega.profils (
  user_id uuid primary key references auth.users (id) on delete cascade,
  pseudo text not null check (char_length(trim(pseudo)) > 0),
  role sega.role_compte not null default 'collectionneur',
  cree_le timestamptz not null default now()
);

create table sega.objets (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 140
  ),
  categorie sega.categorie_objet not null,
  ere sega.ere_sega not null,
  marche sega.marche not null,
  titre text not null check (char_length(trim(titre)) > 0),
  titre_original text,
  editeur text,
  edition text,
  numero integer check (numero is null or numero > 0),
  annee integer check (annee is null or (annee between 1966 and 2100)),
  date_sortie date,
  reference text,
  details text,
  lien_officiel text check (
    lien_officiel is null or lien_officiel ~* '^https?://'
  ),
  image_path text check (
    image_path is null or image_path ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ),
  image_url text check (
    image_url is null or image_url ~* '^https?://'
  ),
  cree_le timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index objets_categorie_idx on sega.objets (categorie);
create index objets_ere_idx on sega.objets (ere);
create index objets_marche_idx on sega.objets (marche);
create index objets_annee_idx on sega.objets (annee);

create table sega.possessions (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  objet_id uuid not null references sega.objets (id) on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (user_id, objet_id)
);

create table sega.souhaits (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  objet_id uuid not null references sega.objets (id) on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (user_id, objet_id)
);

create or replace function sega.est_proprietaire()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from sega.profils
    where user_id = auth.uid()
      and role = 'proprietaire'
  );
$$;

-- Exclusion mutuelle : cocher « Je l'ai » retire de la liste de souhaits et inversement.
create or replace function sega.retirer_souhait_si_possede()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from sega.souhaits
  where user_id = new.user_id
    and objet_id = new.objet_id;
  return new;
end;
$$;

create trigger possessions_retire_souhait
after insert on sega.possessions
for each row
execute function sega.retirer_souhait_si_possede();

create or replace function sega.retirer_possession_si_souhaite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from sega.possessions
  where user_id = new.user_id
    and objet_id = new.objet_id;
  return new;
end;
$$;

create trigger souhaits_retire_possession
after insert on sega.souhaits
for each row
execute function sega.retirer_possession_si_souhaite();

-- Droits de schéma et de tables.
grant usage on schema sega to anon, authenticated, service_role;

revoke all on sega.profils from anon;
revoke all on sega.possessions from anon;
revoke all on sega.souhaits from anon;

grant select on sega.objets to anon, authenticated;
grant insert, update, delete on sega.objets to authenticated;
grant select on sega.profils to authenticated;
grant select, insert, delete on sega.possessions to authenticated;
grant select, insert, delete on sega.souhaits to authenticated;

grant all on all tables in schema sega to service_role;
grant execute on function sega.est_proprietaire() to anon, authenticated, service_role;

-- Row Level Security.
alter table sega.objets enable row level security;
alter table sega.profils enable row level security;
alter table sega.possessions enable row level security;
alter table sega.souhaits enable row level security;

create policy "objets_lecture_publique"
  on sega.objets for select
  to anon, authenticated
  using (true);

create policy "objets_insertion_proprietaire"
  on sega.objets for insert
  to authenticated
  with check (sega.est_proprietaire());

create policy "objets_modification_proprietaire"
  on sega.objets for update
  to authenticated
  using (sega.est_proprietaire())
  with check (sega.est_proprietaire());

create policy "objets_suppression_proprietaire"
  on sega.objets for delete
  to authenticated
  using (sega.est_proprietaire());

create policy "profils_lecture_soi"
  on sega.profils for select
  to authenticated
  using (user_id = auth.uid());

create policy "possessions_lecture_soi"
  on sega.possessions for select
  to authenticated
  using (user_id = auth.uid());

create policy "possessions_insertion_soi"
  on sega.possessions for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "possessions_suppression_soi"
  on sega.possessions for delete
  to authenticated
  using (user_id = auth.uid());

create policy "souhaits_lecture_soi"
  on sega.souhaits for select
  to authenticated
  using (user_id = auth.uid());

create policy "souhaits_insertion_soi"
  on sega.souhaits for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "souhaits_suppression_soi"
  on sega.souhaits for delete
  to authenticated
  using (user_id = auth.uid());

-- Bucket Storage public dédié aux visuels et jaquettes Sega DB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'sega-visuels',
  'sega-visuels',
  true,
  6291456,
  array['image/webp', 'image/jpeg', 'image/png', 'image/avif']
)
on conflict (id) do nothing;

create policy "sega_visuels_lecture_publique"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'sega-visuels');

create policy "sega_visuels_insertion_proprietaire"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'sega-visuels' and sega.est_proprietaire());

create policy "sega_visuels_modification_proprietaire"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'sega-visuels' and sega.est_proprietaire())
  with check (bucket_id = 'sega-visuels' and sega.est_proprietaire());

create policy "sega_visuels_suppression_proprietaire"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'sega-visuels' and sega.est_proprietaire());
