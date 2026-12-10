// Import des visuels officiels du catalogue Sega DB
// (sources vérifiées dans scripts/data/visuels-catalogue.json : libretro-thumbnails, Steam, Wikipedia)
// vers le bucket public `sega-visuels` (WebP 300w + 680w, idempotent).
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
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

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

async function telechargerVisuel(slug, source) {
  let dernierErreur = "aucune source";
  for (let essai = 1; essai <= 3; essai++) {
    const res = await fetch(source.url, {
      headers: {
        "User-Agent": "sega-db/1.0 (https://github.com/Manadthan/sega-db)",
      },
      signal: AbortSignal.timeout(20_000),
    }).catch((e) => ({ ok: false, status: e.message }));
    if (!res.ok) {
      dernierErreur = `HTTP ${res.status}`;
      if (essai < 3) await pause(1000 * essai);
      continue;
    }
    let octets = Buffer.from(await res.arrayBuffer());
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
  if (importees === 0 && erreurs > 0) process.exit(1);
}

if (process.argv.includes("--ecrire")) {
  await ecrireEnBase(process.argv.includes("--forcer"));
} else {
  console.error(
    "Usage : node scripts/importer-visuels.mjs --ecrire [--forcer]",
  );
  process.exit(1);
}
