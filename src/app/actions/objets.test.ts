import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  exigerProprietaire,
  televerserVisuel,
  supprimerVisuelStocke,
  revalidatePath,
  redirect,
  insert,
  updateEq,
  deleteEq,
  maybeSingle,
  upsertSorties,
  deleteSortiesIn,
} = vi.hoisted(() => ({
  exigerProprietaire: vi.fn(),
  televerserVisuel: vi.fn(),
  supprimerVisuelStocke: vi.fn(),
  revalidatePath: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
  insert: vi.fn(),
  updateEq: vi.fn(),
  deleteEq: vi.fn(),
  maybeSingle: vi.fn(),
  upsertSorties: vi.fn(),
  deleteSortiesIn: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/auth/proprietaire", () => ({ exigerProprietaire }));
vi.mock("@/lib/visuels/televersement", () => ({
  televerserVisuel,
  supprimerVisuelStocke,
}));

import { creerObjet, modifierObjet, supprimerObjet } from "./objets";

const ID = "00000000-0000-0000-0000-000000000010";

function form(champs: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(champs)) fd.set(k, v);
  return fd;
}

describe("actions CRUD jeux (propriétaire)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    upsertSorties.mockResolvedValue({ error: null });
    deleteSortiesIn.mockResolvedValue({ error: null });
    exigerProprietaire.mockResolvedValue({
      from: (table: string) =>
        table === "sorties"
          ? {
              upsert: upsertSorties,
              delete: () => ({ eq: () => ({ in: deleteSortiesIn }) }),
            }
          : {
              insert: (ligne: unknown) => ({
                select: () => ({ single: () => insert(ligne) }),
              }),
              select: () => ({ eq: () => ({ maybeSingle }) }),
              update: () => ({ eq: updateEq }),
              delete: () => ({ eq: deleteEq }),
            },
    });
  });

  it("crée un jeu valide, révalide / et redirige vers sa fiche", async () => {
    insert.mockResolvedValueOnce({ data: { id: ID }, error: null });
    await expect(
      creerObjet(
        {},
        form({
          titre: "Sonic the Hedgehog 2",
          categorie: "mega-drive",
          ere: "sonic",
          marche: "US",
          developpeur: "Sega Technical Institute, Sonic Team",
          editeur: "SEGA",
          annee: "1992",
          sortie_JAP: "on",
        }),
      ),
    ).rejects.toThrow("REDIRECT:/objets/sonic-the-hedgehog-2");

    // Sorties JAP (cochée) et US (région par défaut) enregistrées, PAL retirée.
    expect(upsertSorties).toHaveBeenCalledWith(
      [
        { objet_id: ID, region: "JAP", source: "manuel" },
        { objet_id: ID, region: "US", source: "manuel" },
      ],
      { onConflict: "objet_id,region", ignoreDuplicates: true },
    );
    expect(deleteSortiesIn).toHaveBeenCalledWith("region", ["EU"]);

    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: "sonic-the-hedgehog-2",
        titre: "Sonic the Hedgehog 2",
        developpeur: "Sega Technical Institute, Sonic Team",
        console: "Mega Drive",
        image_path: null,
      }),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/objets/sonic-the-hedgehog-2");
  });

  it("signale un doublon de slug (code 23505)", async () => {
    insert.mockResolvedValueOnce({
      data: null,
      error: { code: "23505", message: "dup" },
    });
    const res = await creerObjet(
      {},
      form({
        titre: "Sonic the Hedgehog",
        categorie: "mega-drive",
        ere: "sonic",
        marche: "US",
      }),
    );
    expect(res.erreurs?.[0]).toMatch(/existe déjà/i);
  });

  it("modifie un jeu, supprime son ancien visuel si demandé et révalide", async () => {
    maybeSingle.mockResolvedValueOnce({
      data: { slug: "ancien-slug", image_path: "ancien-v1" },
      error: null,
    });
    updateEq.mockResolvedValueOnce({ error: null });

    await expect(
      modifierObjet(
        {},
        form({
          id: ID,
          slug: "nouveau-slug",
          titre: "Nouveau titre",
          categorie: "dreamcast",
          ere: "autre",
          marche: "JAP",
          supprimer_visuel: "on",
        }),
      ),
    ).rejects.toThrow("REDIRECT:/objets/nouveau-slug");

    expect(supprimerVisuelStocke).toHaveBeenCalledWith(
      expect.anything(),
      "ancien-v1",
    );
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/objets/ancien-slug");
    expect(revalidatePath).toHaveBeenCalledWith("/objets/nouveau-slug");
  });

  it("supprime un jeu, nettoie son visuel et redirige vers /", async () => {
    maybeSingle.mockResolvedValueOnce({
      data: { slug: "a-supprimer", image_path: "a-supprimer-v1" },
      error: null,
    });
    deleteEq.mockResolvedValueOnce({ error: null });

    await expect(supprimerObjet({}, form({ id: ID }))).rejects.toThrow(
      "REDIRECT:/",
    );
    expect(supprimerVisuelStocke).toHaveBeenCalledWith(
      expect.anything(),
      "a-supprimer-v1",
    );
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/objets/a-supprimer");
  });
});
