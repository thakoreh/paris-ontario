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
        const location = await page
          .locator(".area-context-label")
          .boundingBox();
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
  const navigation = page.getByRole("navigation", {
    name: "Mobile navigation",
  });
  await expect(search).toBeInViewport({ ratio: 1 });
  const searchBottom =
    (await search.boundingBox())!.y + (await search.boundingBox())!.height;
  const navigationBounds = await navigation.boundingBox();
  if (navigationBounds) expect(searchBottom).toBeLessThan(navigationBounds.y);
  const searchPosition = (await search.boundingBox())?.y ?? Infinity;
  // The Morning Edition renamed the home briefing heading; the
  // stories section is "Town briefing" without a home set and "Near
  // your home" with one, and the search sits above both.
  const sectionPosition =
    (
      await page
        .getByRole("heading", { name: /Near your home|Town briefing/ })
        .boundingBox()
    )?.y ?? -1;
  expect(searchPosition).toBeLessThan(sectionPosition);
  await search.fill("garbage");
  const results = page.getByRole("region", { name: "Site search" });
  await expect(
    results.getByRole("heading", { name: "Search results" }),
  ).toBeVisible();
  await expect(results.locator('h3 a[href^="/"]').first()).toBeVisible();
});

test("design foundations align the edition and keep key actions reachable", async ({
  page,
  isMobile,
}) => {
  const width = isMobile ? 390 : 1440;
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/");
  await expect(page.locator("main h1")).toBeVisible();
  await expect(page.locator(".area-context-label strong")).not.toHaveText(
    "Loading your area…",
  );
  const header = await page.locator(".edition-header-inner").boundingBox();
  const content = await page.locator(".today-page").boundingBox();
  const footer = await page.locator("footer").boundingBox();
  expect(header && content && footer).toBeTruthy();
  expect(Math.abs(header!.x - content!.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(header!.width - content!.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(header!.x - footer!.x)).toBeLessThanOrEqual(1);

  const nav = page.getByRole("navigation", {
    name: isMobile ? "Mobile navigation" : "Main navigation",
  });
  await expect(nav).toBeVisible();
  for (const name of ["Today", "Roads", "Events", "Explore", "Services"]) {
    const box = await nav
      .getByRole("link", { name, exact: true })
      .boundingBox();
    expect(box?.height, name).toBeGreaterThanOrEqual(44);
    expect(box?.width, name).toBeGreaterThanOrEqual(44);
  }
  const card = page.getByRole("link", { name: /Plan a visit Penman/ });
  await expect(card).toBeVisible();
  const title = await card.locator("strong").boundingBox();
  const summary = await card.locator("span").boundingBox();
  expect(summary!.y).toBeGreaterThan(title!.y + title!.height);

  // The same CSS focus ring is visible on the keyboard skip destination.
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();

  // Emulate a reader choosing a larger root text size, not a device pixel ratio.
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(1);
  await expect(
    page.getByRole("searchbox", { name: "Search Paris Pulse" }),
  ).toBeVisible();
});

test("the companion keeps discovery and event controls upfront", async ({
  page,
}) => {
  await page.goto("/events");
  const heading = page.getByRole("heading", { name: "What’s on", exact: true });
  const search = page.getByRole("searchbox", { name: "Search events" });
  const weekend = page.getByRole("heading", { name: "This weekend in Paris" });
  await expect(heading).toBeVisible();
  await expect(search).toBeVisible();
  await expect(weekend).toBeVisible();
  expect((await heading.boundingBox())!.y).toBeLessThan(
    (await search.boundingBox())!.y,
  );
  expect((await search.boundingBox())!.y).toBeLessThan(
    (await weekend.boundingBox())!.y,
  );
  await page.goto("/explore/places");
  await expect(
    page.getByRole("heading", { name: "Where to eat and shop in Paris" }),
  ).toBeVisible();
  const official = page.getByRole("link", {
    name: "Official site for Juniper Dining Co.",
  });
  const directions = page.getByRole("link", {
    name: "Directions to Juniper Dining Co.",
  });
  await expect(official).toHaveAttribute(
    "href",
    "https://www.juniperdiningco.ca/",
  );
  await expect(directions).toHaveAttribute(
    "href",
    /^https:\/\/www\.google\.com\/maps\/search/,
  );
  for (const link of [official, directions])
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});
