import { expect, test } from "@playwright/test";

test("the resident edition stays readable across public, account and trust pages", async ({
  page,
  isMobile,
}) => {
  const paths = [
    "/",
    "/roads",
    "/events",
    "/explore",
    "/services",
    "/profile",
    "/login",
    "/signup",
    "/sources",
    "/privacy",
  ];
  for (const width of isMobile ? [320, 390] : [840, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of paths) {
      const response = await page.goto(path);
      expect(response?.ok(), path).toBe(true);
      await expect(page.locator("main h1"), path).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Paris Pulse home" }),
      ).toBeVisible();
      if (width <= 540 && path === "/") {
        const location = await page.locator(".area-context-label").boundingBox();
        const edit = await page.locator(".area-edit").boundingBox();
        const privacy = await page.locator(".area-privacy").boundingBox();
        expect(location && edit && privacy).toBeTruthy();
        expect(location!.x + location!.width).toBeLessThanOrEqual(edit!.x);
        expect(privacy!.y).toBeGreaterThanOrEqual(edit!.y + edit!.height);
      }
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
        path + " at " + width,
      ).toBeLessThanOrEqual(1);
    }
  }
});

test("the home search is before the briefing and keeps results on Paris Pulse", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Search Paris Pulse" });
  const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(search).toBeInViewport({ ratio: 1 });
  const searchBottom = (await search.boundingBox())!.y +
    (await search.boundingBox())!.height;
  const navigationBounds = await navigation.boundingBox();
  if (navigationBounds) expect(searchBottom).toBeLessThan(navigationBounds.y);
  const searchPosition = (await search.boundingBox())?.y ?? Infinity;
  // The Morning Edition renamed the home briefing heading; the
  // stories section is "Town briefing" without a home set and "Near
  // your home" with one, and the search sits above both.
  const sectionPosition =
    (await page.getByRole("heading", { name: /Near your home|Town briefing/ }).boundingBox())
      ?.y ?? -1;
  expect(searchPosition).toBeLessThan(sectionPosition);
  await search.fill("garbage");
  const results = page.getByRole("region", { name: "Site search" });
  await expect(
    results.getByRole("heading", { name: "Search results" }),
  ).toBeVisible();
  await expect(results.locator('h3 a[href^="/"]').first()).toBeVisible();
});
