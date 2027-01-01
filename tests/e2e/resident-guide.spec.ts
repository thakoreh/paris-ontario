import { expect, test } from "@playwright/test";

test("resident services search and category filters work", async ({ page }) => {
  await page.goto("/services");
  await expect(
    page.getByRole("heading", { name: "Services", exact: true }),
  ).toBeVisible({ timeout: 10000 });
  await expect(page.locator(".service-rows").first().locator(".service-row")).toHaveCount(17);
  await page.getByLabel("Search services").fill("trash");
  await expect(page.locator(".service-rows").first().locator(".service-row")).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: "Find my collection information" }),
  ).toHaveAttribute("href", /brant.ca\/garbage/);
  await page.getByLabel("Service category").selectOption("Getting around");
  await expect(
    page.getByRole("status").filter({ hasText: "No services match those filters." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.locator(".service-rows").first().locator(".service-row")).toHaveCount(17);
  await expect(page.getByRole("heading", { name: "Useful for your household" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Choose the official collection lookup" }))
    .toHaveAttribute("href", /brant.ca\/garbage.*apps-for-garbage-and-reycling/);
  await expect(page.getByRole("link", { name: "Check holiday service hours" }))
    .toHaveAttribute("href", /brant-transit-holiday-schedule/);
  await expect(page.getByRole("link", { name: "Call 211" })).toHaveAttribute("href", "tel:211");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://parispulse.ca/services",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("newcomer checklist saves progress in this browser and resets", async ({
  page,
}) => {
  await page.goto("/new-to-paris");
  await expect(
    page.getByRole("heading", { name: "New to Paris, Ontario? Start here." }),
  ).toBeVisible({ timeout: 10000 });
  const check = page.getByRole("checkbox").first();
  await check.check();
  await expect(page.getByRole("status")).toContainText("1 of 6 completed");
  await page.reload();
  await expect(page.getByRole("checkbox").first()).toBeChecked();
  await page.getByRole("button", { name: "Reset checklist" }).click();
  await expect(page.getByRole("checkbox").first()).not.toBeChecked();
  await expect(page.getByRole("status")).toContainText("0 of 6 completed");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("council gives residents direct civic actions without a sign-in", async ({ page }) => {
  await page.goto("/services/council");
  await expect(page.getByRole("heading", { name: "Have your say" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Browse EngageBrant" })).toHaveAttribute("href", "https://engagebrant.ca/");
  await expect(page.getByRole("link", { name: "Open the Paris East project" })).toHaveAttribute("href", "https://engagebrant.ca/ParisEast");
  await expect(page.getByRole("link", { name: "Read the County’s delegation instructions" })).toHaveAttribute("href", /speaking-before-council/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("Explore and the visitor guide lead to named Paris restaurants and shops", async ({ page }) => {
  await page.goto("/explore");
  await page.getByRole("link", { name: "Where to eat and shop" }).click();
  // First hit on a route compiles it in the dev server; allow for that.
  await expect(page).toHaveURL(/\/explore\/places$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "Where to eat and shop in Paris" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Juniper Dining Co." })).toBeVisible();
  await expect(page.getByText("Grand opening: May 2026", { exact: false })).toBeVisible();
  const coffee = page.getByRole("navigation", { name: "Places by category" });
  await coffee.getByRole("link", { name: "Coffee & bakeries" }).click();
  await expect(page).toHaveURL(/#coffee-and-bakeries$/);
  await expect(page.getByRole("heading", { name: "Dog-Eared Café" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Official site for Dog-Eared Café" }))
    .toHaveAttribute("href", "https://www.dogearedcafe.ca/");
  await expect(page.getByRole("link", { name: "Directions to Riverside Bookshelf" }))
    .toHaveAttribute("href", /32A%20Dundas%20St%20W%2C%20Paris%2C%20Ontario/);
  await expect(page.locator("main form")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth),
  );

  await page.goto("/explore/visiting");
  await page.getByRole("link", { name: "Where to eat and shop" }).click();
  await expect(page).toHaveURL(/\/explore\/places$/, { timeout: 30_000 });

  await page.goto("/");
  await page.getByRole("navigation", { name: "Discover more in Paris" })
    .getByRole("link", { name: /Places to try/ }).click();
  await expect(page).toHaveURL(/\/explore\/places$/, { timeout: 30_000 });
});

test("services show verified 2027 household costs and dates", async ({ page }) => {
  await page.goto("/services");
  const tax = page.locator("#tax");
  const dog = page.locator("#dog-licence");
  await expect(tax).toContainText("February 26, April 30, July 30 and September 29");
  await expect(tax.getByRole("link", { name: "Check 2027 property tax dates" })).toHaveAttribute("href", "https://www.brant.ca/property-taxes/");
  await expect(dog).toContainText("$25 late penalty");
  await expect(dog).not.toContainText("$24");
  await expect(dog.getByRole("link", { name: "Check the 2027 dog licence fees (PDF)" })).toHaveAttribute("href", "https://www.brant.ca/media/d3riyg0r/emergency-protective-services-fees-enforcement-accessible.pdf");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
