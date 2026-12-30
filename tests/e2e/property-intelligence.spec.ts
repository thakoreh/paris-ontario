import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { expectNoHorizontalOverflow } from "./resident-fixtures";
import type {
  PlanningRecord,
  PropertyReport,
} from "../../src/lib/property-intelligence";

const record = (id: number, status = "In Progress"): PlanningRecord => ({
  id,
  file: "TEST-" + id,
  address: "Fixture planning site " + id,
  status,
  type: "Synthetic application",
  subdivisionStatus: null,
  decision: null,
  accepted: "2026-12-27T00:00:00.000Z",
  informationMeeting: null,
  meeting: null,
  recommendation: null,
  edited: null,
  rings: [
    [
      [-80.387, 43.193],
      [-80.387, 43.195],
      [-80.385, 43.195],
      [-80.385, 43.193],
      [-80.387, 43.193],
    ],
  ],
});
const snapshot = (
  records: PlanningRecord[],
  checkedAt = new Date().toISOString(),
): PropertyReport => ({
  planning: { checkedAt, records },
  notices: [],
  noticeCoverage: "available",
});

test("browse, save, reopen, compare and clear a local report", async ({
  page,
}, testInfo) => {
  let body = snapshot([record(1), record(2)]);
  await page.route("**/api/property-intelligence", (route) =>
    route.fulfill({ json: body }),
  );
  let addressRequests = 0;
  await page.route("**/api/address?*", (route) => {
    addressRequests++;
    return route.abort();
  });
  await page.goto("/services");
  await page.getByRole("link", { name: /neighbourhood intelligence/i }).click();
  const main = page.locator("main");
  await main
    .getByRole("button", { name: "Downtown Paris", exact: true })
    .click();
  await expect(
    main.getByRole("heading", { name: "Fixture planning site 1", exact: true }),
  ).toBeVisible();
  await expect(
    main.getByText("Dec 27, 2026", { exact: true }).first(),
  ).toBeVisible();
  await main.getByRole("button", { name: "Save report", exact: true }).click();
  await expect(
    main.getByText("Saved in this browser.", { exact: false }),
  ).toBeVisible();
  const baselineDate = body.planning!.checkedAt;
  body = snapshot(
    [record(2, "In Circulation"), record(3)],
    new Date(Date.parse(baselineDate) + 1000).toISOString(),
  );
  await page.reload();
  await main
    .getByRole("button", { name: /Downtown Paris.*Last reviewed/ })
    .click();
  await expect(
    main.getByRole("heading", { name: "Newly listed in this report (1)" }),
  ).toBeVisible();
  await expect(
    main.getByRole("heading", { name: "Record details changed (1)" }),
  ).toBeVisible();
  await expect(
    main.getByText("In Progress → In Circulation", { exact: false }),
  ).toBeVisible();
  await expect(
    main.getByRole("button", { name: "Downtown Paris", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    main.getByRole("button", { name: "2 km", exact: true }),
  ).toHaveCSS("background-color", "rgb(7, 84, 63)");
  await expect(
    main.getByRole("heading", {
      name: "No longer returned in this report (1)",
    }),
  ).toBeVisible();
  await expect(
    main.getByText("A missing record may reflect a map or coverage change", {
      exact: false,
    }),
  ).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.screenshot({
    path: testInfo.outputPath("neighbourhood-property-report.png"),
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
  await main.getByRole("button", { name: "Mark planning reviewed" }).click();
  await expect(
    main.getByText("No changes found in the mapped records."),
  ).toBeVisible();
  await main.getByRole("button", { name: "Clear all saved reports" }).click();
  await expect(
    main.getByText("No saved reports yet.", { exact: false }),
  ).toBeVisible();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("paris-pulse-property-watch-v1"),
    ),
  ).toBeNull();
  expect(addressRequests).toBe(0);
});

test("address selection and source failures remain explicit", async ({
  page,
}) => {
  let body: PropertyReport = snapshot([record(1)]);
  await page.route("**/api/property-intelligence", (route) =>
    route.fulfill({ json: body }),
  );
  await page.route("**/api/address?*", (route) =>
    route.fulfill({
      json: {
        suggestions: [
          {
            id: "local",
            label: "Synthetic local address",
            address: "12 Fixture Street, Paris, ON",
            postalCode: "",
            latitude: 43.194,
            longitude: -80.386,
          },
          {
            id: "foreign",
            label: "Outside coverage",
            address: "Outside coverage",
            postalCode: "",
            latitude: 43.9,
            longitude: -79,
          },
        ],
      },
    }),
  );
  await page.goto("/services/property");
  const main = page.locator("main");
  const input = main.getByRole("textbox", {
    name: "Search address, street or landmark",
  });
  await input.fill("Fixture Street");
  await main.getByRole("option", { name: "Outside coverage" }).click();
  await expect(
    main.getByText("Choose a result within 5 km", { exact: false }),
  ).toBeVisible();
  await input.fill("Fixture Street");
  await main.getByRole("option", { name: "Synthetic local address" }).click();
  await expect(
    main.getByRole("heading", {
      name: "12 Fixture Street, Paris, ON",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    main.getByRole("heading", { name: "Fixture planning site 1" }),
  ).toBeVisible();
  await main.getByRole("button", { name: "Save report", exact: true }).click();
  body = { planning: null, notices: [], noticeCoverage: "unavailable" };
  await main.getByRole("button", { name: "Refresh sources" }).click();
  await expect(
    main.getByText("The County planning layer is unavailable.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    main.getByRole("button", { name: "Mark planning reviewed" }),
  ).toBeDisabled();
  await expect(
    main.getByText("Notice coverage is unavailable.", { exact: false }),
  ).toBeVisible();
  await expect(
    main.getByRole("link", { name: "Find public school" }),
  ).toBeVisible();
  body = snapshot([record(1)], new Date(Date.now() - 7200000).toISOString());
  await main.getByRole("button", { name: "Refresh sources" }).click();
  await expect(
    main.getByText("This snapshot is stale.", { exact: false }),
  ).toBeVisible();
  await expect(
    main.getByRole("button", { name: "Mark planning reviewed" }),
  ).toBeDisabled();
  await expectNoHorizontalOverflow(page);
});
