import { regionDepuisTexte, regionVersTexte } from "./adresse-region";
import { estTriCatalogue, TRI_PAR_DEFAUT, type TriCatalogue } from "./tri";
import {
  CATEGORIES,
  ERES,
  type CategorieObjet,
  type EreSega,
  type Marche,
  type ObjetCatalogue,
} from "./types";

export type FiltreCollection = "possedes" | "manquants" | "souhaits";

export type FiltresCatalogue = {
  categorie: CategorieObjet | null;
  ere: EreSega | null;
  marche: Marche | null;
  developpeur: string | null;
  editeur: string | null;
  /** Console du jeu (`?console=PS4`). */
  console: string | null;
  annee: string | null;
  q: string;
  collection: FiltreCollection | null;
  tri: TriCatalogue;
};

export const SANS_FILTRE: FiltresCatalogue = {
  categorie: null,
  ere: null,
  marche: null,
  developpeur: null,
  editeur: null,
  console: null,
  annee: null,
  q: "",
  collection: null,
  tri: TRI_PAR_DEFAUT,
};

/** Normalisation sans accents et en minuscules pour la recherche instantanée. */
export function normaliser(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function motsRecherche(texte: string): string[] {
  return normaliser(texte).split(/\s+/).filter(Boolean);
}

/** Découpe une liste de développeurs séparés par `,`, `/` ou `;` en noms individuels. */
export function extraireDeveloppeurs(valeur: string | null): string[] {
  if (!valeur) return [];
  return valeur
    .split(/[,/;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Lit tous les filtres du catalogue depuis les paramètres URL (accepte aussi ?plateforme=, ?serie=, ?region=, ?dev=, ?console=). */
export function filtresDepuisParametres(recherche: string): FiltresCatalogue {
  const params = new URLSearchParams(recherche);
  const cat =
    params.get("categorie") ?? params.get("plateforme") ?? params.get("type");
  const ere = params.get("ere") ?? params.get("serie");
  const marche = regionDepuisTexte(
    params.get("marche") ?? params.get("region"),
  );
  const annee = params.get("annee");
  const col = params.get("collection");
  const triBrut = params.get("tri");

  return {
    categorie: CATEGORIES.find((c) => c.valeur === cat)?.valeur ?? null,
    ere: ERES.find((e) => e.valeur === ere)?.valeur ?? null,
    marche,
    developpeur:
      params.get("developpeur")?.trim() || params.get("dev")?.trim() || null,
    editeur: params.get("editeur")?.trim() || null,
    console:
      params.get("console")?.trim() || params.get("edition")?.trim() || null,
    annee: annee && /^\d{4}$/.test(annee) ? annee : null,
    q: params.get("q")?.trim() ?? "",
    collection:
      col === "possedes" || col === "manquants" || col === "souhaits"
        ? col
        : null,
    tri: estTriCatalogue(triBrut) ? triBrut : TRI_PAR_DEFAUT,
  };
}

/** Construit la chaîne de requête (`?categorie=...`) à partir des filtres actifs. */
export function versParametres(filtres: FiltresCatalogue): string {
  const params = new URLSearchParams();
  if (filtres.categorie) params.set("categorie", filtres.categorie);
  if (filtres.ere) params.set("ere", filtres.ere);
  if (filtres.marche) params.set("marche", regionVersTexte(filtres.marche));
  if (filtres.developpeur) params.set("developpeur", filtres.developpeur);
  if (filtres.editeur) params.set("editeur", filtres.editeur);
  if (filtres.console) params.set("console", filtres.console);
  if (filtres.annee) params.set("annee", filtres.annee);
  if (filtres.q.trim()) params.set("q", filtres.q.trim());
  if (filtres.collection) params.set("collection", filtres.collection);
  if (filtres.tri !== TRI_PAR_DEFAUT) params.set("tri", filtres.tri);
  const texte = params.toString();
  return texte ? `?${texte}` : "";
}

export function texteRechercheObjet(objet: ObjetCatalogue): string {
  return normaliser(
    [
      objet.titre,
      objet.titreOriginal,
      objet.developpeur,
      objet.editeur,
      objet.console,
      objet.edition,
      objet.reference,
      ...objet.sorties.flatMap((s) => [s.titre, s.reference]),
      objet.details,
    ]
      .filter(Boolean)
      .join(" "),
  );
}

/** Filtre le catalogue par plateforme, série, région de sortie, développeur, éditeur, console, année et recherche `?q=`. */
export function filtrerObjets(
  objets: readonly ObjetCatalogue[],
  filtres: FiltresCatalogue,
): ObjetCatalogue[] {
  const mots = motsRecherche(filtres.q);
  const developpeurNormalise = filtres.developpeur
    ? normaliser(filtres.developpeur)
    : null;
  const editeurNormalise = filtres.editeur ? normaliser(filtres.editeur) : null;
  const consoleNormalisee = filtres.console
    ? normaliser(filtres.console)
    : null;

  return objets.filter((o) => {
    if (filtres.categorie && o.categorie !== filtres.categorie) return false;
    if (filtres.ere && o.ere !== filtres.ere) return false;
    if (filtres.marche && !o.sorties.some((s) => s.region === filtres.marche)) {
      return false;
    }
    if (
      developpeurNormalise &&
      !extraireDeveloppeurs(o.developpeur).some(
        (d) => normaliser(d) === developpeurNormalise,
      )
    ) {
      return false;
    }
    if (editeurNormalise && normaliser(o.editeur ?? "") !== editeurNormalise) {
      return false;
    }
    if (consoleNormalisee && normaliser(o.console) !== consoleNormalisee) {
      return false;
    }
    if (filtres.annee && String(o.annee ?? "") !== filtres.annee) return false;
    if (mots.length > 0) {
      const texte = texteRechercheObjet(o);
      if (!mots.every((m) => texte.includes(m))) return false;
    }
    return true;
  });
}

export function developpeursProposes(
  objets: readonly ObjetCatalogue[],
): string[] {
  const parCle = new Map<string, string>();
  for (const o of objets) {
    for (const d of extraireDeveloppeurs(o.developpeur)) {
      const cle = normaliser(d);
      if (cle && !parCle.has(cle)) parCle.set(cle, d);
    }
  }
  return [...parCle.values()].sort((a, b) => a.localeCompare(b, "fr"));
}

export function editeursProposes(objets: readonly ObjetCatalogue[]): string[] {
  return [
    ...new Set(
      objets.map((o) => o.editeur?.trim()).filter((e): e is string => !!e),
    ),
  ].sort((a, b) => a.localeCompare(b, "fr"));
}

/** Consoles des plateformes Sega, dans l'ordre chronologique du sélecteur. */
export const CONSOLES_SEGA = [
  "SG-1000",
  "Master System",
  "Mega Drive",
  "Game Gear",
  "Game Gear Micro",
  "Mega-CD",
  "32X",
  "Mega-CD 32X",
  "Saturn",
  "Dreamcast",
  "Arcade",
] as const;

/** Consoles proposées dans le filtre : celles de Sega d'abord, puis les autres par ordre alphabétique. */
export function consolesProposees(objets: readonly ObjetCatalogue[]): {
  sega: string[];
  autres: string[];
} {
  const presentes = new Set(objets.map((o) => o.console));
  const sega = CONSOLES_SEGA.filter((c) => presentes.has(c));
  const autres = [...presentes]
    .filter((c) => !(CONSOLES_SEGA as readonly string[]).includes(c))
    .sort((a, b) => a.localeCompare(b, "fr", { numeric: true }));
  return { sega, autres };
}

export function anneesProposees(objets: readonly ObjetCatalogue[]): string[] {
  return [
    ...new Set(
      objets
        .map((o) => (o.annee ? String(o.annee) : null))
        .filter((a): a is string => a !== null),
    ),
  ].sort((a, b) => b.localeCompare(a));
}
