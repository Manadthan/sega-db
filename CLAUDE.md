# CLAUDE.md — Sega DB

Lu au début de chaque session. Résume le projet, la stack et les règles SDLC (identiques à `nintendo-db` et `dragonball-db`).

## Objectif

Base de référence et suivi de collection **Sega** couvrant 9 plateformes natives :
- `sg-1000` — SG-1000
- `master-system` — Master System
- `mega-drive` — Mega Drive
- `game-gear` — Game Gear
- `mega-cd-32x` — Mega-CD / 32X
- `saturn` — Sega Saturn
- `dreamcast` — Dreamcast
- `arcade` — Arcade
- `multi` — Autres consoles (PS4, Switch, PC, Xbox…)

**Un jeu par console** : chaque objet porte une seule console (`sega.objets.console`, filtre `?console=`). Les anciens jeux « multiplateforme » ont été éclatés (migration 0005).

**Régions JAP / US / PAL** : `sega.sorties` (une ligne par jeu et par région où il est sorti ; pas de ligne = pas sorti) avec titre, date, référence et jaquette propres à la région. `sega.objets.marche` = région par défaut. Les cases « Je l'ai » / « Liste de souhaits » portent sur une **version** (`possessions` et `souhaits` ont une colonne `region`). Fiche : bascule JAP / US / PAL (`?region=pal`) ; catalogue : `?marche=` garde les jeux sortis dans la région et montre leur jaquette régionale.

Compatible nativement avec `mon-site-sdlc` via le contrat **`GET /api/suivi`** (`Authorization: Bearer <SUIVI_API_TOKEN>`).
Partage le projet Supabase de **`mon-site-sdlc`** via un schéma Postgres dédié **`sega`** (zéro conflit avec `public` et zéro impact sur les migrations de `mon-site-sdlc`).
Mobile-first **iPhone 12 mini** (375 × 812), interface en **français**, thème clair/sombre automatique + bascule.

## Règles de travail (SDLC)

- **Jamais de commit ni push direct sur `main`.** Branche `feat/...` / `fix/...` → Conventional Commits → PR avec lien de prévisualisation Vercel (`https://sega-db-git-<branche>-manadthan.vercel.app`) → revue du propriétaire → merge par le propriétaire uniquement.
- Le propriétaire travaille depuis un **iPhone 12 mini** : réponses courtes, pas de commandes locales à lui faire taper.
- Prettier uniquement sur les `.ts`/`.tsx` modifiés (jamais sur `docs/*.md`).
- Le schéma évolue uniquement par `supabase/migrations/` (déployées via `.github/workflows/deploy-db.yml` dans `sega.schema_migrations`) ; `src/types/database.ts` est vérifié en CI contre `supabase gen types typescript --schema sega | prettier`.
- Aucun secret dans le dépôt.

## Stack et commandes

Next.js 16 (App Router, TypeScript strict) · Tailwind 4 · Supabase (schéma `sega` + RLS) · Vitest · Playwright · Vercel (`cdg1`).

```
npm run dev        # serveur local
npm run check      # lint + typecheck + tests unitaires
npm run build      # build de production
npm run e2e        # Playwright 375 × 812
npm run db:start   # base Supabase locale (Docker)
npm run db:test    # tests pgTAP
npm run db:types   # régénérer src/types/database.ts après une migration
node scripts/regions-jaquettes.mjs --catalogue export.tsv --cache /dossier --migration 00NN_xxx.sql  # régions + jaquettes régionales (depuis la session ; Node 22 : --experimental-strip-types) ; n'écrit que les lignes absentes des migrations précédentes
node scripts/importer-visuels.mjs --ecrire  # images → bucket (tâche GitHub « Import des visuels », après chaque déploiement du schéma)
```

Données des régions et jaquettes : listes Wikipédia par console Sega, bases No-Intro / Redump de libretro-database, boîtes libretro-thumbnails, infobox Wikipédia des jeux récents (une date sans région = sortie mondiale), Wikidata (dates par plateforme et lieu, source « wikidata ») et tableau « Sega Ages » pour ceux qui restent, base MAME pour l'arcade (régions des versions des ROM, approximatives ; affiches libretro-thumbnails « MAME »). Analyse pure et testée dans `src/lib/regions/` (lue par le script) ; jaquettes régionales listées dans `scripts/data/jaquettes-regions.json`, jaquettes par défaut dans `scripts/data/visuels-catalogue.json`.
