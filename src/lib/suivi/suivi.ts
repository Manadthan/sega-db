// Contrat commun GET /api/suivi (identique à nintendo-db et dragonball-db, raccordable directement dans mon-site-sdlc).
import { timingSafeEqual } from "node:crypto";
import {
  filtrerObjets,
  filtresDepuisParametres,
  versParametres,
} from "@/lib/catalogue/filtres";
import { trierObjets } from "@/lib/catalogue/tri";
import {
  libelleCategorie,
  libelleEre,
  libelleMarche,
  type ObjetCatalogue,
} from "@/lib/catalogue/types";
import { versionAffichee } from "@/lib/catalogue/regions";
import { possede, type Versions } from "@/lib/collection/collection";
import { resoudreImageObjet } from "@/lib/visuels/stockage";

export const NOM_SITE = "Sega DB";
export const URL_SITE_DEFAUT = "https://sega-db.vercel.app";

export type ItemSuivi = {
  id: string;
  title: string;
  imageUrl: string | null;
  owned: boolean;
  url: string;
};

export type ReponseSuivi = {
  source: "sega-db";
  owned: number;
  total: number;
  coverUrl: string | null;
  suggestedTitle: string;
  url: string;
  items?: ItemSuivi[];
};

/** Vérifie l'en-tête `Authorization: Bearer <jeton>` en temps constant (`timingSafeEqual`). */
export function verifierJetonSuivi(
  autorisation: string | null,
  attendu: string | undefined,
): boolean {
  const secret = attendu?.trim();
  if (!secret || !autorisation) return false;
  const correspondance = /^Bearer\s+(.+)$/i.exec(autorisation.trim());
  if (!correspondance) return false;
  const recu = Buffer.from(correspondance[1]!.trim(), "utf8");
  const ref = Buffer.from(secret, "utf8");
  if (recu.length !== ref.length) return false;
  return timingSafeEqual(recu, ref);
}

export function calculerSuivi({
  search,
  objets,
  possessions,
  urlSite = URL_SITE_DEFAUT,
  inclureItems,
}: {
  search: string;
  objets: readonly ObjetCatalogue[];
  /** Versions possédées (`{objet_id}:{région}`). */
  possessions: Versions;
  urlSite?: string;
  /** Retourne aussi le détail de chaque item filtré (utilisé pour le partage lecture seule). */
  inclureItems?: boolean;
}): ReponseSuivi {
  const filtres = { ...filtresDepuisParametres(search), collection: null };
  const filtresActifs = trierObjets(
    filtrerObjets(objets, filtres),
    filtres.tri,
  );
  const total = filtresActifs.length;
  // Avec `?marche=`, seule la version de cette région compte ; sinon n'importe quelle version.
  const owned = filtresActifs.filter((o) =>
    possede(possessions, o.id, filtres.marche),
  ).length;
  const image = (o: ObjetCatalogue) => {
    if (!filtres.marche) return o.imageUrl;
    const v = versionAffichee(o, filtres.marche);
    return v.imagePath
      ? resoudreImageObjet({ imagePath: v.imagePath, imageUrl: null })
      : o.imageUrl;
  };
  const coverUrl =
    filtresActifs.map(image).find((url): url is string => !!url) ?? null;

  const partiesTitre = [
    filtres.categorie ? libelleCategorie(filtres.categorie) : null,
    filtres.ere ? libelleEre(filtres.ere) : null,
    filtres.console,
    filtres.developpeur,
    filtres.editeur,
    filtres.annee,
    filtres.marche ? libelleMarche(filtres.marche) : null,
    filtres.q || null,
  ].filter((p): p is string => !!p);

  const suggestedTitle =
    partiesTitre.length > 0 ? partiesTitre.join(" · ") : NOM_SITE;

  const base = urlSite.replace(/\/+$/, "");
  const query = versParametres(filtres);
  const url = `${base}/${query}`;

  const avecItems =
    inclureItems ?? new URLSearchParams(search).get("items") === "1";

  const reponse: ReponseSuivi = {
    source: "sega-db",
    owned,
    total,
    coverUrl,
    suggestedTitle,
    url,
  };
  if (avecItems) {
    reponse.items = filtresActifs.map((o) => ({
      id: o.id,
      title: filtres.marche
        ? versionAffichee(o, filtres.marche).titre
        : o.titre,
      imageUrl: image(o),
      owned: possede(possessions, o.id, filtres.marche),
      url: `${base}/objets/${o.slug}`,
    }));
  }
  return reponse;
}
