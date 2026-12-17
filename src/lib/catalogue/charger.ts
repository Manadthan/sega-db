import "server-only";
import { supabaseEnvOptionnel } from "@/lib/supabase/env";
import { toutesLesPages } from "@/lib/supabase/pages";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { resoudreImageObjet } from "@/lib/visuels/stockage";
import type { Database } from "@/types/database";
import { TRI_PAR_DEFAUT, trierObjets } from "./tri";
import type { ObjetCatalogue, SortieRegion } from "./types";

type LigneObjet = Database["sega"]["Tables"]["objets"]["Row"];
type LigneSortie = Database["sega"]["Tables"]["sorties"]["Row"];

/** Jeu de démonstration utilisé uniquement si Supabase n'est pas encore configuré (ex. 1er build Vercel). */
export const OBJETS_DEPART: ObjetCatalogue[] = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    slug: "outrun-arcade",
    categorie: "arcade",
    console: "Arcade",
    ere: "arcade-classics",
    marche: "JAP",
    titre: "OutRun (Arcade)",
    titreOriginal: "アウトラン",
    developpeur: "Sega AM2",
    editeur: "SEGA",
    edition: "Arcade (OutRun Hardware)",
    numero: null,
    annee: 1986,
    dateSortie: "1986-09-20",
    reference: "SEGA-OR-86",
    details:
      "Icône absolue de l'arcade : cabriolet rouge, routes côtières et radio sélectionnable.",
    lienOfficiel: null,
    imagePath: null,
    imageUrl: null,
    sorties: [
      {
        region: "JAP",
        titre: null,
        dateSortie: "1986-09-20",
        reference: "SEGA-OR-86",
        imagePath: null,
      },
    ],
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    slug: "sonic-the-hedgehog-md",
    categorie: "mega-drive",
    console: "Mega Drive",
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
    details:
      "Première aventure de la mascotte de SEGA par Sonic Team, de Green Hill Zone à Scrap Brain.",
    lienOfficiel: null,
    imagePath: null,
    imageUrl: null,
    sorties: [
      {
        region: "JAP",
        titre: null,
        dateSortie: "1991-07-26",
        reference: null,
        imagePath: null,
      },
      {
        region: "US",
        titre: null,
        dateSortie: "1991-06-23",
        reference: "MK-1009",
        imagePath: null,
      },
      {
        region: "EU",
        titre: null,
        dateSortie: "1991-06-23",
        reference: null,
        imagePath: null,
      },
    ],
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    slug: "nights-into-dreams-saturn",
    categorie: "saturn",
    console: "Saturn",
    ere: "autre",
    marche: "JAP",
    titre: "NiGHTS into Dreams...",
    titreOriginal: "ナイツ",
    developpeur: "Sonic Team",
    editeur: "SEGA",
    edition: "Sega Saturn",
    numero: null,
    annee: 1996,
    dateSortie: "1996-07-05",
    reference: "GS-9046",
    details:
      "Chef-d'œuvre onirique de Sonic Team conçu autour de la manette analogique 3D Control Pad.",
    lienOfficiel: null,
    imagePath: null,
    imageUrl: null,
    sorties: [
      {
        region: "JAP",
        titre: null,
        dateSortie: "1996-07-05",
        reference: "GS-9046",
        imagePath: null,
      },
      {
        region: "US",
        titre: null,
        dateSortie: "1996-07-31",
        reference: null,
        imagePath: null,
      },
      {
        region: "EU",
        titre: null,
        dateSortie: "1996-08-01",
        reference: null,
        imagePath: null,
      },
    ],
  },
  {
    id: "00000000-0000-0000-0000-000000000004",
    slug: "shenmue-dc",
    categorie: "dreamcast",
    console: "Dreamcast",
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
    details:
      "Fresque interactive pionnière de Yu Suzuki à Yokosuka en 1986, mêlant enquête, QTE et arts martiaux.",
    lienOfficiel: null,
    imagePath: null,
    imageUrl: null,
    sorties: [
      {
        region: "JAP",
        titre: null,
        dateSortie: "1999-12-29",
        reference: "HDR-0016",
        imagePath: null,
      },
      {
        region: "US",
        titre: null,
        dateSortie: "2000-11-08",
        reference: null,
        imagePath: null,
      },
      {
        region: "EU",
        titre: null,
        dateSortie: "2000-12-01",
        reference: null,
        imagePath: null,
      },
    ],
  },
  {
    id: "00000000-0000-0000-0000-000000000005",
    slug: "like-a-dragon-infinite-wealth-ps5",
    categorie: "multi",
    console: "PS5",
    ere: "yakuza",
    marche: "JAP",
    titre: "Like a Dragon: Infinite Wealth",
    titreOriginal: "龍が如く8",
    developpeur: "Ryu Ga Gotoku Studio",
    editeur: "SEGA",
    edition: "PS5",
    numero: 8,
    annee: 2024,
    dateSortie: "2024-01-26",
    reference: "ELJM-30363",
    details:
      "Aventure RPG monumentale réunissant Ichiban Kasuga et Kazuma Kiryu entre le Japon et Hawaï.",
    lienOfficiel: null,
    imagePath: null,
    imageUrl: null,
    sorties: [
      {
        region: "JAP",
        titre: null,
        dateSortie: "2024-01-26",
        reference: "ELJM-30363",
        imagePath: null,
      },
      {
        region: "US",
        titre: null,
        dateSortie: "2024-01-26",
        reference: null,
        imagePath: null,
      },
      {
        region: "EU",
        titre: null,
        dateSortie: "2024-01-26",
        reference: null,
        imagePath: null,
      },
    ],
  },
];

const ORDRE_REGIONS: Record<SortieRegion["region"], number> = {
  JAP: 0,
  US: 1,
  EU: 2,
};

function versSortie(l: LigneSortie): SortieRegion {
  return {
    region: l.region,
    titre: l.titre ?? null,
    dateSortie: l.date_sortie ?? null,
    reference: l.reference ?? null,
    imagePath: l.image_path ?? null,
  };
}

function versObjet(
  l: LigneObjet,
  lignesSorties: LigneSortie[],
): ObjetCatalogue {
  const sorties = lignesSorties
    .map(versSortie)
    .sort((a, b) => ORDRE_REGIONS[a.region] - ORDRE_REGIONS[b.region]);
  // Jaquette par défaut : celle du jeu, sinon celle de sa région par défaut, sinon la première trouvée.
  const imagePath =
    l.image_path ??
    sorties.find((s) => s.region === l.marche)?.imagePath ??
    sorties.find((s) => s.imagePath)?.imagePath ??
    null;
  const imageUrl = l.image_url ?? null;
  return {
    id: l.id,
    slug: l.slug,
    categorie: l.categorie,
    console: l.console,
    ere: l.ere,
    marche: l.marche,
    titre: l.titre,
    titreOriginal: l.titre_original ?? null,
    developpeur: l.developpeur ?? null,
    editeur: l.editeur ?? null,
    edition: l.edition ?? null,
    numero: l.numero ?? null,
    annee: l.annee ?? null,
    dateSortie: l.date_sortie ?? null,
    reference: l.reference ?? null,
    details: l.details ?? null,
    lienOfficiel: l.lien_officiel ?? null,
    imagePath,
    imageUrl: resoudreImageObjet({ imagePath, imageUrl }),
    sorties,
  };
}

export async function chargerCatalogue(): Promise<ObjetCatalogue[]> {
  if (!supabaseEnvOptionnel())
    return trierObjets(OBJETS_DEPART, TRI_PAR_DEFAUT);
  const supabase = createSupabasePublicClient();
  const [lignes, sorties] = await Promise.all([
    toutesLesPages<LigneObjet>(
      (de, a) =>
        supabase
          .from("objets")
          .select("*")
          .order("annee", { ascending: true, nullsFirst: false })
          .order("titre")
          .order("id")
          .range(de, a),
      "Catalogue Sega",
    ),
    toutesLesPages<LigneSortie>(
      (de, a) =>
        supabase
          .from("sorties")
          .select("*")
          .order("objet_id")
          .order("region")
          .range(de, a),
      "Sorties régionales",
    ),
  ]);
  const parObjet = new Map<string, LigneSortie[]>();
  for (const s of sorties) {
    const liste = parObjet.get(s.objet_id) ?? [];
    liste.push(s);
    parObjet.set(s.objet_id, liste);
  }
  return trierObjets(
    lignes.map((l) => versObjet(l, parObjet.get(l.id) ?? [])),
    TRI_PAR_DEFAUT,
  );
}

export async function chargerObjetParSlug(
  slug: string,
): Promise<ObjetCatalogue | null> {
  if (!supabaseEnvOptionnel()) {
    return OBJETS_DEPART.find((o) => o.slug === slug) ?? null;
  }
  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("objets")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Objet ${slug} illisible : ${error.message}`);
  if (!data) return null;
  const { data: sorties, error: erreurSorties } = await supabase
    .from("sorties")
    .select("*")
    .eq("objet_id", data.id);
  if (erreurSorties) {
    throw new Error(`Sorties de ${slug} illisibles : ${erreurSorties.message}`);
  }
  return versObjet(data, sorties ?? []);
}
