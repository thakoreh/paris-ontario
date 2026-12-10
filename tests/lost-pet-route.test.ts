import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "..");
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf8");

// A public page on this site has to be named in three separate
// allowlists before it can serve and be indexed: the middleware static
// routes, the catch-all page's known content routes, and the sitemap.
// The lost-pet guide shipped in PR #24 with only its render branch, so
// it 404'd in production twice over. These assertions keep all three
// lists carrying the route.
describe("lost pet guide route", () => {
  it("is named in the middleware, the known content routes, and the sitemap", () => {
    expect(read("src/middleware.ts")).toContain('"/lost-pet"');

    const page = read("src/app/[...path]/page.tsx");
    expect(page).toContain('route === "lost-pet"');
    const knownRoutes = page.slice(
      page.indexOf("function isKnownContentRoute"),
      page.indexOf("function isKnownContentRoute") + 1200,
    );
    expect(knownRoutes).toContain('"lost-pet"');

    expect(read("src/app/sitemap.ts")).toContain('"/lost-pet"');
  });
});
