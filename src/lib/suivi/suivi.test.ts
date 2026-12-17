import { describe, expect, it } from "vitest";
import type { ObjetCatalogue } from "@/lib/catalogue/types";
import { ensemblePossessions } from "@/lib/collection/collection";
import { calculerSuivi, verifierJetonSuivi } from "./suivi";

const BASE = {
  titreOriginal: null,
  developpeur: null,
  edition: null,
  numero: null,
  dateSortie: null,
  reference: null,
  details: null,
  lienOfficiel: null,
  imagePath: null,
};

const sortie = (region: "JAP" | "US" | "EU") => ({
  region,
  titre: null,
  dateSortie: null,
  reference: null,
  imagePath: null,
});

const OBJETS: ObjetCatalogue[] = [
  {
    ...BASE,
    id: "o1",
    slug: "sonic-the-hedgehog-md",
    categorie: "mega-drive",
    console: "Mega Drive",
    sorties: [sortie("US"), sortie("EU")],
    ere: "sonic",
    marche: "US",
    titre: "Sonic the Hedgehog",
    developpeur: "Sonic Team",
    editeur: "SEGA",
    edition: "Mega Drive",
    numero: 1,
    annee: 1991,
    reference: "MK-1009",
    imageUrl: "https://exemple.fr/sonic1-680.webp",
  },
  {
    ...BASE,
    id: "o2",
    slug: "sonic-the-hedgehog-2-md",
    categorie: "mega-drive",
    console: "Mega Drive",
    sorties: [sortie("US"), sortie("EU")],
    ere: "sonic",
    marche: "US",
    titre: "Sonic the Hedgehog 2",
    developpeur: "Sega Technical Institute, Sonic Team",
    editeur: "SEGA",
    edition: "Mega Drive",
    numero: 2,
    annee: 1992,
    reference: "MK-1051",
    imageUrl: null,
  },
  {
    ...BASE,
    id: "o3",
    slug: "shenmue-dc",
    categorie: "dreamcast",
    console: "Dreamcast",
    sorties: [sortie("JAP")],
    ere: "autre",
    marche: "JAP",
    titre: "Shenmue",
    developpeur: "Sega AM2",
    editeur: "SEGA",
    edition: "Dreamcast",
    numero: 1,
    annee: 1999,
    imageUrl: "https://exemple.fr/shenmue.webp",
  },
];

describe("verifierJetonSuivi", () => {
  it("valide le jeton Bearer en temps constant", () => {
    expect(verifierJetonSuivi("Bearer sega-secret", "sega-secret")).toBe(true);
    expect(verifierJetonSuivi("Bearer faux", "sega-secret")).toBe(false);
    expect(verifierJetonSuivi(null, "sega-secret")).toBe(false);
    expect(verifierJetonSuivi("Bearer sega-secret", "")).toBe(false);
  });
});

describe("calculerSuivi", () => {
  const possessions = ensemblePossessions([{ objet_id: "o1", region: "US" }]);

  it("calcule possédés, total, couverture, titre suggéré avec ?edition= (ancien nom de ?console=) et retire ?collection=", () => {
    expect(
      calculerSuivi({
        search:
          "?plateforme=mega-drive&serie=sonic&marche=us&edition=Mega+Drive&collection=manquants",
        objets: OBJETS,
        possessions,
      }),
    ).toEqual({
      source: "sega-db",
      owned: 1,
      total: 2,
      coverUrl: "https://exemple.fr/sonic1-680.webp",
      suggestedTitle: "Mega Drive · Sonic · Mega Drive · Amérique du Nord",
      url: "https://sega-db.vercel.app/?categorie=mega-drive&ere=sonic&marche=us&console=Mega+Drive",
    });
  });

  it("inclut ?developpeur= dans le filtrage et le titre suggéré", () => {
    const res = calculerSuivi({
      search: "?developpeur=Sega+AM2",
      objets: OBJETS,
      possessions,
    });
    expect(res.total).toBe(1);
    expect(res.owned).toBe(0);
    expect(res.suggestedTitle).toBe("Sega AM2");
    expect(res.url).toBe("https://sega-db.vercel.app/?developpeur=Sega+AM2");
  });

  it("avec ?marche=, ne compte que la version de la région", () => {
    const res = calculerSuivi({
      search: "?marche=pal",
      objets: OBJETS,
      possessions,
    });
    expect(res.total).toBe(2);
    expect(res.owned).toBe(0);
    expect(res.suggestedTitle).toBe("Europe (PAL)");
    expect(res.url).toBe("https://sega-db.vercel.app/?marche=pal");
  });

  it("retombe sur « Sega DB » sans filtre", () => {
    const res = calculerSuivi({ search: "", objets: OBJETS, possessions });
    expect(res.suggestedTitle).toBe("Sega DB");
    expect(res.owned).toBe(1);
    expect(res.total).toBe(3);
    expect(res.url).toBe("https://sega-db.vercel.app/");
    expect(res.items).toBeUndefined();
  });

  it("inclut le détail des items possédés et manquants quand ?items=1 est demandé", () => {
    const res = calculerSuivi({
      search:
        "?categorie=mega-drive&ere=sonic&marche=us&edition=Mega+Drive&items=1",
      objets: OBJETS,
      possessions,
    });
    expect(res.url).toBe(
      "https://sega-db.vercel.app/?categorie=mega-drive&ere=sonic&marche=us&console=Mega+Drive",
    );
    expect(res.items).toEqual([
      {
        id: "o1",
        title: "Sonic the Hedgehog",
        imageUrl: "https://exemple.fr/sonic1-680.webp",
        owned: true,
        url: "https://sega-db.vercel.app/objets/sonic-the-hedgehog-md",
      },
      {
        id: "o2",
        title: "Sonic the Hedgehog 2",
        imageUrl: null,
        owned: false,
        url: "https://sega-db.vercel.app/objets/sonic-the-hedgehog-2-md",
      },
    ]);
  });
});
