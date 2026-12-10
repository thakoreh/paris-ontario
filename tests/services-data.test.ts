import { describe, expect, it } from "vitest";
import { residentServices } from "@/data/resident-services";

describe("resident services standing cards", () => {
  it("every card is complete and points at an official page", () => {
    const ids = new Set<string>();
    for (const service of residentServices) {
      expect(ids.has(service.id)).toBe(false);
      ids.add(service.id);
      expect(service.url).toMatch(/^https:\/\//);
      expect(service.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(service.description.length).toBeGreaterThan(60);
      expect(service.action.length).toBeGreaterThan(3);
      expect(service.organization.length).toBeGreaterThan(3);
    }
  });

  it("carries the gap-fill standing cards", () => {
    const byId = new Map(residentServices.map((s) => [s.id, s]));
    expect(byId.get("willett")?.description).toContain("238 Grand River Street North");
    expect(byId.get("willett")?.description).toContain("9:00 am to 9:00 pm");
    expect(byId.get("waste-holidays")?.description).toContain("Christmas Day");
    expect(byId.get("rebates")?.description).toContain("$5,000");
    expect(byId.get("dog-licence")?.description).toContain("March 31");
    expect(byId.get("well-water")?.description).toContain("66 Grand River Street North");
  });
});
