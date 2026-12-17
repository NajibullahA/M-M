import {
  expect,
  test,
  type Browser,
  type Locator,
  type Page,
  type TestInfo,
} from "@playwright/test";

const menuPath = "/bestellen/mm-burger-mengede";
const storageKey = "mm-cart-v2";
const viewports = [
  ["phone-320-portrait", 320, 568],
  ["phone-320-landscape", 568, 320],
  ["phone-375-portrait", 375, 667],
  ["phone-375-landscape", 667, 375],
  ["phone-414-portrait", 414, 896],
  ["phone-414-landscape", 896, 414],
  ["tablet-768", 768, 1024],
  ["tablet-1024", 1024, 768],
  ["desktop-1280", 1280, 800],
  ["desktop-1440", 1440, 900],
] as const;

let oneItemCart = "";
let longCart = "";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("mm-cookie-consent-v1", "necessary"),
  );
});

function contrastRatio(foreground: string, background: string) {
  const rgb = (color: string) =>
    (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  const luminance = (color: string) => {
    const [red, green, blue] = rgb(color).map((channel) => {
      const value = channel / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

async function buildCartFixtures(browser: Browser) {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 768 },
  });
  await page.goto(menuPath);
  await page.getByRole("button", { name: "Details ansehen" }).first().click();
  const addButton = page.getByRole("button", {
    name: /^In den Warenkorb/,
  });
  await expect(addButton).toBeEnabled();
  await addButton.click();
  await expect(page.getByText("Zum Warenkorb hinzugefügt")).toBeVisible();
  oneItemCart = (await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  ))!;
  const parsed = JSON.parse(oneItemCart) as {
    lines: Array<Record<string, unknown>>;
  };
  const source = parsed.lines[0];
  parsed.lines = Array.from({ length: 12 }, (_, index) => ({
    ...source,
    lineId: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    note:
      index % 2 === 0
        ? "Langer Testhinweis für die Darstellung im Warenkorb"
        : "",
  }));
  longCart = JSON.stringify(parsed);
  await page.close();
}

async function openCart(page: Page, storedCart: string | null) {
  await page.goto(menuPath);
  await page.evaluate(
    ({ key, value }) => {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
      window.dispatchEvent(new Event("mm-cart-updated"));
    },
    { key: storageKey, value: storedCart },
  );
  await page.getByRole("button", { name: "Warenkorb", exact: true }).click();
  return page.locator("[data-overlay-panel]");
}

async function assertOverlayBasics(
  page: Page,
  panel: Locator,
  testInfo: TestInfo,
) {
  await expect(panel).toBeVisible();
  const result = await panel.evaluate((element) => {
    const color = getComputedStyle(element).backgroundColor;
    const alphaMatch = color.match(/rgba?\([^)]*[,/]\s*([\d.]+)\s*\)$/);
    const box = element.getBoundingClientRect();
    return {
      color,
      alpha: color.startsWith("rgba") ? Number(alphaMatch?.[1] ?? 0) : 1,
      box: {
        top: box.top,
        right: box.right,
        bottom: box.bottom,
        left: box.left,
      },
      viewport: { width: window.innerWidth, height: window.innerHeight },
    };
  });
  expect(result.color).not.toBe("transparent");
  expect(result.alpha).toBe(1);
  expect(result.box.left).toBeGreaterThanOrEqual(-1);
  expect(result.box.top).toBeGreaterThanOrEqual(-1);
  expect(result.box.right).toBeLessThanOrEqual(result.viewport.width + 1);
  expect(result.box.bottom).toBeLessThanOrEqual(result.viewport.height + 1);
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 800);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
  await testInfo.attach(`${testInfo.title}.png`, {
    body: await page.screenshot({ fullPage: false }),
    contentType: "image/png",
  });
}

test.beforeAll(async ({ browser }) => {
  await buildCartFixtures(browser);
});

test("successful add closes the item dialog and shows one pausable toast", async ({
  page,
}) => {
  await page.clock.install();
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(menuPath);
  await page.getByRole("button", { name: "Details ansehen" }).first().click();
  const dialog = page.getByRole("dialog");
  const addButton = page.getByRole("button", { name: /^In den Warenkorb/ });
  await expect(addButton).toBeEnabled();
  await addButton.click();
  await expect(dialog).toBeHidden();
  const toast = page
    .getByRole("status")
    .filter({ hasText: "Zum Warenkorb hinzugefügt" });
  await expect(toast).toContainText("Zum Warenkorb hinzugefügt");
  await expect(
    toast.getByRole("button", { name: "Zum Warenkorb" }),
  ).toBeVisible();
  const checkout = toast.getByRole("link", { name: "Zur Kasse" });
  await expect(checkout).toBeVisible();
  for (const control of [
    toast.getByRole("button", { name: "Zum Warenkorb" }),
    checkout,
  ]) {
    const colors = await control.evaluate((element) => {
      const style = getComputedStyle(element);
      return { foreground: style.color, background: style.backgroundColor };
    });
    expect(
      contrastRatio(colors.foreground, colors.background),
      `${colors.foreground} on ${colors.background}`,
    ).toBeGreaterThanOrEqual(4.5);
  }
  await toast.hover();
  await page.clock.fastForward(7000);
  await expect(toast).toBeVisible();
  await page.mouse.move(0, 0);
  await page.clock.fastForward(6100);
  await expect(toast).toBeHidden();
});

for (const [name, width, height] of viewports) {
  test.describe(name, () => {
    test.use({ viewport: { width, height } });

    test("empty cart overlay", async ({ page }, testInfo) => {
      const panel = await openCart(page, null);
      await assertOverlayBasics(page, panel, testInfo);
      await expect(page.getByText("Dein Warenkorb ist leer.")).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Zur Speisekarte" }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Zur Kasse" }),
      ).toBeDisabled();
      await page.keyboard.press("Escape");
      await expect(panel).toBeHidden();
    });

    for (const [state, fixture] of [
      ["one item", () => oneItemCart],
      ["long cart", () => longCart],
    ] as const) {
      test(`${state} overlay`, async ({ page }, testInfo) => {
        const panel = await openCart(page, fixture());
        await assertOverlayBasics(page, panel, testInfo);
        const checkout = page.getByRole("link", { name: "Zur Kasse" });
        await expect(checkout).toBeVisible();
        await expect(checkout).toBeEnabled();
        await page.keyboard.press("Escape");
        await expect(panel).toBeHidden();
        await page
          .getByRole("button", { name: "Warenkorb", exact: true })
          .click();
        await page.getByRole("link", { name: "Zur Kasse" }).click();
        await expect(page).toHaveURL(/\/checkout$/);
      });
    }
  });
}
