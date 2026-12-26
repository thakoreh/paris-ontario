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
