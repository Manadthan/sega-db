// Régions (JAP / US / PAL) et jaquettes régionales du catalogue Sega DB, depuis la session Claude.
//
// Sources, toutes publiques :
//   - listes Wikipédia par console Sega (« List of Sega Genesis games »…) : régions, dates, titres régionaux ;
//   - bases No-Intro / Redump de libretro-database : versions régionales et références (consoles à disque) ;
//   - libretro-thumbnails : boîte de chaque version régionale (Named_Boxarts) ;
//   - articles Wikipédia des jeux récents (PS4, Switch, PC…) : régions de l'infobox et image par défaut.
//
// Usage (Node 24, ou Node 22 avec --experimental-strip-types) :
//   node scripts/regions-jaquettes.mjs --catalogue catalogue.tsv --cache /dossier/cache --migration 0008_xxx.sql
// catalogue.tsv : id, slug, titre, console, categorie, marche, annee, titre_original (export de sega.objets).
// Écrit : la migration nommée (seulement les lignes absentes des migrations précédentes : une migration
// appliquée ne se modifie jamais), scripts/data/jaquettes-regions.json, les visuels par défaut ajoutés à
// scripts/data/visuels-catalogue.json, et un rapport dans le cache.
//   - Wikidata (dates P577 par plateforme et lieu) et tableau « Sega Ages » pour les jeux récents restants ;
//   - arcade : versions des ROM de la base MAME (régions, approximatif) et affiches libretro-thumbnails.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  cleTitre,
  lireInfobox,
  lireListeJeux,
  lireTableauJaponMonde,
  nomFichierWiki,
} from "../src/lib/regions/wikitable.ts";
import { choisirElement, plateformesCitees, sortiesWikidata } from "../src/lib/regions/wikidata.ts";
import {
  candidatsRegion,
  indexerDat,
  lireDat,
  SOURCES_LIBRETRO,
  urlBoite,
} from "../src/lib/regions/libretro.ts";
import {
  affichesArcade,
  DEPOT_MAME,
  indexerMame,
  lireDatMame,
  regionsVersion,
  versionsArcade,
} from "../src/lib/regions/arcade.ts";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");
const AGENT = "sega-db-catalogue/1.0 (personal collection site)";
const REGIONS = ["JAP", "US", "EU"];

const arg = (nom) => {
  const i = process.argv.indexOf(nom);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const CATALOGUE = arg("--catalogue");
const CACHE = arg("--cache");
const MIGRATION = arg("--migration");
if (!CATALOGUE || !CACHE || !MIGRATION) {
  console.error(
    "Usage : node scripts/regions-jaquettes.mjs --catalogue catalogue.tsv --cache /dossier --migration 0008_xxx.sql",
  );
  process.exit(1);
}
mkdirSync(CACHE, { recursive: true });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Téléchargement texte gardé dans le cache (les sources ne sont lues qu'une fois). */
async function texteEnCache(nom, url, attente = 0) {
  const fichier = join(CACHE, nom.replace(/[^A-Za-z0-9._-]+/g, "_"));
  if (existsSync(fichier)) return readFileSync(fichier, "utf8");
  for (let essai = 1; essai <= 4; essai++) {
    const res = await fetch(url, { headers: { "User-Agent": AGENT } }).catch(() => null);
    if (res?.status === 404) {
      writeFileSync(fichier, "");
      return "";
    }
    if (res?.ok) {
      const texte = await res.text();
      writeFileSync(fichier, texte);
      if (attente) await pause(attente);
      return texte;
    }
    await pause(2000 * essai);
  }
  throw new Error(`Lecture impossible : ${url}`);
}

const wikiBrut = (page, attente = 1100) =>
  texteEnCache(
    `wiki-${page}.txt`,
    `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(page.replace(/ /g, "_"))}&action=raw`,
    attente,
  );

/** Existence d'une image (HEAD) ; les liens symboliques de libretro-thumbnails sont suivis. */
const verifiees = new Map(
  existsSync(join(CACHE, "images.json"))
    ? Object.entries(JSON.parse(readFileSync(join(CACHE, "images.json"), "utf8")))
    : [],
);
async function imageExiste(url, profondeur = 0) {
  if (verifiees.has(url)) return verifiees.get(url);
  let resultat = null;
  for (let essai = 1; essai <= 3; essai++) {
    const res = await fetch(url, { method: "HEAD", headers: { "User-Agent": AGENT } }).catch(() => null);
    if (!res) {
      await pause(1000 * essai);
      continue;
    }
    if (res.ok) {
      const taille = Number(res.headers.get("content-length") ?? 0);
      if (taille > 0 && taille < 1024 && profondeur < 3 && url.includes("raw.githubusercontent.com")) {
        // Lien symbolique : le contenu est le chemin relatif de la vraie image.
        const cible = (await (await fetch(url, { headers: { "User-Agent": AGENT } })).text()).trim();
        const dossier = url.slice(0, url.lastIndexOf("/") + 1);
        const suivante = new URL(cible.split("/").map(encodeURIComponent).join("/").replace(/%2E%2E/g, ".."), dossier).href;
        resultat = await imageExiste(suivante, profondeur + 1);
      } else if (taille >= 1024) resultat = url;
    }
    break;
  }
  verifiees.set(url, resultat);
  return resultat;
}

async function enParallele(elements, travail, concurrence = 12) {
  let i = 0;
  await Promise.all(
    Array.from({ length: concurrence }, async () => {
      while (i < elements.length) {
        const e = elements[i++];
        await travail(e);
      }
    }),
  );
}

// 1. Catalogue.
const catalogue = readFileSync(CATALOGUE, "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => {
    const [id, slug, titre, console, categorie, marche, annee, titreOriginal] = l.split("\t");
    return { id, slug, titre, console, categorie, marche, annee: annee ? Number(annee) : null, titreOriginal };
  });

// 2. Listes Wikipédia des consoles Sega.
const LISTES = {
  "SG-1000": "List of SG-1000 games",
  "Master System": "List of Master System games",
  "Mega Drive": "List of Sega Genesis games",
  "Game Gear": "List of Game Gear games",
  "Mega-CD": "List of Sega CD games",
  "32X": "List of 32X games",
  Saturn: "List of Sega Saturn games",
  Dreamcast: "List of Dreamcast games",
};
const indexWiki = {};
for (const [console, page] of Object.entries(LISTES)) {
  const index = new Map();
  for (const ligne of lireListeJeux(await wikiBrut(page))) {
    for (const t of ligne.titres) {
      const cle = cleTitre(t.titre);
      if (!cle) continue;
      index.set(cle, [...(index.get(cle) ?? []), ligne]);
    }
  }
  indexWiki[console] = index;
}

// 3. Bases libretro des consoles présentes.
const indexDat = {};
for (const console of new Set(catalogue.map((o) => o.console))) {
  const source = SOURCES_LIBRETRO[console];
  if (!source?.dat) continue;
  const texte = await texteEnCache(
    `dat-${source.dat}`,
    `https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/${source.dat.split("/").map(encodeURIComponent).join("/")}`,
  );
  indexDat[console] = indexerDat(lireDat(texte));
}
const indexMame = indexerMame(
  lireDatMame(
    await texteEnCache("dat-mame-MAME.dat", "https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/mame/MAME.dat"),
  ),
);
const REFERENCES_FIABLES = new Set([
  "Mega-CD", "Saturn", "Dreamcast", "PS1", "PS2", "PS3", "PSP", "PS Vita", "Xbox", "Xbox 360", "GameCube", "Wii",
]);

/** Ligne Wikipédia du jeu : même titre, et l'année la plus proche quand plusieurs lignes correspondent. */
function ligneWiki(objet) {
  const lignes = indexWiki[objet.console]?.get(cleTitre(objet.titre));
  if (!lignes?.length) return null;
  const annee = (l) => Math.min(...Object.values(l.sorties).filter(Boolean).map((d) => Number(d.slice(0, 4))), 9999);
  return [...new Set(lignes)].sort((a, b) => Math.abs(annee(a) - (objet.annee ?? 0)) - Math.abs(annee(b) - (objet.annee ?? 0)))[0];
}

/** Titre régional : celui annoncé pour la région, sinon le premier titre sans région. */
function titreRegional(ligne, region) {
  return (
    ligne.titres.find((t) => t.regions.includes(region))?.titre ??
    ligne.titres.find((t) => t.regions.length === 0)?.titre ??
    null
  );
}

const visuelsExistants = JSON.parse(readFileSync(join(RACINE, "scripts/data/visuels-catalogue.json"), "utf8"));

// 4. Rapprochement.
const resultats = new Map(); // slug → { sorties: {region: {titre, date, reference, source}}, boites: {region: [urls]}, wiki: bool }
const aChercherWikipedia = [];
for (const objet of catalogue) {
  if (objet.console === "Arcade") {
    // Régions des versions MAME, ajoutées à la région par défaut (jamais retirée : approximatif).
    const versions = versionsArcade(indexMame, objet.titre, objet.annee);
    const sorties = {};
    for (const region of new Set(versions.flatMap((v) => regionsVersion(v.nom)))) {
      sorties[region] = { titre: null, date: null, reference: null, source: "libretro" };
    }
    if (Object.keys(sorties).length > 0) {
      sorties[objet.marche] ??= { titre: null, date: null, reference: null, source: "catalogue" };
    }
    resultats.set(objet.slug, {
      objet,
      sorties,
      boites: {},
      affiches: affichesArcade(versions).map((nom) => urlBoite(DEPOT_MAME, nom)),
    });
    // Article Wikipédia : affiche de l'infobox et régions du modèle {{Video game release}}.
    if (!visuelsExistants[objet.slug] || Object.keys(sorties).length === 0) aChercherWikipedia.push(objet);
    continue;
  }
  const sorties = {};
  const ligne = indexWiki[objet.console] ? ligneWiki(objet) : null;
  if (ligne) {
    for (const [region, date] of Object.entries(ligne.sorties)) {
      const titre = titreRegional(ligne, region);
      sorties[region] = {
        titre: titre && cleTitre(titre) !== cleTitre(objet.titre) ? titre : null,
        date,
        reference: null,
        source: "wikipedia",
      };
    }
  }
  const cles = new Set([cleTitre(objet.titre), ...(ligne?.titres ?? []).map((t) => cleTitre(t.titre))]);
  const entrees = [...new Set([...cles].flatMap((c) => indexDat[objet.console]?.get(c) ?? []))];
  if (!ligne) {
    for (const e of entrees) {
      for (const region of e.regions) {
        sorties[region] ??= { titre: cleTitre(e.titre) !== cleTitre(objet.titre) ? e.titre : null, date: null, reference: null, source: "libretro" };
      }
    }
  }
  const boites = {};
  for (const region of Object.keys(sorties)) {
    const candidats = candidatsRegion(entrees, region);
    if (REFERENCES_FIABLES.has(objet.console) && candidats[0]?.reference) {
      sorties[region].reference = candidats[0].reference;
    }
    const depot = SOURCES_LIBRETRO[objet.console]?.depot;
    if (depot) boites[region] = candidats.slice(0, 3).map((e) => urlBoite(depot, e.nom));
  }
  // Wii U : pas de base libretro, mais des boîtes nommées « Titre (USA) ».
  if (objet.console === "Wii U") {
    const depot = SOURCES_LIBRETRO["Wii U"].depot;
    for (const [region, pays] of [["US", "USA"], ["EU", "Europe"], ["JAP", "Japan"]]) {
      boites[region] = [urlBoite(depot, `${objet.titre.replace(/: /g, " - ")} (${pays})`)];
    }
  }
  resultats.set(objet.slug, { objet, sorties, boites });
  if (Object.keys(sorties).length === 0 && objet.categorie === "multi") aChercherWikipedia.push(objet);
}

// 5. Articles Wikipédia des jeux sans base libretro (PS4, Switch, PC…) : infobox.
async function article(titre) {
  for (const page of [`${titre} (video game)`, titre]) {
    let texte = await wikiBrut(page);
    let sauts = 0;
    while (/^#REDIRECT/i.test(texte) && sauts++ < 2) {
      const cible = /\[\[([^\]]+)\]\]/.exec(texte)?.[1];
      if (!cible || cible.includes("#")) return null;
      texte = await wikiBrut(cible);
    }
    if (/\{\{\s*Infobox video game/i.test(texte)) return texte;
  }
  return null;
}
const titresWiki = [...new Set(aChercherWikipedia.map((o) => o.titre))];
console.log(`Articles Wikipédia à lire : ${titresWiki.length}`);
const articles = new Map();
for (const [n, titre] of titresWiki.entries()) {
  articles.set(titre, await article(titre).catch(() => null));
  if (n % 50 === 49) console.log(`  ${n + 1}/${titresWiki.length}`);
}
const imagesParDefaut = new Map(); // slug → url
for (const objet of aChercherWikipedia) {
  const texte = articles.get(objet.titre);
  if (!texte) continue;
  const arcade = objet.console === "Arcade";
  const infobox = lireInfobox(texte, objet.console, { dateSansRegion: !arcade });
  if (!infobox) continue;
  const r = resultats.get(objet.slug);
  for (const [region, date] of Object.entries(infobox.sorties)) {
    r.sorties[region] = { titre: null, date, reference: null, source: "wikipedia" };
  }
  if (arcade && Object.keys(r.sorties).length > 0) {
    r.sorties[objet.marche] ??= { titre: null, date: null, reference: null, source: "catalogue" };
  }
  if (infobox.image && /\.(jpe?g|png|webp)$/i.test(infobox.image)) {
    const fichier = nomFichierWiki(infobox.image);
    const md5 = createHash("md5").update(fichier).digest("hex");
    imagesParDefaut.set(objet.slug, { fichier, md5 });
  }
}

// 5 bis. Rééditions Sega Ages sur Switch : tableau « Japanese release / Worldwide release » de l'article.
const segaAges = new Map(
  lireTableauJaponMonde(await wikiBrut("Sega Ages")).map((j) => [cleTitre(j.titre), j.sorties]),
);
for (const r of resultats.values()) {
  const { objet } = r;
  if (objet.console !== "Switch" || !/^sega ages\s*:?/i.test(objet.titre)) continue;
  const sorties = segaAges.get(cleTitre(objet.titre.replace(/^sega ages\s*:?\s*/i, "")));
  for (const [region, date] of Object.entries(sorties ?? {})) {
    r.sorties[region] = { titre: null, date, reference: null, source: "wikipedia" };
  }
}

// 5 ter. Wikidata pour les jeux des autres consoles toujours sans région (article absent, ou qui
// renvoie vers un autre jeu) : élément au nom exact, dates P577 par plateforme et par lieu.
const wikidata = (nom, parametres) =>
  texteEnCache(
    `wd-${nom}.json`,
    `https://www.wikidata.org/w/api.php?format=json&${new URLSearchParams(parametres)}`,
    800,
  ).then((t) => (t ? JSON.parse(t) : {}));
const sansRegion = [...resultats.values()].filter(
  (r) => r.objet.categorie === "multi" && Object.keys(r.sorties).length === 0,
);
console.log(`Wikidata : ${sansRegion.length} jeux à chercher`);
const elements = new Map(); // id → élément
const elementDuJeu = new Map(); // slug → id
for (const r of sansRegion) {
  let id = null;
  for (const recherche of new Set([r.objet.titre, r.objet.titre.replace(/[:\-–]+/g, " ").replace(/\s+/g, " ")])) {
    const reponse = await wikidata(`recherche-${recherche}`, {
      action: "wbsearchentities", language: "en", type: "item", limit: "7", search: recherche,
    });
    id = choisirElement(reponse.search ?? [], r.objet.titre);
    if (id) break;
  }
  if (!id) continue;
  elementDuJeu.set(r.objet.slug, id);
  if (!elements.has(id)) {
    const reponse = await wikidata(`element-${id}`, { action: "wbgetentities", ids: id, props: "claims" });
    elements.set(id, reponse.entities?.[id] ?? { id });
  }
}
const nomsPlateformes = new Map();
for (const q of new Set([...elements.values()].flatMap(plateformesCitees))) {
  // Libellé anglais, sinon libellé « mul » (commun à toutes les langues, cas de « Nintendo Switch »).
  const reponse = await wikidata(`nom-${q}`, { action: "wbgetentities", ids: q, props: "labels", languages: "en|mul" });
  const libelles = reponse.entities?.[q]?.labels ?? {};
  nomsPlateformes.set(q, (libelles.en ?? libelles.mul)?.value ?? "");
}
let trouvesWikidata = 0;
for (const r of sansRegion) {
  const id = elementDuJeu.get(r.objet.slug);
  if (!id) continue;
  const sorties = sortiesWikidata(elements.get(id), nomsPlateformes, r.objet.console);
  for (const [region, date] of Object.entries(sorties)) {
    r.sorties[region] = { titre: null, date, reference: null, source: "wikidata" };
  }
  if (Object.keys(sorties).length > 0) trouvesWikidata++;
}
console.log(`Wikidata : ${elementDuJeu.size} éléments trouvés, ${trouvesWikidata} jeux avec régions`);

// 6. Vérification des images.
const verifications = [];
for (const r of resultats.values()) {
  for (const [region, urls] of Object.entries(r.boites)) verifications.push({ r, region, urls });
}
console.log(`Boîtes régionales à vérifier : ${verifications.length}`);
let faites = 0;
await enParallele(verifications, async (v) => {
  for (const url of v.urls) {
    const finale = await imageExiste(url);
    if (finale) {
      v.r.jaquettes ??= {};
      v.r.jaquettes[v.region] = finale;
      // Une boîte trouvée prouve la sortie dans la région (versions sans liste Wikipédia).
      v.r.sorties[v.region] ??= { titre: null, date: null, reference: null, source: "libretro" };
      break;
    }
  }
  if (++faites % 500 === 0) {
    console.log(`  ${faites}/${verifications.length}`);
    writeFileSync(join(CACHE, "images.json"), JSON.stringify(Object.fromEntries(verifiees)));
  }
});
// Affiches d'arcade : seulement pour les jeux encore sans visuel.
const affiches = new Map();
const aVerifier = [...resultats.values()].filter((r) => r.affiches?.length && !visuelsExistants[r.objet.slug]);
console.log(`Affiches d'arcade à vérifier : ${aVerifier.length}`);
await enParallele(aVerifier, async (r) => {
  for (const url of r.affiches) {
    const finale = await imageExiste(url);
    if (finale) {
      affiches.set(r.objet.slug, finale);
      break;
    }
  }
});
// Image de l'infobox : fichier propre à Wikipédia en anglais (jaquettes non libres) s'il y a une page
// « File: » locale, sinon fichier de Wikimedia Commons. L'import (tâche GitHub) vérifie l'image.
const defauts = new Map();
const depotImage = new Map();
for (const [slug, { fichier, md5 }] of imagesParDefaut) {
  if (!depotImage.has(fichier)) {
    const page = await wikiBrut(`File:${fichier.replace(/_/g, " ")}`);
    depotImage.set(fichier, page.trim() ? "en" : "commons");
  }
  defauts.set(
    slug,
    `https://upload.wikimedia.org/wikipedia/${depotImage.get(fichier)}/${md5[0]}/${md5.slice(0, 2)}/${encodeURIComponent(fichier)}`,
  );
}
writeFileSync(join(CACHE, "images.json"), JSON.stringify(Object.fromEntries(verifiees)));

// 7. Écritures.
const sql = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const valeurs = [];
const regionsParSlug = [];
for (const [slug, r] of [...resultats].sort(([a], [b]) => a.localeCompare(b))) {
  const regions = REGIONS.filter((x) => r.sorties[x]);
  if (regions.length === 0) continue;
  regionsParSlug.push(`(${sql(slug)}, ${sql(`{${regions.join(",")}}`)})`);
  for (const region of regions) {
    const s = r.sorties[region];
    if (s.source === "catalogue") continue;
    valeurs.push(`(${[slug, region, s.titre, s.date, s.reference, s.source].map(sql).join(", ")})`);
  }
}
// Lignes déjà écrites par une migration précédente : retirées (une migration appliquée ne change plus).
const DOSSIER_MIGRATIONS = join(RACINE, "supabase/migrations");
const dejaEcrites = new Set(
  readdirSync(DOSSIER_MIGRATIONS)
    .filter((f) => f.endsWith(".sql") && f !== MIGRATION)
    .flatMap((f) => readFileSync(join(DOSSIER_MIGRATIONS, f), "utf8").split("\n").map((l) => l.trim().replace(/,$/, ""))),
);
const nouvelles = (lignes) => lignes.filter((l) => !dejaEcrites.has(l));
const regionsNouvelles = nouvelles(regionsParSlug);
const valeursNouvelles = nouvelles(valeurs);
console.log(`Migration ${MIGRATION} : ${regionsNouvelles.length} jeux, ${valeursNouvelles.length} sorties nouvelles`);
writeFileSync(
  join(DOSSIER_MIGRATIONS, MIGRATION),
  `-- Régions de sortie (JAP / US / PAL) du catalogue, générées par scripts/regions-jaquettes.mjs
-- (listes Wikipédia par console Sega, bases No-Intro / Redump de libretro, boîtes libretro-thumbnails,
-- infobox Wikipédia des jeux récents : une date sans région vaut pour le monde entier ; arcade : versions
-- des ROM de la base MAME, la région par défaut est gardée). Seulement ce que les migrations précédentes
-- n'ont pas déjà écrit.

-- Régions connues par jeu : la région par défaut (sega.objets.marche) qui n'en fait pas partie est
-- remplacée par la première région connue, sauf si une case cochée l'utilise déjà.
create temporary table regions_connues (slug text primary key, regions sega.marche[]);
insert into regions_connues (slug, regions) values
  ${regionsNouvelles.join(",\n  ")};

delete from sega.sorties s
using sega.objets o, regions_connues r
where s.objet_id = o.id
  and r.slug = o.slug
  and s.source = 'catalogue'
  and not (s.region = any (r.regions))
  and not exists (select 1 from sega.possessions p where p.objet_id = s.objet_id and p.region = s.region)
  and not exists (select 1 from sega.souhaits w where w.objet_id = s.objet_id and w.region = s.region);

update sega.objets o
set marche = r.regions[1], updated_at = now()
from regions_connues r
where r.slug = o.slug
  and not (o.marche = any (r.regions))
  and not exists (select 1 from sega.sorties s where s.objet_id = o.id and s.region = o.marche);

insert into sega.sorties (objet_id, region, titre, date_sortie, reference, source)
select o.id, v.region::sega.marche, v.titre, v.date_sortie::date, v.reference, v.source
from (values
  ${valeursNouvelles.join(",\n  ")}
) as v (slug, region, titre, date_sortie, reference, source)
join sega.objets o on o.slug = v.slug
on conflict (objet_id, region) do update
set titre = coalesce(sega.sorties.titre, excluded.titre),
    date_sortie = coalesce(sega.sorties.date_sortie, excluded.date_sortie),
    reference = coalesce(sega.sorties.reference, excluded.reference),
    updated_at = now();

drop table regions_connues;
`,
);

const jaquettes = {};
for (const [slug, r] of [...resultats].sort(([a], [b]) => a.localeCompare(b))) {
  if (!r.jaquettes) continue;
  jaquettes[slug] = Object.fromEntries(
    REGIONS.filter((x) => r.jaquettes[x]).map((x) => [x, { url: r.jaquettes[x], source: "libretro" }]),
  );
}
writeFileSync(join(RACINE, "scripts/data/jaquettes-regions.json"), `${JSON.stringify(jaquettes, null, 2)}\n`);

const visuels = JSON.parse(readFileSync(join(RACINE, "scripts/data/visuels-catalogue.json"), "utf8"));
let ajoutsDefaut = 0;
for (const [slug, url] of defauts) {
  if (!visuels[slug] && !jaquettes[slug]) {
    visuels[slug] = { url, source: "wikipedia" };
    ajoutsDefaut++;
  }
}
let affichesAjoutees = 0;
for (const [slug, url] of affiches) {
  if (!visuels[slug]) {
    visuels[slug] = { url, source: "libretro" };
    affichesAjoutees++;
  }
}
writeFileSync(join(RACINE, "scripts/data/visuels-catalogue.json"), `${JSON.stringify(visuels, null, 2)}\n`);

// 8. Rapport par console.
const parConsole = new Map();
for (const objet of catalogue) {
  const r = resultats.get(objet.slug);
  const c = parConsole.get(objet.console) ?? { jeux: 0, regions: 0, multi: 0, jaquette: 0 };
  c.jeux++;
  const n = r ? REGIONS.filter((x) => r.sorties[x]).length : 0;
  if (n > 0) c.regions++;
  if (n > 1) c.multi++;
  if (visuels[objet.slug] || (r?.jaquettes && Object.keys(r.jaquettes).length)) c.jaquette++;
  parConsole.set(objet.console, c);
}
const lignes = [...parConsole].sort((a, b) => b[1].jeux - a[1].jeux).map(
  ([c, v]) => `${c.padEnd(22)} ${String(v.jeux).padStart(4)} jeux · régions connues ${String(v.regions).padStart(4)} · plusieurs régions ${String(v.multi).padStart(4)} · avec jaquette ${String(v.jaquette).padStart(4)}`,
);
const total = [...parConsole.values()].reduce((s, v) => ({ jeux: s.jeux + v.jeux, jaquette: s.jaquette + v.jaquette }), { jeux: 0, jaquette: 0 });
lignes.push(`TOTAL ${total.jeux} jeux, ${total.jaquette} avec jaquette ; ${valeurs.length} sorties ; ${Object.keys(jaquettes).length} jeux avec boîtes régionales ; ${ajoutsDefaut} visuels Wikipédia ajoutés ; ${affichesAjoutees} affiches d'arcade ajoutées`);
writeFileSync(join(CACHE, "rapport.txt"), `${lignes.join("\n")}\n`);
console.log(lignes.join("\n"));
