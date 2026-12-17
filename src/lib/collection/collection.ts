import type { FiltreCollection } from "@/lib/catalogue/filtres";
import {
  MARCHES,
  type Marche,
  type ObjetCatalogue,
} from "@/lib/catalogue/types";

/**
 * Cases cochées par version régionale : ensemble de clés `{objet_id}:{région}` (`…:JAP`, `…:US`, `…:EU`).
 * Un jeu est « possédé » dès qu'une de ses versions l'est.
 */
export type Versions = ReadonlySet<string>;

export const cleVersion = (objetId: string, region: Marche) =>
  `${objetId}:${region}`;

export function ensembleVersions(
  lignes: readonly { objet_id: string; region: Marche }[],
): Versions {
  return new Set(lignes.map((l) => cleVersion(l.objet_id, l.region)));
}

export const ensemblePossessions = ensembleVersions;
export const ensembleSouhaits = ensembleVersions;

export const aVersion = (versions: Versions, objetId: string, region: Marche) =>
  versions.has(cleVersion(objetId, region));

/** Au moins une version du jeu dans l'ensemble (toutes régions confondues). */
export const aUneVersion = (versions: Versions, objetId: string) =>
  MARCHES.some((m) => versions.has(cleVersion(objetId, m.valeur)));

/** Version de la région si elle est donnée, sinon n'importe quelle version. */
export const possede = (
  versions: Versions,
  objetId: string,
  region: Marche | null = null,
) =>
  region ? aVersion(versions, objetId, region) : aUneVersion(versions, objetId);

export function avecVersion(
  versions: Versions,
  objetId: string,
  region: Marche,
  present: boolean,
): Versions {
  const suite = new Set(versions);
  if (present) suite.add(cleVersion(objetId, region));
  else suite.delete(cleVersion(objetId, region));
  return suite;
}

/** Filtre Possédés / Manquants / Souhaits, pour la région choisie ou toutes régions confondues. */
export function filtrerCollection(
  objets: readonly ObjetCatalogue[],
  filtre: FiltreCollection | null,
  possessions: Versions,
  souhaits: Versions = new Set(),
  region: Marche | null = null,
): ObjetCatalogue[] {
  if (!filtre) return [...objets];
  if (filtre === "souhaits") {
    return objets.filter((o) => possede(souhaits, o.id, region));
  }
  return objets.filter(
    (o) => possede(possessions, o.id, region) === (filtre === "possedes"),
  );
}
