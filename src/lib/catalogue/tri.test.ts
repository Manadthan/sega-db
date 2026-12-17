import { describe, expect, it } from "vitest";
import { estTriCatalogue, TRI_PAR_DEFAUT, trierObjets } from "./tri";
import type { ObjetCatalogue } from "./types";

const BASE: Omit<
  ObjetCatalogue,
  "id" | "slug" | "titre" | "annee" | "dateSortie" | "numero"
> = {
  categorie: "mega-drive",
  console: "Mega Drive",
  ere: "sonic",
  marche: "US",
  titreOriginal: null,
  developpeur: null,
  editeur: "SEGA",
  edition: "Mega Drive",
  reference: null,
  details: null,
  lienOfficiel: null,
  imagePath: null,
  imageUrl: null,
  sorties: [],
};

const OBJETS: ObjetCatalogue[] = [
  {
    ...BASE,
    id: "a",
    slug: "sonic-10",
    titre: "Sonic — Épisode 10",
    annee: 1995,
    dateSortie: "1995-04-12",
    numero: 10,
  },
  {
    ...BASE,
    id: "b",
    slug: "sonic-2",
    titre: "Sonic — Épisode 2",
    annee: 1992,
    dateSortie: "1992-11-24",
    numero: 2,
  },
  {
    ...BASE,
    id: "c",
    slug: "after-burner-sans-date",
    titre: "After Burner",
    annee: null,
    dateSortie: null,
    numero: null,
  },
  {
    ...BASE,
    id: "d",
    slug: "sonic-1",
    titre: "Sonic — Épisode 1",
    annee: 1992,
    dateSortie: "1992-02-10",
    numero: 1,
  },
  {
    ...BASE,
    id: "e",
    slug: "outrun-1992-sans-jour",
    titre: "OutRun Special",
    annee: 1992,
    dateSortie: null,
    numero: null,
  },
  {
    ...BASE,
    id: "f",
    slug: "virtua-fighter-5",
    titre: "Virtua Fighter 5",
    annee: 2022,
    dateSortie: "2022-06-10",
    numero: 14,
  },
];

describe("tri du catalogue sega-db", () => {
  it("valide les clés de tri connues", () => {
    expect(TRI_PAR_DEFAUT).toBe("anciens");
    expect(estTriCatalogue("anciens")).toBe(true);
    expect(estTriCatalogue("recents")).toBe(true);
    expect(estTriCatalogue("az")).toBe(true);
    expect(estTriCatalogue("za")).toBe(true);
    expect(estTriCatalogue("numero")).toBe(true);
    expect(estTriCatalogue("inconnu")).toBe(false);
    expect(estTriCatalogue(null)).toBe(false);
  });

  it("trie du plus ancien au plus récent en gardant les objets sans date à la fin", () => {
    const ordre = trierObjets(OBJETS, "anciens").map((o) => o.slug);
    expect(ordre).toEqual([
      "sonic-1",
      "sonic-2",
      "outrun-1992-sans-jour",
      "sonic-10",
      "virtua-fighter-5",
      "after-burner-sans-date",
    ]);
  });

  it("trie du plus récent au plus ancien en gardant les objets sans date à la fin", () => {
    const ordre = trierObjets(OBJETS, "recents").map((o) => o.slug);
    expect(ordre).toEqual([
      "virtua-fighter-5",
      "sonic-10",
      "sonic-2",
      "sonic-1",
      "outrun-1992-sans-jour",
      "after-burner-sans-date",
    ]);
  });

  it("trie par titre A → Z avec tri numérique naturel (Épisode 2 avant Épisode 10)", () => {
    const ordre = trierObjets(OBJETS, "az").map((o) => o.slug);
    expect(ordre).toEqual([
      "after-burner-sans-date",
      "outrun-1992-sans-jour",
      "sonic-1",
      "sonic-2",
      "sonic-10",
      "virtua-fighter-5",
    ]);
  });

  it("trie par titre Z → A avec tri numérique naturel", () => {
    const ordre = trierObjets(OBJETS, "za").map((o) => o.slug);
    expect(ordre).toEqual([
      "virtua-fighter-5",
      "sonic-10",
      "sonic-2",
      "sonic-1",
      "outrun-1992-sans-jour",
      "after-burner-sans-date",
    ]);
  });

  it("trie par numéro croissant et place les objets sans numéro à la fin", () => {
    const ordre = trierObjets(OBJETS, "numero").map((o) => o.slug);
    expect(ordre).toEqual([
      "sonic-1",
      "sonic-2",
      "sonic-10",
      "virtua-fighter-5",
      "after-burner-sans-date",
      "outrun-1992-sans-jour",
    ]);
  });

  it("ne mute pas le tableau d'entrée", () => {
    const avant = OBJETS.map((o) => o.slug);
    trierObjets(OBJETS, "recents");
    expect(OBJETS.map((o) => o.slug)).toEqual(avant);
  });
});
