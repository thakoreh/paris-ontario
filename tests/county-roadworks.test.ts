import { describe, expect, it } from "vitest";
import {
  parseRoadProjects,
  parseCountyRoadImpact,
  projectEndDay,
  splitRoadProjects,
  resolveRoadReport,
} from "@/lib/county-roadworks";
import { impactDates, roadImpactSources } from "@/lib/road-impact";

const head =
  "<tr><th>Project Name</th><th>Expected Start Date</th><th>Expected End Date</th></tr>";
const paris =
  "<tr><td>Paris&nbsp;– <b>River Road</b></td><td>Fall 2026</td><td>2028</td></tr>";
const elsewhere =
  "<tr><td>Oakland - Paris Road</td><td>March 2</td><td>March 7</td></tr>";
describe("County roadwork schedule", () => {
  it("keeps explicit Paris projects and the dates as the County wrote them", () => {
    expect(
      parseRoadProjects(
        "<table>" + head + elsewhere + paris + paris + "</table>",
      ),
    ).toEqual([{ name: "River Road", start: "Fall 2026", end: "2028" }]);
  });
  it("distinguishes an empty local list from a changed source layout", () => {
    expect(
      parseRoadProjects("<table>" + head + elsewhere + "</table>"),
    ).toEqual([]);
    expect(() =>
      parseRoadProjects("<main>Service unavailable</main>"),
    ).toThrow();
    expect(() =>
      parseRoadProjects(
        "<table>" + head + "<tr><td>Paris - Main</td></tr></table>",
      ),
    ).toThrow();
  });
});

describe("specific County road notices reconcile the more general schedule", () => {
  const check = "2026-12-14T19:00:00.000Z";
  const now = new Date(check);
  const recentlyChecked = "2026-12-14T18:55:00.000Z";
  const bethelTitle = "Road Closure Update - Bethel Road Closure Extension";
  const woodsleeTitle = "Road Closure Notice - Woodslee Avenue in Paris";
  const bethelText = "The Bethel Road closure, extending approximately 436 metres west from Folsetter Drive, will remain in effect until approximately <strong>Wednesday, December 23, 2026</strong>.";
  const woodsleeText = "Woodslee Avenue at Grand River Street North is scheduled for closure on Tuesday, December 15, 2026, and Wednesday, December 16, 2026 (dates tentative) to allow for the replacement of watermain at the intersection.";
  const source = (title: string, date: string, ...text: string[]) =>
    `<main id="site-content"><h1>${title}</h1><span class="gs-news-details-date">${date}</span><div class="text base-text">${text.map(x=>`<p>${x}</p>`).join("")}</div></main>`;
  const bethel = (checkedAt = recentlyChecked, text = bethelText) =>
    parseCountyRoadImpact("bethel-folsetter", source(bethelTitle, "Dec 09, 2026", text), checkedAt);
  const woodslee = (checkedAt = recentlyChecked, text = woodsleeText) =>
    parseCountyRoadImpact("woodslee-grand-river-north", source(woodsleeTitle, "Dec 11, 2026", text), checkedAt);
  const table = {
    checkedAt: recentlyChecked,
    projects: [
      { name: "Bethel Road", start: "Monday, November 2", end: "Monday, December 14" },
      { name: "Watts Pond Road", start: "Monday, November 23", end: "Friday, December 11" },
      { name: "Grand River Street North Upgrades", start: "Fall 2026", end: "Late 2028" },
    ],
  };

  it("keeps one Bethel record with the later estimate, separate from an upcoming tentative closure", () => {
    const report = resolveRoadReport(table, [bethel(), woodslee()], now);
    expect(report.scheduleStale).toBe(false);
    expect(report.projects.map((p) => p.name)).toEqual(["Watts Pond Road", "Grand River Street North Upgrades"]);
    expect(report.impacts.map((r) => [r.id, r.endOn, r.dateConfidence, r.status])).toEqual([
      ["bethel-folsetter", "2026-12-23", "approximate", "active"],
      ["woodslee-grand-river-north", "2026-12-16", "tentative", "upcoming"],
    ]);
    expect(report.impacts[0]).toMatchObject({
      sourcePublishedOn: "2026-12-09", sourceCheckedAt: recentlyChecked,
      affectedSegment: "About 436 metres of Bethel Road west of Folsetter Drive",
      sourceUrl: roadImpactSources["bethel-folsetter"],
    });
    expect(impactDates(report.impacts[1])).toContain("(tentative)");
  });

  it("takes an extension's new date rather than hard-coding the first amendment", () => {
    const amended = bethel(recentlyChecked, bethelText.replace("Wednesday, December 23", "Thursday, December 24"));
    expect(amended.endOn).toBe("2026-12-24");
  });

  it("won't treat a conflicting, changed or withdrawn article as confirmation", () => {
    expect(() => parseCountyRoadImpact("bethel-folsetter",
      source(bethelTitle, "Dec 09, 2026", bethelText, bethelText.replace("December 23", "December 24")),
      recentlyChecked)).toThrow(/window/);
    expect(() => parseCountyRoadImpact("bethel-folsetter",
      source(bethelTitle, "Dec 09, 2026", bethelText, "Bethel Road reopened."),
      recentlyChecked)).toThrow(/status/);
    expect(() => woodslee(recentlyChecked, "A project blurb without scheduled dates.")).toThrow(/window/);
    expect(() => bethel(recentlyChecked, bethelText.replace("December 23", "February 31"))).toThrow(/window/);
  });

  it("does not fall back to the conflicting table or declare a stale road open", () => {
    const old = "2026-12-14T18:15:00.000Z";
    const report = resolveRoadReport({ ...table, checkedAt: old }, [woodslee(old)], now);
    expect(report.scheduleStale).toBe(true);
    expect(report.unverifiedSources.map((s) => s.id)).toEqual(["bethel-folsetter"]);
    expect(report.projects.some((p) => p.name === "Bethel Road")).toBe(false);
    expect(report.impacts[0].status).toBe("unconfirmed");
    expect(resolveRoadReport(null, [], now).unverifiedSources).toHaveLength(2);
  });

  it("uses Toronto days for tentative windows and does not infer reopening when the window passes", () => {
    const utcBeforeTorontoMidnight = "2026-12-15T04:30:00Z";
    expect(resolveRoadReport(table, [woodslee(utcBeforeTorontoMidnight)], new Date(utcBeforeTorontoMidnight))
      .impacts[0].status).toBe("upcoming");
    const during = "2026-12-16T23:30:00Z";
    expect(resolveRoadReport(table, [woodslee(during)], new Date(during)).impacts[0].status).toBe("tentative");
    const after = "2026-12-17T06:00:00Z";
    expect(resolveRoadReport(table, [woodslee(after)], new Date(after)).impacts[0].status).toBe("past");
  });

  it("separates passed exact project dates without inventing an end day for longer projects", () => {
    const groups = splitRoadProjects(table.projects, table.checkedAt, now);
    expect(groups.earlier.map((p) => p.name)).toEqual(["Watts Pond Road"]);
    expect(groups.listed.map((p) => p.name)).toEqual(["Bethel Road", "Grand River Street North Upgrades"]);
    expect(projectEndDay("Fall 2026", check)).toBe("");
    expect(projectEndDay("Thursday, December 11", check)).toBe("");
    expect(projectEndDay("Friday, January 1", "2026-12-27T19:00:00Z")).toBe("2027-01-01");
  });
});
