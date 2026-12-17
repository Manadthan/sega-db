// Bases No-Intro / Redump de libretro-database et miniatures libretro-thumbnails : versions régionales d'un
// jeu (nom, région, référence) et adresse de leur boîte. Pur et sans import : lu par scripts/regions-jaquettes.mjs.

import { cleTitre, type RegionSortie } from "./wikitable.ts";

export type EntreeDat = {
  /** Nom complet No-Intro / Redump : `Sonic The Hedgehog (USA, Europe)`. */
  nom: string;
  /** Titre sans les parenthèses : `Sonic The Hedgehog`. */
  titre: string;
  regions: RegionSortie[];
  /** Le nom ne cite qu'une seule de nos régions (boîte propre à la région). */
  exclusive: boolean;
  reference: string | null;
};

/** Dépôt libretro-thumbnails et fichier .dat (dossier de libretro-database/metadat) de chaque console. */
export const SOURCES_LIBRETRO: Record<
  string,
  { depot: string; dat: string | null }
> = {
  "SG-1000": { depot: "Sega_-_SG-1000", dat: "no-intro/Sega - SG-1000.dat" },
  "Master System": {
    depot: "Sega_-_Master_System_-_Mark_III",
    dat: "no-intro/Sega - Master System - Mark III.dat",
  },
  "Mega Drive": {
    depot: "Sega_-_Mega_Drive_-_Genesis",
    dat: "no-intro/Sega - Mega Drive - Genesis.dat",
  },
  "Game Gear": {
    depot: "Sega_-_Game_Gear",
    dat: "no-intro/Sega - Game Gear.dat",
  },
  "Mega-CD": {
    depot: "Sega_-_Mega-CD_-_Sega_CD",
    dat: "redump/Sega - Mega-CD - Sega CD.dat",
  },
  "32X": { depot: "Sega_-_32X", dat: "no-intro/Sega - 32X.dat" },
  Saturn: { depot: "Sega_-_Saturn", dat: "redump/Sega - Saturn.dat" },
  Dreamcast: { depot: "Sega_-_Dreamcast", dat: "redump/Sega - Dreamcast.dat" },
  PS1: { depot: "Sony_-_PlayStation", dat: "redump/Sony - PlayStation.dat" },
  PS2: {
    depot: "Sony_-_PlayStation_2",
    dat: "redump/Sony - PlayStation 2.dat",
  },
  PS3: {
    depot: "Sony_-_PlayStation_3",
    dat: "redump/Sony - PlayStation 3.dat",
  },
  PSP: {
    depot: "Sony_-_PlayStation_Portable",
    dat: "no-intro/Sony - PlayStation Portable.dat",
  },
  "PS Vita": {
    depot: "Sony_-_PlayStation_Vita",
    dat: "no-intro/Sony - PlayStation Vita.dat",
  },
  Xbox: { depot: "Microsoft_-_Xbox", dat: "redump/Microsoft - Xbox.dat" },
  "Xbox 360": {
    depot: "Microsoft_-_Xbox_360",
    dat: "redump/Microsoft - Xbox 360.dat",
  },
  GameCube: {
    depot: "Nintendo_-_GameCube",
    dat: "redump/Nintendo - GameCube.dat",
  },
  Wii: { depot: "Nintendo_-_Wii", dat: "redump/Nintendo - Wii.dat" },
  "Wii U": { depot: "Nintendo_-_Wii_U", dat: null },
  DS: {
    depot: "Nintendo_-_Nintendo_DS",
    dat: "no-intro/Nintendo - Nintendo DS.dat",
  },
  "3DS": {
    depot: "Nintendo_-_Nintendo_3DS",
    dat: "no-intro/Nintendo - Nintendo 3DS.dat",
  },
  GBA: {
    depot: "Nintendo_-_Game_Boy_Advance",
    dat: "no-intro/Nintendo - Game Boy Advance.dat",
  },
  GBC: {
    depot: "Nintendo_-_Game_Boy_Color",
    dat: "no-intro/Nintendo - Game Boy Color.dat",
  },
  "Atari 2600": { depot: "Atari_-_2600", dat: "no-intro/Atari - 2600.dat" },
  "Atari 5200": { depot: "Atari_-_5200", dat: "no-intro/Atari - 5200.dat" },
  ColecoVision: {
    depot: "Coleco_-_ColecoVision",
    dat: "no-intro/Coleco - ColecoVision.dat",
  },
  MSX: { depot: "Microsoft_-_MSX", dat: "no-intro/Microsoft - MSX.dat" },
  "Commodore 64": {
    depot: "Commodore_-_64",
    dat: "no-intro/Commodore - 64.dat",
  },
  "Neo Geo Pocket Color": {
    depot: "SNK_-_Neo_Geo_Pocket_Color",
    dat: "no-intro/SNK - Neo Geo Pocket Color.dat",
  },
  "PC Engine": {
    depot: "NEC_-_PC_Engine_-_TurboGrafx_16",
    dat: "no-intro/NEC - PC Engine - TurboGrafx 16.dat",
  },
  "WonderSwan Color": {
    depot: "Bandai_-_WonderSwan_Color",
    dat: "no-intro/Bandai - WonderSwan Color.dat",
  },
};

const PAYS_PAL = new Set([
  "Europe",
  "UK",
  "France",
  "Germany",
  "Spain",
  "Italy",
  "Netherlands",
  "Sweden",
  "Australia",
  "Scandinavia",
  "Portugal",
  "Greece",
  "Denmark",
  "Norway",
  "Finland",
  "Austria",
  "Switzerland",
  "Belgium",
  "Poland",
  "Russia",
  "New Zealand",
]);

/** Versions écartées : prototypes, démos, pirates, rééditions dématérialisées… */
const EXCLUS =
  /\((Beta|Proto|Demo|Sample|Pirate|Unl|Aftermarket|Hack|Kiosk|Promo|Program|Debug|Virtual Console|Switch Online|Steam|Collection|Tech Demo|Possible Proto)[^)]*\)/i;

/** Régions d'un nom No-Intro : `(USA, Europe)` → US + EU, `(World)` → les trois. */
export function regionsDuNom(nom: string): RegionSortie[] {
  const groupe =
    /\(([^()]*(?:Japan|USA|Europe|World|Australia|UK|France|Germany|Spain|Italy|Asia|Korea|Brazil)[^()]*)\)/.exec(
      nom,
    );
  if (!groupe) return [];
  const regions = new Set<RegionSortie>();
  for (const pays of (groupe[1] ?? "").split(/,\s*/)) {
    if (pays === "World") {
      regions.add("JAP");
      regions.add("US");
      regions.add("EU");
    } else if (pays === "Japan") regions.add("JAP");
    else if (pays === "USA" || pays === "Canada") regions.add("US");
    else if (PAYS_PAL.has(pays)) regions.add("EU");
  }
  return [...regions];
}

/** Entrées d'un fichier .dat (clrmamepro) utiles au catalogue. */
export function lireDat(texte: string): EntreeDat[] {
  const entrees: EntreeDat[] = [];
  for (const bloc of texte.split(/\ngame \(/).slice(1)) {
    const nom = /^\s*name "((?:[^"\\]|\\.)*)"/m.exec(bloc)?.[1];
    if (!nom || EXCLUS.test(nom)) continue;
    const regions = regionsDuNom(nom);
    if (regions.length === 0) continue;
    const serie =
      /^\s*serial "([^"]+)"/m.exec(bloc)?.[1]?.split(/,\s*/)[0]?.trim() ?? null;
    entrees.push({
      nom: nom.replace(/\s*\((Disc|Disk) [^)]*\)/gi, ""),
      titre: nom.replace(/\s*\([^)]*\)|\s*\[[^\]]*\]/g, "").trim(),
      regions,
      exclusive: regions.length === 1 && !/\(World\)/.test(nom),
      reference: serie && serie.length <= 40 ? serie : null,
    });
  }
  return entrees;
}

/** Index des entrées par clé de titre (et par titre sans sous-titre, pour « Shinobi III - Return… »). */
export function indexerDat(
  entrees: readonly EntreeDat[],
): Map<string, EntreeDat[]> {
  const index = new Map<string, EntreeDat[]>();
  for (const e of entrees) {
    const cle = cleTitre(e.titre);
    if (!cle) continue;
    const liste = index.get(cle) ?? [];
    liste.push(e);
    index.set(cle, liste);
  }
  return index;
}

/** Préférence d'une entrée pour la boîte d'une région : exclusive, sans révision, sans langue ajoutée. */
function rang(e: EntreeDat): number {
  return (
    (e.exclusive ? 0 : 10) +
    (/\(Rev /.test(e.nom) ? 2 : 0) +
    (/\(En[,)]|\(Ja\)/.test(e.nom) ? 1 : 0) +
    e.nom.length / 1000
  );
}

/** Entrées candidates pour la boîte d'une région, de la plus propre à la région à la plus générale. */
export function candidatsRegion(
  entrees: readonly EntreeDat[],
  region: RegionSortie,
): EntreeDat[] {
  return entrees
    .filter((e) => e.regions.includes(region))
    .sort((a, b) => rang(a) - rang(b));
}

/** Nom de fichier libretro-thumbnails d'une entrée : caractères interdits (& * : < > ? | barres) remplacés par « _ ». */
export function nomMiniature(nom: string): string {
  return `${nom.replace(/[&*/:`<>?\\|]/g, "_")}.png`;
}

/** Adresse brute (raw.githubusercontent.com) de la boîte d'une entrée. */
export function urlBoite(depot: string, nom: string): string {
  return `https://raw.githubusercontent.com/libretro-thumbnails/${depot}/master/Named_Boxarts/${encodeURIComponent(nomMiniature(nom))}`;
}
