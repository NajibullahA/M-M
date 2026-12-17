import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("mm-cookie-consent-v1", "necessary"),
  );
});

test("registration shows accessible inline validation", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Vollständiger Name").fill("1");
  await page.getByLabel("E-Mail-Adresse").fill("keine-adresse");
  await page.getByLabel("Passwort", { exact: true }).fill("weak");
  await page.getByLabel("Passwort wiederholen").fill("different");
  await page.getByRole("button", { name: "Registrieren" }).click();
  await expect(page.getByLabel("Vollständiger Name")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(
    page.getByText("Bitte gib eine gültige E-Mail-Adresse ein."),
  ).toBeVisible();
  await expect(page.getByText("8–72 Zeichen", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Vollständiger Name")).toBeFocused();
});

test("password reset shows the shared password rules", async ({ page }) => {
  await page.goto("/reset-password");
  await page.getByLabel("Neues Passwort").fill("abcdefgh");
  await page.getByLabel("Passwort wiederholen").fill("abcdefgh");
  await page.getByRole("button", { name: "Passwort speichern" }).click();
  await expect(
    page.getByText("Mindestens ein Großbuchstabe", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Neues Passwort")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.getByLabel("Neues Passwort")).toBeFocused();
});

test("guest checkout validates contact details inline", async ({ page }) => {
  await page.goto("/bestellen/mm-burger-mengede");
  await page.getByRole("button", { name: "Details ansehen" }).first().click();
  await page.getByRole("button", { name: /^In den Warenkorb/ }).click();
  await page.goto("/checkout");
  await page.getByLabel("Name").fill("1");
  await page.getByLabel("E-Mail-Adresse").fill("falsch");
  await page.getByLabel("Telefon").fill("0231 ABC");
  await page
    .locator("form")
    .evaluate((form: HTMLFormElement) => form.requestSubmit());
  await expect(page.getByLabel("Name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Telefon")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(
    page.getByText("Bitte gib eine gültige Telefonnummer ein."),
  ).toBeVisible();
  await expect(page.getByLabel("Name")).toBeFocused();
});
