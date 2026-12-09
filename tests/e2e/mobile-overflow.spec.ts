import { expect, test } from "@playwright/test";

const routes = ["/", "/today", "/roads", "/events", "/explore"];
const widths = [360, 390];

test.describe("mobile horizontal overflow", () => {
  for (const width of widths) {
    for (const route of routes) {
      test(`${route} has no horizontal scroll at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(route);
        await page.waitForLoadState("domcontentloaded");
        await page.waitForTimeout(500);

        const metrics = await page.evaluate(() => {
          const doc = document.documentElement;
          const offenders: string[] = [];
          for (const el of Array.from(document.querySelectorAll("*"))) {
            const rect = el.getBoundingClientRect();
            if (rect.width > 0 && rect.right > window.innerWidth + 1) {
              const cls = typeof el.className === "string" ? el.className.split(" ")[0] : "";
              offenders.push(`${el.tagName.toLowerCase()}${cls ? "." + cls : ""} right=${Math.round(rect.right)}`);
              if (offenders.length >= 5) break;
            }
          }
          return {
            innerWidth: window.innerWidth,
            docScrollWidth: doc.scrollWidth,
            bodyScrollWidth: document.body?.scrollWidth ?? 0,
            offenders,
          };
        });

        expect(metrics.docScrollWidth, `offenders: ${metrics.offenders.join("; ")}`).toBeLessThanOrEqual(
          metrics.innerWidth,
        );
        expect(metrics.bodyScrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
      });
    }
  }
});
