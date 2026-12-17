import { describe, expect, it } from "vitest";
import {
  candidatsRegion,
  indexerDat,
  lireDat,
  nomMiniature,
  regionsDuNom,
  urlBoite,
} from "./libretro";
import {
  cleTitre,
  lireInfobox,
  lireListeJeux,
  nomFichierWiki,
} from "./wikitable";

// Extraits recopiés des sources (liste Wikipédia de la Mega Drive, base No-Intro, article Yakuza 0).
const LISTE = `
{|class="wikitable plainrowheaders sortable"
|-
!rowspan="2"|Title(s)<ref name="a">source</ref>
!rowspan="2"|Developer(s)
!rowspan="2"|Publisher(s)
!colspan="4"|Release date
|-
!{{abbr|JP|Japan}}<br><ref name="a"/>
!{{abbr|NA|North America}}
!{{abbr|PAL|PAL regions}}
!Other
|-
!scope="row"|''[[Streets of Rage (video game)|Streets of Rage]]''<sup>NA/PAL</sup><br>''Bare Knuckle''<sup>JP</sup>
|[[Sega]]
|[[Sega]]
|{{dts|1991|08|02}}
|{{dts|1991|09}}
|{{dts|1991|09|15}}
|
|-
!scope="row"|''[[3 Ninjas Kick Back (video game)|3 Ninjas Kick Back]]''
|[[Malibu Interactive]]
|[[Psygnosis]]
|{{unreleased}}
|{{dts|1994}}
|{{unreleased}}
|
|}
`;

const DAT = `clrmamepro (
	name "Sega - Mega Drive - Genesis"
)

game (
	name "Bare Knuckle - Ikari no Tekken (Japan)"
	region "Japan"
	serial "G-4060"
)
game (
	name "Streets of Rage (World) (Rev A)"
	region "World"
)
game (
	name "Streets of Rage (USA, Europe)"
	region "USA / Europe"
	serial "MK-1214"
)
game (
	name "Streets of Rage (USA) (Beta)"
	region "USA"
)
`;

const ARTICLE = `{{Infobox video game
| title = Yakuza 0
| image = Yakuza0.jpg
| released = {{Collapsible list|title={{nobold|12 March 2015}}|'''PlayStation 3'''{{Video game release|JP|12 March 2015}}'''PlayStation 4'''{{Video game release|JP|12 March 2015|WW|24 January 2017}}'''Windows'''{{Video game release|WW|1 August 2018}}}}
| genre = [[Action-adventure]]
}}`;

describe("listes de jeux Wikipédia", () => {
  it("lit les régions, les dates complètes et les titres régionaux", () => {
    const lignes = lireListeJeux(LISTE);
    expect(lignes).toEqual([
      {
        titres: [
          { titre: "Streets of Rage", regions: ["US", "EU"] },
          { titre: "Bare Knuckle", regions: ["JAP"] },
        ],
        sorties: { JAP: "1991-08-02", US: null, EU: "1991-09-15" },
      },
      {
        titres: [{ titre: "3 Ninjas Kick Back", regions: [] }],
        sorties: { US: null },
      },
    ]);
  });

  it("compare les titres sans casse, ponctuation ni article", () => {
    expect(cleTitre("Shinobi III: Return of the Ninja Master")).toBe(
      cleTitre("Shinobi III - Return of the Ninja Master"),
    );
    expect(cleTitre("Revenge of Shinobi, The")).toBe(
      cleTitre("The Revenge of Shinobi"),
    );
  });

  it("lit l'image et les régions de l'infobox pour une console donnée", () => {
    expect(lireInfobox(ARTICLE, "PS4")).toEqual({
      image: "Yakuza0.jpg",
      sorties: { JAP: "2015-03-12", US: "2017-01-24", EU: "2017-01-24" },
    });
    expect(lireInfobox(ARTICLE, "PS3")?.sorties).toEqual({ JAP: "2015-03-12" });
    expect(lireInfobox(ARTICLE, "PC")?.sorties).toEqual({
      JAP: "2018-08-01",
      US: "2018-08-01",
      EU: "2018-08-01",
    });
    expect(lireInfobox("Pas un jeu", "PC")).toBeNull();
  });
});

describe("nom de fichier d'une image Wikipédia", () => {
  it("retire le préfixe File: / Image: et met la première lettre en majuscule", () => {
    expect(nomFichierWiki("File:Humankind cover art.jpg")).toBe(
      "Humankind_cover_art.jpg",
    );
    expect(nomFichierWiki("image: Dawn of War III Cover.png")).toBe(
      "Dawn_of_War_III_Cover.png",
    );
    expect(nomFichierWiki("vt2box.jpg")).toBe("Vt2box.jpg");
    expect(nomFichierWiki("Yakuza 0.jpg")).toBe("Yakuza_0.jpg");
  });
});

describe("bases et boîtes libretro", () => {
  it("lit les régions d'un nom No-Intro", () => {
    expect(regionsDuNom("Sonic The Hedgehog (USA, Europe)")).toEqual([
      "US",
      "EU",
    ]);
    expect(regionsDuNom("Columns (World)")).toEqual(["JAP", "US", "EU"]);
    expect(regionsDuNom("Pulseman (Japan) (Rev 1)")).toEqual(["JAP"]);
    expect(regionsDuNom("10 Super Jogos (Brazil)")).toEqual([]);
  });

  it("écarte les prototypes et préfère la boîte propre à la région", () => {
    const index = indexerDat(lireDat(DAT));
    const entrees = index.get(cleTitre("Streets of Rage")) ?? [];
    expect(entrees.map((e) => e.nom)).toEqual([
      "Streets of Rage (World) (Rev A)",
      "Streets of Rage (USA, Europe)",
    ]);
    expect(candidatsRegion(entrees, "US").map((e) => e.nom)).toEqual([
      "Streets of Rage (USA, Europe)",
      "Streets of Rage (World) (Rev A)",
    ]);
    expect(
      index.get(cleTitre("Bare Knuckle - Ikari no Tekken"))?.[0],
    ).toMatchObject({
      regions: ["JAP"],
      exclusive: true,
      reference: "G-4060",
    });
  });

  it("construit l'adresse de la boîte (caractères interdits remplacés)", () => {
    expect(nomMiniature("Sonic & Knuckles (World)")).toBe(
      "Sonic _ Knuckles (World).png",
    );
    expect(
      urlBoite("Sega_-_Mega_Drive_-_Genesis", "Ecco: The Tides (USA)"),
    ).toBe(
      "https://raw.githubusercontent.com/libretro-thumbnails/Sega_-_Mega_Drive_-_Genesis/master/Named_Boxarts/Ecco_%20The%20Tides%20(USA).png",
    );
  });
});
