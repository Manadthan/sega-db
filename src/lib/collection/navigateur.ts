"use client";

import { useSyncExternalStore } from "react";
import {
  aCookieSession,
  clientNavigateur,
  clientSiSession,
} from "@/lib/supabase/navigateur";
import type { Marche } from "@/lib/catalogue/types";
import {
  avecVersion,
  ensemblePossessions,
  ensembleSouhaits,
  type Versions,
} from "./collection";

export type EtatCollection = {
  connecte: boolean | null;
  proprietaire: boolean;
  /** Versions cochées : clés `{objet_id}:{région}`. */
  possessions: Versions;
  souhaits: Versions;
  erreur: string | null;
};

const INITIAL: EtatCollection = {
  connecte: null,
  proprietaire: false,
  possessions: new Set(),
  souhaits: new Set(),
  erreur: null,
};
let etat = INITIAL;
let charge = false;
let chargementEnCours = false;
const abonnes = new Set<() => void>();

function changer(patch: Partial<EtatCollection>) {
  etat = { ...etat, ...patch };
  for (const rappel of abonnes) rappel();
}

function tableAbsente(error: { code?: string } | null): boolean {
  return error?.code === "PGRST205" || error?.code === "42P01";
}

async function charger() {
  if (chargementEnCours) return;
  chargementEnCours = true;
  try {
    const supabase = await clientSiSession();
    if (!supabase) {
      changer({
        connecte: false,
        proprietaire: false,
        possessions: new Set(),
        souhaits: new Set(),
        erreur: null,
      });
      return;
    }
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      changer({
        connecte: false,
        proprietaire: false,
        possessions: new Set(),
        souhaits: new Set(),
        erreur: null,
      });
      return;
    }
    const [
      { data: lignes, error },
      { data: lignesSouhaits, error: erreurSouhaits },
      { data: estProp },
    ] = await Promise.all([
      supabase.from("possessions").select("objet_id, region"),
      supabase.from("souhaits").select("objet_id, region"),
      supabase.rpc("est_proprietaire"),
    ]);
    if (error || (erreurSouhaits && !tableAbsente(erreurSouhaits))) {
      changer({
        connecte: true,
        proprietaire: estProp === true,
        erreur: "Collection illisible",
      });
      return;
    }
    changer({
      connecte: true,
      proprietaire: estProp === true,
      possessions: ensemblePossessions(lignes ?? []),
      souhaits: ensembleSouhaits(lignesSouhaits ?? []),
      erreur: null,
    });
  } finally {
    chargementEnCours = false;
  }
}

export function rechargerCollection() {
  void charger().catch(() =>
    changer({
      connecte: false,
      proprietaire: false,
      possessions: new Set(),
      souhaits: new Set(),
      erreur: null,
    }),
  );
}

function abonner(rappel: () => void) {
  abonnes.add(rappel);
  const cookiePresent = aCookieSession();
  const desynchronise =
    charge &&
    ((cookiePresent && etat.connecte === false) ||
      (!cookiePresent && etat.connecte === true));
  if (!charge || desynchronise) {
    charge = true;
    rechargerCollection();
  }
  return () => abonnes.delete(rappel);
}

export function useCollection(): EtatCollection {
  return useSyncExternalStore(
    abonner,
    () => etat,
    () => INITIAL,
  );
}

/** Coche ou décoche « Je l'ai » pour une version régionale (retire la même version des souhaits). */
export async function basculerVersion(
  objetId: string,
  region: Marche,
  avoir: boolean,
) {
  const avantPossessions = etat.possessions;
  const avantSouhaits = etat.souhaits;
  changer({
    possessions: avecVersion(avantPossessions, objetId, region, avoir),
    souhaits: avoir
      ? avecVersion(avantSouhaits, objetId, region, false)
      : avantSouhaits,
    erreur: null,
  });
  const supabase = await clientNavigateur();
  if (!supabase) {
    changer({
      possessions: avantPossessions,
      souhaits: avantSouhaits,
      erreur: "Connexion Supabase non configurée",
    });
    return;
  }
  const table = supabase.from("possessions");
  const { error } = avoir
    ? await table.insert({ objet_id: objetId, region })
    : await table.delete().eq("objet_id", objetId).eq("region", region);
  if (error && error.code !== "23505") {
    changer({
      possessions: avantPossessions,
      souhaits: avantSouhaits,
      erreur: "Collection non enregistrée, réessaie dans un instant",
    });
  }
}

/** Ajoute ou retire une version régionale de la liste de souhaits (retire la même version des possessions). */
export async function basculerSouhait(
  objetId: string,
  region: Marche,
  souhaiter: boolean,
) {
  const avantPossessions = etat.possessions;
  const avantSouhaits = etat.souhaits;
  changer({
    souhaits: avecVersion(avantSouhaits, objetId, region, souhaiter),
    possessions: souhaiter
      ? avecVersion(avantPossessions, objetId, region, false)
      : avantPossessions,
    erreur: null,
  });
  const supabase = await clientNavigateur();
  if (!supabase) {
    changer({
      possessions: avantPossessions,
      souhaits: avantSouhaits,
      erreur: "Connexion Supabase non configurée",
    });
    return;
  }
  const table = supabase.from("souhaits");
  const { error } = souhaiter
    ? await table.insert({ objet_id: objetId, region })
    : await table.delete().eq("objet_id", objetId).eq("region", region);
  if (error && error.code !== "23505") {
    changer({
      possessions: avantPossessions,
      souhaits: avantSouhaits,
      erreur: "Liste de souhaits non enregistrée, réessaie dans un instant",
    });
  }
}
