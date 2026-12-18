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

  it("lit les plateformes groupées dans un même gras ou séparées par un retour à la ligne", () => {
    const infobox = (released: string) =>
      `{{Infobox video game\n| title = Jeu\n| released = ${released}\n| genre = Action\n}}`;
    const groupe = infobox(
      "'''Microsoft Windows, Mac OS X'''{{vgrelease|EU|5 November 2010|NA|9 November 2010}}",
    );
    expect(lireInfobox(groupe, "PC")?.sorties).toEqual({
      US: "2010-11-09",
      EU: "2010-11-05",
    });
    const esperluette = infobox(
      "'''OS X & Windows'''{{Video game release|WW|17 February 2015}}'''Linux'''{{Video game release|WW|10 December 2015}}",
    );
    expect(lireInfobox(esperluette, "PC")?.sorties).toEqual({
      JAP: "2015-02-17",
      US: "2015-02-17",
      EU: "2015-02-17",
    });
    const retour = infobox(
      "{{collapsible list|title=December 1999|'''Arcade'''<br />{{vgrelease|JP|December 1999}}'''Windows'''<br />{{vgrelease|EU|March 8, 2002}}}}",
    );
    expect(lireInfobox(retour, "PC")?.sorties).toEqual({ EU: "2002-03-08" });
  });

  it("lit les régions d'un jeu d'arcade, sans supposer de sortie mondiale", () => {
    const article = `{{Infobox video game
| title = Borderline
| image = Borderline arcade flyer.jpg
| platforms = [[Arcade video game|Arcade]], [[SG-1000]]
| released = '''Arcade'''{{Video game release|JP|1981|NA|1981}}'''SG-1000'''{{Video game release|JP|July 15, 1983}}
}}`;
    expect(lireInfobox(article, "Arcade", { dateSansRegion: false })).toEqual({
      image: "Borderline arcade flyer.jpg",
      sorties: { JAP: null, US: null },
    });
    const seule = `{{Infobox video game\n| released = 1995\n}}`;
    expect(
      lireInfobox(seule, "Arcade", { dateSansRegion: false })?.sorties,
    ).toEqual({});
  });

  it("lit les dates sans modèle de régions comme des sorties mondiales", () => {
    const infobox = (released: string) =>
      `{{Infobox video game\n| title = Jeu\n| released = ${released}\n| genre = Action\n}}`;
    const monde = (date: string) => ({ JAP: date, US: date, EU: date });
    // Liste « plateformes en gras, puis date » dans {{ubl}}.
    const ubl = infobox(
      "{{ubl|'''Windows''',  '''PS4''', '''PS5''', '''Xbox One''', '''Xbox Series X/S'''|October 19, 2023|'''Nintendo Switch'''|TBA}}",
    );
    expect(lireInfobox(ubl, "PS4")?.sorties).toEqual(monde("2023-10-19"));
    expect(lireInfobox(ubl, "Switch")?.sorties).toEqual({});
    // Plateformes séparées par des virgules dans un même gras, dates au format européen.
    const br = infobox(
      "'''PS4, PS5, Xbox One, {{nowrap|Xbox Series X/S}}'''<br/>September 24, 2021<br/>'''Windows'''<br/>14 September 2022",
    );
    expect(lireInfobox(br, "Xbox Series X|S")?.sorties).toEqual(
      monde("2021-09-24"),
    );
    expect(lireInfobox(br, "PC")?.sorties).toEqual(monde("2022-09-14"));
    // Une seule date, sans plateforme : sortie mondiale.
    expect(lireInfobox(infobox("6 November 2023"), "PC")?.sorties).toEqual(
      monde("2023-11-06"),
    );
    expect(
      lireInfobox(infobox("{{Start date|2019|3|21}}"), "PS4")?.sorties,
    ).toEqual(monde("2019-03-21"));
    // Plateformes nommées, mais pas la console : rien.
    expect(
      lireInfobox(infobox("'''Windows'''<br/>8 November 2022"), "PS5")?.sorties,
    ).toEqual({});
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
