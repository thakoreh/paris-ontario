import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import RoadsPage from "@/app/roads/page";
import { RoadSchedule } from "@/components/road-report";
import type { RoadReport } from "@/lib/county-roadworks";
import { roadImpactSources } from "@/lib/road-impact";

const state = vi.hoisted(() => {
  const report = { current: null as RoadReport | null };
  return {
    report,
    loadRoadworks: vi.fn(async () => report.current),
  };
});
vi.mock("@/lib/load-roadworks", () => ({ loadRoadworks: state.loadRoadworks }));
vi.mock("@/components/provider", () => ({
  usePersonal: () => ({ areaScope: "nearby", locations: [{ address_line: "Folsetter Drive, Paris, Ontario" }] }),
}));

const now = new Date("2026-12-14T19:00:00Z");
function report(): RoadReport {
  const checkedAt = now.toISOString();
  return {
    checkedAt,
    scheduleStale: false,
    projects: [
      { name: "Watts Pond Road", start: "Monday, November 23", end: "Friday, December 11" },
      { name: "Grand River Street North Upgrades", start: "Fall 2026", end: "Late 2028" },
    ],
    unverifiedSources: [],
    impacts: [
      {
        id: "bethel-folsetter", name: "Bethel Road", affectedSegment: "About 436 metres west of Folsetter Drive",
        summary: "Follow posted detours.", startOn: "2026-12-09", endOn: "2026-12-23",
        sourceUrl: roadImpactSources["bethel-folsetter"], sourcePublishedOn: "2026-12-09",
        sourceCheckedAt: checkedAt, status: "active", dateConfidence: "approximate",
      },
      {
        id: "woodslee-grand-river-north", name: "Woodslee Avenue", affectedSegment: "Woodslee Avenue at Grand River Street North",
        summary: "Watermain work.", startOn: "2026-12-15", endOn: "2026-12-16",
        sourceUrl: roadImpactSources["woodslee-grand-river-north"], sourcePublishedOn: "2026-12-11",
        sourceCheckedAt: checkedAt, status: "upcoming", dateConfidence: "tentative",
      },
    ],
  };
}
afterEach(() => {
  vi.useRealTimers();
  state.report.current = null;
});

describe("resident roadwork screens", () => {
  it("renders the amended and tentative dates on Roads without claiming anything reopened", async () => {
    vi.setSystemTime(now);
    state.report.current = report();
    const html = renderToStaticMarkup(await RoadsPage());
    expect(state.loadRoadworks).toHaveBeenCalledWith(now);
    expect(html).toContain('id="closure-bethel-folsetter"');
    expect(html).toContain("Expected end: about Dec 23");
    expect(html).toContain("Dec 15–Dec 16 (tentative)");
    expect(html).toContain("Mentions your saved street");
    expect(html).toContain("Earlier dates, reopening not confirmed");
    expect(html).toContain(roadImpactSources["bethel-folsetter"]);
  });

  it("shows the same closure in the compact Today view without old project dates", () => {
    const html = renderToStaticMarkup(<RoadSchedule now={now} report={report()} compact />);
    expect(html).toContain("Expected end: about Dec 23");
    expect(html).toContain("Dec 15–Dec 16 (tentative)");
    expect(html).not.toContain("Watts Pond Road");
    expect(html).toContain('href="/roads"');
  });

  it("keeps a source link and avoids suggesting a road is clear when reads fail", async () => {
    vi.setSystemTime(now);
    state.report.current = {
      ...report(), checkedAt: null, scheduleStale: true, projects: [], impacts: [],
      unverifiedSources: [{ id: "bethel-folsetter", name: "Bethel Road", sourceUrl: roadImpactSources["bethel-folsetter"] }],
    };
    const html = renderToStaticMarkup(await RoadsPage());
    expect(html).toContain("The latest timing could not be verified");
    expect(html).toContain("Unlisted roads are not necessarily clear");
    expect(html).not.toContain("Expected end");
    expect(html).toContain(roadImpactSources["bethel-folsetter"]);
  });
});
