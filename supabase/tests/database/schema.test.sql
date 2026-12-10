-- Tests pgTAP du socle Sega DB (schéma dédié `sega`) : tables, droits, RLS et possessions privées.
begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

select has_table('sega', 'objets', 'table sega.objets');
select has_column('sega', 'objets', 'developpeur', 'colonne developpeur sur sega.objets');
select has_table('sega', 'profils', 'table sega.profils');
select has_table('sega', 'possessions', 'table sega.possessions');
select has_table('sega', 'souhaits', 'table sega.souhaits');
select is((select count(*)::int from sega.objets), 2504, '2504 jeux Sega répartis sur les 9 plateformes');
select ok((select count(*)::int from sega.objets where developpeur is not null) > 1000, 'plus de 1000 jeux ont un développeur renseigné');
select is((select count(*)::int from sega.objets where categorie = 'sg-1000'), 64, '64 jeux SG-1000');
select is((select count(*)::int from sega.objets where categorie = 'master-system'), 184, '184 jeux Master System');
select is((select count(*)::int from sega.objets where categorie = 'mega-drive'), 254, '254 jeux Mega Drive');
select is((select count(*)::int from sega.objets where categorie = 'game-gear'), 172, '172 jeux Game Gear');
select is((select count(*)::int from sega.objets where categorie = 'mega-cd-32x'), 70, '70 jeux Mega-CD / 32X');
select is((select count(*)::int from sega.objets where categorie = 'saturn'), 164, '164 jeux Sega Saturn');
select is((select count(*)::int from sega.objets where categorie = 'dreamcast'), 93, '93 jeux Dreamcast');
select is((select count(*)::int from sega.objets where categorie = 'arcade'), 758, '758 jeux Arcade');
select is((select count(*)::int from sega.objets where categorie = 'multi'), 745, '745 jeux Multiplateforme');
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

-- Le propriétaire coche un objet et peut ajouter un objet.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated"}';
select lives_ok(
  $$insert into sega.possessions (objet_id) select id from sega.objets where slug = 'sonic-the-hedgehog-md'$$,
  'le propriétaire coche un jeu'
);
select throws_ok(
  $$insert into sega.possessions (objet_id) select id from sega.objets where slug = 'sonic-the-hedgehog-md'$$,
  '23505', null, 'un jeu ne se coche qu''une fois'
);
select lives_ok(
  $$insert into sega.objets (slug, categorie, ere, marche, titre, editeur, annee, image_path, lien_officiel)
    values ('periscope-arcade-1966', 'arcade', 'arcade-classics', 'JAP', 'Periscope', 'SEGA', 1966, 'periscope-v1', 'https://www.sega.jp/')$$,
  'le propriétaire peut ajouter un jeu (dès 1966) avec visuel et lien officiel'
);
select throws_ok(
  $$insert into sega.objets (slug, categorie, ere, marche, titre, image_path)
    values ('visuel-invalide', 'mega-drive', 'sonic', 'JAP', 'Invalide', '../hack')$$,
  '23514', null, 'image_path rejette les chemins hors format'
);
select throws_ok(
  $$insert into sega.objets (slug, categorie, ere, marche, titre, lien_officiel)
    values ('lien-invalide', 'mega-drive', 'sonic', 'JAP', 'Invalide', 'javascript:alert(1)')$$,
  '23514', null, 'lien_officiel exige http(s)://'
);

-- Le propriétaire ajoute le jeu en liste de souhaits : cela retire automatiquement sa possession.
select lives_ok(
  $$insert into sega.souhaits (objet_id) select id from sega.objets where slug = 'sonic-the-hedgehog-md'$$,
  'le propriétaire ajoute un jeu en liste de souhaits'
);
select is_empty('select * from sega.possessions', 'ajouter en liste de souhaits retire la possession');
select throws_ok(
  $$insert into sega.souhaits (objet_id) select id from sega.objets where slug = 'sonic-the-hedgehog-md'$$,
  '23505', null, 'un jeu ne s''ajoute qu''une fois en liste de souhaits'
);
-- Re-cocher « Je l'ai » retire automatiquement de la liste de souhaits.
select lives_ok(
  $$insert into sega.possessions (objet_id) select id from sega.objets where slug = 'sonic-the-hedgehog-md'$$,
  're-cocher un jeu fonctionne'
);
select is_empty('select * from sega.souhaits', 'cocher un jeu le retire de la liste de souhaits');
-- Un second jeu reste en liste de souhaits pour tester l'isolation RLS.
insert into sega.souhaits (objet_id)
  select id from sega.objets where slug = 'periscope-arcade-1966';

-- Un autre compte ne peut ni voir les possessions/souhaits du propriétaire ni modifier le catalogue.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b2", "role": "authenticated"}';
select is_empty('select * from sega.possessions', 'un autre compte ne voit pas les possessions');
select is_empty('select * from sega.souhaits', 'un autre compte ne voit pas les souhaits');
select throws_ok(
  $$insert into sega.objets (slug, categorie, ere, marche, titre)
    values ('objet-interdit', 'dreamcast', 'sonic', 'JAP', 'Interdit')$$,
  '42501', null, 'un collectionneur ne peut pas écrire dans objets'
);

-- Un visiteur voit le catalogue public mais ne peut pas lire les possessions ni les souhaits.
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select is((select count(*)::int from sega.objets), 2505, 'un visiteur lit le catalogue public');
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
