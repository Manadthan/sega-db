// Import des visuels officiels du catalogue Sega DB vers le bucket public `sega-visuels` (WebP 300w + 680w,
// idempotent) :
//   - jaquette par défaut d'un jeu (sega.objets.image_path) : scripts/data/visuels-catalogue.json ;
//   - jaquette de chaque version régionale (sega.sorties.image_path) : scripts/data/jaquettes-regions.json
//     (boîtes libretro-thumbnails, générées par scripts/regions-jaquettes.mjs).
//
// Usages :
//   node scripts/importer-visuels.mjs --ecrire
//   node scripts/importer-visuels.mjs --ecrire --forcer
//
// Variables requises :
//   SUPABASE_URL (ou SUPABASE_PROJECT_REF) + SUPABASE_SECRET_KEY (ou SUPABASE_ACCESS_TOKEN via API Management)

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const BUCKET = "sega-visuels";
const TAILLES = [300, 680];
const __dirname = dirname(fileURLToPath(import.meta.url));
const SOURCES = JSON.parse(
  readFileSync(join(__dirname, "data/visuels-catalogue.json"), "utf8"),
);
const SOURCES_REGIONS = JSON.parse(
  readFileSync(join(__dirname, "data/jaquettes-regions.json"), "utf8"),
);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// Wikimedia refuse les rafales (HTTP 429) : un appel par seconde au plus, tous travailleurs confondus.
const INTERVALLE_PAR_HOTE = { "upload.wikimedia.org": 1000 };
const prochainAppel = new Map();
const ESSAIS = 5;

async function attendreSonTour(url) {
  const hote = new URL(url).host;
  const intervalle = INTERVALLE_PAR_HOTE[hote];
  if (!intervalle) return;
  const maintenant = Date.now();
  const tour = Math.max(maintenant, prochainAppel.get(hote) ?? 0);
  prochainAppel.set(hote, tour + intervalle);
  if (tour > maintenant) await pause(tour - maintenant);
}

// Attente avant un nouvel essai : Retry-After du serveur pour un 429 (60 s au plus), sinon de plus en plus longue.
function attenteAvantEssai(res, essai) {
  if (res.status === 429) {
    const secondes = Number(res.headers?.get?.("retry-after"));
    if (Number.isFinite(secondes) && secondes > 0) return Math.min(secondes, 60) * 1000;
    return Math.min(5000 * 2 ** (essai - 1), 60_000);
  }
  return 1000 * essai;
}

async function resoudreConfigSupabase() {
  const ref = process.env.SUPABASE_PROJECT_REF?.trim();
  const url = (
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    (ref ? `https://${ref}.supabase.co` : "")
  ).replace(/\/+$/, "");

  let secretKey = process.env.SUPABASE_SECRET_KEY?.trim() || "";
  if (!secretKey && ref && process.env.SUPABASE_ACCESS_TOKEN?.trim()) {
    const res = await fetch(
      `https://api.supabase.com/v1/projects/${ref}/api-keys?reveal=true`,
      {
        headers: {
          Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN.trim()}`,
        },
      },
    );
    if (!res.ok) {
      throw new Error(`API Management Supabase (api-keys) HTTP ${res.status}`);
    }
    const cles = await res.json();
    const cle =
      cles.find((k) => k.type === "secret" && k.api_key) ??
      cles.find((k) => k.name === "service_role" && k.api_key);
    secretKey = cle?.api_key ?? "";
    if (secretKey && process.env.GITHUB_ACTIONS === "true") {
      console.log(`::add-mask::${secretKey}`);
    }
  }

  if (!url || !secretKey) {
    throw new Error(
      "Variables Supabase requises : SUPABASE_URL (ou SUPABASE_PROJECT_REF) et SUPABASE_SECRET_KEY (ou SUPABASE_ACCESS_TOKEN).",
    );
  }
  return { url, secretKey };
}

async function telechargerVisuel(slug, source, profondeur = 0) {
  let dernierErreur = "aucune source";
  for (let essai = 1; essai <= ESSAIS; essai++) {
    await attendreSonTour(source.url);
    const res = await fetch(source.url, {
      headers: {
        "User-Agent": "sega-db/1.0 (https://github.com/Manadthan/sega-db)",
      },
      signal: AbortSignal.timeout(20_000),
    }).catch((e) => ({ ok: false, status: e.message }));
    if (!res.ok) {
      dernierErreur = `HTTP ${res.status}`;
      if (res.status === 404) break;
      if (essai < ESSAIS) await pause(attenteAvantEssai(res, essai));
      continue;
    }
    let octets = Buffer.from(await res.arrayBuffer());
    // Lien symbolique de libretro-thumbnails : le contenu est le chemin relatif de la vraie image.
    if (
      octets.length < 1024 &&
      profondeur < 3 &&
      source.url.includes("raw.githubusercontent.com")
    ) {
      const cible = octets.toString("utf8").trim();
      if (/\.(png|jpe?g)$/i.test(cible)) {
        const dossier = source.url.slice(0, source.url.lastIndexOf("/") + 1);
        const url = new URL(
          cible.split("/").map((p) => (p === ".." ? p : encodeURIComponent(p))).join("/"),
          dossier,
        ).href;
        return telechargerVisuel(slug, { ...source, url }, profondeur + 1);
      }
    }
    if (source.rognerBlanc) {
      octets = await sharp(octets)
        .trim({ background: "#ffffff", threshold: 20 })
        .png()
        .toBuffer();
    }
    const meta = await sharp(octets)
      .metadata()
      .catch(() => null);
    if (
      !meta?.width ||
      !meta?.height ||
      meta.width < 100 ||
      meta.height < 100
    ) {
      dernierErreur = `dimensions invalides ${meta?.width}×${meta?.height}`;
      break;
    }
    return { octets, width: meta.width, height: meta.height };
  }
  throw new Error(`${slug} : ${dernierErreur}`);
}

async function televerserAvecReessai(supabase, chemin, webp) {
  let dernierErreur = null;
  for (let essai = 1; essai <= 4; essai++) {
    const { error } = await supabase.storage.from(BUCKET).upload(chemin, webp, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: true,
    });
    if (!error) return;
    dernierErreur = error;
    if (essai < 4) await pause(1500 * essai);
  }
  throw new Error(`Upload ${chemin} : ${dernierErreur?.message}`);
}

const CONCURRENCE = 6;
const TAILLE_PAGE = 1000;

async function lireTousLesObjets(supabase) {
  const tous = [];
  for (let de = 0; ; de += TAILLE_PAGE) {
    const a = de + TAILLE_PAGE - 1;
    const { data, error } = await supabase
      .from("objets")
      .select("id, slug, image_path")
      .order("annee", { ascending: true, nullsFirst: false })
      .order("slug")
      .order("id")
      .range(de, a);
    if (error) throw new Error(`Lecture objets impossible : ${error.message}`);
    const page = data ?? [];
    tous.push(...page);
    if (page.length < TAILLE_PAGE) break;
  }
  return tous;
}

async function ecrireEnBase(forcer) {
  const { url, secretKey } = await resoudreConfigSupabase();
  const supabase = createClient(url, secretKey, {
    db: { schema: "sega" },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const objets = await lireTousLesObjets(supabase);

  const cibles = objets.filter(
    (o) => SOURCES[o.slug] && (forcer || !o.image_path),
  );
  console.log(
    `Catalogue Sega DB : ${objets.length} objet(s) en base, ${cibles.length} visuel(s) à importer (concurrence ${CONCURRENCE}).`,
  );

  const version = `v${Date.now().toString(36).slice(-5)}`;
  let importees = 0;
  let erreurs = 0;
  let curseur = 0;

  async function traiterSuivant() {
    while (curseur < cibles.length) {
      const objet = cibles[curseur++];
      try {
        const dl = await telechargerVisuel(objet.slug, SOURCES[objet.slug]);
        const base = `${objet.slug}-${version}`;

        for (const taille of TAILLES) {
          const webp = await sharp(dl.octets)
            .resize({ width: taille, withoutEnlargement: true })
            .webp({ quality: 88 })
            .toBuffer();
          await televerserAvecReessai(supabase, `${base}-${taille}.webp`, webp);
        }

        const { error: errMaj } = await supabase
          .from("objets")
          .update({ image_path: base, updated_at: new Date().toISOString() })
          .eq("id", objet.id);
        if (errMaj) {
          throw new Error(`MAJ ${objet.slug} : ${errMaj.message}`);
        }

        importees++;
        console.log(
          `[${importees}/${cibles.length}] ${objet.slug} : ${dl.width}×${dl.height} → ${base}`,
        );
      } catch (err) {
        erreurs++;
        console.error(`Erreur ${objet.slug} : ${err.message}`);
      }
      await pause(60);
    }
  }

  const travailleurs = Array.from(
    { length: Math.min(CONCURRENCE, Math.max(1, cibles.length)) },
    () => traiterSuivant(),
  );
  await Promise.all(travailleurs);

  console.log(
    `Terminé : ${importees} visuel(s) publié(s) dans ${BUCKET}, ${erreurs} erreur(s).`,
  );
  if (importees === 0 && erreurs > 0) process.exitCode = 1;
}

async function lireToutesLesSorties(supabase) {
  const toutes = [];
  for (let de = 0; ; de += TAILLE_PAGE) {
    const { data, error } = await supabase
      .from("sorties")
      .select("objet_id, region, image_path")
      .order("objet_id")
      .order("region")
      .range(de, de + TAILLE_PAGE - 1);
    if (error) throw new Error(`Lecture sorties impossible : ${error.message}`);
    toutes.push(...(data ?? []));
    if ((data ?? []).length < TAILLE_PAGE) break;
  }
  return toutes;
}

/** Jaquettes des versions régionales (JAP / US / PAL) → sega.sorties.image_path. */
async function ecrireJaquettesRegionales(forcer) {
  const { url, secretKey } = await resoudreConfigSupabase();
  const supabase = createClient(url, secretKey, {
    db: { schema: "sega" },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const slugs = new Map(
    (await lireTousLesObjets(supabase)).map((o) => [o.id, o.slug]),
  );
  const cibles = (await lireToutesLesSorties(supabase))
    .map((s) => ({ ...s, slug: slugs.get(s.objet_id) }))
    .filter(
      (s) =>
        s.slug &&
        SOURCES_REGIONS[s.slug]?.[s.region] &&
        (forcer || !s.image_path),
    );
  console.log(`Jaquettes régionales à importer : ${cibles.length}.`);

  const version = `v${Date.now().toString(36).slice(-5)}`;
  let importees = 0;
  let erreurs = 0;
  let curseur = 0;
  async function traiterSuivant() {
    while (curseur < cibles.length) {
      const sortie = cibles[curseur++];
      const nom = `${sortie.slug} ${sortie.region}`;
      try {
        const dl = await telechargerVisuel(
          nom,
          SOURCES_REGIONS[sortie.slug][sortie.region],
        );
        const base = `${sortie.slug}-${sortie.region.toLowerCase()}-${version}`;
        for (const taille of TAILLES) {
          const webp = await sharp(dl.octets)
            .resize({ width: taille, withoutEnlargement: true })
            .webp({ quality: 88 })
            .toBuffer();
          await televerserAvecReessai(supabase, `${base}-${taille}.webp`, webp);
        }
        const { error } = await supabase
          .from("sorties")
          .update({ image_path: base, updated_at: new Date().toISOString() })
          .eq("objet_id", sortie.objet_id)
          .eq("region", sortie.region);
        if (error) throw new Error(`MAJ ${nom} : ${error.message}`);
        importees++;
        if (importees % 50 === 0 || importees === cibles.length) {
          console.log(`[${importees}/${cibles.length}] ${nom} → ${base}`);
        }
      } catch (err) {
        erreurs++;
        console.error(`Erreur ${nom} : ${err.message}`);
      }
      await pause(60);
    }
  }
  await Promise.all(
    Array.from(
      { length: Math.min(CONCURRENCE, Math.max(1, cibles.length)) },
      () => traiterSuivant(),
    ),
  );
  console.log(
    `Terminé : ${importees} jaquette(s) régionale(s) publiée(s), ${erreurs} erreur(s).`,
  );
  if (importees === 0 && erreurs > 0) process.exit(1);
}

if (process.argv.includes("--ecrire")) {
  const forcer = process.argv.includes("--forcer");
  await ecrireEnBase(forcer);
  await ecrireJaquettesRegionales(forcer);
} else {
  console.error(
    "Usage : node scripts/importer-visuels.mjs --ecrire [--forcer]",
  );
  process.exit(1);
}
