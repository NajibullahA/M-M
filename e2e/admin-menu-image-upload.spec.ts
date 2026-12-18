import { expect, test } from "@playwright/test";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;
const itemId = process.env.E2E_MENU_ITEM_ID;

function isLocalSupabase(value: string | undefined) {
  if (!value) return false;
  try {
    const host = new URL(value).hostname;
    return host === "127.0.0.1" || host === "localhost";
  } catch {
    return false;
  }
}

test("owner or manager uploads and removes a processed menu image", async ({
  page,
}) => {
  test.skip(
    !isLocalSupabase(supabaseUrl) || !email || !password || !itemId,
    "Requires a local development Supabase project plus E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD and E2E_MENU_ITEM_ID.",
  );

  await page.addInitScript(() =>
    localStorage.setItem("mm-cookie-consent-v1", "necessary"),
  );
  await page.goto("/login?next=/admin");
  await page.getByLabel("E-Mail-Adresse").first().fill(email!);
  await page.getByLabel("Passwort").fill(password!);
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page).toHaveURL(/\/admin/);

  await page.goto(`/admin/speisekarte/artikel/${itemId}`);
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR42mP8z8AARAwMjDAGAAANHQEDasKb6QAAAABJRU5ErkJggg==",
    "base64",
  );
  await page.locator('input[type="file"]').setInputFiles({
    name: "upload-test.png",
    mimeType: "image/png",
    buffer: png,
  });
  await expect(
    page.getByAltText("Vorschau des neuen Produktbilds"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Bild hochladen" }).click();
  await expect(
    page.getByText("Das Produktbild wurde gespeichert."),
  ).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Bild entfernen" }).click();
  await expect(page.getByText("Das Produktbild wurde entfernt.")).toBeVisible();
});
