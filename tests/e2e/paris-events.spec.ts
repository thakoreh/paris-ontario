import { expect, test } from "@playwright/test";

test("shows selected Paris event coverage and useful fallback links even with no matches", async ({ page }) => {
  await page.goto("/events");
  await expect(page.getByRole("heading", { name: "What’s on" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next 7 days" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("link", { name: "Paris Branch library programs" }).last()).toHaveAttribute("href", "https://www.brantlibrary.ca/events-calendar");
  await page.getByRole("searchbox", { name: "Search events" }).fill("nonexistent-test-paris-program");
  await page.getByRole("button", { name: "Search events" }).click();
  await expect(page.getByRole("heading", { name: "No verified listings match these filters" })).toBeVisible();
  await expect(page.getByText("Events may still be happening.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters and see next 30 days" }).click();
  await expect(page.getByRole("searchbox", { name: "Search events" })).toHaveValue("");
  await expect(page.getByRole("button", { name: "Next 30", exact: true })).toHaveAttribute("aria-pressed", "true");
});
