import { describe, expect, it } from "vitest";
import {
  baseVisuel,
  cheminVisuel,
  estJaquetteHdValide,
  resoudreImageObjet,
  srcsetVisuel,
  urlVisuel,
} from "./stockage";

const BASE_URL = "https://exemple.supabase.co";

describe("stockage des visuels sega-visuels", () => {
  it("construit base, chemins WebP, URL publique et srcSet 300w/680w", () => {
    const base = baseVisuel("sonic-the-hedgehog-md", "v1");
    expect(base).toBe("sonic-the-hedgehog-md-v1");
    expect(cheminVisuel(base, 300)).toBe("sonic-the-hedgehog-md-v1-300.webp");
    expect(cheminVisuel(base, 680)).toBe("sonic-the-hedgehog-md-v1-680.webp");
    expect(urlVisuel(base, 680, `${BASE_URL}/`)).toBe(
      "https://exemple.supabase.co/storage/v1/object/public/sega-visuels/sonic-the-hedgehog-md-v1-680.webp",
    );
    expect(srcsetVisuel(base, BASE_URL)).toBe(
      "https://exemple.supabase.co/storage/v1/object/public/sega-visuels/sonic-the-hedgehog-md-v1-300.webp 300w, " +
        "https://exemple.supabase.co/storage/v1/object/public/sega-visuels/sonic-the-hedgehog-md-v1-680.webp 680w",
    );
  });

  it("rejette les chemins hors format (traversée de répertoire, majuscules)", () => {
    expect(() => baseVisuel("../hack", "v1")).toThrow();
    expect(() => baseVisuel("sonic-the-hedgehog-md", "V1!")).toThrow();
    expect(() => cheminVisuel("../hack", 300)).toThrow();
  });

  it("donne priorité au bucket sega-visuels puis retombe sur imageUrl", () => {
    expect(
      resoudreImageObjet(
        {
          imagePath: "sonic-the-hedgehog-md-v1",
          imageUrl: "https://autre.fr/img.jpg",
        },
        BASE_URL,
      ),
    ).toBe(
      "https://exemple.supabase.co/storage/v1/object/public/sega-visuels/sonic-the-hedgehog-md-v1-680.webp",
    );
    expect(
      resoudreImageObjet(
        { imagePath: null, imageUrl: "https://autre.fr/img.jpg" },
        BASE_URL,
      ),
    ).toBe("https://autre.fr/img.jpg");
    expect(
      resoudreImageObjet({ imagePath: null, imageUrl: null }, BASE_URL),
    ).toBeNull();
  });

  it("valide les dimensions HD minimales (≥ 500×500 px)", () => {
    expect(estJaquetteHdValide({ width: 680, height: 1000 })).toBe(true);
    expect(estJaquetteHdValide({ width: 600, height: 600 })).toBe(true);
    expect(estJaquetteHdValide({ width: 210, height: 300 })).toBe(false);
    expect(estJaquetteHdValide({})).toBe(false);
  });
});
