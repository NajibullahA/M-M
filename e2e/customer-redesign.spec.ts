import { expect, test } from "@playwright/test";

const menuPath = "/bestellen/mm-burger-mengede";
const hasDevelopmentSupabase = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

test.skip(
  !hasDevelopmentSupabase,
  "Customer screenshots require a configured development Supabase project",
);
const viewports = [
  ["320", 320, 720],
  ["375", 375, 812],
  ["768", 768, 1024],
  ["1024", 1024, 768],
  ["1440", 1440, 900],
] as const;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("mm-cookie-consent-v1", "necessary"),
  );
});

for (const [label, width, height] of viewports) {
  test(`home visual ${label}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    ).toBe(true);
    await testInfo.attach(`home-${label}.png`, {
      body: await page.screenshot({ fullPage: true }),
      contentType: "image/png",
    });
  });

  test(`menu visual ${label}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    const response = await page.goto(menuPath);
    test.skip(
      response?.status() === 404,
      "No development menu data configured",
    );
    test.skip(
      (await page.getByTestId("category-navigation").count()) === 0,
      "No development menu data configured",
    );
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    ).toBe(true);
    await testInfo.attach(`menu-${label}.png`, {
      body: await page.screenshot({ fullPage: true }),
      contentType: "image/png",
    });
  });
}

test("sticky category links keep the target visible and mark it active", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const response = await page.goto(menuPath);
  test.skip(response?.status() === 404, "No development menu data configured");

  const navigation = page.getByTestId("category-navigation");
  test.skip(
    (await navigation.count()) === 0,
    "No development menu data configured",
  );
  await expect(navigation).toBeVisible();
  const links = navigation.getByRole("link");
  test.skip(
    (await links.count()) < 2,
    "At least two menu categories are required",
  );

  const link = links.nth(1);
  const targetId = (await link.getAttribute("href"))?.slice(1);
  expect(targetId).toBeTruthy();
  await link.click();
  await expect(link).toHaveAttribute("aria-current", "true");

  const positions = await page.evaluate((id) => {
    const target = document.getElementById(id);
    const nav = document.querySelector<HTMLElement>(
      '[data-testid="category-navigation"]',
    );
    return {
      targetTop: target?.getBoundingClientRect().top ?? -1,
      navBottom: nav?.getBoundingClientRect().bottom ?? -1,
    };
  }, targetId!);
  expect(positions.targetTop).toBeGreaterThanOrEqual(positions.navBottom - 2);
});
