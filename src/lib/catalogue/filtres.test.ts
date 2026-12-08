import { describe, expect, it } from "vitest";
import {
  anneesProposees,
  editeursProposes,
  editionsProposees,
  filtrerObjets,
  filtresDepuisParametres,
  SANS_FILTRE,
  versParametres,
} from "./filtres";
import { formaterDateSortie, type ObjetCatalogue } from "./types";

const BASE = {
  edition: null,
  numero: null,
  dateSortie: null,
  details: null,
  lienOfficiel: null,
  imagePath: null,
  imageUrl: null,
};

const OBJETS: ObjetCatalogue[] = [
  {
    ...BASE,
    id: "1",
    slug: "sonic-the-hedgehog-md",
    categorie: "mega-drive",
    ere: "sonic",
    marche: "US",
    titre: "Sonic the Hedgehog",
    titreOriginal: "ソニック・ザ・ヘッジホッグ",
    editeur: "SEGA",
    edition: "Mega Drive",
    numero: 1,
    annee: 1991,
    dateSortie: "1991-06-23",
    reference: "MK-1009",
    details: "Première aventure signée Sonic Team.",
  },
  {
    ...BASE,
    id: "2",
    slug: "shenmue-dc",
    categorie: "dreamcast",
    ere: "autre",
    marche: "JAP",
    titre: "Shenmue",
    titreOriginal: "シェンムー 一章 横須賀",
    editeur: "SEGA",
    edition: "Dreamcast",
    numero: 1,
    annee: 1999,
    dateSortie: "1999-12-29",
    reference: "HDR-0016",
    details: "Fresque interactive de Yu Suzuki à Yokosuka.",
  },
  {
    ...BASE,
    id: "3",
    slug: "persona-5-royal-multi",
    categorie: "multi",
    ere: "persona-atlus",
    marche: "JAP",
    titre: "Persona 5 Royal",
    titreOriginal: "ペルソナ5 ザ・ロイヤル",
    editeur: "SEGA / Atlus",
    edition: "PS4 / PS5 / Switch / Xbox / PC",
    numero: 5,
    annee: 2019,
    reference: "PLJM-16428",
  },
];

describe("filtres URL sega-db", () => {
  it("lit et sérialise les filtres (y compris ?plateforme=, ?serie=, ?edition= et ?tri=)", () => {
    const f = filtresDepuisParametres(
      "?categorie=mega-drive&ere=sonic&marche=us&editeur=SEGA&edition=Mega+Drive&annee=1991&q=sonic+team&collection=possedes",
    );
    expect(f).toEqual({
      categorie: "mega-drive",
      ere: "sonic",
      marche: "US",
      editeur: "SEGA",
      edition: "Mega Drive",
      annee: "1991",
      q: "sonic team",
      collection: "possedes",
      tri: "anciens",
    });
    expect(versParametres(f)).toBe(
      "?categorie=mega-drive&ere=sonic&marche=us&editeur=SEGA&edition=Mega+Drive&annee=1991&q=sonic+team&collection=possedes",
    );

    const fAlias = filtresDepuisParametres(
      "?plateforme=dreamcast&serie=yakuza&region=jap&tri=recents",
    );
    expect(fAlias.categorie).toBe("dreamcast");
    expect(fAlias.ere).toBe("yakuza");
    expect(fAlias.marche).toBe("JAP");
    expect(fAlias.tri).toBe("recents");
    expect(versParametres(fAlias)).toBe(
      "?categorie=dreamcast&ere=yakuza&marche=jap&tri=recents",
    );

    const fSouhaits = filtresDepuisParametres("?collection=souhaits");
    expect(fSouhaits.collection).toBe("souhaits");
    expect(versParametres(fSouhaits)).toBe("?collection=souhaits");
  });

  it("ignore les valeurs inconnues", () => {
    expect(
      filtresDepuisParametres(
        "?categorie=inconnu&ere=xyz&marche=fr&annee=99&collection=tout&tri=aleatoire",
      ),
    ).toEqual(SANS_FILTRE);
  });

  it("filtre par plateforme, édition et cherche dans les détails", () => {
    expect(
      filtrerObjets(OBJETS, {
        ...SANS_FILTRE,
        categorie: "dreamcast",
        edition: "Dreamcast",
      }).map((o) => o.slug),
    ).toEqual(["shenmue-dc"]);

    expect(
      filtrerObjets(OBJETS, { ...SANS_FILTRE, q: "yokosuka" }).map(
        (o) => o.slug,
      ),
    ).toEqual(["shenmue-dc"]);
  });

  it("propose éditeurs, éditions et années triées", () => {
    expect(editeursProposes(OBJETS)).toEqual(["SEGA", "SEGA / Atlus"]);
    expect(editionsProposees(OBJETS)).toEqual([
      "Dreamcast",
      "Mega Drive",
      "PS4 / PS5 / Switch / Xbox / PC",
    ]);
    expect(anneesProposees(OBJETS)).toEqual(["2019", "1999", "1991"]);
  });

  it("formate les dates de sortie en français", () => {
    expect(formaterDateSortie("1991-06-23")).toBe("23 juin 1991");
    expect(formaterDateSortie("invalide")).toBeNull();
    expect(formaterDateSortie(null)).toBeNull();
  });
});
