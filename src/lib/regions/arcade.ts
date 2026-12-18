// Jeux d'arcade Sega dans la base MAME de libretro-database (metadat/mame/MAME.dat) : régions déduites
// des versions des ROM (« Japan », « US », « World »…) et affiches (Named_Boxarts du dépôt
// libretro-thumbnails « MAME »). Approximatif par nature (choix du 18/12/2026) : une version absente
// de MAME ne prouve pas que le jeu n'est pas sorti. Pur et sans import : lu par scripts/regions-jaquettes.mjs.

import { cleTitre, type RegionSortie } from "./wikitable.ts";

export type JeuMame = {
  /** Description MAME : `After Burner II (Japan)`, nom des miniatures libretro. */
  nom: string;
  annee: number | null;
  developpeur: string;
};

export const DEPOT_MAME = "MAME";

/** Versions sans intérêt : jeux de console en borne, copies pirates, prototypes, tests en salle. */
const EXCLUS_ARCADE =
  /mega-tech|mega play|playchoice|bootleg|hack|prototype|\bproto\b|location test|\bdemo\b/i;

export function lireDatMame(texte: string): JeuMame[] {
  const jeux: JeuMame[] = [];
  for (const bloc of texte.split(/\n(?=game \()/)) {
    const nom = /^\s*name "([^"]+)"/m.exec(bloc)?.[1];
    if (!nom || !bloc.startsWith("game (")) continue;
    const annee = Number(/^\s*year "(\d{4})/m.exec(bloc)?.[1]);
    jeux.push({
      nom,
      annee: Number.isFinite(annee) && annee > 0 ? annee : null,
      developpeur: /^\s*developer "([^"]*)"/m.exec(bloc)?.[1] ?? "",
    });
  }
  return jeux;
}

/** Titre sans les précisions de version : `Out Run (sitdown/upright, Rev B)` → `Out Run`. */
export function titreMame(nom: string): string {
  return nom.replace(/\s*\(.*$/, "").trim();
}

const PAYS: Record<string, RegionSortie[]> = {
  japan: ["JAP"],
  us: ["US"],
  usa: ["US"],
  "north america": ["US"],
  europe: ["EU"],
  uk: ["EU"],
  germany: ["EU"],
  france: ["EU"],
  italy: ["EU"],
  spain: ["EU"],
  world: ["JAP", "US", "EU"],
};

/** Régions citées par une version : `Daytona USA (Japan, Revision A)` → JAP. */
export function regionsVersion(nom: string): RegionSortie[] {
  const regions = new Set<RegionSortie>();
  for (const [, contenu] of nom.matchAll(/\(([^)]*)\)/g)) {
    for (const mot of (contenu ?? "").split(/\s*[,/]\s*/)) {
      for (const r of PAYS[mot.trim().toLowerCase()] ?? []) regions.add(r);
    }
  }
  return (["JAP", "US", "EU"] as const).filter((r) => regions.has(r));
}

/** Jeux Sega de MAME rangés par titre comparable. */
export function indexerMame(jeux: JeuMame[]): Map<string, JeuMame[]> {
  const index = new Map<string, JeuMame[]>();
  for (const jeu of jeux) {
    if (!/\bsega\b/i.test(jeu.developpeur) || EXCLUS_ARCADE.test(jeu.nom)) {
      continue;
    }
    const cle = cleTitre(titreMame(jeu.nom));
    if (cle) index.set(cle, [...(index.get(cle) ?? []), jeu]);
  }
  return index;
}

/** Versions MAME d'un jeu du catalogue : même titre, année à deux ans près quand les deux sont connues. */
export function versionsArcade(
  index: Map<string, JeuMame[]>,
  titre: string,
  annee: number | null,
): JeuMame[] {
  return (index.get(cleTitre(titre)) ?? []).filter(
    (j) => annee === null || j.annee === null || Math.abs(j.annee - annee) <= 2,
  );
}

/** Affiches à essayer, la version la plus simple d'abord (souvent la version mère de MAME). */
export function affichesArcade(versions: JeuMame[], maximum = 4): string[] {
  return [...new Set(versions.map((v) => v.nom))]
    .sort((a, b) => a.length - b.length || a.localeCompare(b))
    .slice(0, maximum);
}
