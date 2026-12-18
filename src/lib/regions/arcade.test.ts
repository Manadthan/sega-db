import { describe, expect, it } from "vitest";
import {
  affichesArcade,
  indexerMame,
  lireDatMame,
  regionsVersion,
  versionsArcade,
} from "./arcade";

// Extrait de metadat/mame/MAME.dat (libretro-database), écrit à la main.
const DAT = `clrmamepro (
\tname "MAME - Consolidated ROM Sets"
)

game (
\tname "After Burner (Japan)"
\tyear "1987"
\tdeveloper "Sega"
\trom ( name aburner.zip size 1 crc 0 )
)

game (
\tname "After Burner"
\tyear "1987"
\tdeveloper "Sega"
)

game (
\tname "After Burner (Mega-Tech, SMS based)"
\tyear "1987"
\tdeveloper "Sega"
)

game (
\tname "Daytona USA (Japan, Revision A)"
\tyear "1994"
\tdeveloper "Sega"
)

game (
\tname "Golden Axe (World, Rev A)"
\tyear "1989"
\tdeveloper "Sega"
)

game (
\tname "Golden Axe (US, bootleg)"
\tyear "1989"
\tdeveloper "Sega"
)

game (
\tname "Out Run (sitdown/upright, Rev B)"
\tyear "1986"
\tdeveloper "Sega"
)

game (
\tname "Out Run (set 1)"
\tyear "2003"
\tdeveloper "Sega"
)

game (
\tname "10-Yard Fight (Japan)"
\tyear "1983"
\tdeveloper "Irem"
)
`;

describe("jeux d'arcade de MAME", () => {
  const index = indexerMame(lireDatMame(DAT));

  it("lit les jeux Sega et écarte les versions sans intérêt", () => {
    expect(lireDatMame(DAT)).toHaveLength(9);
    expect(index.get("afterburner")?.map((j) => j.nom)).toEqual([
      "After Burner (Japan)",
      "After Burner",
    ]);
    expect(index.has("10yardfight")).toBe(false);
    expect(index.get("goldenaxe")?.map((j) => j.nom)).toEqual([
      "Golden Axe (World, Rev A)",
    ]);
  });

  it("déduit les régions des versions", () => {
    expect(regionsVersion("Daytona USA (Japan, Revision A)")).toEqual(["JAP"]);
    expect(regionsVersion("Golden Axe (World, Rev A)")).toEqual([
      "JAP",
      "US",
      "EU",
    ]);
    expect(regionsVersion("Out Run (sitdown/upright, Rev B)")).toEqual([]);
    expect(regionsVersion("Super Hang-On (US/Europe)")).toEqual(["US", "EU"]);
  });

  it("rapproche un jeu du catalogue par titre et année", () => {
    expect(versionsArcade(index, "Out Run", 1986).map((j) => j.nom)).toEqual([
      "Out Run (sitdown/upright, Rev B)",
    ]);
    expect(versionsArcade(index, "OutRun", null)).toHaveLength(2);
    expect(versionsArcade(index, "Inconnu", 1990)).toEqual([]);
  });

  it("propose d'abord l'affiche de la version la plus simple", () => {
    expect(affichesArcade(versionsArcade(index, "After Burner", 1987))).toEqual(
      ["After Burner", "After Burner (Japan)"],
    );
  });
});
