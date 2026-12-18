-- Source « wikidata » pour les sorties régionales : dates de publication de Wikidata (P577 avec
-- plateforme et lieu), utilisées quand l'article Wikipédia d'un jeu récent manque ou renvoie vers
-- un autre jeu (scripts/regions-jaquettes.mjs).
alter table sega.sorties drop constraint sorties_source_check;
alter table sega.sorties add constraint sorties_source_check
  check (source is null or source in ('catalogue', 'wikipedia', 'wikidata', 'libretro', 'manuel'));
