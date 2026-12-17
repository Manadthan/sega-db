-- Sorties régionales (JAP / US / PAL) : une ligne par jeu et par région où il est sorti
-- (pas de ligne = pas sorti dans cette région), avec le titre, la date, la référence et la jaquette
-- propres à la région. `sega.objets.marche` reste la région par défaut du jeu (première sortie connue),
-- `sega.objets.image_path` sa jaquette par défaut.
-- Les cases « Je l'ai » et « Liste de souhaits » portent désormais sur une version régionale.

create table sega.sorties (
  objet_id uuid not null references sega.objets (id) on delete cascade,
  region sega.marche not null,
  titre text check (titre is null or char_length(btrim(titre)) between 1 and 300),
  date_sortie date,
  reference text check (reference is null or char_length(btrim(reference)) between 1 and 80),
  image_path text check (
    image_path is null or image_path ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ),
  source text check (source is null or source in ('catalogue', 'wikipedia', 'libretro', 'manuel')),
  updated_at timestamptz not null default now(),
  primary key (objet_id, region)
);

create index sorties_region_idx on sega.sorties (region);

-- Chaque jeu est au moins sorti dans sa région par défaut.
insert into sega.sorties (objet_id, region, date_sortie, reference, source)
select id, marche, date_sortie, reference, 'catalogue'
from sega.objets
on conflict do nothing;

grant select on sega.sorties to anon, authenticated;
grant insert, update, delete on sega.sorties to authenticated;
grant all on sega.sorties to service_role;

alter table sega.sorties enable row level security;

create policy "sorties_lecture_publique"
  on sega.sorties for select
  to anon, authenticated
  using (true);

create policy "sorties_insertion_proprietaire"
  on sega.sorties for insert
  to authenticated
  with check (sega.est_proprietaire());

create policy "sorties_modification_proprietaire"
  on sega.sorties for update
  to authenticated
  using (sega.est_proprietaire())
  with check (sega.est_proprietaire());

create policy "sorties_suppression_proprietaire"
  on sega.sorties for delete
  to authenticated
  using (sega.est_proprietaire());

-- Possessions et souhaits par version régionale : les cases existantes vont à la région par défaut du jeu.
alter table sega.possessions add column region sega.marche;
update sega.possessions p set region = o.marche from sega.objets o where o.id = p.objet_id;
alter table sega.possessions
  alter column region set not null,
  drop constraint possessions_pkey,
  add primary key (user_id, objet_id, region);

alter table sega.souhaits add column region sega.marche;
update sega.souhaits s set region = o.marche from sega.objets o where o.id = s.objet_id;
alter table sega.souhaits
  alter column region set not null,
  drop constraint souhaits_pkey,
  add primary key (user_id, objet_id, region);

-- Exclusion mutuelle par version : cocher « Je l'ai » retire la même version des souhaits et inversement.
create or replace function sega.retirer_souhait_si_possede()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from sega.souhaits
  where user_id = new.user_id
    and objet_id = new.objet_id
    and region = new.region;
  return new;
end;
$$;

create or replace function sega.retirer_possession_si_souhaite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from sega.possessions
  where user_id = new.user_id
    and objet_id = new.objet_id
    and region = new.region;
  return new;
end;
$$;
