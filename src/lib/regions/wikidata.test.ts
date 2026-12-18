import { describe, expect, it } from "vitest";
import { lireTableauJaponMonde } from "./wikitable";
import {
  choisirElement,
  plateformesCitees,
  sortiesWikidata,
  type ElementWikidata,
} from "./wikidata";

// Réponses de l'API Wikidata (wbsearchentities, wbgetentities), réduites et écrites à la main.
const date = (time: string, precision = 11) => ({
  datavalue: { value: { time, precision } },
});
const id = (q: string) => ({ datavalue: { value: { id: q } } });

const NOMS = new Map([
  ["Q19610114", "Nintendo Switch"],
  ["Q1406", "Microsoft Windows"],
  ["Q5014725", "PlayStation 4"],
]);

describe("Wikidata", () => {
  it("choisit le jeu vidéo dont le nom est exactement le titre", () => {
    const resultats = [
      { id: "Q1", label: "Persona 5", description: "2016 video game" },
      {
        id: "Q63385672",
        label: "Persona 5 Royal",
        description: "2020 video game, enhanced version of Persona 5",
      },
      { id: "Q2", label: "Persona 5 Royal", description: "soundtrack album" },
    ];
    expect(choisirElement(resultats, "Persona 5 Royal")).toBe("Q63385672");
    expect(choisirElement(resultats, "Persona 6")).toBeNull();
  });

  it("une date sans lieu ni plateforme vaut sortie mondiale si la console est citée", () => {
    const element: ElementWikidata = {
      id: "Q108254416",
      claims: {
        P400: [{ mainsnak: id("Q19610114") }, { mainsnak: id("Q5014725") }],
        P577: [
          {
            mainsnak: date("+2021-09-07T00:00:00Z"),
            qualifiers: { P291: [id("Q13780930")] },
          },
        ],
      },
    };
    expect(plateformesCitees(element)).toEqual(["Q19610114", "Q5014725"]);
    expect(sortiesWikidata(element, NOMS, "Switch")).toEqual({
      JAP: "2021-09-07",
      US: "2021-09-07",
      EU: "2021-09-07",
    });
    expect(sortiesWikidata(element, NOMS, "PC")).toEqual({});
  });

  it("préfère les dates propres à la console et à la région", () => {
    const element: ElementWikidata = {
      id: "Q63385672",
      claims: {
        P400: [{ mainsnak: id("Q19610114") }, { mainsnak: id("Q1406") }],
        P577: [
          {
            mainsnak: date("+2019-10-31T00:00:00Z"),
            qualifiers: { P291: [id("Q17")] },
          },
          {
            mainsnak: date("+2022-10-21T00:00:00Z"),
            qualifiers: { P400: [id("Q19610114"), id("Q1406")] },
          },
          {
            mainsnak: date("+2022-00-00T00:00:00Z", 9),
            qualifiers: { P400: [id("Q19610114")], P291: [id("Q17")] },
            rank: "deprecated",
          },
        ],
      },
    };
    expect(sortiesWikidata(element, NOMS, "PC")).toEqual({
      JAP: "2022-10-21",
      US: "2022-10-21",
      EU: "2022-10-21",
    });
  });
});

describe("tableau Sega Ages (Japon / monde)", () => {
  it("lit les dates japonaises et mondiales, cellules fusionnées comprises", () => {
    const article = `Liste :
{| class="wikitable sortable"
|-
! Title !! Original system !! Japanese release !! Worldwide release
|-
| ''[[Sonic the Hedgehog (1991 video game)|Sonic the Hedgehog]]''||[[Sega Genesis]]
| colspan="2" | {{dts|September 20, 2018}}
|-
| ''[[Out Run]]'' ||[[Arcade game|Arcade]]
|| {{dts|November 29, 2018}} || {{dts|January 10, 2019}}
|-
| ''[[Puzzle & Action: Ichidant-R]]'' || Arcade
|| {{dts|December 19, 2019}} || {{n/a}}
|}`;
    expect(lireTableauJaponMonde(article)).toEqual([
      {
        titre: "Sonic the Hedgehog",
        sorties: { JAP: "2018-09-20", US: "2018-09-20", EU: "2018-09-20" },
      },
      {
        titre: "Out Run",
        sorties: { JAP: "2018-11-29", US: "2019-01-10", EU: "2019-01-10" },
      },
      {
        titre: "Puzzle & Action: Ichidant-R",
        sorties: { JAP: "2019-12-19" },
      },
    ]);
  });
});
