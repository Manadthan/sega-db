import { Catalogue } from "@/components/Catalogue";
import { EnTete } from "@/components/EnTete";
import { chargerCatalogue } from "@/lib/catalogue/charger";

export const revalidate = 300;

export default async function Home() {
  const objets = await chargerCatalogue();

  return (
    <>
      <EnTete />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 pt-4 pb-10">
        <div className="flex flex-col gap-1">
          <h1 className="font-titre text-2xl font-bold tracking-tight">
            Catalogue Sega
          </h1>
          <p className="text-sm text-texte-doux">
            SG-1000, Master System, Mega Drive, Game Gear, Mega-CD / 32X,
            Saturn, Dreamcast, Arcade et multiplateforme.
          </p>
        </div>
        <Catalogue objets={objets} />
      </main>
    </>
  );
}
