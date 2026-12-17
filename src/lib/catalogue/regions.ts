import {
  MARCHES,
  type Marche,
  type ObjetCatalogue,
  type SortieRegion,
} from "./types";

/** Version d'un jeu à afficher pour une région (carte du catalogue, fiche). */
export type VersionAffichee = {
  region: Marche;
  sorti: boolean;
  titre: string;
  dateSortie: string | null;
  reference: string | null;
  /** Jaquette à afficher (base versionnée du bucket), ou `null`. */
  imagePath: string | null;
  /** Région de la jaquette affichée quand ce n'est pas celle demandée (jaquette d'une autre version). */
  jaquetteAutreRegion: Marche | null;
};

export const sortieDe = (
  objet: Pick<ObjetCatalogue, "sorties">,
  region: Marche,
): SortieRegion | null =>
  objet.sorties.find((s) => s.region === region) ?? null;

/** Régions où le jeu est sorti, dans l'ordre JAP, US, PAL. */
export const regionsSorties = (
  objet: Pick<ObjetCatalogue, "sorties">,
): Marche[] =>
  MARCHES.map((m) => m.valeur).filter((r) => sortieDe(objet, r) !== null);

/** Région montrée par défaut : la région par défaut du jeu si elle est sortie, sinon la première sortie. */
export function regionParDefaut(
  objet: Pick<ObjetCatalogue, "sorties" | "marche">,
): Marche {
  if (sortieDe(objet, objet.marche)) return objet.marche;
  return regionsSorties(objet)[0] ?? objet.marche;
}

/** Ordre de recherche d'une jaquette de remplacement : région par défaut, puis PAL, US, JAP. */
function ordreRemplacement(marche: Marche): Marche[] {
  return [marche, "EU", "US", "JAP"].filter(
    (r, i, t): r is Marche => t.indexOf(r) === i,
  ) as Marche[];
}

/**
 * Version à afficher pour une région : titre, date, référence et jaquette propres à la région s'ils existent.
 * Sans jaquette régionale, on montre la jaquette par défaut du jeu, sinon celle d'une autre région
 * (`jaquetteAutreRegion` dit laquelle). `region` à `null` : version par défaut.
 */
export function versionAffichee(
  objet: Pick<
    ObjetCatalogue,
    "sorties" | "marche" | "titre" | "dateSortie" | "reference" | "imagePath"
  >,
  region: Marche | null,
): VersionAffichee {
  const cible = region ?? regionParDefaut(objet);
  const sortie = sortieDe(objet, cible);
  const parDefaut = cible === objet.marche;

  let imagePath = sortie?.imagePath ?? null;
  let jaquetteAutreRegion: Marche | null = null;
  if (!imagePath && objet.imagePath) {
    imagePath = objet.imagePath;
    jaquetteAutreRegion = parDefaut ? null : objet.marche;
  }
  if (!imagePath) {
    for (const r of ordreRemplacement(objet.marche)) {
      const autre = sortieDe(objet, r)?.imagePath;
      if (autre) {
        imagePath = autre;
        jaquetteAutreRegion = r === cible ? null : r;
        break;
      }
    }
  }

  return {
    region: cible,
    sorti: sortie !== null,
    titre: sortie?.titre ?? objet.titre,
    dateSortie: sortie?.dateSortie ?? (parDefaut ? objet.dateSortie : null),
    reference: sortie?.reference ?? (parDefaut ? objet.reference : null),
    imagePath,
    jaquetteAutreRegion,
  };
}
