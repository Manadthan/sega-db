import type { Marche } from "./types";

/** `?region=pal` (ou `eu`, `us`, `jap`) → région ; `null` si absente ou inconnue. */
export function regionDepuisTexte(
  texte: string | null | undefined,
): Marche | null {
  switch (texte?.trim().toLowerCase()) {
    case "jap":
    case "jp":
      return "JAP";
    case "us":
    case "na":
      return "US";
    case "pal":
    case "eu":
      return "EU";
    default:
      return null;
  }
}

/** Valeur d'adresse d'une région : `jap`, `us` ou `pal`. */
export const regionVersTexte = (region: Marche) =>
  region === "EU" ? "pal" : region.toLowerCase();
