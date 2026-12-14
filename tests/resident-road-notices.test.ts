import { describe, expect, it } from "vitest";
import { verifiedPreview } from "@/data/verified-preview";
import type { Notice } from "@/types";
import type { RoadReport } from "@/lib/county-roadworks";
import { roadImpactSources, type RoadImpact } from "@/lib/road-impact";
import { liveRoadNoticeDisplays, roadNoticeDisplay } from "@/lib/resident-road-notices";

const old: Notice = {
  ...verifiedPreview.notices[0], id: "old", slug: "old-bethel",
  title: "Original closure", summary: "Original ends Dec 14.", body: "Old plan.",
  official_url: "https://www.brant.ca/news-and-notices/posts/temporary-road-closure-notice-bethel-road/",
};
const next: Notice = { ...old, id: "latest", slug: "latest-bethel",
  official_url: roadImpactSources["bethel-folsetter"] };
const impact: RoadImpact = {
  id: "bethel-folsetter", name: "Bethel Road", summary: "Follow the posted detour.",
  affectedSegment: "436 metres west of Folsetter Drive",
  startOn: "2026-12-09", endOn: "2026-12-23", sourceUrl: next.official_url,
  sourcePublishedOn: "2026-12-09", sourceCheckedAt: "2026-12-14T19:00:00Z",
  status: "active", dateConfidence: "approximate",
};
const report: RoadReport = {
  checkedAt: impact.sourceCheckedAt, projects: [], impacts: [impact],
  scheduleStale: false, unverifiedSources: [],
};

describe("Resolved road notices for residents", () => {
  it("uses the latest official closure everywhere without changing the saved notice id", () => {
    const rows = liveRoadNoticeDisplays([old, next], report);
    expect(rows.map(item => item.id)).toEqual(["latest"]);
    expect(rows[0]).toMatchObject({
      summary: "Expected end: about Dec 23. Follow the posted detour.",
      affected_area_text: impact.affectedSegment, body: null,
    });
    expect(roadNoticeDisplay(old, report)).toMatchObject({
      id: "old", official_url: next.official_url,
      summary: rows[0].summary,
    });
  });
  it("shows unconfirmed after an outage and no live listing after the reported dates", () => {
    const outage: RoadReport = { ...report, impacts: [], unverifiedSources: [
      { id: impact.id, name: impact.name, sourceUrl: impact.sourceUrl },
    ] };
    expect(roadNoticeDisplay(old, outage)).toMatchObject({ verified_at: null,
      official_url: impact.sourceUrl, summary: expect.stringContaining("unconfirmed") });
    expect(liveRoadNoticeDisplays([old], { ...report, impacts: [{ ...impact, status: "past" }] }))
      .toEqual([]);
    expect(roadNoticeDisplay(old, null)).toBe(old);
  });
});
