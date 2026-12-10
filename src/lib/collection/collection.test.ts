import { describe, expect, it } from "vitest";
import type { ObjetCatalogue } from "@/lib/catalogue/types";
import {
  avecObjet,
  ensemblePossessions,
  ensembleSouhaits,
  filtrerCollection,
  possedeObjet,
  souhaiteObjet,
} from "./collection";

const objet = (id: string): ObjetCatalogue => ({
  id,
  slug: id,
  categorie: "mega-drive",
  ere: "sonic",
  marche: "US",
  titre: id,
  titreOriginal: null,
  developpeur: null,
  editeur: "SEGA",
  edition: "Mega Drive",
  numero: null,
  annee: 1991,
  dateSortie: null,
  reference: null,
  details: null,
  lienOfficiel: null,
  imagePath: null,
  imageUrl: null,
});

describe("collection sega-db", () => {
  it("gère l'ajout, le retrait et le filtre possédés / manquants / souhaits", () => {
    const initial = ensemblePossessions([{ objet_id: "o1" }]);
    const souhaits = ensembleSouhaits([{ objet_id: "o2" }]);
    expect(possedeObjet(initial, "o1")).toBe(true);
    expect(possedeObjet(initial, "o2")).toBe(false);
    expect(souhaiteObjet(souhaits, "o2")).toBe(true);
    expect(souhaiteObjet(souhaits, "o1")).toBe(false);

    const avec = avecObjet(initial, "o2", true);
    expect(possedeObjet(avec, "o2")).toBe(true);
    expect(possedeObjet(initial, "o2")).toBe(false);

    const sans = avecObjet(avec, "o1", false);
    expect(possedeObjet(sans, "o1")).toBe(false);

    const objets = [objet("o1"), objet("o2"), objet("o3")];
    expect(
      filtrerCollection(objets, "possedes", initial, souhaits).map((o) => o.id),
    ).toEqual(["o1"]);
    expect(
      filtrerCollection(objets, "manquants", initial, souhaits).map(
        (o) => o.id,
      ),
    ).toEqual(["o2", "o3"]);
    expect(
      filtrerCollection(objets, "souhaits", initial, souhaits).map((o) => o.id),
    ).toEqual(["o2"]);
    expect(filtrerCollection(objets, null, initial, souhaits)).toHaveLength(3);
  });
});
