# Sega DB

Base de référence et suivi de collection **Sega**, construite avec la même méthode SDLC et la même stack que [`nintendo-db`](https://github.com/Manadthan/nintendo-db) et [`dragonball-db`](https://github.com/Manadthan/dragonball-db).

## 9 plateformes natives

- **SG-1000** (`sg-1000`)
- **Master System** (`master-system`)
- **Mega Drive** (`mega-drive`)
- **Game Gear** (`game-gear`)
- **Mega-CD / 32X** (`mega-cd-32x`)
- **Sega Saturn** (`saturn`)
- **Dreamcast** (`dreamcast`)
- **Arcade** (`arcade`)
- **Multiplateforme** (`multi`)

## Base de données partagée avec `mon-site-sdlc`

Pour rester dans la limite gratuite Supabase (2 projets actifs), `sega-db` partage le projet Supabase de `mon-site-sdlc` en utilisant un **schéma Postgres isolé `sega`** :
1. Dans Supabase (`mon-site-sdlc`) → **Settings → Data API → Exposed schemas**, ajouter `sega`.
2. Dans GitHub (`sega-db`) → **Settings → Secrets → Actions**, renseigner `SUPABASE_ACCESS_TOKEN` et `SUPABASE_PROJECT_REF` (les mêmes que `mon-site-sdlc`) : le workflow `deploy-db.yml` applique les migrations dans `sega` sans toucher celles de `mon-site-sdlc`.
3. Dans Vercel (`sega-db`), reprendre les mêmes `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` et `SUPABASE_SECRET_KEY` que `mon-site-sdlc`, et définir `SUIVI_API_TOKEN`.

## Connexion à `mon-site-sdlc`

Expose nativement **`GET /api/suivi`** (`Authorization: Bearer <SUIVI_API_TOKEN>`) : il suffit de renseigner `SEGA_DB_URL` et `SEGA_DB_TOKEN` sur Vercel dans `mon-site-sdlc` (avec le même jeton que `SUIVI_API_TOKEN` ici) pour lier n'importe quelle URL filtrée.
