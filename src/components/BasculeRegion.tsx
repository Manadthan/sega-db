import { MARCHES, type Marche } from "@/lib/catalogue/types";

/**
 * Bascule JAP / US / PAL de la fiche d'un jeu (comme nintendo-db) : une région où le jeu n'est pas
 * sorti est barrée et ne se choisit pas.
 */
export function BasculeRegion({
  region,
  sorties,
  surChoix,
}: {
  region: Marche;
  sorties: readonly Marche[];
  surChoix: (r: Marche) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Version"
      className="grid w-[230px] grid-cols-3 gap-1 rounded-xl bg-surface p-1"
    >
      {MARCHES.map((m) => {
        const sorti = sorties.includes(m.valeur);
        return (
          <button
            key={m.valeur}
            type="button"
            aria-pressed={m.valeur === region}
            disabled={!sorti}
            aria-label={
              sorti ? `Version ${m.libelle}` : `${m.libelle} : non sorti`
            }
            onClick={() => surChoix(m.valeur)}
            className={`h-10 rounded-[9px] text-sm ${
              m.valeur === region
                ? "bg-carte font-semibold shadow-sm"
                : sorti
                  ? "font-medium text-texte-doux"
                  : "font-medium text-texte-discret line-through opacity-60"
            }`}
          >
            {m.code}
          </button>
        );
      })}
    </div>
  );
}
