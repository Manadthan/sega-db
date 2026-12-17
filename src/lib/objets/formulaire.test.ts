import { describe, expect, it } from "vitest";
import { genererSlug, validerObjetFormulaire } from "./formulaire";

function form(champs: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(champs)) fd.set(k, v);
  return fd;
}

describe("formulaire de jeu sega-db", () => {
  it("génère un slug propre sans accents ni caractères spéciaux", () => {
    expect(genererSlug("Sonic the Hedgehog — Édition Spéciale #1")).toBe(
      "sonic-the-hedgehog-edition-speciale-1",
    );
    expect(genererSlug("  NiGHTS into Dreams... (1996)! ")).toBe(
      "nights-into-dreams-1996",
    );
  });

  it("valide une saisie complète (dès 1966) et déduit l'année depuis la date de sortie", () => {
    const res = validerObjetFormulaire(
      form({
        titre: "Periscope",
        categorie: "arcade",
        ere: "arcade-classics",
        marche: "jap",
        developpeur: "SEGA, Namco",
        editeur: "SEGA",
        edition: "Arcade",
        numero: "1",
        date_sortie: "1966-08-01",
        reference: "SEGA-1966",
        lien_officiel: "https://www.sega.jp/",
        details: "Jeu électromécanique emblématique de SEGA",
        sortie_EU: "on",
      }),
    );
    expect(res).toEqual({
      ok: true,
      sorties: ["JAP", "EU"],
      donnees: {
        slug: "periscope",
        categorie: "arcade",
        console: "Arcade",
        ere: "arcade-classics",
        marche: "JAP",
        titre: "Periscope",
        titre_original: null,
        developpeur: "SEGA, Namco",
        editeur: "SEGA",
        edition: "Arcade",
        numero: 1,
        annee: 1966,
        date_sortie: "1966-08-01",
        reference: "SEGA-1966",
        details: "Jeu électromécanique emblématique de SEGA",
        lien_officiel: "https://www.sega.jp/",
        image_url: null,
      },
    });
  });

  it("exige une console pour les autres consoles que Sega et garde celle saisie", () => {
    const sans = validerObjetFormulaire(
      form({
        titre: "Sonic Mania",
        categorie: "multi",
        ere: "sonic",
        marche: "us",
      }),
    );
    expect(sans.ok).toBe(false);
    const avec = validerObjetFormulaire(
      form({
        titre: "Sonic Mania",
        categorie: "multi",
        ere: "sonic",
        marche: "us",
        console: "Switch",
      }),
    );
    expect(avec.ok && avec.donnees.console).toBe("Switch");
    expect(avec.ok && avec.sorties).toEqual(["US"]);
  });

  it("rejette les valeurs invalides (titre vide, année < 1966, URL javascript, numéro <= 0)", () => {
    const res = validerObjetFormulaire(
      form({
        titre: "   ",
        slug: "../hack",
        categorie: "inconnue",
        ere: "inconnue",
        marche: "FR",
        numero: "0",
        annee: "1960",
        date_sortie: "23/06/1991",
        lien_officiel: "javascript:alert(1)",
        image_url: "ftp://example.com/a.jpg",
      }),
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.erreurs.length).toBeGreaterThanOrEqual(8);
    }
  });
});
