// Lecture des listes de jeux Wikipédia (« List of Sega Genesis games »…) : tableaux en wikitexte,
// colonnes JP / NA / PAL, titres régionaux. Pur et sans import : lu par scripts/regions-jaquettes.mjs.

export type RegionSortie = "JAP" | "US" | "EU";

export type LigneWiki = {
  /** Titres du jeu, avec les régions annoncées après le titre (`<sup>NA</sup>`, `JP`). */
  titres: { titre: string; regions: RegionSortie[] }[];
  /** Région → date (`AAAA-MM-JJ` si complète, sinon `null`) pour chaque région où le jeu est sorti. */
  sorties: Partial<Record<RegionSortie, string | null>>;
};

type Cellule = {
  texte: string;
  entete: boolean;
  rowspan: number;
  colspan: number;
};

/** Retire les références, commentaires et notes d'un wikitexte. */
function sansReferences(t: string): string {
  return t
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>/]*\/>/gi, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(
      /\{\{(efn|refn|ref|sfn|cn|citation needed)[^{}]*(\{\{[^{}]*\}\}[^{}]*)*\}\}/gi,
      "",
    );
}

/** Sépare les attributs (`rowspan="2" |`) du contenu d'une cellule. */
function lireCellule(brut: string, entete: boolean): Cellule {
  let texte = brut;
  let attributs = "";
  // Un « | » hors [[…]] et {{…}} sépare les attributs du contenu.
  let profondeur = 0;
  for (let i = 0; i < brut.length; i++) {
    const deux = brut.slice(i, i + 2);
    if (deux === "[[" || deux === "{{") {
      profondeur++;
      i++;
    } else if (deux === "]]" || deux === "}}") {
      profondeur--;
      i++;
    } else if (brut[i] === "|" && profondeur === 0) {
      const avant = brut.slice(0, i);
      if (/^\s*([a-z-]+\s*=\s*("[^"]*"|'[^']*'|[^\s|]+)\s*)+$/i.test(avant)) {
        attributs = avant;
        texte = brut.slice(i + 1);
      } else if (avant.trim() === "") {
        texte = brut.slice(i + 1);
      }
      break;
    }
  }
  const rowspan = Number(/rowspan\s*=\s*"?(\d+)/i.exec(attributs)?.[1] ?? 1);
  const colspan = Number(/colspan\s*=\s*"?(\d+)/i.exec(attributs)?.[1] ?? 1);
  return { texte: texte.trim(), entete, rowspan, colspan };
}

/** Découpe une ligne de cellules (`|a || b`, `!a !! b`) en respectant [[…]] et {{…}}. */
function decouperLigne(ligne: string): string[] {
  const parties: string[] = [];
  let profondeur = 0;
  let debut = 0;
  for (let i = 0; i < ligne.length; i++) {
    const deux = ligne.slice(i, i + 2);
    if (deux === "[[" || deux === "{{") {
      profondeur++;
      i++;
    } else if (deux === "]]" || deux === "}}") {
      profondeur = Math.max(0, profondeur - 1);
      i++;
    } else if ((deux === "||" || deux === "!!") && profondeur === 0) {
      parties.push(ligne.slice(debut, i));
      debut = i + 2;
      i++;
    }
  }
  parties.push(ligne.slice(debut));
  return parties;
}

/** Tableaux wikitexte d'une page → grilles de cellules (rowspan / colspan dépliés). */
export function lireTableaux(wikitexte: string): string[][][] {
  const texte = sansReferences(wikitexte);
  const tableaux: string[][][] = [];
  const blocs = texte.split(/\n\{\|/).slice(1);
  for (const bloc of blocs) {
    const corps = bloc.split(/\n\|\}/)[0] ?? "";
    const rangees: Cellule[][] = [];
    let courante: Cellule[] | null = null;
    let derniere: Cellule | null = null;
    for (const ligne of corps.split("\n").slice(1)) {
      if (/^\s*\|-/.test(ligne)) {
        courante = [];
        rangees.push(courante);
        derniere = null;
        continue;
      }
      if (/^\s*\|\+/.test(ligne)) continue;
      const m = /^\s*([|!])(.*)$/.exec(ligne);
      if (m) {
        if (!courante) {
          courante = [];
          rangees.push(courante);
        }
        const entete = m[1] === "!";
        for (const part of decouperLigne(m[2] ?? "")) {
          derniere = lireCellule(part, entete);
          courante.push(derniere);
        }
      } else if (derniere) {
        derniere.texte += `\n${ligne}`;
      }
    }

    // Dépliage des rowspan / colspan.
    const grille: string[][] = [];
    const enAttente: { texte: string; reste: number }[] = [];
    for (const rangee of rangees.filter((r) => r.length > 0)) {
      const sortie: string[] = [];
      let col = 0;
      const prendreEnAttente = () => {
        while (enAttente[col] && enAttente[col]!.reste > 0) {
          sortie.push(enAttente[col]!.texte);
          enAttente[col]!.reste--;
          col++;
        }
      };
      for (const cellule of rangee) {
        prendreEnAttente();
        for (let k = 0; k < cellule.colspan; k++) {
          sortie.push(cellule.texte);
          if (cellule.rowspan > 1) {
            enAttente[col] = {
              texte: cellule.texte,
              reste: cellule.rowspan - 1,
            };
          }
          col++;
        }
      }
      prendreEnAttente();
      grille.push(sortie);
    }
    tableaux.push(grille);
  }
  return tableaux;
}

/** Texte lisible d'un wikitexte court (liens, modèles simples, balises retirés). */
export function texteBrut(t: string): string {
  return t
    .replace(
      /\{\{\s*(nowrap|abbr|nihongo|vgrelease)\s*\|([^|{}]*)[^{}]*\}\}/gi,
      "$2",
    )
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/<nowiki>([\s\S]*?)<\/nowiki>/gi, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/'''?/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

const MOIS: Record<string, string> = {
  january: "01",
  february: "02",
  march: "03",
  april: "04",
  may: "05",
  june: "06",
  july: "07",
  august: "08",
  september: "09",
  october: "10",
  november: "11",
  december: "12",
};

/** Contenu d'une cellule de date : `undefined` si non sorti, sinon la date complète ou `null`. */
export function lireDate(cellule: string): string | null | undefined {
  const t = cellule.trim();
  if (
    !t ||
    /\{\{\s*(unreleased|n\/?a|no|na|tba|cancelled)\b/i.test(t) ||
    /^(—|–|-|N\/A|Unreleased|No)$/i.test(texteBrut(t))
  ) {
    return undefined;
  }
  const dts = /\{\{\s*(?:dts|start date)\s*\|([^{}]*)\}\}/i.exec(t);
  if (dts) {
    const parts = (dts[1] ?? "")
      .split("|")
      .map((p) => p.trim())
      .filter((p) => p && !p.includes("="));
    const [a, m, j] = parts;
    if (
      a &&
      /^\d{4}$/.test(a) &&
      m &&
      /^\d{1,2}$/.test(m) &&
      j &&
      /^\d{1,2}$/.test(j)
    ) {
      return `${a}-${m.padStart(2, "0")}-${j.padStart(2, "0")}`;
    }
    const enTexte = lireDateTexte(parts.join(" "));
    if (enTexte !== undefined) return enTexte;
    return parts.some((p) => /\d{4}/.test(p)) ? null : undefined;
  }
  const brut = texteBrut(t);
  if (/\{\{\s*(yes|released)\b/i.test(t) || /^yes$/i.test(brut)) return null;
  const date = lireDateTexte(brut);
  if (date !== undefined) return date;
  return /\b(19|20)\d{2}\b/.test(brut) ? null : undefined;
}

function lireDateTexte(t: string): string | null | undefined {
  const iso = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(t);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const us = /\b([A-Z][a-z]+)\s+(\d{1,2}),?\s+(\d{4})\b/.exec(t);
  if (us && MOIS[us[1]!.toLowerCase()]) {
    return `${us[3]}-${MOIS[us[1]!.toLowerCase()]}-${us[2]!.padStart(2, "0")}`;
  }
  const eu = /\b(\d{1,2})\s+([A-Z][a-z]+)\s+(\d{4})\b/.exec(t);
  if (eu && MOIS[eu[2]!.toLowerCase()]) {
    return `${eu[3]}-${MOIS[eu[2]!.toLowerCase()]}-${eu[1]!.padStart(2, "0")}`;
  }
  return undefined;
}

const CODES: Record<string, RegionSortie> = {
  JP: "JAP",
  JPN: "JAP",
  NA: "US",
  US: "US",
  USA: "US",
  PAL: "EU",
  EU: "EU",
  EUR: "EU",
  UK: "EU",
};

function regionsDuCode(code: string): RegionSortie[] {
  const regions = new Set<RegionSortie>();
  for (const c of code.toUpperCase().split(/[^A-Z]+/)) {
    if (c === "WW") {
      regions.add("JAP");
      regions.add("US");
      regions.add("EU");
    } else if (CODES[c]) regions.add(CODES[c]);
  }
  return [...regions];
}

/** Titres d'une cellule de titre : `''Bare Knuckle''<sup>JP</sup><br>''Streets of Rage''<sup>NA/PAL</sup>`. */
export function lireTitres(
  cellule: string,
): { titre: string; regions: RegionSortie[] }[] {
  const t = cellule.replace(/\{\{\s*(?:anchor|visible anchor)[^{}]*\}\}/gi, "");
  const titres: { titre: string; regions: RegionSortie[] }[] = [];
  const motif = /''((?:(?!'').)+)''([^']*)/g;
  for (const m of t.matchAll(motif)) {
    const titre = texteBrut(m[1] ?? "");
    if (!titre) continue;
    const suite = (m[2] ?? "").split(/<br\s*\/?>/i)[0] ?? "";
    const code =
      /<sup>([^<]*)<\/sup>|\{\{\s*small\s*\|([^{}]*)\}\}|\(([A-Z/, ]+)\)|\b(JP|NA|PAL|EU|WW)\b/.exec(
        suite,
      );
    const regions = code
      ? regionsDuCode(code[1] ?? code[2] ?? code[3] ?? code[4] ?? "")
      : [];
    titres.push({ titre, regions });
  }
  if (titres.length === 0) {
    const titre = texteBrut(t);
    if (titre) titres.push({ titre, regions: [] });
  }
  return titres;
}

/** Lignes de jeux d'une liste Wikipédia : colonnes repérées par leur entête JP / NA / PAL. */
export function lireListeJeux(wikitexte: string): LigneWiki[] {
  const lignes: LigneWiki[] = [];
  for (const grille of lireTableaux(wikitexte)) {
    let colonnes: Partial<Record<RegionSortie, number>> | null = null;
    let colTitre = 0;
    for (const rangee of grille) {
      const libelles = rangee.map((c) =>
        texteBrut(c).replace(/\s+/g, " ").trim(),
      );
      const trouve: Partial<Record<RegionSortie, number>> = {};
      libelles.forEach((l, i) => {
        const code =
          /^(JP|Japan|NA|North America|PAL|EU|Europe|AUS|Australia)$/i
            .exec(l)?.[1]
            ?.toUpperCase();
        if (!code) return;
        const region: RegionSortie =
          code === "JP" || code === "JAPAN"
            ? "JAP"
            : code === "NA" || code === "NORTH AMERICA"
              ? "US"
              : "EU";
        if (trouve[region] === undefined) trouve[region] = i;
      });
      const aTitre = libelles.some((l) => /^Title/i.test(l));
      if (Object.keys(trouve).length >= (aTitre ? 1 : 2)) {
        colonnes = trouve;
        const i = libelles.findIndex((l) => /^Title/i.test(l));
        colTitre = i >= 0 ? i : 0;
        continue;
      }
      if (!colonnes) continue;
      if (rangee.length <= Math.max(...Object.values(colonnes))) continue;
      const titres = lireTitres(rangee[colTitre] ?? "");
      if (titres.length === 0) continue;
      const sorties: LigneWiki["sorties"] = {};
      for (const [region, i] of Object.entries(colonnes) as [
        RegionSortie,
        number,
      ][]) {
        const date = lireDate(rangee[i] ?? "");
        if (date !== undefined) sorties[region] = date;
      }
      lignes.push({ titres, sorties });
    }
  }
  return lignes;
}

/** Clé de comparaison d'un titre : sans casse, accents, articles finaux ni ponctuation. */
export function cleTitre(titre: string): string {
  return titre
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/,\s*the\b/g, "")
    .replace(/^the\s+/, "")
    .replace(/[^a-z0-9]+/g, "");
}

/** Noms de console du catalogue → libellés possibles dans le champ « released » d'un article. */
const ALIAS_CONSOLES: Record<string, string[]> = {
  PC: [
    "windows",
    "microsoft windows",
    "pc",
    "steam",
    "ms-dos",
    "dos",
    "mac os",
    "mac os x",
    "os x",
    "macos",
    "linux",
  ],
  PS2: ["ps2", "playstation 2"],
  PS3: ["ps3", "playstation 3"],
  PS4: ["ps4", "playstation 4"],
  PS5: ["ps5", "playstation 5"],
  PSP: ["psp", "playstation portable"],
  "PS Vita": ["vita", "ps vita", "playstation vita"],
  Switch: ["ns", "switch", "nintendo switch"],
  "Switch 2": ["ns2", "switch 2", "nintendo switch 2"],
  "Xbox One": ["xbox one", "xone", "xb1"],
  "Xbox Series X|S": [
    "xbox series x/s",
    "xsx/s",
    "xbox series x|s",
    "xbox series x and series s",
    "xsx",
    "series x/s",
  ],
  "Xbox 360": ["xbox 360", "x360"],
  Xbox: ["xbox"],
  "Wii U": ["wii u"],
  Wii: ["wii"],
  DS: ["ds", "nintendo ds", "nds"],
  "3DS": ["3ds", "nintendo 3ds"],
  GameCube: ["gamecube", "gcn", "gc"],
  GBA: ["gba", "game boy advance"],
  Arcade: ["arcade", "arcades"],
};

/** Champ `| nom = …` d'un modèle d'infobox (valeur multiligne, modèles imbriqués compris). */
function champInfobox(wikitexte: string, nom: string): string | null {
  const debut = new RegExp(`\\n\\s*\\|\\s*${nom}\\s*=`, "i").exec(wikitexte);
  if (!debut) return null;
  let i = debut.index + debut[0].length;
  let profondeur = 0;
  const depart = i;
  for (; i < wikitexte.length; i++) {
    const deux = wikitexte.slice(i, i + 2);
    if (deux === "{{" || deux === "[[") {
      profondeur++;
      i++;
    } else if (deux === "}}" || deux === "]]") {
      if (profondeur === 0) break;
      profondeur--;
      i++;
    } else if (
      wikitexte[i] === "\n" &&
      profondeur === 0 &&
      /^\n\s*[|}]/.test(wikitexte.slice(i, i + 4))
    ) {
      break;
    }
  }
  return wikitexte.slice(depart, i).trim();
}

/**
 * Le gras d'une infobox cite-t-il la console ? « Microsoft Windows, Mac OS X » ou « OS X & Windows »
 * regroupent plusieurs plateformes ; « Xbox Series X/S » est un seul nom.
 */
export function citeConsole(gras: string, alias: string[]): boolean {
  const nom = gras.trim();
  return (
    alias.includes(nom) ||
    nom.split(/\s*(?:,|&|\band\b|\/)\s*/).some((p) => alias.includes(p.trim()))
  );
}

/**
 * Date de sortie lue dans un champ « released » écrit sans {{Video game release}} :
 * plateformes en gras suivies de leur date (listes {{ubl}}, <br />), ou une date seule.
 * Une date sans région vaut pour le monde entier (choix du 18/12/2026). `undefined` : pas de date
 * pour cette console ; `null` : sortie sans jour connu.
 */
function sortieEnTexte(
  sortie: string,
  alias: string[],
): string | null | undefined {
  const lignes = sortie
    .replace(/\{\{\s*(?:dts|start date)\s*\|([^{}]*)\}\}/gi, (_, p: string) => {
      const [a, m, j] = p
        .split("|")
        .map((x) => x.trim())
        .filter((x) => x && !x.includes("="));
      return a && m && j && /^\d{4}$/.test(a) && /^\d{1,2}$/.test(m)
        ? `${a}-${m.padStart(2, "0")}-${j.padStart(2, "0")}`
        : [a, m, j].filter(Boolean).join(" ");
    })
    .replace(/\{\{\s*nowrap\s*\|([^{}]*)\}\}/gi, "$1")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/\{\{[^|{}]*\|/g, "\n")
    .replace(/\}\}|\|/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !/^\w+\s*=/.test(l));
  let plateformes: string[] | null = null;
  let resultat: string | null | undefined;
  for (const ligne of lignes) {
    const gras = [...ligne.matchAll(/'''([^']+)'''/g)];
    if (gras.length > 0) {
      plateformes = gras
        .flatMap((m) => (m[1] ?? "").split(/\s*,\s*/))
        .map((p) => texteBrut(p).toLowerCase().trim())
        .filter(Boolean);
    }
    const reste = texteBrut(ligne.replace(/'''[^']+'''/g, " "));
    let date = lireDateTexte(reste);
    if (
      date === undefined &&
      /\b(19|20)\d{2}\b/.test(reste) &&
      !/tba|tbd|cancel/i.test(reste)
    ) {
      date = null;
    }
    if (date === undefined) continue;
    const concerne =
      plateformes === null || plateformes.some((p) => citeConsole(p, alias));
    if (!concerne) continue;
    if (
      resultat === undefined ||
      (resultat === null && date) ||
      (date && resultat && date < resultat)
    ) {
      resultat = date;
    }
  }
  return resultat;
}

export type InfoboxJeu = {
  /** Nom du fichier image de l'infobox (`Yakuza0.jpg`). */
  image: string | null;
  sorties: Partial<Record<RegionSortie, string | null>>;
};

/**
 * Nom de fichier d'une image Wikipédia tel que MediaWiki le range : sans préfixe « File: » ou
 * « Image: », espaces en tirets bas, première lettre en majuscule (le chemin MD5 en dépend).
 */
export function nomFichierWiki(image: string): string {
  const nom = image
    .replace(/^\s*(file|image)\s*:\s*/i, "")
    .trim()
    .replace(/\s+/g, "_");
  return nom.charAt(0).toUpperCase() + nom.slice(1);
}

/** Infobox d'un article de jeu : image et régions de sortie pour une console du catalogue. */
export function lireInfobox(
  wikitexte: string,
  console: string,
  options: {
    /** Une date sans région vaut pour le monde entier (faux pour l'arcade : souvent le Japon seul). */
    dateSansRegion?: boolean;
  } = {},
): InfoboxJeu | null {
  const texte = sansReferences(wikitexte);
  if (!/\{\{\s*Infobox video game/i.test(texte)) return null;
  const image =
    champInfobox(texte, "image")
      ?.replace(/^\[\[(?:File|Image):/i, "")
      .replace(/[|\]].*$/s, "")
      .trim() || null;
  const sorties: InfoboxJeu["sorties"] = {};
  // Un retour à la ligne entre la plateforme et ses dates ne compte pas.
  const brute =
    champInfobox(texte, "released") ?? champInfobox(texte, "release");
  const sortie = brute?.replace(/<br\s*\/?>/gi, " ");
  if (sortie) {
    // Segments « '''PS4''', '''Switch'''{{Video game release|…}} » : on garde ceux de la console.
    const morceaux = sortie.split(
      /(?=(?:'''[^']+'''\s*,?\s*)+\{\{\s*(?:video game release|vgrelease))/i,
    );
    // Un morceau sans modèle de dates (« '''NS''', ») se rattache au suivant.
    const segments: string[] = [];
    let attente = "";
    for (const m of morceaux) {
      if (/\{\{\s*(?:video game release|vgrelease)/i.test(m)) {
        segments.push(attente + m);
        attente = "";
      } else attente += m;
    }
    const alias = aliasConsole(console);
    const entete = (s: string) =>
      s.split(/\{\{\s*(?:video game release|vgrelease)/i)[0] ?? "";
    const avecPlateforme = segments.filter((s) => entete(s).includes("'''"));
    const retenus =
      avecPlateforme.length === 0
        ? segments
        : avecPlateforme.filter((s) => {
            const plateformes = [...entete(s).matchAll(/'''([^']+)'''/g)].map(
              (m) => texteBrut(m[1] ?? "").toLowerCase(),
            );
            return plateformes.some((p) => citeConsole(p, alias));
          });
    // Date par région : un code précis (JP, NA, EU) l'emporte sur « WW ».
    const precises: InfoboxJeu["sorties"] = {};
    const mondiales: InfoboxJeu["sorties"] = {};
    const retenir = (
      cible: InfoboxJeu["sorties"],
      region: RegionSortie,
      date: string | null,
    ) => {
      const actuelle = cible[region];
      if (
        actuelle === undefined ||
        (actuelle === null && date) ||
        (date && actuelle && date < actuelle)
      ) {
        cible[region] = date;
      }
    };
    for (const segment of retenus) {
      for (const m of segment.matchAll(
        /\{\{\s*(?:video game release|vgrelease)\s*\|([^{}]*)\}\}/gi,
      )) {
        const params = (m[1] ?? "").split("|").map((p) => p.trim());
        for (let k = 0; k + 1 < params.length; k += 2) {
          const date = lireDateTexte(params[k + 1] ?? "") ?? null;
          const code = params[k] ?? "";
          for (const region of regionsDuCode(code)) {
            retenir(/\bWW\b/i.test(code) ? mondiales : precises, region, date);
          }
        }
      }
    }
    for (const region of ["JAP", "US", "EU"] as const) {
      const date =
        precises[region] !== undefined ? precises[region] : mondiales[region];
      if (date !== undefined) sorties[region] = date;
    }
    if (segments.length === 0 && options.dateSansRegion !== false) {
      const date = sortieEnTexte(brute ?? "", alias);
      if (date !== undefined) {
        for (const region of ["JAP", "US", "EU"] as const)
          sorties[region] = date;
      }
    }
  }
  return { image, sorties };
}

/** Noms d'une console pour les infobox et Wikidata (`PC` → windows, linux…). */
export function aliasConsole(console: string): string[] {
  return ALIAS_CONSOLES[console] ?? [console.toLowerCase()];
}

/**
 * Tableau « Titre | … | Japanese release | Worldwide release » (rééditions Sega Ages sur Switch) :
 * la sortie mondiale vaut pour les États-Unis et l'Europe, et pour le Japon s'il n'a pas sa date.
 */
export function lireTableauJaponMonde(
  wikitexte: string,
): { titre: string; sorties: Partial<Record<RegionSortie, string | null>> }[] {
  const jeux: {
    titre: string;
    sorties: Partial<Record<RegionSortie, string | null>>;
  }[] = [];
  for (const grille of lireTableaux(wikitexte)) {
    const entete = (grille[0] ?? []).map((c) => texteBrut(c).toLowerCase());
    const colJapon = entete.findIndex((l) => /japan/.test(l));
    const colMonde = entete.findIndex((l) => /worldwide/.test(l));
    if (colJapon < 0 || colMonde < 0) continue;
    for (const rangee of grille.slice(1)) {
      const titre = texteBrut(rangee[0] ?? "").trim();
      if (!titre) continue;
      const japon = lireDate(rangee[colJapon] ?? "");
      const monde = lireDate(rangee[colMonde] ?? "");
      const sorties: Partial<Record<RegionSortie, string | null>> = {};
      if (monde !== undefined) {
        sorties.JAP = monde;
        sorties.US = monde;
        sorties.EU = monde;
      }
      if (japon !== undefined) sorties.JAP = japon;
      jeux.push({ titre, sorties });
    }
  }
  return jeux;
}
