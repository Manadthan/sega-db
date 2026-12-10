import "server-only";
import { supabaseEnvOptionnel } from "@/lib/supabase/env";
import { toutesLesPages } from "@/lib/supabase/pages";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { resoudreImageObjet } from "@/lib/visuels/stockage";
import type { Database } from "@/types/database";
import { TRI_PAR_DEFAUT, trierObjets } from "./tri";
import type { ObjetCatalogue } from "./types";

type LigneObjet = Database["sega"]["Tables"]["objets"]["Row"];

/** Jeu de démonstration utilisé uniquement si Supabase n'est pas encore configuré (ex. 1er build Vercel). */
export const OBJETS_DEPART: ObjetCatalogue[] = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    slug: "outrun-arcade",
    categorie: "arcade",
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
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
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
    details:
      "Première aventure de la mascotte de SEGA par Sonic Team, de Green Hill Zone à Scrap Brain.",
    lienOfficiel: null,
    imagePath: null,
    imageUrl: null,
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    slug: "nights-into-dreams-saturn",
    categorie: "saturn",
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
  },
  {
    id: "00000000-0000-0000-0000-000000000004",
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
    details:
      "Fresque interactive pionnière de Yu Suzuki à Yokosuka en 1986, mêlant enquête, QTE et arts martiaux.",
    lienOfficiel: null,
    imagePath: null,
    imageUrl: null,
  },
  {
    id: "00000000-0000-0000-0000-000000000005",
    slug: "like-a-dragon-infinite-wealth-multi",
    categorie: "multi",
    ere: "yakuza",
    marche: "JAP",
    titre: "Like a Dragon: Infinite Wealth",
    titreOriginal: "龍が如く8",
    developpeur: "Ryu Ga Gotoku Studio",
    editeur: "SEGA",
    edition: "PS4 / PS5 / Xbox One / Xbox Series X|S / PC",
    numero: 8,
    annee: 2024,
    dateSortie: "2024-01-26",
    reference: "ELJM-30363",
    details:
      "Aventure RPG monumentale réunissant Ichiban Kasuga et Kazuma Kiryu entre le Japon et Hawaï.",
    lienOfficiel: null,
    imagePath: null,
    imageUrl: null,
  },
];

function versObjet(l: LigneObjet): ObjetCatalogue {
  const imagePath = l.image_path ?? null;
  const imageUrl = l.image_url ?? null;
  return {
    id: l.id,
    slug: l.slug,
    categorie: l.categorie,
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
  };
}

export async function chargerCatalogue(): Promise<ObjetCatalogue[]> {
  if (!supabaseEnvOptionnel())
    return trierObjets(OBJETS_DEPART, TRI_PAR_DEFAUT);
  const supabase = createSupabasePublicClient();
  const lignes = await toutesLesPages<LigneObjet>(
    (de, a) =>
      supabase
        .from("objets")
        .select("*")
        .order("annee", { ascending: true, nullsFirst: false })
        .order("titre")
        .order("id")
        .range(de, a),
    "Catalogue Sega",
  );
  return trierObjets(lignes.map(versObjet), TRI_PAR_DEFAUT);
}

export async function chargerObjetParSlug(
  slug: string,
): Promise<ObjetCatalogue | null> {
  if (!supabaseEnvOptionnel()) {
    return OBJETS_DEPART.find((o) => o.slug === slug) ?? null;
  }
  const { data, error } = await createSupabasePublicClient()
    .from("objets")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Objet ${slug} illisible : ${error.message}`);
  return data ? versObjet(data) : null;
}
