import Link from "next/link";
import { notFound } from "next/navigation";
import { EnTete } from "@/components/EnTete";
import { VersionsObjet } from "@/components/VersionsObjet";
import { chargerObjetParSlug } from "@/lib/catalogue/charger";
import { regionsSorties } from "@/lib/catalogue/regions";
import {
  codeMarche,
  libelleCategorie,
  libelleEre,
  libelleMarche,
} from "@/lib/catalogue/types";

export const revalidate = 300;

function Info({
  libelle,
  valeur,
  pleineLargeur = false,
}: {
  libelle: string;
  valeur: string | null;
  pleineLargeur?: boolean;
}) {
  return (
    <div className={pleineLargeur ? "col-span-2" : undefined}>
      <dt className="text-xs text-texte-discret">{libelle}</dt>
      <dd className="mt-0.5 text-sm font-medium">{valeur ?? "—"}</dd>
    </div>
  );
}

export default async function PageObjet({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const objet = await chargerObjetParSlug(slug);
  if (!objet) notFound();

  const regions = regionsSorties(objet);

  return (
    <>
      <EnTete />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-4 pb-10">
        <Link
          href="/"
          className="text-sm font-semibold text-accent underline-offset-2 hover:underline"
        >
          ← Retour au catalogue
        </Link>

        <VersionsObjet objet={objet} />

        <dl className="grid grid-cols-2 gap-x-3 gap-y-3.5 rounded-xl border border-bordure bg-carte p-4">
          <Info
            libelle="Plateforme"
            valeur={libelleCategorie(objet.categorie)}
          />
          <Info libelle="Console" valeur={objet.console} />
          <Info libelle="Série" valeur={libelleEre(objet.ere)} />
          <Info
            libelle="Sorti en"
            valeur={
              regions.length > 0 ? regions.map(codeMarche).join(" · ") : null
            }
          />
          <Info
            libelle="Région par défaut"
            valeur={libelleMarche(objet.marche)}
          />
          <Info libelle="Développeur" valeur={objet.developpeur} />
          <Info libelle="Éditeur" valeur={objet.editeur} />
          {objet.edition && objet.edition !== objet.console && (
            <Info libelle="Support" valeur={objet.edition} />
          )}
          {objet.numero !== null && (
            <Info libelle="Épisode" valeur={`#${objet.numero}`} />
          )}
          <Info
            libelle="Année"
            valeur={objet.annee ? String(objet.annee) : null}
          />
          {objet.details && (
            <Info libelle="Détails" valeur={objet.details} pleineLargeur />
          )}
        </dl>
      </main>
    </>
  );
}
