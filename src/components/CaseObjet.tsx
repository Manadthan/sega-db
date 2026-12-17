"use client";

import { codeMarche, type Marche } from "@/lib/catalogue/types";
import { aVersion } from "@/lib/collection/collection";
import {
  basculerSouhait,
  basculerVersion,
  useCollection,
} from "@/lib/collection/navigateur";

/**
 * Cases « Je l'ai » et « Liste de souhaits » de la version régionale affichée ;
 * visibles uniquement pour un compte connecté.
 */
export function CaseObjet({
  objetId,
  region,
}: {
  objetId: string;
  region: Marche;
}) {
  const collection = useCollection();
  if (!collection.connecte) return null;
  const code = codeMarche(region);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="flex min-h-12 flex-1 items-center gap-3 rounded-xl border border-bordure bg-carte px-3.5 text-[15px] font-semibold">
          <input
            type="checkbox"
            checked={aVersion(collection.possessions, objetId, region)}
            onChange={(e) =>
              void basculerVersion(objetId, region, e.target.checked)
            }
            className="size-5 accent-possede"
          />
          Je l&apos;ai ({code})
        </label>
        <label className="flex min-h-12 flex-1 items-center gap-3 rounded-xl border border-bordure bg-carte px-3.5 text-[15px] font-semibold">
          <input
            type="checkbox"
            checked={aVersion(collection.souhaits, objetId, region)}
            onChange={(e) =>
              void basculerSouhait(objetId, region, e.target.checked)
            }
            className="size-5 accent-souhait"
          />
          Liste de souhaits ({code})
        </label>
      </div>
      {collection.erreur && (
        <p
          role="alert"
          className="rounded-[10px] border border-erreur-bordure bg-erreur-fond px-3 py-2 text-sm text-erreur"
        >
          {collection.erreur}
        </p>
      )}
    </div>
  );
}
