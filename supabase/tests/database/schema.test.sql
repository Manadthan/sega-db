-- Tests pgTAP du socle Sega DB (schéma dédié `sega`) : tables, droits, RLS, un jeu par console,
-- sorties régionales (JAP / US / PAL) et cases cochées par version.
begin;
create extension if not exists pgtap with schema extensions;
select plan(48);

select has_table('sega', 'objets', 'table sega.objets');
select has_column('sega', 'objets', 'developpeur', 'colonne developpeur sur sega.objets');
select has_column('sega', 'objets', 'console', 'colonne console sur sega.objets');
select has_table('sega', 'profils', 'table sega.profils');
select has_table('sega', 'possessions', 'table sega.possessions');
select has_table('sega', 'souhaits', 'table sega.souhaits');
select has_table('sega', 'sorties', 'table sega.sorties');
select is((select count(*)::int from sega.objets), 2934, '2934 jeux : un par console');
select ok((select count(*)::int from sega.objets where developpeur is not null) > 1000, 'plus de 1000 jeux ont un développeur renseigné');
select is((select count(*)::int from sega.objets where categorie = 'sg-1000'), 64, '64 jeux SG-1000');
select is((select count(*)::int from sega.objets where categorie = 'master-system'), 184, '184 jeux Master System');
select is((select count(*)::int from sega.objets where categorie = 'mega-drive'), 254, '254 jeux Mega Drive');
select is((select count(*)::int from sega.objets where categorie = 'game-gear'), 172, '172 jeux Game Gear');
select is((select count(*)::int from sega.objets where categorie = 'mega-cd-32x'), 70, '70 jeux Mega-CD / 32X');
select is((select count(*)::int from sega.objets where categorie = 'saturn'), 164, '164 jeux Sega Saturn');
select is((select count(*)::int from sega.objets where categorie = 'dreamcast'), 93, '93 jeux Dreamcast');
select is((select count(*)::int from sega.objets where categorie = 'arcade'), 758, '758 jeux Arcade');
select is((select count(*)::int from sega.objets where categorie = 'multi'), 1175, '1175 jeux sur les autres consoles');

-- Un jeu par console : plus aucune liste « PS4 / Switch » dans console.
select is_empty($$select slug from sega.objets where console like '% / %'$$, 'une seule console par jeu');
select results_eq(
  $$select console from sega.objets where titre = 'Sonic Mania' order by console$$,
  $$values ('PC'), ('PS4'), ('Switch'), ('Xbox One')$$,
  'Sonic Mania : un jeu par console'
);
select is(
  (select count(*)::int from sega.objets where titre = 'Congo Bongo' and console = 'SG-1000'),
  1,
  'la version SG-1000 déjà au catalogue n''est pas créée en double'
);
select is_empty(
  $$select o.slug from sega.objets o where not exists (select 1 from sega.sorties s where s.objet_id = o.id)$$,
  'chaque jeu est sorti dans au moins une région'
);
select ok(
  (select count(*)::int from sega.objets o
   where (select count(*) from sega.sorties s where s.objet_id = o.id) >= 2) > 500,
  'plus de 500 jeux sortis dans plusieurs régions'
);
select is(
  (select s.titre from sega.sorties s join sega.objets o on o.id = s.objet_id
   where o.slug = 'streets-of-rage-md' and s.region = 'JAP'),
  'Bare Knuckle: Ikari no Tetsuken',
  'titre japonais de Streets of Rage'
);
select is(
  (select array_agg(s.region::text order by s.region) from sega.sorties s
   join sega.objets o on o.id = s.objet_id where o.slug = 'virtua-fighter-arcade'),
  array['JAP', 'US', 'EU'],
  'arcade : Virtua Fighter sorti au Japon, aux États-Unis et en Europe'
);
select ok(
  (select count(*)::int from sega.sorties s join sega.objets o on o.id = s.objet_id
   where o.console = 'PS4' and s.date_sortie = date '2021-09-24'
     and o.slug = 'lost-judgment-ps4') = 3,
  'jeu récent : date sans région = sortie mondiale (Lost Judgment PS4)'
);
select is(
  (select count(*)::int from sega.sorties s join sega.objets o on o.id = s.objet_id
   where o.slug = 'persona-5-royal-switch' and s.date_sortie = date '2022-10-21'),
  3,
  'Switch : régions lues dans Wikidata (Persona 5 Royal)'
);
select is(
  (select public from storage.buckets where id = 'sega-visuels'),
  true,
  'bucket public sega-visuels créé'
);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'proprietaire@test.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'autre@test.local');
insert into sega.profils (user_id, pseudo, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'Patron', 'proprietaire'),
  ('00000000-0000-0000-0000-0000000000b2', 'Tails', 'collectionneur');

-- Le propriétaire coche des versions régionales et peut ajouter un objet.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated"}';
select lives_ok(
  $$insert into sega.possessions (objet_id, region) select id, 'US' from sega.objets where slug = 'sonic-the-hedgehog-md'$$,
  'le propriétaire coche la version US d''un jeu'
);
select lives_ok(
  $$insert into sega.possessions (objet_id, region) select id, 'JAP' from sega.objets where slug = 'sonic-the-hedgehog-md'$$,
  'il coche aussi la version JAP du même jeu'
);
select throws_ok(
  $$insert into sega.possessions (objet_id, region) select id, 'US' from sega.objets where slug = 'sonic-the-hedgehog-md'$$,
  '23505', null, 'une version ne se coche qu''une fois'
);
select throws_ok(
  $$insert into sega.possessions (objet_id) select id from sega.objets where slug = 'sonic-the-hedgehog-md'$$,
  '23502', null, 'une case cochée porte toujours sur une région'
);
select lives_ok(
  $$insert into sega.objets (slug, categorie, console, ere, marche, titre, editeur, annee, image_path, lien_officiel)
    values ('periscope-arcade-1966', 'arcade', 'Arcade', 'arcade-classics', 'JAP', 'Periscope', 'SEGA', 1966, 'periscope-v1', 'https://www.sega.jp/')$$,
  'le propriétaire peut ajouter un jeu (dès 1966) avec visuel et lien officiel'
);
select lives_ok(
  $$insert into sega.sorties (objet_id, region, titre, image_path, source)
    select id, 'JAP', 'Periscope', 'periscope-arcade-1966-jap-v1', 'manuel' from sega.objets where slug = 'periscope-arcade-1966'$$,
  'le propriétaire ajoute une sortie régionale avec sa jaquette'
);
select throws_ok(
  $$insert into sega.objets (slug, categorie, console, ere, marche, titre, image_path)
    values ('visuel-invalide', 'mega-drive', 'Mega Drive', 'sonic', 'JAP', 'Invalide', '../hack')$$,
  '23514', null, 'image_path rejette les chemins hors format'
);
select throws_ok(
  $$insert into sega.objets (slug, categorie, console, ere, marche, titre, lien_officiel)
    values ('lien-invalide', 'mega-drive', 'Mega Drive', 'sonic', 'JAP', 'Invalide', 'javascript:alert(1)')$$,
  '23514', null, 'lien_officiel exige http(s)://'
);

-- Mettre une version en liste de souhaits retire la possession de cette version seulement.
select lives_ok(
  $$insert into sega.souhaits (objet_id, region) select id, 'US' from sega.objets where slug = 'sonic-the-hedgehog-md'$$,
  'le propriétaire ajoute la version US en liste de souhaits'
);
select results_eq(
  $$select region::text from sega.possessions order by region$$,
  $$values ('JAP')$$,
  'la version US quitte les possessions, la version JAP reste'
);
-- Re-cocher « Je l'ai » retire la version de la liste de souhaits.
select lives_ok(
  $$insert into sega.possessions (objet_id, region) select id, 'US' from sega.objets where slug = 'sonic-the-hedgehog-md'$$,
  're-cocher une version fonctionne'
);
select is_empty('select * from sega.souhaits', 'cocher une version la retire de la liste de souhaits');
-- Un second jeu reste en liste de souhaits pour tester l'isolation RLS.
insert into sega.souhaits (objet_id, region)
  select id, 'JAP' from sega.objets where slug = 'periscope-arcade-1966';

-- Un autre compte ne peut ni voir les possessions/souhaits du propriétaire ni modifier le catalogue.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b2", "role": "authenticated"}';
select is_empty('select * from sega.possessions', 'un autre compte ne voit pas les possessions');
select is_empty('select * from sega.souhaits', 'un autre compte ne voit pas les souhaits');
select throws_ok(
  $$insert into sega.objets (slug, categorie, console, ere, marche, titre)
    values ('objet-interdit', 'dreamcast', 'Dreamcast', 'sonic', 'JAP', 'Interdit')$$,
  '42501', null, 'un collectionneur ne peut pas écrire dans objets'
);
select throws_ok(
  $$insert into sega.sorties (objet_id, region) select id, 'EU' from sega.objets where slug = 'periscope-arcade-1966'$$,
  '42501', null, 'un collectionneur ne peut pas écrire dans sorties'
);

-- Un visiteur voit le catalogue et les sorties mais ne peut pas lire les possessions ni les souhaits.
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select is((select count(*)::int from sega.objets), 2935, 'un visiteur lit le catalogue public');
select ok((select count(*)::int from sega.sorties) > 2935, 'un visiteur lit les sorties régionales');
select throws_ok(
  $$select * from sega.possessions$$,
  '42501', null, 'un visiteur n''a aucun accès à sega.possessions'
);
select throws_ok(
  $$select * from sega.souhaits$$,
  '42501', null, 'un visiteur n''a aucun accès à sega.souhaits'
);

select * from finish();
rollback;
