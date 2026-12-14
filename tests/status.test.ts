import { describe, expect, it } from "vitest";
import { isStatusNotice, statusLanes } from "@/lib/status";
import type { Notice } from "@/types";
import { roadImpactSources, type RoadImpact } from "@/lib/road-impact";

function notice(partial: Partial<Notice>): Notice {
  return {
    id: partial.id ?? "n1",
    community_id: "c1",
    source_id: "s1",
    title: "Status",
    slug: "status-x",
    summary: "All clear.",
    category: "storm",
    severity: "info",
    official_url: "https://example.org/",
    published_at: "2026-12-09T12:00:00Z",
    retrieved_at: "2026-12-09T12:00:00Z",
    verified_at: "2026-12-09T12:00:00Z",
    expires_at: "2026-12-11T00:00:00Z",
    city: "Paris",
    tags_json: [],
    verification_status: "verified",
    confidence_score: 1,
    is_sample: false,
    ...partial,
  } as Notice;
}

describe("status lanes", () => {
  it("picks the newest notice per lane and keeps lane order", () => {
    const lanes = statusLanes([
      notice({ id: "old", tags_json: ["status-strip", "status:river"], summary: "Old.", retrieved_at: "2026-12-09T08:00:00Z" }),
      notice({ id: "new", tags_json: ["status-strip", "status:river"], summary: "New.", retrieved_at: "2026-12-09T12:00:00Z" }),
      notice({ id: "p", tags_json: ["status-strip", "status:power"], summary: "Power fine.", severity: "important" }),
      notice({ id: "plain", tags_json: [], summary: "Regular notice." }),
    ], new Date("2026-12-09T13:00:00Z"));
    expect(lanes.map((l) => l.key)).toEqual(["power", "river"]);
    expect(lanes[1].text).toBe("New.");
    expect(lanes[0].alert).toBe(true);
  });

  it("does not show an overdue or future status as current", () => {
    const stale = notice({ tags_json: ["status-strip", "status:power"], expires_at: null });
    const future = notice({ tags_json: ["status-strip", "status:weather"], retrieved_at: "2026-12-11T03:00:00Z" });
    expect(statusLanes([stale, future], new Date("2026-12-11T01:00:00Z"))).toEqual([]);
  });

  it("does not infer drinking water status from a road closure notice", () => {
    const checkedAt = "2026-12-14T19:00:00Z";
    const water = notice({
      tags_json: ["status-strip", "status:water"],
      summary: "Woodslee Avenue closed. No boil-water advisory in effect.",
      official_url: roadImpactSources["woodslee-grand-river-north"],
      retrieved_at: checkedAt,
      expires_at: "2026-12-15T19:00:00Z",
    });
    const woodslee: RoadImpact = {
      id: "woodslee-grand-river-north", name: "Woodslee Avenue",
      sourceUrl: water.official_url, summary: "", affectedSegment: "Woodslee Avenue at Grand River Street North",
      startOn: "2026-12-15", endOn: "2026-12-16", sourcePublishedOn: "2026-12-11",
      sourceCheckedAt: checkedAt, status: "upcoming", dateConfidence: "tentative",
    };
    const [lane] = statusLanes([water], new Date(checkedAt), [woodslee]);
    expect(lane.text).toContain("Dec 15–Dec 16 (tentative)");
    expect(lane.text).not.toMatch(/no boil-water|is closed/i);
    const [unverified] = statusLanes([water], new Date(checkedAt));
    expect(unverified.text).toContain("not established");
  });

  it("flags status notices so feeds can exclude them", () => {
    expect(isStatusNotice(notice({ tags_json: ["status-strip"] }))).toBe(true);
    expect(isStatusNotice(notice({ tags_json: [] }))).toBe(false);
  });
});
