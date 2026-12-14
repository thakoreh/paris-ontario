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
