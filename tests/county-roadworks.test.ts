import { describe, expect, it } from "vitest";
import { parseRoadProjects } from "@/lib/county-roadworks";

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
