// Wikidata en complément de Wikipédia (jeux récents dont l'article manque ou renvoie vers un autre jeu) :
// dates de publication (P577) avec leurs précisions « plateforme » (P400) et « lieu de publication » (P291).
// Une date sans lieu vaut pour le monde entier (même règle que l'infobox, choix du 18/12/2026).
// Pur et sans import réseau : lu par scripts/regions-jaquettes.mjs.

import {
  aliasConsole,
  citeConsole,
  cleTitre,
  type RegionSortie,
} from "./wikitable.ts";

/** Lieux de publication de Wikidata → nos régions. */
const LIEUX: Record<string, RegionSortie[]> = {
  Q13780930: ["JAP", "US", "EU"], // monde entier
  Q17: ["JAP"], // Japon
  Q30: ["US"], // États-Unis
  Q49: ["US"], // Amérique du Nord
  Q16: ["US"], // Canada
  Q46: ["EU"], // Europe
  Q458: ["EU"], // Union européenne
  Q145: ["EU"], // Royaume-Uni
  Q142: ["EU"], // France
  Q183: ["EU"], // Allemagne
  Q408: ["EU"], // Australie (marché PAL)
};

type Snak = { datavalue?: { value?: unknown } };
type Declaration = {
  rank?: string;
  mainsnak?: Snak;
  qualifiers?: Record<string, Snak[]>;
};
export type ElementWikidata = {
  id: string;
  claims?: Record<string, Declaration[]>;
};
export type ResultatRecherche = {
  id: string;
  label?: string;
  description?: string;
  aliases?: string[];
};

const idDe = (s: Snak): string | null => {
  const v = s.datavalue?.value as { id?: string } | undefined;
  return v?.id ?? null;
};

/** Élément d'un jeu vidéo dont le nom (ou un alias) est exactement le titre du catalogue. */
export function choisirElement(
  resultats: ResultatRecherche[],
  titre: string,
): string | null {
  const cle = cleTitre(titre);
  const trouve = resultats.find(
    (r) =>
      /video game|jeu vidéo/i.test(r.description ?? "") &&
      [r.label, ...(r.aliases ?? [])].some((n) => n && cleTitre(n) === cle),
  );
  return trouve?.id ?? null;
}

/** Plateformes (P400) citées par un élément, pour aller chercher leurs noms. */
export function plateformesCitees(element: ElementWikidata): string[] {
  const ids = new Set<string>();
  for (const d of element.claims?.P400 ?? []) {
    const id = d.mainsnak ? idDe(d.mainsnak) : null;
    if (id) ids.add(id);
  }
  for (const d of element.claims?.P577 ?? []) {
    for (const q of d.qualifiers?.P400 ?? []) {
      const id = idDe(q);
      if (id) ids.add(id);
    }
  }
  return [...ids];
}

function dateDe(snak: Snak | undefined): string | null | undefined {
  const v = snak?.datavalue?.value as
    { time?: string; precision?: number } | undefined;
  const m = v?.time ? /^\+(\d{4})-(\d{2})-(\d{2})/.exec(v.time) : null;
  if (!m) return undefined;
  return (v?.precision ?? 0) >= 11 ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

/**
 * Régions de sortie d'un élément pour une console. `noms` : identifiant de plateforme → nom anglais.
 * Les dates propres à la console l'emportent ; sinon les dates sans plateforme, si l'élément cite la
 * console parmi ses plateformes (ou n'en cite aucune).
 */
export function sortiesWikidata(
  element: ElementWikidata,
  noms: Map<string, string>,
  console: string,
): Partial<Record<RegionSortie, string | null>> {
  const alias = aliasConsole(console);
  const estConsole = (id: string | null) =>
    !!id && citeConsole((noms.get(id) ?? "").toLowerCase(), alias);
  const declarations = (element.claims?.P577 ?? []).filter(
    (d) => d.rank !== "deprecated",
  );
  const propres = declarations.filter((d) =>
    (d.qualifiers?.P400 ?? []).some((q) => estConsole(idDe(q))),
  );
  const plateformes = (element.claims?.P400 ?? []).map((d) =>
    d.mainsnak ? idDe(d.mainsnak) : null,
  );
  const generales = declarations.filter((d) => !d.qualifiers?.P400?.length);
  const retenues =
    propres.length > 0
      ? propres
      : plateformes.length === 0 || plateformes.some(estConsole)
        ? generales
        : [];

  const precises: Partial<Record<RegionSortie, string | null>> = {};
  const mondiales: Partial<Record<RegionSortie, string | null>> = {};
  const retenir = (
    cible: Partial<Record<RegionSortie, string | null>>,
    region: RegionSortie,
    date: string | null,
  ) => {
    const actuelle = cible[region];
    if (
      actuelle === undefined ||
      (actuelle === null && date) ||
      (date && actuelle && date < actuelle)
    ) {
      cible[region] = date;
    }
  };
  for (const d of retenues) {
    const date = dateDe(d.mainsnak);
    if (date === undefined) continue;
    const lieux = (d.qualifiers?.P291 ?? []).map(idDe);
    if (lieux.length === 0) {
      for (const r of ["JAP", "US", "EU"] as const) retenir(mondiales, r, date);
      continue;
    }
    for (const lieu of lieux) {
      for (const r of LIEUX[lieu ?? ""] ?? []) {
        retenir(lieu === "Q13780930" ? mondiales : precises, r, date);
      }
    }
  }
  const sorties: Partial<Record<RegionSortie, string | null>> = {};
  for (const r of ["JAP", "US", "EU"] as const) {
    const date = precises[r] !== undefined ? precises[r] : mondiales[r];
    if (date !== undefined) sorties[r] = date;
  }
  return sorties;
}
