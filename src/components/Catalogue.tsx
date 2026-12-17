"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { JaquetteObjet } from "@/components/JaquetteObjet";
import { ZoomGrille } from "@/components/ZoomGrille";
import {
  anneesProposees,
  developpeursProposes,
  consolesProposees,
  filtrerObjets,
  filtresDepuisParametres,
  SANS_FILTRE,
  versParametres,
  type FiltresCatalogue,
} from "@/lib/catalogue/filtres";
import {
  OPTIONS_TRI,
  trierObjets,
  type TriCatalogue,
} from "@/lib/catalogue/tri";
import { regionVersTexte } from "@/lib/catalogue/adresse-region";
import { regionsSorties, versionAffichee } from "@/lib/catalogue/regions";
import {
  CATEGORIES,
  codeMarche,
  ERES,
  libelleEre,
  MARCHES,
  type ObjetCatalogue,
} from "@/lib/catalogue/types";
import {
  CLASSES_GRILLE,
  TAILLES_JAQUETTE,
  ZOOM_PAR_DEFAUT,
  abonnerZoom,
  enregistrerZoom,
  lireZoom,
} from "@/lib/catalogue/zoom";
import { filtrerCollection, possede } from "@/lib/collection/collection";
import { useCollection } from "@/lib/collection/navigateur";

const abonnesUrl = new Set<() => void>();

function abonnerUrl(rappel: () => void) {
  abonnesUrl.add(rappel);
  window.addEventListener("popstate", rappel);
  return () => {
    abonnesUrl.delete(rappel);
    window.removeEventListener("popstate", rappel);
  };
}

function lireUrl(): string {
  return window.location.search;
}

const TAILLE_LOT = 48;

export function Catalogue({ objets }: { objets: ObjetCatalogue[] }) {
  const rechercheUrl = useSyncExternalStore(abonnerUrl, lireUrl, () => "");
  const filtresUrl = useMemo(
    () => filtresDepuisParametres(rechercheUrl),
    [rechercheUrl],
  );
  const [saisieQ, setSaisieQ] = useState<string | null>(null);
  const filtres = useMemo<FiltresCatalogue>(
    () =>
      saisieQ !== null && saisieQ.trim() === filtresUrl.q
        ? { ...filtresUrl, q: saisieQ }
        : filtresUrl,
    [filtresUrl, saisieQ],
  );

  const [limite, setLimite] = useState(TAILLE_LOT);
  const zoom = useSyncExternalStore(
    abonnerZoom,
    lireZoom,
    () => ZOOM_PAR_DEFAUT,
  );
  const compact = zoom === "compact";
  const grand = zoom === "grand";
  const collection = useCollection();
  const connecte = collection.connecte === true;

  function appliquer(patch: Partial<FiltresCatalogue>) {
    const suivants: FiltresCatalogue = { ...filtres, ...patch };
    setSaisieQ("q" in patch ? suivants.q : null);
    setLimite(TAILLE_LOT);
    if (typeof window !== "undefined") {
      const qs = versParametres(suivants);
      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}${qs}`,
      );
      for (const rappel of abonnesUrl) rappel();
    }
  }

  const developpeurs = useMemo(() => developpeursProposes(objets), [objets]);
  const consoles = useMemo(() => consolesProposees(objets), [objets]);
  const annees = useMemo(() => anneesProposees(objets), [objets]);

  const affiches = useMemo(() => {
    const base = filtrerObjets(objets, filtres);
    const liste = connecte
      ? filtrerCollection(
          base,
          filtres.collection,
          collection.possessions,
          collection.souhaits,
          filtres.marche,
        )
      : base;
    return trierObjets(liste, filtres.tri);
  }, [objets, filtres, connecte, collection.possessions, collection.souhaits]);

  const visibles = useMemo(() => affiches.slice(0, limite), [affiches, limite]);

  const aFiltresActifs =
    filtres.categorie !== null ||
    filtres.ere !== null ||
    filtres.marche !== null ||
    filtres.developpeur !== null ||
    filtres.editeur !== null ||
    filtres.console !== null ||
    filtres.annee !== null ||
    filtres.q !== "" ||
    (connecte && filtres.collection !== null);

  return (
    <div className="flex flex-col gap-4">
      {/* Plateformes Sega + « Autres consoles » en pilules défilables */}
      <div
        className="flex gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label="Plateformes"
      >
        <button
          type="button"
          onClick={() => appliquer({ categorie: null })}
          aria-pressed={filtres.categorie === null}
          className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold ${
            filtres.categorie === null
              ? "bg-accent text-inverse"
              : "border border-bordure bg-carte text-texte-doux"
          }`}
        >
          Tout
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.valeur}
            type="button"
            onClick={() =>
              appliquer({
                categorie: filtres.categorie === c.valeur ? null : c.valeur,
              })
            }
            aria-pressed={filtres.categorie === c.valeur}
            className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold ${
              filtres.categorie === c.valeur
                ? "bg-accent text-inverse"
                : "border border-bordure bg-carte text-texte-doux"
            }`}
          >
            {c.court}
          </button>
        ))}
      </div>

      {/* Recherche ?q= */}
      <input
        type="search"
        value={filtres.q}
        onChange={(e) => appliquer({ q: e.currentTarget.value })}
        placeholder="Rechercher un jeu, un studio, une console ou une réf. (Sonic, Atlus, PS3, MK-1009…)"
        aria-label="Rechercher dans le catalogue"
        className="h-11 w-full rounded-xl border border-champ bg-carte px-3.5 text-sm text-texte outline-none focus:border-accent"
      />

      {/* Filtres URL : série, région de sortie, développeur, console, année (+ collection si connecté) */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <select
          aria-label="Série"
          value={filtres.ere ?? ""}
          onChange={(e) =>
            appliquer({
              ere: (e.currentTarget.value || null) as FiltresCatalogue["ere"],
            })
          }
          className="h-10 rounded-lg border border-champ bg-carte px-2.5 text-xs font-medium text-texte"
        >
          <option value="">Toutes les séries</option>
          {ERES.map((e) => (
            <option key={e.valeur} value={e.valeur}>
              {e.libelle}
            </option>
          ))}
        </select>

        <select
          aria-label="Région de sortie"
          value={filtres.marche ?? ""}
          onChange={(e) =>
            appliquer({
              marche: (e.currentTarget.value ||
                null) as FiltresCatalogue["marche"],
            })
          }
          className="h-10 rounded-lg border border-champ bg-carte px-2.5 text-xs font-medium text-texte"
        >
          <option value="">Toutes les régions</option>
          {MARCHES.map((m) => (
            <option key={m.valeur} value={m.valeur}>
              {m.libelle}
            </option>
          ))}
        </select>

        {developpeurs.length > 0 && (
          <select
            aria-label="Développeur"
            value={filtres.developpeur ?? ""}
            onChange={(e) =>
              appliquer({ developpeur: e.currentTarget.value || null })
            }
            className="h-10 rounded-lg border border-champ bg-carte px-2.5 text-xs font-medium text-texte"
          >
            <option value="">Tous les développeurs</option>
            {developpeurs.map((dev) => (
              <option key={dev} value={dev}>
                {dev}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Console"
          value={filtres.console ?? ""}
          onChange={(e) =>
            appliquer({ console: e.currentTarget.value || null })
          }
          className="h-10 rounded-lg border border-champ bg-carte px-2.5 text-xs font-medium text-texte"
        >
          <option value="">Toutes les consoles</option>
          {consoles.sega.length > 0 && (
            <optgroup label="Consoles Sega">
              {consoles.sega.map((con) => (
                <option key={con} value={con}>
                  {con}
                </option>
              ))}
            </optgroup>
          )}
          {consoles.autres.length > 0 && (
            <optgroup label="Autres consoles">
              {consoles.autres.map((con) => (
                <option key={con} value={con}>
                  {con}
                </option>
              ))}
            </optgroup>
          )}
        </select>

        <select
          aria-label="Année"
          value={filtres.annee ?? ""}
          onChange={(e) => appliquer({ annee: e.currentTarget.value || null })}
          className="h-10 rounded-lg border border-champ bg-carte px-2.5 text-xs font-medium text-texte"
        >
          <option value="">Toutes les années</option>
          {annees.map((an) => (
            <option key={an} value={an}>
              {an}
            </option>
          ))}
        </select>

        {connecte && (
          <select
            aria-label="Collection"
            value={filtres.collection ?? ""}
            onChange={(e) =>
              appliquer({
                collection: (e.currentTarget.value ||
                  null) as FiltresCatalogue["collection"],
              })
            }
            className="h-10 rounded-lg border border-champ bg-carte px-2.5 text-xs font-medium text-texte"
          >
            <option value="">Toute la collection</option>
            <option value="possedes">Possédés</option>
            <option value="manquants">Manquants</option>
            <option value="souhaits">Liste de souhaits</option>
          </select>
        )}
      </div>

      {/* Tri + zoom + compteur + réinitialisation */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex flex-1 items-center justify-between gap-2 sm:flex-initial sm:justify-start">
          <div className="flex items-center gap-2">
            <label
              htmlFor="tri-catalogue"
              className="text-xs font-medium text-texte-doux"
            >
              Tri
            </label>
            <select
              id="tri-catalogue"
              value={filtres.tri}
              onChange={(e) =>
                appliquer({ tri: e.currentTarget.value as TriCatalogue })
              }
              className="h-10 rounded-lg border border-champ bg-carte px-2.5 text-xs font-medium text-texte"
            >
              {OPTIONS_TRI.map((opt) => (
                <option key={opt.valeur} value={opt.valeur}>
                  {opt.libelle}
                </option>
              ))}
            </select>
          </div>
          <ZoomGrille niveau={zoom} surChangement={enregistrerZoom} />
        </div>

        <div className="flex items-center gap-3 text-xs text-texte-discret">
          <span>
            {affiches.length} objet{affiches.length > 1 ? "s" : ""} affiché
            {affiches.length > 1 ? "s" : ""} sur {objets.length}
          </span>
          {aFiltresActifs && (
            <button
              type="button"
              onClick={() => appliquer({ ...SANS_FILTRE, tri: filtres.tri })}
              className="font-semibold text-accent"
            >
              Tout effacer
            </button>
          )}
        </div>
      </div>

      {/* Grille mobile-first (1 / 2 / 3 colonnes sur iPhone 12 mini selon le zoom) */}
      {affiches.length === 0 ? (
        <p className="rounded-xl border border-bordure bg-carte p-6 text-center text-sm text-texte-doux">
          Aucun objet ne correspond à ces filtres.
        </p>
      ) : (
        <>
          <ul data-zoom={zoom} className={CLASSES_GRILLE[zoom]}>
            {visibles.map((objet) => {
              const version = versionAffichee(objet, filtres.marche);
              const possedee =
                connecte &&
                possede(collection.possessions, objet.id, filtres.marche);
              const souhaite =
                connecte &&
                possede(collection.souhaits, objet.id, filtres.marche);
              const regions = regionsSorties(objet);
              return (
                <li key={objet.id}>
                  <Link
                    href={`/objets/${objet.slug}${
                      filtres.marche
                        ? `?region=${regionVersTexte(filtres.marche)}`
                        : ""
                    }`}
                    className={`flex h-full flex-col border bg-carte ${
                      possedee
                        ? "border-possede ring-1 ring-possede"
                        : "border-bordure hover:border-accent"
                    } ${
                      compact
                        ? "gap-1 rounded-lg p-1.5"
                        : grand
                          ? "gap-2.5 rounded-xl p-3"
                          : "gap-2 rounded-xl p-2.5"
                    }`}
                  >
                    <div className="relative overflow-hidden rounded-lg">
                      <JaquetteObjet
                        objet={{
                          titre: version.titre,
                          categorie: objet.categorie,
                          imagePath: version.imagePath,
                          imageUrl: version.imagePath ? null : objet.imageUrl,
                        }}
                        sizes={TAILLES_JAQUETTE[zoom]}
                      />
                      {possedee && (
                        <span
                          data-testid="coche-possede"
                          className={`absolute top-0 right-0 bg-possede text-white [clip-path:polygon(0_0,100%_0,100%_100%)] ${
                            compact ? "size-9" : "size-12"
                          }`}
                        >
                          <svg
                            className="absolute top-[12%] right-[12%] size-[46%]"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M5 12l5 5 9-10" />
                          </svg>
                          <span className="sr-only">✓ Je l&apos;ai</span>
                        </span>
                      )}
                      {!possedee && souhaite && (
                        <span
                          className={`absolute bg-souhait font-bold text-inverse shadow-sm ${
                            compact
                              ? "top-1 right-1 rounded px-1 py-0.5 text-[9px]"
                              : "top-1.5 right-1.5 rounded-md px-1.5 py-0.5 text-[10px]"
                          }`}
                        >
                          ★ Souhait
                        </span>
                      )}
                    </div>
                    <div
                      className={`flex flex-wrap items-center ${compact ? "gap-0.5" : "gap-1"}`}
                    >
                      <span
                        className={`rounded bg-surface font-semibold text-texte-doux ${
                          compact
                            ? "px-1 py-0.5 text-[9px]"
                            : "px-1.5 py-0.5 text-[10px]"
                        }`}
                      >
                        {libelleEre(objet.ere)}
                      </span>
                      <span
                        className={`rounded bg-accent-doux font-semibold text-accent-fonce ${
                          compact
                            ? "px-1 py-0.5 text-[9px]"
                            : "px-1.5 py-0.5 text-[10px]"
                        }`}
                      >
                        {objet.console}
                      </span>
                      {regions.length > 0 && (
                        <span
                          aria-label={`Sorti en ${regions.map(codeMarche).join(", ")}`}
                          className={`rounded bg-surface font-semibold text-texte-doux ${
                            compact
                              ? "px-1 py-0.5 text-[9px]"
                              : "px-1.5 py-0.5 text-[10px]"
                          }`}
                        >
                          {regions.map(codeMarche).join(" · ")}
                        </span>
                      )}
                    </div>
                    <h2
                      className={`font-titre font-bold ${
                        compact
                          ? "line-clamp-2 text-xs leading-tight"
                          : grand
                            ? "text-base leading-snug"
                            : "text-sm leading-snug"
                      }`}
                    >
                      {version.titre}
                    </h2>
                    <p
                      className={`mt-auto text-texte-discret ${
                        compact ? "truncate text-[10px]" : "text-[11px]"
                      }`}
                    >
                      {[
                        version.reference,
                        version.dateSortie?.slice(0, 4) ?? objet.annee,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
          {affiches.length > visibles.length && (
            <button
              type="button"
              onClick={() => setLimite((n) => n + TAILLE_LOT)}
              className="mx-auto mt-1 rounded-xl border border-champ bg-carte px-5 py-2.5 text-sm font-semibold text-texte hover:border-accent"
            >
              Afficher plus ({affiches.length - visibles.length} restant
              {affiches.length - visibles.length > 1 ? "s" : ""})
            </button>
          )}
        </>
      )}
    </div>
  );
}
