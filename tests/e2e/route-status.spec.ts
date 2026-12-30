import { test, expect } from "@playwright/test";

test("returns HTTP 404 and noindex for missing public paths", async ({
  page,
}) => {
  for (const path of [
    "/this-route-does-not-exist",
    "/notice/does-not-exist",
    "/deadline/does-not-exist",
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(
      page.locator('meta[name="robots"][content="noindex"]'),
    ).toHaveCount(1);
    await expect(
      page.getByRole("heading", { name: "This update isn’t here." }),
    ).toBeVisible();
  }
});

test("serves the companion illustration assets without broadening missing-route access", async ({
  request,
}) => {
  for (const path of [
    "/art/river-companion.webp",
    "/art/discover-companion.webp",
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/webp");
    expect((await response.body()).length).toBeGreaterThan(1000);
  }
  expect((await request.get("/art/not-a-real-file.webp")).status()).toBe(404);
});

test("support navigator stays closed and unlisted by default in production", async ({
  page,
  request,
}) => {
  test.skip(
    process.env.PLAYWRIGHT_PRODUCTION !== "1",
    "Requires standalone production build",
  );
  const response = await page.goto("/services/support");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", {
      name: "The support directory is not open yet",
    }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
  await expect(
    page.getByRole("link", { name: "call 211", exact: true }),
  ).toHaveAttribute("href", "tel:211");
  await expect(
    page.getByRole("searchbox", { name: "Search programs or services" }),
  ).toHaveCount(0);
  await page.goto("/services");
  await expect(page.locator('a[href="/services/support"]')).toHaveCount(0);
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).not.toContain("/services/support");
});
