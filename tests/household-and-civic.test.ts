import { describe, expect, it } from "vitest";
import { householdActions, householdLinks } from "@/data/household-actions";
import { residentDeadlineAction } from "@/data/civic-actions";

const ids = (now: string) => householdActions(new Date(now)).map((item) => item.id);
const christmas = "collection-christmas-2026";
const holidayRide = "transit-christmas-2026";
const newYear = "collection-new-year-2027";

describe("household actions", () => {
  it("always includes official check links without inferring a collection route", () => {
    const actions = householdActions(new Date("2026-12-14T17:00:00Z"));
    expect(actions.map((item) => item.id)).toEqual(["collection", "transit-notices", "food-support"]);
    expect(actions[0].href).toBe(householdLinks.wasteApps);
    expect(actions[0].description).toContain("doesn’t send your saved place");
    expect(actions.every((item) => item.href.startsWith("https://"))).toBe(true);
  });

  it("uses the next seven Paris calendar days, not the UTC date", () => {
    expect(ids("2026-12-19T04:59:59Z")).not.toContain(christmas);
    expect(ids("2026-12-19T05:00:00Z").slice(0, 2)).toEqual([christmas, holidayRide]);
    expect(ids("2026-12-27T04:59:59Z")).toContain(christmas);
    expect(ids("2026-12-27T05:00:00Z")).not.toContain(christmas);
    expect(ids("2026-12-27T05:00:00Z")).toContain(newYear);
  });

  it("does not recycle old holiday notes or claim unverified New Year transit hours", () => {
    expect(ids("2027-12-20T17:00:00Z")).toEqual(["collection", "transit-notices", "food-support"]);
    expect(ids("2027-01-01T22:00:00Z")).not.toContain(holidayRide);
    expect(ids("2027-01-16T05:00:00Z")).not.toContain("trees-2027-01-11");
  });
});

describe("official deadline actions", () => {
  it("opens the specific Woodslee survey, even when older rows have the portal URL", () => {
    const action = residentDeadlineAction({
      id: "6ff4c7ac-8d0a-53b3-acd6-d6ba998e6a82",
      official_url: "https://engagebrant.ca/",
    });
    expect(action?.href).toBe("https://engagebrant.ca/woodsleepark/surveys/park-expansion-survey");
    expect(action?.dateOnly).toBe(true);
  });

  it("separates the release date from confirmed registration times and actions", () => {
    expect(residentDeadlineAction({
      id: "05f29dbc-533d-5bce-972a-cc62e780d5fe", official_url: "https://www.brant.ca/guide",
    })?.dateOnly).toBe(true);
    const registration = residentDeadlineAction({
      id: "7a8691b9-b84b-517b-a1a8-ddce01c19f84", official_url: "https://www.brant.ca/guide",
    });
    expect(registration?.href).toBe("https://www.brant.ca/COBConnect");
    expect(registration?.dateOnly).toBeUndefined();
  });
});
