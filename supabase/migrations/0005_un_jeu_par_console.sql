-- Un jeu par console : chaque objet porte désormais UNE console (`sega.objets.console`).
-- Les jeux « multiplateforme » (catégorie `multi`, consoles listées dans `edition` : « PS4 / Switch / PC »)
-- sont éclatés en une ligne par console. La ligne d'origine garde son identifiant (et donc les cases déjà
-- cochées) pour la première console de la liste ; les autres consoles reçoivent une nouvelle ligne.
-- Une console Sega (Dreamcast, Saturn, Mega Drive…) rejoint sa plateforme ; si le jeu y existe déjà
-- (même titre, même console), aucune ligne n'est créée en double.
-- La catégorie `multi` regroupe ensuite les consoles non-Sega (« Autres consoles » dans l'interface).

alter table sega.objets add column console text;

-- Consoles des plateformes Sega.
update sega.objets
set console = case categorie
  when 'sg-1000' then 'SG-1000'
  when 'master-system' then 'Master System'
  when 'mega-drive' then 'Mega Drive'
  when 'game-gear' then case when edition = 'Game Gear Micro' then 'Game Gear Micro' else 'Game Gear' end
  when 'mega-cd-32x' then case
    when edition = '32X' then '32X'
    when edition = 'Mega-CD / 32X' then 'Mega-CD 32X'
    else 'Mega-CD'
  end
  when 'saturn' then 'Saturn'
  when 'dreamcast' then 'Dreamcast'
  when 'arcade' then 'Arcade'
end
where categorie <> 'multi';

-- Nom de console harmonisé (« Sega Saturn » → « Saturn »).
create function pg_temp.console_normalisee(brut text)
returns text
language sql
immutable
as $$
  select case btrim(brut)
    when 'Sega Saturn' then 'Saturn'
    when 'IBM PC' then 'PC'
    else btrim(brut)
  end;
$$;

-- Plateforme Sega d'une console, `multi` pour les autres.
create function pg_temp.categorie_console(c text)
returns sega.categorie_objet
language sql
immutable
as $$
  select case c
    when 'SG-1000' then 'sg-1000'
    when 'Master System' then 'master-system'
    when 'Mega Drive' then 'mega-drive'
    when 'Game Gear' then 'game-gear'
    when 'Mega-CD' then 'mega-cd-32x'
    when '32X' then 'mega-cd-32x'
    when 'Saturn' then 'saturn'
    when 'Dreamcast' then 'dreamcast'
    else 'multi'
  end::sega.categorie_objet;
$$;

-- Suffixe d'adresse d'une console : celui des plateformes Sega existantes, sinon le nom en minuscules.
create function pg_temp.suffixe_console(c text)
returns text
language sql
immutable
as $$
  select case c
    when 'SG-1000' then 'sg1000'
    when 'Master System' then 'ms'
    when 'Mega Drive' then 'md'
    when 'Game Gear' then 'gg'
    when 'Mega-CD' then 'mcd'
    when '32X' then '32x'
    when 'Saturn' then 'sat'
    when 'Dreamcast' then 'dc'
    when 'Xbox Series X|S' then 'xbox-series'
    else btrim(regexp_replace(lower(c), '[^a-z0-9]+', '-', 'g'), '-')
  end;
$$;

-- Clé de comparaison d'un titre (sans casse, accents ni ponctuation).
create function pg_temp.cle_titre(t text)
returns text
language sql
immutable
as $$
  select regexp_replace(lower(translate(t,
    'àâäáãéèêëíìîïóòôöõúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn')), '[^a-z0-9]+', '', 'g');
$$;

do $$
declare
  r record;
  c text;
  consoles text[];
  gardees text[];
  base text;
  nouveau_slug text;
  doublon uuid;
  premiere boolean;
begin
  for r in select * from sega.objets where categorie = 'multi' order by slug loop
    -- Consoles de la liste, sans doublon, dans l'ordre d'origine.
    select coalesce(array_agg(nom order by ordre), '{}')
    into consoles
    from (
      select pg_temp.console_normalisee(p) as nom, min(n) as ordre
      from regexp_split_to_table(coalesce(r.edition, ''), '\s+/\s+') with ordinality as t(p, n)
      where btrim(p) <> ''
      group by 1
    ) x;
    if cardinality(consoles) = 0 then
      consoles := array['PC'];
    end if;

    -- Consoles Sega où le jeu existe déjà : pas de doublon, les cases cochées y sont reportées.
    gardees := '{}';
    foreach c in array consoles loop
      select o.id into doublon
      from sega.objets o
      where o.id <> r.id
        and o.categorie <> 'multi'
        and o.console = c
        and pg_temp.cle_titre(o.titre) = pg_temp.cle_titre(r.titre)
      limit 1;
      if doublon is null then
        gardees := gardees || c;
      end if;
    end loop;

    if cardinality(gardees) = 0 then
      -- Toutes les versions existent déjà : la ligne multi disparaît, ses cases vont à la première.
      select o.id into doublon
      from sega.objets o
      where o.id <> r.id and o.console = consoles[1]
        and pg_temp.cle_titre(o.titre) = pg_temp.cle_titre(r.titre)
      limit 1;
      insert into sega.possessions (user_id, objet_id, cree_le)
        select user_id, doublon, cree_le from sega.possessions where objet_id = r.id
        on conflict do nothing;
      insert into sega.souhaits (user_id, objet_id, cree_le)
        select user_id, doublon, cree_le from sega.souhaits where objet_id = r.id
          and not exists (
            select 1 from sega.possessions p where p.user_id = sega.souhaits.user_id and p.objet_id = doublon
          )
        on conflict do nothing;
      delete from sega.objets where id = r.id;
      continue;
    end if;

    base := regexp_replace(r.slug, '-multi$', '');
    premiere := true;
    foreach c in array gardees loop
      nouveau_slug := left(base, 140 - char_length(pg_temp.suffixe_console(c)) - 3)
        || '-' || pg_temp.suffixe_console(c);
      if exists (select 1 from sega.objets where slug = nouveau_slug and id <> r.id) then
        nouveau_slug := nouveau_slug || '-2';
      end if;

      if premiere then
        update sega.objets
        set slug = nouveau_slug,
            console = c,
            edition = c,
            categorie = pg_temp.categorie_console(c),
            details = nullif(regexp_replace(coalesce(details, ''), '\s*·?\s*Plateformes : .*$', ''), ''),
            updated_at = now()
        where id = r.id;
        premiere := false;
      else
        insert into sega.objets (
          slug, categorie, ere, marche, titre, titre_original, developpeur, editeur, edition, console,
          numero, annee, date_sortie, reference, details, lien_officiel, image_path, image_url
        ) values (
          nouveau_slug, pg_temp.categorie_console(c), r.ere, r.marche, r.titre, r.titre_original,
          r.developpeur, r.editeur, c, c, r.numero, r.annee, r.date_sortie, null,
          nullif(regexp_replace(coalesce(r.details, ''), '\s*·?\s*Plateformes : .*$', ''), ''),
          r.lien_officiel, null, null
        );
      end if;
    end loop;
  end loop;
end;
$$;

-- Un objet hors plateforme Sega sans console reconnue (ajout manuel) : sa console est son édition.
update sega.objets set console = coalesce(nullif(btrim(edition), ''), 'Autre') where console is null;

alter table sega.objets
  alter column console set not null,
  add constraint objets_console_non_vide check (char_length(btrim(console)) between 1 and 60);

create index objets_console_idx on sega.objets (console);
