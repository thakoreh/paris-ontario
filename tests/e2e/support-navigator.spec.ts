import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { expectNoHorizontalOverflow } from "./resident-fixtures";

test.beforeEach(async ({ page }) => {
  // No analytics or provider network calls are made by tests.
  await page.route("https://**", (route) => route.abort());
});

test("find support, filter by phone, print and clear a temporary checklist without account or outgoing data", async ({
  page,
}, testInfo) => {
  await page.goto("/services");
  await page.getByRole("link", { name: /Brant Support Navigator/ }).click();
  const main = page.locator("main");
  await expect(
    main.getByRole("heading", { name: "Brant Support Navigator", exact: true }),
  ).toBeVisible();
  await expect(
    main.getByRole("link", { name: "Call 211", exact: true }),
  ).toHaveAttribute("href", "tel:211");
  await expect(
    main.getByRole("link", { name: "Call 911", exact: true }),
  ).toHaveAttribute("href", "tel:911");
  await expect(main.getByText(/55 matching programs/)).toBeVisible();
  // Capture the existing browser state, which the ordinary site shell may use,
  // then ensure guide searches and checklist actions do not persist anything.
  const storageBefore = await page.evaluate(() => ({
    local: JSON.stringify(localStorage),
    session: JSON.stringify(sessionStorage),
  }));
  const outgoing: string[] = [];
  page.on("request", (r) => {
    if (
      !r.url().startsWith(page.url().split("/services/support")[0] + "/_next/")
    )
      outgoing.push(r.url());
  });
  await main.getByRole("button", { name: /Food & groceries/ }).click();
  await main
    .getByRole("button", { name: "Call a provider", exact: true })
    .click();
  await expect(
    main.getByRole("heading", {
      name: "Paris Salvation Army Food Bank",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    main.getByRole("heading", {
      name: "Little Free Pantry — Paris",
      exact: true,
    }),
  ).toHaveCount(0);
  await main
    .getByRole("searchbox", { name: "Search programs or services" })
    .fill("Salvation Army");
  await expect(main.getByText(/1 matching program ·/)).toBeVisible();
  await main
    .getByRole("button", {
      name: "Add Paris Salvation Army Food Bank to checklist",
    })
    .click();
  await expect(
    main.getByRole("heading", { name: "Your checklist" }),
  ).toBeVisible();
  await expect(
    main.getByRole("button", { name: "Print checklist (1)", exact: true }),
  ).toBeEnabled();
  await expect(
    main.getByRole("link", {
      name: "Call Paris Salvation Army Food Bank at 519-442-3432",
      exact: true,
    }),
  ).toHaveAttribute("href", "tel:+15194423432");
  await page.evaluate(() => {
    window.print = () => {
      document.documentElement.dataset.printed = "yes";
    };
  });
  await main
    .getByRole("button", { name: "Print checklist (1)", exact: true })
    .click();
  expect(await page.locator("html").getAttribute("data-printed")).toBe("yes");
  await page.emulateMedia({ media: "print" });
  await expect(
    main.getByRole("heading", { name: "My support checklist" }),
  ).toBeVisible();
  await expect(main.getByText("Phone:", { exact: true })).toBeVisible();
  await expect(
    main.getByRole("heading", { name: "What do you need help with?" }),
  ).not.toBeVisible();
  await page.emulateMedia({ media: "screen" });
  // No sensitive search term, resource ID, selection or tracking request.
  expect(
    outgoing.filter((url) =>
      /Salvation|paris-food-bank|api\/support|google-analytics|googletagmanager/i.test(
        url,
      ),
    ),
  ).toEqual([]);
  expect(
    await page.evaluate(() => ({
      local: JSON.stringify(localStorage),
      session: JSON.stringify(sessionStorage),
    })),
  ).toEqual(storageBefore);
  expect(page.url()).not.toContain("Salvation");
  await expectNoHorizontalOverflow(page);
  await page.screenshot({
    path: testInfo.outputPath("neighbourhood-support-navigator.png"),
    fullPage: true,
  });
  const axe = await new AxeBuilder({ page })
    .include("main")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    axe.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.target),
    })),
  ).toEqual([]);
  await page.reload();
  await expect(
    main.getByRole("button", { name: "Print checklist (0)" }),
  ).toBeDisabled();
  await expect(main.getByRole("searchbox")).toHaveValue("");
});

test("empty results, alternative transport, larger text and no information leakage", async ({
  page,
}) => {
  await page.goto("/services/support");
  const main = page.locator("main");
  await main.getByRole("searchbox").fill("not a matching program zzz");
  await expect(
    main.getByRole("heading", { name: "No matching programs" }),
  ).toBeVisible();
  await main.getByRole("button", { name: "Show all programs" }).click();
  await expect(main.getByText(/55 matching programs/)).toBeVisible();
  await main.getByRole("button", { name: "See transport programs" }).click();
  await expect(
    main.getByRole("heading", { name: "Getting around", exact: true }),
  ).toBeVisible();
  await expect(
    main.getByRole("heading", { name: "Brant Transit", exact: true }),
  ).toBeVisible();
  await main.getByRole("button", { name: "Larger text" }).click();
  await expect(
    main.getByRole("button", { name: "Standard text" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expectNoHorizontalOverflow(page);
  await main
    .getByRole("button", {
      name: "Add Brant Transit to checklist",
      exact: true,
    })
    .click();
  await main
    .getByRole("button", { name: "Clear checklist and filters", exact: true })
    .click();
  await expect(
    main.getByRole("button", { name: "Print checklist (0)" }),
  ).toBeDisabled();
  await expect(main.getByText(/55 matching programs/)).toBeVisible();
});

test("configured site analytics are suppressed on the support guide", async ({
  page,
}) => {
  // This test's dedicated CI/local run uses the inert G-SUPPORTTEST property
  // and intercepts every third-party request before it can leave the browser.
  test.skip(
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID !== "G-SUPPORTTEST",
    "Requires dummy analytics measurement ID",
  );
  const requests: string[] = [];
  page.on("request", (r) => {
    if (
      r.url().includes("googletagmanager") ||
      r.url().includes("google-analytics")
    )
      requests.push(r.url());
  });
  await page.goto("/services");
  await expect.poll(() => requests.length).toBeGreaterThan(0);
  requests.length = 0;
  await page.getByRole("link", { name: /Brant Support Navigator/ }).click();
  await expect(page.locator("main")).toContainText(
    "What do you need help with?",
  );
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(
          (window as unknown as Record<string, unknown>)[
            "ga-disable-G-SUPPORTTEST"
          ],
        ),
      ),
    )
    .toBe(true);
  await page.getByRole("button", { name: /Housing & safety/ }).click();
  await page.getByRole("searchbox").fill("housing");
  await expect(
    page.getByRole("heading", { name: "Emergency shelter access" }),
  ).toBeVisible();
  expect(requests).toEqual([]);
  expect(await page.locator('script[src*="googletagmanager"]').count()).toBe(0);
});
