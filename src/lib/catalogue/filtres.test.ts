import { describe, expect, it } from "vitest";
import {
  anneesProposees,
  developpeursProposes,
  editeursProposes,
  editionsProposees,
  filtrerObjets,
  filtresDepuisParametres,
  SANS_FILTRE,
  versParametres,
} from "./filtres";
import { formaterDateSortie, type ObjetCatalogue } from "./types";

const BASE = {
  developpeur: null,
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
    developpeur: "Sonic Team",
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
    developpeur: "Sega AM2",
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
    developpeur: "Atlus",
    editeur: "SEGA / Atlus",
    edition: "PS4 / PS5 / Switch / Xbox One / Xbox Series X|S / PC",
    numero: 5,
    annee: 2019,
    reference: "PLJM-16428",
  },
  {
    ...BASE,
    id: "4",
    slug: "bayonetta-multi",
    categorie: "multi",
    ere: "autre",
    marche: "JAP",
    titre: "Bayonetta",
    titreOriginal: "ベヨネッタ",
    developpeur: "PlatinumGames, Sonic Team",
    editeur: "SEGA",
    edition: "Xbox 360 / PS3",
    numero: 1,
    annee: 2009,
    reference: "BLJM-60174",
  },
];

describe("filtres URL sega-db", () => {
  it("lit et sérialise les filtres (y compris ?plateforme=, ?serie=, ?dev=, ?console=, ?edition= et ?tri=)", () => {
    const f = filtresDepuisParametres(
      "?categorie=mega-drive&ere=sonic&marche=us&developpeur=Sonic+Team&editeur=SEGA&edition=Mega+Drive&annee=1991&q=sonic+team&collection=possedes",
    );
    expect(f).toEqual({
      categorie: "mega-drive",
      ere: "sonic",
      marche: "US",
      developpeur: "Sonic Team",
      editeur: "SEGA",
      edition: "Mega Drive",
      annee: "1991",
      q: "sonic team",
      collection: "possedes",
      tri: "anciens",
    });
    expect(versParametres(f)).toBe(
      "?categorie=mega-drive&ere=sonic&marche=us&developpeur=Sonic+Team&editeur=SEGA&edition=Mega+Drive&annee=1991&q=sonic+team&collection=possedes",
    );

    const fAlias = filtresDepuisParametres(
      "?plateforme=dreamcast&serie=yakuza&region=jap&dev=Atlus&console=PS3&tri=recents",
    );
    expect(fAlias.categorie).toBe("dreamcast");
    expect(fAlias.ere).toBe("yakuza");
    expect(fAlias.marche).toBe("JAP");
    expect(fAlias.developpeur).toBe("Atlus");
    expect(fAlias.edition).toBe("PS3");
    expect(fAlias.tri).toBe("recents");
    expect(versParametres(fAlias)).toBe(
      "?categorie=dreamcast&ere=yakuza&marche=jap&developpeur=Atlus&edition=PS3&tri=recents",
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

  it("filtre par console non-Sega individuelle (ex. PS3 dans « Xbox 360 / PS3 »)", () => {
    expect(
      filtrerObjets(OBJETS, {
        ...SANS_FILTRE,
        edition: "PS3",
      }).map((o) => o.slug),
    ).toEqual(["bayonetta-multi"]);

    expect(
      filtrerObjets(OBJETS, {
        ...SANS_FILTRE,
        edition: "Switch",
      }).map((o) => o.slug),
    ).toEqual(["persona-5-royal-multi"]);
  });

  it("filtre par développeur (simple ou multi-studios) et cherche par studio dans ?q=", () => {
    expect(
      filtrerObjets(OBJETS, {
        ...SANS_FILTRE,
        developpeur: "Sonic Team",
      }).map((o) => o.slug),
    ).toEqual(["sonic-the-hedgehog-md", "bayonetta-multi"]);

    expect(
      filtrerObjets(OBJETS, {
        ...SANS_FILTRE,
        developpeur: "PlatinumGames",
      }).map((o) => o.slug),
    ).toEqual(["bayonetta-multi"]);

    expect(
      filtrerObjets(OBJETS, { ...SANS_FILTRE, q: "platinumgames" }).map(
        (o) => o.slug,
      ),
    ).toEqual(["bayonetta-multi"]);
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

  it("propose développeurs, consoles individuelles, éditeurs et années triés", () => {
    expect(developpeursProposes(OBJETS)).toEqual([
      "Atlus",
      "PlatinumGames",
      "Sega AM2",
      "Sonic Team",
    ]);
    expect(editeursProposes(OBJETS)).toEqual(["SEGA", "SEGA / Atlus"]);
    expect(editionsProposees(OBJETS)).toEqual([
      "Dreamcast",
      "Mega Drive",
      "PC",
      "PS3",
      "PS4",
      "PS5",
      "Switch",
      "Xbox 360",
      "Xbox One",
      "Xbox Series X|S",
    ]);
    expect(anneesProposees(OBJETS)).toEqual(["2019", "2009", "1999", "1991"]);
  });

  it("formate les dates de sortie en français", () => {
    expect(formaterDateSortie("1991-06-23")).toBe("23 juin 1991");
    expect(formaterDateSortie("invalide")).toBeNull();
    expect(formaterDateSortie(null)).toBeNull();
  });
});
