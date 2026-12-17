import { describe, expect, it } from "vitest";
import type { ObjetCatalogue } from "@/lib/catalogue/types";
import {
  aUneVersion,
  aVersion,
  avecVersion,
  ensemblePossessions,
  ensembleSouhaits,
  filtrerCollection,
  possede,
} from "./collection";

const objet = (id: string): ObjetCatalogue => ({
  id,
  slug: id,
  categorie: "mega-drive",
  console: "Mega Drive",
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
  sorties: [],
});

describe("collection sega-db par version régionale", () => {
  it("coche et décoche une version sans toucher aux autres régions", () => {
    const initial = ensemblePossessions([{ objet_id: "o1", region: "EU" }]);
    expect(aVersion(initial, "o1", "EU")).toBe(true);
    expect(aVersion(initial, "o1", "JAP")).toBe(false);
    expect(aUneVersion(initial, "o1")).toBe(true);
    expect(aUneVersion(initial, "o2")).toBe(false);

    const avecJap = avecVersion(initial, "o1", "JAP", true);
    expect(aVersion(avecJap, "o1", "JAP")).toBe(true);
    expect(aVersion(initial, "o1", "JAP")).toBe(false);

    const sansPal = avecVersion(avecJap, "o1", "EU", false);
    expect(aVersion(sansPal, "o1", "EU")).toBe(false);
    expect(aUneVersion(sansPal, "o1")).toBe(true);
  });

  it("possede() : version de la région demandée, sinon n'importe laquelle", () => {
    const versions = ensemblePossessions([{ objet_id: "o1", region: "JAP" }]);
    expect(possede(versions, "o1")).toBe(true);
    expect(possede(versions, "o1", "JAP")).toBe(true);
    expect(possede(versions, "o1", "US")).toBe(false);
  });

  it("filtre possédés / manquants / souhaits, toutes régions ou pour une région", () => {
    const possessions = ensemblePossessions([{ objet_id: "o1", region: "US" }]);
    const souhaits = ensembleSouhaits([{ objet_id: "o2", region: "JAP" }]);
    const objets = [objet("o1"), objet("o2"), objet("o3")];
    const ids = (liste: ObjetCatalogue[]) => liste.map((o) => o.id);

    expect(
      ids(filtrerCollection(objets, "possedes", possessions, souhaits)),
    ).toEqual(["o1"]);
    expect(
      ids(filtrerCollection(objets, "manquants", possessions, souhaits)),
    ).toEqual(["o2", "o3"]);
    expect(
      ids(filtrerCollection(objets, "souhaits", possessions, souhaits)),
    ).toEqual(["o2"]);
    expect(filtrerCollection(objets, null, possessions, souhaits)).toHaveLength(
      3,
    );

    // Avec la région PAL choisie, la version US possédée ne compte pas.
    expect(
      ids(filtrerCollection(objets, "possedes", possessions, souhaits, "EU")),
    ).toEqual([]);
    expect(
      ids(filtrerCollection(objets, "souhaits", possessions, souhaits, "US")),
    ).toEqual([]);
  });
});
