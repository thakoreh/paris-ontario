import { describe, expect, it } from "vitest";
import { community, defaultPreferences } from "@/config/community";
import { verifiedPreview } from "@/data/verified-preview";
import { neighbourhoodLocation, parisNeighbourhoods } from "@/data/paris-neighbourhoods";
import { isPublicNotice, isArchivedNotice } from "@/lib/public-content";
import { scoreNotice } from "@/lib/relevance";
import { civicThisWeek, nearbyTown, splitParisMatches, withinResidentWeek } from "@/lib/resident-week";
import { contentFreshness } from "@/lib/site";
import type { Deadline, Notice } from "@/types";

const now = new Date("2026-12-14T19:00:00Z");
function makeNotice(patch: Partial<Notice> = {}): Notice {
  return { ...verifiedPreview.notices[0], id: "resident-week",
    published_at: "2026-12-10T15:00:00Z", expires_at: null,
    start_at: null, end_at: null,
    ...patch,
  };
}

describe("My Paris this week", () => {
  it("separates an explicitly named nearby town from Paris while retaining mixed impacts", () => {
    const burford = makeNotice({ title: "Road Closure Notice - Burford Santa Claus Parade",
      address_text: null, affected_area_text: "Paris, Ontario" });
    expect(nearbyTown(burford)).toBe("Burford");
    expect(nearbyTown({ ...burford, title: "Changes for Paris and Burford" })).toBeNull();
    expect(nearbyTown({ ...burford, title: "St. George: work on Paris Road" })).toBe("St. George");
    expect(nearbyTown({ ...burford, title: "Paris Road lane closure" })).toBeNull();
    const match = scoreNotice(burford, [], defaultPreferences, now)!;
    expect(splitParisMatches([match]).paris).toHaveLength(0);
    expect(splitParisMatches([{ ...match, location_id: "should-not-be-nearby" }]).nearbyPlaces).toHaveLength(0);
  });

  it("matches a north neighbourhood but not downtown for the same radius and keeps county-wide apart", () => {
    const north = neighbourhoodLocation(parisNeighbourhoods[1], { id: "north", userId: "guest", primary: true });
    const downtown = neighbourhoodLocation(parisNeighbourhoods[0], { id: "downtown", userId: "guest", primary: true });
    const event = makeNotice({ title: "Woodslee closure", latitude: north.latitude,
      longitude: north.longitude, address_text: "Woodslee Avenue, Paris" });
    const preferences = { ...defaultPreferences, radius_km: 0.5 };
    expect(scoreNotice(event, [downtown], preferences, now)).toBeNull();
    const near = scoreNotice(event, [north], preferences, now)!;
    const wide = scoreNotice(makeNotice({ title: "County notice", latitude: null, longitude: null,
      affected_area_text: "Town-wide", address_text: null }), [north], preferences, now)!;
    expect(splitParisMatches([wide, near]).nearbyPlaces).toEqual([near]);
    expect(north.address_line).toBe("North Paris");
    expect(north.postal_code).toBe("");
  });

  it("ages out the exact verified parade notices on the Toronto date but keeps archive URLs", () => {
    const official = makeNotice({
      official_url: "https://www.brant.ca/news-and-notices/posts/road-closure-notice-burford-santa-claus-parade/",
    });
    expect(isPublicNotice(official, new Date("2026-12-13T04:59:00Z"))).toBe(true);
    expect(isPublicNotice(official, new Date("2026-12-13T05:00:00Z"))).toBe(false);
    expect(isArchivedNotice(official, now)).toBe(true);
    expect(isPublicNotice({ ...official, published_at: "2027-12-10T15:00:00Z" },
      new Date("2027-12-14T19:00:00Z"))).toBe(true);
  });

  it("uses seven Toronto calendar days and only promotes an open civic deadline", () => {
    const edge = new Date("2026-12-13T23:50:00-05:00");
    expect(withinResidentWeek("2026-12-13", edge)).toBe(true);
    expect(withinResidentWeek("2026-12-19", edge)).toBe(true);
    expect(withinResidentWeek("2026-12-20", edge)).toBe(false);
    const civic = { ...verifiedPreview.deadlines[0], category: "planning",
      deadline_at: "2026-12-18T23:30:00-05:00", starts_at: null } satisfies Deadline;
    expect(civicThisWeek([civic], now)).toEqual(civic);
    expect(civicThisWeek([{ ...civic, starts_at: "2026-12-16T15:00:00-05:00" }], now)).toBeNull();
    expect(civicThisWeek([{ ...civic, verified_at: null }], now)).toBeNull();
  });

  it("does not mistake a recent failed automatic check for a fresh source", () => {
    const recent = new Date(+now - 60_000).toISOString();
    const source = { ...verifiedPreview.sources[0], community_id: community.id,
      ingestion_enabled: true, last_checked_at: recent,
      last_success_at: "2026-12-09T15:00:00Z" };
    expect(contentFreshness([source], now)).toMatchObject({
      state: "attention", checkedSources: 1, failedSources: 1, staleSources: 1,
    });
    expect(contentFreshness([{ ...source, ingestion_enabled: false }], now).failedSources).toBe(1);
    expect(contentFreshness([{ ...source, last_success_at: recent }], now))
      .toMatchObject({ state: "current", failedSources: 0 });
  });
});
