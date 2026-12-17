import { describe, expect, it } from "vitest";
import { regionDepuisTexte, regionVersTexte } from "./adresse-region";
import { regionParDefaut, regionsSorties, versionAffichee } from "./regions";
import type { ObjetCatalogue, SortieRegion } from "./types";

const sortie = (
  region: SortieRegion["region"],
  autres: Partial<SortieRegion> = {},
): SortieRegion => ({
  region,
  titre: null,
  dateSortie: null,
  reference: null,
  imagePath: null,
  ...autres,
});

const streetsOfRage: Pick<
  ObjetCatalogue,
  "sorties" | "marche" | "titre" | "dateSortie" | "reference" | "imagePath"
> = {
  marche: "US",
  titre: "Streets of Rage",
  dateSortie: "1991-08-02",
  reference: "MK-1214",
  imagePath: "streets-of-rage-md-v1",
  sorties: [
    sortie("JAP", {
      titre: "Bare Knuckle",
      dateSortie: "1991-08-02",
      imagePath: "streets-of-rage-md-jap-v2",
    }),
    sortie("US", { dateSortie: "1991-09-01" }),
    sortie("EU"),
  ],
};

describe("versions régionales", () => {
  it("liste les régions sorties dans l'ordre JAP, US, PAL et choisit la région par défaut", () => {
    expect(regionsSorties(streetsOfRage)).toEqual(["JAP", "US", "EU"]);
    expect(regionParDefaut(streetsOfRage)).toBe("US");
    expect(
      regionParDefaut({ marche: "JAP", sorties: [sortie("EU"), sortie("US")] }),
    ).toBe("US");
  });

  it("montre le titre, la date et la jaquette propres à la région", () => {
    expect(versionAffichee(streetsOfRage, "JAP")).toEqual({
      region: "JAP",
      sorti: true,
      titre: "Bare Knuckle",
      dateSortie: "1991-08-02",
      reference: null,
      imagePath: "streets-of-rage-md-jap-v2",
      jaquetteAutreRegion: null,
    });
  });

  it("sans jaquette régionale, reprend la jaquette par défaut en le signalant", () => {
    const pal = versionAffichee(streetsOfRage, "EU");
    expect(pal.titre).toBe("Streets of Rage");
    expect(pal.imagePath).toBe("streets-of-rage-md-v1");
    expect(pal.jaquetteAutreRegion).toBe("US");
    expect(pal.dateSortie).toBeNull();

    const parDefaut = versionAffichee(streetsOfRage, null);
    expect(parDefaut.region).toBe("US");
    expect(parDefaut.dateSortie).toBe("1991-09-01");
    expect(parDefaut.reference).toBe("MK-1214");
    expect(parDefaut.jaquetteAutreRegion).toBeNull();
  });

  it("sans jaquette par défaut, prend celle d'une autre région", () => {
    const v = versionAffichee({ ...streetsOfRage, imagePath: null }, "EU");
    expect(v.imagePath).toBe("streets-of-rage-md-jap-v2");
    expect(v.jaquetteAutreRegion).toBe("JAP");
  });

  it("signale une région où le jeu n'est pas sorti", () => {
    expect(
      versionAffichee({ ...streetsOfRage, sorties: [sortie("US")] }, "JAP")
        .sorti,
    ).toBe(false);
  });

  it("lit et écrit la région dans l'adresse (?region=pal)", () => {
    expect(regionDepuisTexte("pal")).toBe("EU");
    expect(regionDepuisTexte("EU")).toBe("EU");
    expect(regionDepuisTexte("jap")).toBe("JAP");
    expect(regionDepuisTexte("us")).toBe("US");
    expect(regionDepuisTexte("fr")).toBeNull();
    expect(regionVersTexte("EU")).toBe("pal");
    expect(regionVersTexte("JAP")).toBe("jap");
  });
});
