import { expect, test } from "@playwright/test";

const destinations = [
  ["Today", "/"],
  ["Roads", "/roads"],
  ["Events", "/events"],
  ["Explore", "/explore"],
  ["Services", "/services"],
] as const;

test("five destinations remain current through navigation and browser history", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https:\/\/parispulse\.ca\/?$/);
  const navigation = page.getByRole("navigation", {
    name:
      testInfo.project.name === "mobile"
        ? "Mobile navigation"
        : "Main navigation",
    exact: true,
  });
  await expect(navigation.getByRole("link")).toHaveCount(5);
  await expect(page.locator("#all-pages-menu")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Browse all pages" }),
  ).toHaveCount(0);
  for (const [name, href] of destinations) {
    const link = navigation.getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", href);
    await link.click();
    // First hit on a route compiles it in the dev server; allow for that.
    await expect(page).toHaveURL(new RegExp(`${href === "/" ? "/" : href}$`), { timeout: 30_000 });
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(navigation.locator('[aria-current="page"]')).toHaveCount(1);
  }
  await page.goBack();
  await expect(
    navigation.getByRole("link", { name: "Explore", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.goForward();
  await expect(
    navigation.getByRole("link", { name: "Services", exact: true }),
  ).toHaveAttribute("aria-current", "page");
});

for (const [source, destination] of [
  ["/today", "/"],
  ["/app", "/"],
  ["/map", "/explore"],
  ["/app/feed", "/explore"],
]) {
  test(`${source} permanently redirects to ${destination}`, async ({
    request,
  }) => {
    const response = await request.get(`${source}?area=paris`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(`${destination}?area=paris`);
  });
}

test("profile is a 44px target, gives guests the device tools, and keeps sharing available", async ({
  page,
}) => {
  await page.goto("/");
  const profile = page.getByRole("link", { name: "Your profile", exact: true });
  const box = (await profile.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  const saved = page.locator(".header-tools .saved-entry");
  await expect(saved).toBeVisible();
  await profile.click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(
    page.locator("main").getByRole("link", { name: "My area", exact: true }),
  ).toHaveAttribute("href", "/app/area");
  await expect(
    page.locator("main").getByRole("link", { name: "Sign in", exact: true }),
  ).toHaveCount(0);
  await expect(
    page
      .locator("main")
      .getByRole("link", { name: "Share an update", exact: true }),
  ).toHaveAttribute("href", "/share-update");
});

for (const route of ["/app/alerts", "/notifications"]) {
  test(`${route} contains account preferences and browser notifications`, async ({
    page,
  }) => {
    await page.goto(route);
    await expect(
      page.getByRole("heading", { name: "Alerts", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Alert preferences", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Browser notifications", exact: true }),
    ).toBeVisible();
  });
}

test("public tools remain within two taps and trust links appear once in the footer", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .locator(".primary-navigation, .mobile-nav")
    .getByRole("link", { name: "Services", exact: true })
    .filter({ visible: true })
    .click();
  for (const href of ["/deadlines", "/storm", "/new-to-paris"])
    await expect(page.locator(`main a[href="${href}"]`).first()).toBeVisible();
  await page.goto("/explore");
  await expect(page.locator('main a[href="/paris-ontario"]')).toBeVisible();
  const footer = page.locator("footer");
  await expect(footer.getByRole("link")).toHaveCount(8);
  await expect(footer.locator('a[href="/about"]')).toHaveCount(1);
});


test("residents can reach visitor plans and the community quiz on any viewport", async ({ page, request }) => {
  await page.goto("/");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: "My Paris this week" })).toBeVisible();
  const links = main.getByRole("navigation", { name: "Discover more in Paris" });
  await links.getByRole("link", { name: /Plan a visit/ }).click();
  // First hit on a route compiles it in the dev server; allow for that.
  await expect(page).toHaveURL(/\/explore\/visiting$/, { timeout: 30_000 });
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Plan a visit to Paris, Ontario");
  for (const name of ["A half day (about 3 hours)", "A full day"]) {
    await expect(main.getByRole("heading", { name })).toBeVisible();
  }
  await expect(main.getByRole("link", { name: "Browse weekend events" })).toHaveAttribute("href", "/events?when=weekend");
  const noHorizontalOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  expect(await noHorizontalOverflow()).toBe(true);
  await page.getByRole("contentinfo").getByRole("link", { name: "Community", exact: true }).click();
  await expect(page).toHaveURL(/\/community$/, { timeout: 30_000 });
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Paris community");
  const question = main.getByText("Which river does the Lions Park winter walking loop follow?", { exact: true });
  const answer = main.getByText(/The Nith River. The loop starts/);
  await expect(answer).toBeHidden();
  await question.focus();
  await question.press("Enter");
  await expect(answer).toBeVisible();
  await expect(main.getByText(/Public replies aren’t open/)).toBeVisible();
  await expect(main.locator("form")).toHaveCount(0);
  expect(await noHorizontalOverflow()).toBe(true);
  for (const path of ["/share-update", "/submit-event", "/suggest-correction"]) {
    const response = await request.get(path);
    expect(response.ok(), path).toBe(true);
  }
  const icon = await request.get("/icon.svg");
  expect(icon.ok()).toBe(true);
  expect(icon.headers()["content-type"]).toContain("image/svg+xml");
  expect(await icon.text()).toContain("Paris Pulse");
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  const { icons } = await manifest.json();
  expect(icons).toEqual(expect.arrayContaining([expect.objectContaining({ src: "/icon-512.png", purpose: "maskable" })]));
});
