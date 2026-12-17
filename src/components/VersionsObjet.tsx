"use client";

import { useSyncExternalStore } from "react";
import { ActionsProprietaireObjet } from "@/components/ActionsProprietaireObjet";
import { BasculeRegion } from "@/components/BasculeRegion";
import { CaseObjet } from "@/components/CaseObjet";
import { JaquetteObjet } from "@/components/JaquetteObjet";
import {
  regionDepuisTexte,
  regionVersTexte,
} from "@/lib/catalogue/adresse-region";
import {
  regionParDefaut,
  regionsSorties,
  versionAffichee,
} from "@/lib/catalogue/regions";
import {
  codeMarche,
  formaterDateSortie,
  libelleCategorie,
  libelleEre,
  libelleMarche,
  type Marche,
  type ObjetCatalogue,
} from "@/lib/catalogue/types";

const abonnes = new Set<() => void>();

function abonner(rappel: () => void) {
  abonnes.add(rappel);
  window.addEventListener("popstate", rappel);
  return () => {
    abonnes.delete(rappel);
    window.removeEventListener("popstate", rappel);
  };
}

const lireRegion = () =>
  new URLSearchParams(window.location.search).get("region");

/** Haut de la fiche : jaquette, titre et date de la version choisie (JAP / US / PAL), cases par version. */
export function VersionsObjet({ objet }: { objet: ObjetCatalogue }) {
  const demandee = regionDepuisTexte(
    useSyncExternalStore(abonner, lireRegion, () => null),
  );
  const sorties = regionsSorties(objet);
  const region =
    demandee && sorties.includes(demandee) ? demandee : regionParDefaut(objet);
  const version = versionAffichee(objet, region);

  function choisir(r: Marche) {
    const params = new URLSearchParams(window.location.search);
    if (r === regionParDefaut(objet)) params.delete("region");
    else params.set("region", regionVersTexte(r));
    const qs = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${qs ? `?${qs}` : ""}`,
    );
    for (const rappel of abonnes) rappel();
  }

  const date =
    formaterDateSortie(version.dateSortie) ??
    (region === objet.marche && objet.annee ? String(objet.annee) : null);

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      <div className="mx-auto flex w-52 shrink-0 flex-col gap-1.5 sm:mx-0 sm:w-56">
        <JaquetteObjet
          objet={{
            titre: version.titre,
            categorie: objet.categorie,
            imagePath: version.imagePath,
            imageUrl: version.imagePath ? null : objet.imageUrl,
          }}
          sizes="(max-width: 640px) 208px, 224px"
          prioritaire
        />
        {version.jaquetteAutreRegion && (
          <p className="text-center text-xs text-texte-discret">
            Jaquette de la version {codeMarche(version.jaquetteAutreRegion)}
          </p>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-1.5">
            <span className="flex h-6 items-center rounded-md bg-accent-doux px-2 text-xs font-semibold text-accent-fonce">
              {objet.console}
            </span>
            <span className="flex h-6 items-center rounded-md bg-surface px-2 text-xs font-semibold text-texte-doux">
              {libelleCategorie(objet.categorie)}
            </span>
            <span className="flex h-6 items-center rounded-md bg-surface px-2 text-xs font-semibold text-texte-doux">
              {libelleEre(objet.ere)}
            </span>
          </div>
          <h1 className="font-titre text-2xl leading-tight font-bold tracking-tight">
            {version.titre}
          </h1>
          {version.titre !== objet.titre && (
            <p className="text-sm text-texte-discret">{objet.titre}</p>
          )}
          {objet.titreOriginal && (
            <p lang="ja" className="text-sm text-texte-discret">
              {objet.titreOriginal}
            </p>
          )}
        </div>

        <BasculeRegion region={region} sorties={sorties} surChoix={choisir} />

        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
          <div>
            <dt className="text-xs text-texte-discret">
              Sortie {libelleMarche(region)}
            </dt>
            <dd className="mt-0.5 font-medium">{date ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-texte-discret">Référence</dt>
            <dd className="mt-0.5 font-medium">{version.reference ?? "—"}</dd>
          </div>
        </dl>

        <CaseObjet objetId={objet.id} region={region} />
        <ActionsProprietaireObjet slug={objet.slug} />

        {objet.lienOfficiel && (
          <a
            href={objet.lienOfficiel}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-bordure bg-carte px-4 text-sm font-semibold text-accent hover:border-accent"
          >
            Page officielle ({objet.editeur ?? "éditeur"}) ↗
          </a>
        )}
      </div>
    </div>
  );
}
