import { describe, expect, it, vi } from "vitest";
import {
  baselineFor,
  comparePlanning,
  distanceToFootprint,
  matchingPropertyNotices,
  nearbyPlanning,
  planningFreshness,
  propertyLocationSchema,
  propertyReportSchema,
  savedPropertiesSchema,
  PLANNING_FIELDS,
  type PropertyLocation,
  type PlanningRecord,
  type PropertyNotice,
} from "@/lib/property-intelligence";
import {
  countyPlanningUrl,
  fetchCountyPlanning,
  parseCountyPlanning,
} from "@/lib/load-property-planning";

const point: PropertyLocation = {
  label: "Downtown Paris",
  kind: "area",
  latitude: 43.194,
  longitude: -80.386,
};
const stamp = "2026-12-28T18:00:00.000Z";
const box = (
  lon: number,
  lat: number,
  size = 0.0004,
): PlanningRecord["rings"][number] => [
  [lon - size, lat - size],
  [lon - size, lat + size],
  [lon + size, lat + size],
  [lon + size, lat - size],
  [lon - size, lat - size],
];
const record = (id: number, lon = -80.386): PlanningRecord => ({
  id,
  file: "TEST-" + id,
  address: "Synthetic site",
  status: "In Progress",
  type: "Test application",
  subdivisionStatus: null,
  decision: null,
  accepted: null,
  informationMeeting: null,
  meeting: null,
  recommendation: null,
  edited: stamp,
  rings: [box(lon, 43.194)],
});
const fixture = () => ({
  geometryType: "esriGeometryPolygon",
  spatialReference: { wkid: 4326 },
  fields: PLANNING_FIELDS.map((name) => ({ name })),
  features: [
    {
      attributes: {
        OBJECTID: 1,
        APP_NUM: "TEST-1",
        FULL_ADDRESS: "Synthetic site",
        APP_STATUS: " In Progress ",
        DETAIL_TYPE: "Test application",
        SUBDIV_STATUS: null,
        ApplicationDecision: null,
        APP_ACCEPTED_DATE: Date.parse("2026-12-27T00:00:00Z"),
        InfoMeetingDate: null,
        MEETING_DATE: null,
        RECOMMEND_DATE: null,
        LAST_EDITED_DATE: Date.parse(stamp),
        APPLICANT_NAME: "Must not forward",
        ROLLNUMER: "Private",
      },
      geometry: { rings: [box(-80.386, 43.194)] },
    },
  ],
});
const notice = (overrides: Partial<PropertyNotice> = {}): PropertyNotice => ({
  id: "test",
  title: "Fixture notice",
  summary: "William Street works",
  slug: "fixture-notice",
  category: "roads",
  address: "William Street",
  area: null,
  latitude: null,
  longitude: null,
  radius: null,
  verified: stamp,
  end: null,
  sourceName: "County",
  sourceChecked: stamp,
  sourceState: "current",
  ...overrides,
});

describe("Property intelligence", () => {
  it("queries only a fixed public coverage envelope and an allowlist of fields", () => {
    const u = countyPlanningUrl();
    expect(u.hostname).toBe("maps.brant.ca");
    expect(u.searchParams.get("geometry")).toBe("-80.5,43.10,-80.27,43.29");
    expect(u.searchParams.get("outFields")?.split(",")).toEqual([
      ...PLANNING_FIELDS,
    ]);
    expect(u.href).not.toMatch(/APPLICANT|ROLLNUMER|owner|address=/i);
  });
  it("normalizes real provider shape and drops all non-allowlisted attributes", () => {
    const parsed = parseCountyPlanning(fixture(), stamp);
    expect(parsed.records[0]).toMatchObject({
      id: 1,
      status: "In Progress",
      accepted: "2026-12-27T00:00:00.000Z",
    });
    expect(JSON.stringify(parsed)).not.toMatch(
      /Must not forward|ROLLNUMER|APPLICANT_NAME/,
    );
    expect(
      propertyReportSchema.safeParse({
        planning: parsed,
        notices: [],
        noticeCoverage: "unavailable",
      }).success,
    ).toBe(true);
  });
  it("allows a valid empty snapshot, but rejects transfer limits, errors, wrong CRS, malformed rings and missing fields", () => {
    const f = fixture();
    expect(parseCountyPlanning({ ...f, features: [] }, stamp).records).toEqual(
      [],
    );
    for (const invalid of [
      { ...f, exceededTransferLimit: true },
      { ...f, error: { code: 400 } },
      { ...f, spatialReference: { wkid: 3857 } },
      { ...f, fields: [] },
      {
        ...f,
        features: [
          {
            ...f.features[0],
            geometry: {
              rings: [
                [
                  [0, 0],
                  [0, 1],
                  [1, 1],
                  [1, 0],
                ],
              ],
            },
          },
        ],
      },
      { ...f, features: [f.features[0], f.features[0]] },
    ]) {
      expect(() => parseCountyPlanning(invalid, stamp)).toThrow();
    }
  });
  it("fails closed on non-JSON or failed upstream and rejects malformed JSON", async () => {
    for (const response of [
      new Response("down", { status: 502 }),
      new Response("<html>", { headers: { "content-type": "text/html" } }),
      new Response("bad", { headers: { "content-type": "application/json" } }),
    ]) {
      await expect(
        fetchCountyPlanning(vi.fn().mockResolvedValue(response)),
      ).rejects.toThrow();
    }
    const fetcher = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify(fixture()), {
          headers: { "content-type": "application/json" },
        }),
      );
    expect((await fetchCountyPlanning(fetcher)).records).toHaveLength(1);
    expect(fetcher.mock.calls[0][1]).toMatchObject({
      method: "GET",
      redirect: "error",
      cache: "no-store",
    });
  });
  it("matches nearest polygon edge, including holes and multipart shapes", () => {
    expect(distanceToFootprint(point, record(1).rings)).toBe(0);
    expect(
      distanceToFootprint(point, [
        box(point.longitude, point.latitude, 0.003),
        box(point.longitude, point.latitude, 0.001),
      ]),
    ).toBeGreaterThan(0.07);
    expect(
      distanceToFootprint(point, [
        box(-80.44, 43.2),
        box(point.longitude, point.latitude),
      ]),
    ).toBe(0);
    expect(
      nearbyPlanning(
        [record(1, -80.42), record(2, -80.4), record(3)],
        point,
        2,
      ).map((x) => x.record.id),
    ).toEqual([3, 2]);
    expect(
      nearbyPlanning(
        [record(1, -80.42), record(2, -80.4), record(3)],
        point,
        1,
      ).map((x) => x.record.id),
    ).toEqual([3]);
  });
  it("rejects an address outside coverage and invalid numbers; expires snapshots after one hour", () => {
    expect(propertyLocationSchema.safeParse(point).success).toBe(true);
    expect(
      propertyLocationSchema.safeParse({ ...point, longitude: -79 }).success,
    ).toBe(false);
    expect(
      propertyLocationSchema.safeParse({ ...point, latitude: NaN }).success,
    ).toBe(false);
    expect(planningFreshness(stamp, Date.parse(stamp) + 59 * 60000)).toBe(true);
    expect(planningFreshness(stamp, Date.parse(stamp) + 61 * 60000)).toBe(
      false,
    );
    expect(planningFreshness(stamp, Date.parse(stamp) - 61 * 1000)).toBe(false);
  });
  it("does not treat an unlocated unrelated or ended notice as nearby", () => {
    const loc = {
      ...point,
      kind: "address" as const,
      label: "12 William Street, Paris",
    };
    const matches = matchingPropertyNotices(
      [
        notice(),
        notice({ id: "far", latitude: 43.3, longitude: -80.4 }),
        notice({ id: "near", latitude: 43.195, longitude: -80.385 }),
        notice({ id: "expired", end: "2026-12-27T00:00:00Z" }),
        notice({
          id: "elsewhere",
          address: "Main Street",
          summary: "Main Street works",
        }),
        notice({ id: "town", area: "Throughout Paris" }),
      ],
      loc,
      2,
      Date.parse(stamp),
    );
    expect(matches.map((m) => m.notice.id)).toEqual(["test", "near", "town"]);
    expect(matchingPropertyNotices([notice()], point, 2)).toEqual([]);
  });
  it("compares saved planning baselines (new, changed, absent) without changing missing dispositions", () => {
    const before = baselineFor(
      nearbyPlanning([record(1), record(2)], point, 2),
    );
    const after = baselineFor(
      nearbyPlanning(
        [{ ...record(2), status: "In Circulation" }, record(3)],
        point,
        2,
      ),
    );
    expect(comparePlanning(before, after)).toMatchObject({
      added: [{ id: 3 }],
      changed: [{ id: 2 }],
      missing: [{ id: 1, status: "In Progress" }],
    });
    expect(comparePlanning(before, before)).toEqual({
      added: [],
      changed: [],
      missing: [],
    });
    const saved = {
      id: "4324cd7a-8993-4dbc-8eba-9d6c3d689979",
      location: point,
      radius: 2,
      reviewedAt: stamp,
      baseline: before,
    };
    expect(savedPropertiesSchema.safeParse([saved]).success).toBe(true);
    expect(savedPropertiesSchema.safeParse([saved, saved]).success).toBe(false);
    expect(
      savedPropertiesSchema.safeParse([{ ...saved, reviewedAt: null }]).success,
    ).toBe(false);
  });
});
