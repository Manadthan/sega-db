import { expect, test } from "@playwright/test";

test("le catalogue affiche les plateformes, l'édition, la fiche jeu et /connexion", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Catalogue Sega", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("5 objets affichés sur 5")).toBeVisible();

  await page.getByRole("button", { name: "Dreamcast", exact: true }).click();
  await expect(page).toHaveURL("/?categorie=dreamcast");
  await expect(page.getByText("1 objet affiché sur 5")).toBeVisible();

  await page.getByRole("link", { name: /Shenmue/i }).click();
  await expect(page).toHaveURL("/objets/shenmue-dc");
  await expect(page.getByText("29 décembre 1999")).toBeVisible();
  await expect(page.getByText("HDR-0016")).toBeVisible();

  await page.getByRole("link", { name: "Connexion", exact: true }).click();
  await expect(page).toHaveURL("/connexion");
  await expect(
    page.getByRole("heading", { name: "Connexion", exact: true }),
  ).toBeVisible();

  await page.goto("/objets/nouveau");
  await expect(page).toHaveURL("/connexion");
});

test("le tri réordonne le catalogue et le bouton remonter en haut apparaît au défilement", async ({
  page,
}) => {
  await page.goto("/");

  const titres = page.locator("ul li h2");
  // Tri par défaut : plus anciens (1986 → 2024)
  await expect(titres.first()).toContainText("OutRun (Arcade)");

  // Tri plus récents (2024 → 1986) et conservation au rechargement de l'URL
  await page.getByLabel("Tri").selectOption("recents");
  await expect(page).toHaveURL("/?tri=recents");
  await expect(titres.first()).toContainText("Like a Dragon: Infinite Wealth");

  await page.goto("/?tri=recents");
  await expect(page.getByLabel("Tri")).toHaveValue("recents");
  await expect(titres.first()).toContainText("Like a Dragon: Infinite Wealth");

  // Tri alphabétique A → Z
  await page.getByLabel("Tri").selectOption("az");
  await expect(page).toHaveURL("/?tri=az");
  await expect(titres.first()).toContainText("Like a Dragon: Infinite Wealth");

  // Retour au tri par défaut : le paramètre ?tri= est retiré de l'URL
  await page.getByLabel("Tri").selectOption("anciens");
  await expect(page).toHaveURL("/");

  // Bouton flottant « Remonter en haut » : caché en haut, visible après défilement, remonte en haut au clic
  const boutonHaut = page.getByRole("button", { name: "Remonter en haut" });
  await expect(boutonHaut).toBeHidden();

  await page.evaluate(() => {
    document.body.style.minHeight = "2000px";
    window.scrollTo(0, 600);
  });
  await expect(boutonHaut).toBeVisible();

  await boutonHaut.click();
  await expect
    .poll(() => page.evaluate(() => Math.round(window.scrollY)))
    .toBe(0);
  await expect(boutonHaut).toBeHidden();
});

test("les boutons zoom et dézoom ajustent le nombre de colonnes et sont mémorisés", async ({
  page,
}) => {
  await page.goto("/");

  const grille = page.locator("ul[data-zoom]");
  const dezoom = page.getByRole("button", {
    name: "Dézoomer la grille",
    exact: true,
  });
  const zoom = page.getByRole("button", {
    name: "Zoomer la grille",
    exact: true,
  });

  const colonnes = () =>
    grille.evaluate(
      (ul) => getComputedStyle(ul).gridTemplateColumns.split(" ").length,
    );

  await expect(grille).toHaveAttribute("data-zoom", "normal");
  expect(await colonnes()).toBe(2);
  await expect(dezoom).toBeEnabled();
  await expect(zoom).toBeEnabled();

  await dezoom.click();
  await expect(grille).toHaveAttribute("data-zoom", "compact");
  expect(await colonnes()).toBe(3);
  await expect(dezoom).toBeDisabled();
  await expect(zoom).toBeEnabled();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);

  await page.reload();
  await expect(grille).toHaveAttribute("data-zoom", "compact");
  expect(await colonnes()).toBe(3);

  await zoom.click();
  await zoom.click();
  await expect(grille).toHaveAttribute("data-zoom", "grand");
  expect(await colonnes()).toBe(1);
  await expect(zoom).toBeDisabled();
  await expect(dezoom).toBeEnabled();
});

test("filtre par console (Sega ou non) et par région de sortie, bascule JAP / US / PAL sur la fiche", async ({
  page,
}) => {
  await page.goto("/");

  // Filtre Console : un jeu par console, consoles non-Sega comprises.
  await page.getByLabel("Console", { exact: true }).selectOption("PS5");
  await expect(page).toHaveURL("/?console=PS5");
  await expect(page.getByText("1 objet affiché sur 5")).toBeVisible();
  await page.getByLabel("Console", { exact: true }).selectOption("");

  // Région de sortie : OutRun (arcade) n'est sorti qu'au Japon.
  await page.getByLabel("Région de sortie").selectOption("EU");
  await expect(page).toHaveURL("/?marche=pal");
  await expect(page.getByText("4 objets affichés sur 5")).toBeVisible();

  // La fiche ouverte depuis le catalogue PAL montre la version PAL.
  await page.getByRole("link", { name: /Shenmue/i }).click();
  await expect(page).toHaveURL("/objets/shenmue-dc?region=pal");
  await expect(
    page.getByRole("button", { name: "Version Europe (PAL)", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("1 décembre 2000")).toBeVisible();

  // Bascule vers la version japonaise : date et référence japonaises.
  await page
    .getByRole("button", { name: "Version Japon", exact: true })
    .click();
  await expect(page).toHaveURL("/objets/shenmue-dc");
  await expect(page.getByText("29 décembre 1999")).toBeVisible();
  await expect(page.getByText("HDR-0016")).toBeVisible();

  // Une région où le jeu n'est pas sorti est barrée et ne se choisit pas.
  await page.goto("/objets/outrun-arcade");
  await expect(
    page.getByRole("button", { name: "Europe (PAL) : non sorti", exact: true }),
  ).toBeDisabled();
});
