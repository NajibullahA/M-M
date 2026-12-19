import { expect, test } from "@playwright/test";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;
const categoryId = process.env.E2E_MENU_CATEGORY_ID;
const locationId = process.env.E2E_LOCATION_ID;

function isLocalSupabase(value: string | undefined) {
  if (!value) return false;
  try {
    const host = new URL(value).hostname;
    return host === "127.0.0.1" || host === "localhost";
  } catch {
    return false;
  }
}

test("owner or manager uploads and removes a category image", async ({
  page,
}) => {
  test.skip(
    !isLocalSupabase(supabaseUrl) ||
      !email ||
      !password ||
      !categoryId ||
      !locationId,
    "Requires local development Supabase plus E2E admin, category and location variables.",
  );

  await page.addInitScript(() =>
    localStorage.setItem("mm-cookie-consent-v1", "necessary"),
  );
  await page.goto("/login?next=/admin");
  await page.getByLabel("E-Mail-Adresse").first().fill(email!);
  await page.getByLabel("Passwort").fill(password!);
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page).toHaveURL(/\/admin/);

  await page.goto(`/admin/speisekarte?branch=${locationId}`);
  const editor = page.getByTestId(`category-image-${categoryId}`);
  await editor.getByText("Kategoriebild", { exact: true }).click();
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR42mP8z8AARAwMjDAGAAANHQEDasKb6QAAAABJRU5ErkJggg==",
    "base64",
  );
  await editor.locator('input[type="file"]').setInputFiles({
    name: "category-upload-test.png",
    mimeType: "image/png",
    buffer: png,
  });
  await expect(
    editor.getByAltText("Vorschau des neuen Kategoriebilds"),
  ).toBeVisible();
  await editor.getByRole("button", { name: "Bild hochladen" }).click();
  await expect(
    editor.getByText("Das Kategoriebild wurde gespeichert."),
  ).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await editor.getByRole("button", { name: "Bild entfernen" }).click();
  await expect(
    editor.getByText("Das Kategoriebild wurde entfernt."),
  ).toBeVisible();
});
