import { describe, expect, it, vi, afterEach } from "vitest";
import {
  supportResources,
  supportNeeds,
  supportHelpSources,
  SUPPORT_REVIEWED_ON,
} from "@/data/support-resources";
import {
  supportNavigatorEnabled,
  supportNavigatorVisible,
} from "@/lib/support-feature";
import {
  emptySupportFilters,
  filterSupportResources,
  phoneHref,
  PLAN_LIMIT,
  resolveSupportPlan,
  sourceReviewCurrent,
  toggleSupportPlan,
} from "@/lib/support-navigator";

afterEach(() => vi.unstubAllEnvs());
describe("Brant Support Navigator directory", () => {
  it("ships at least 50 distinct reviewed resources across every need, with actionable source links", () => {
    expect(supportResources.length).toBeGreaterThanOrEqual(50);
    expect(new Set(supportResources.map((r) => r.id)).size).toBe(
      supportResources.length,
    );
    for (const r of supportResources) {
      expect(r.id).toMatch(/^[a-z0-9-]+$/);
      expect(r.source.startsWith("https://")).toBe(true);
      expect(r.sourceName.length).toBeGreaterThan(5);
      expect(r.reviewedOn >= SUPPORT_REVIEWED_ON).toBe(true);
      expect(sourceReviewCurrent(r.reviewedOn, r.reviewedOn)).toBe(true);
      expect(
        r.title && r.provider && r.description && r.who && r.next,
      ).toBeTruthy();
      expect(r.access.length).toBeGreaterThan(0);
      expect(r.needs.length).toBeGreaterThan(0);
      if (r.access.includes("phone")) expect(r.phone).toBeTruthy();
      if (r.phone) expect(() => phoneHref(r.phone!)).not.toThrow();
      if (r.phoneExtension) expect(r.phoneExtension).toMatch(/^\d{1,6}$/);
    }
    for (const need of supportNeeds) {
      const results = filterSupportResources(
        { ...emptySupportFilters, need: need.id },
        supportResources,
      );
      expect(results.length).toBeGreaterThanOrEqual(4);
      expect(results.every((r) => r.needs.includes(need.id))).toBe(true);
      const priority = results.map((r) => Number(r.needs[0] === need.id));
      expect(priority).toEqual([...priority].sort((a, b) => b - a));
    }
    expect(supportHelpSources.referral).toBe("https://211ontario.ca/contact/");
  });
  it("supports private local search, category and phone/start-from-home filtering", () => {
    const filters = {
      ...emptySupportFilters,
      need: "food" as const,
      query: "SALVATION army",
    };
    const result = filterSupportResources(filters, supportResources);
    expect(result.map((r) => r.id)).toEqual(["paris-food-bank"]);
    expect(
      filterSupportResources(
        { ...filters, query: "unmatchable query xyz" },
        supportResources,
      ),
    ).toEqual([]);
    const phone = filterSupportResources(
      { ...emptySupportFilters, need: "housing", mode: "phone" },
      supportResources,
    );
    expect(phone.every((r) => r.phone && r.access.includes("phone"))).toBe(
      true,
    );
    const remote = filterSupportResources(
      { ...emptySupportFilters, need: "food", mode: "no-travel" },
      supportResources,
    );
    expect(remote.some((r) => r.id === "elm-pantry")).toBe(false);
    expect(remote.some((r) => r.id === "red-cross-meals")).toBe(true);
  });
  it("only accepts valid source-reviewed telephone numbers", () => {
    expect(phoneHref("211")).toBe("tel:211");
    expect(phoneHref("1-888-621-0034")).toBe("tel:+18886210034");
    expect(phoneHref("519-442-3432")).toBe("tel:+15194423432");
    expect(() => phoneHref("n/a")).toThrow();
  });
  it("marks source reviews overdue after 90 days and rejects future dates", () => {
    expect(sourceReviewCurrent("2026-12-28", "2026-12-28")).toBe(true);
    expect(sourceReviewCurrent("2026-12-28", "2027-03-28")).toBe(true);
    expect(sourceReviewCurrent("2026-12-28", "2027-03-29")).toBe(false);
    expect(sourceReviewCurrent("2027-01-01", "2026-12-28")).toBe(false);
    expect(sourceReviewCurrent("invalid", "2026-12-28")).toBe(false);
    expect(sourceReviewCurrent("2027-02-30", "2027-03-02")).toBe(false);
  });
  it("deduplicates the checklist, rejects unknown IDs and enforces the limit", () => {
    let ids: string[] = [];
    for (const r of supportResources)
      ids = toggleSupportPlan(ids, r.id, supportResources);
    expect(ids).toHaveLength(PLAN_LIMIT);
    const first = ids[0];
    ids = toggleSupportPlan(ids, first, supportResources);
    expect(ids).not.toContain(first);
    expect(toggleSupportPlan(ids, "not-a-resource", supportResources)).toEqual(
      ids,
    );
    expect(
      resolveSupportPlan([ids[0], ids[0], "unknown"], supportResources).map(
        (r) => r.id,
      ),
    ).toEqual([ids[0]]);
  });
  it("is explicitly off by default and preview is not production activation", () => {
    vi.stubEnv("SUPPORT_NAVIGATOR_ENABLED", "false");
    vi.stubEnv("PARIS_PULSE_TEST_MODE", "1");
    vi.stubEnv("NODE_ENV", "production");
    expect(supportNavigatorEnabled()).toBe(false);
    expect(supportNavigatorVisible()).toBe(false);
    vi.stubEnv("NODE_ENV", "development");
    expect(supportNavigatorVisible()).toBe(true);
    expect(supportNavigatorEnabled()).toBe(false);
    vi.stubEnv("SUPPORT_NAVIGATOR_ENABLED", "true");
    expect(supportNavigatorEnabled()).toBe(true);
  });
});
