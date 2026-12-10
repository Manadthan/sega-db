import type { Database } from "@/types/database";

export type CategorieObjet = Database["sega"]["Enums"]["categorie_objet"];
export type EreSega = Database["sega"]["Enums"]["ere_sega"];
export type Marche = Database["sega"]["Enums"]["marche"];

export const CATEGORIES: readonly {
  valeur: CategorieObjet;
  libelle: string;
  court: string;
}[] = [
  { valeur: "sg-1000", libelle: "SG-1000", court: "SG-1000" },
  { valeur: "master-system", libelle: "Master System", court: "Master System" },
  { valeur: "mega-drive", libelle: "Mega Drive", court: "Mega Drive" },
  { valeur: "game-gear", libelle: "Game Gear", court: "Game Gear" },
  { valeur: "mega-cd-32x", libelle: "Mega-CD / 32X", court: "Mega-CD / 32X" },
  { valeur: "saturn", libelle: "Sega Saturn", court: "Saturn" },
  { valeur: "dreamcast", libelle: "Dreamcast", court: "Dreamcast" },
  { valeur: "arcade", libelle: "Arcade", court: "Arcade" },
  { valeur: "multi", libelle: "Multiplateforme", court: "Multi" },
];

export const ERES: readonly { valeur: EreSega; libelle: string }[] = [
  { valeur: "sonic", libelle: "Sonic" },
  { valeur: "yakuza", libelle: "Yakuza / Like a Dragon" },
  { valeur: "phantasy-star", libelle: "Phantasy Star" },
  { valeur: "shining", libelle: "Shining" },
  { valeur: "persona-atlus", libelle: "Persona / Atlus" },
  { valeur: "virtua", libelle: "Virtua" },
  { valeur: "streets-of-rage", libelle: "Streets of Rage" },
  { valeur: "shinobi", libelle: "Shinobi" },
  { valeur: "arcade-classics", libelle: "Classiques Arcade" },
  { valeur: "autre", libelle: "Autres licences" },
];

export const MARCHES: readonly { valeur: Marche; libelle: string }[] = [
  { valeur: "JAP", libelle: "Japon" },
  { valeur: "US", libelle: "États-Unis" },
  { valeur: "EU", libelle: "Europe" },
];

export type ObjetCatalogue = {
  id: string;
  slug: string;
  categorie: CategorieObjet;
  ere: EreSega;
  marche: Marche;
  titre: string;
  titreOriginal: string | null;
  developpeur: string | null;
  editeur: string | null;
  edition: string | null;
  numero: number | null;
  annee: number | null;
  dateSortie: string | null;
  reference: string | null;
  details: string | null;
  lienOfficiel: string | null;
  imagePath: string | null;
  imageUrl: string | null;
};

export const libelleCategorie = (c: CategorieObjet) =>
  CATEGORIES.find((x) => x.valeur === c)?.libelle ?? c;

export const libelleEre = (e: EreSega) =>
  ERES.find((x) => x.valeur === e)?.libelle ?? e;

export const libelleMarche = (m: Marche) =>
  MARCHES.find((x) => x.valeur === m)?.libelle ?? m;

const FORMAT_DATE_FR = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Formate une date ISO (`YYYY-MM-DD`) en français (`23 juin 1991`). */
export function formaterDateSortie(iso: string | null): string | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return FORMAT_DATE_FR.format(date);
}
