import { z } from "zod";
import { community } from "@/config/community";
import { haversine, mentionsSavedStreet } from "@/lib/relevance";

export const PROPERTY_PATH = "/services/property";
export const PLANNING_SOURCE =
  "https://www.brant.ca/planning-and-development/active-applications/";
export const PLANNING_LAYER =
  "https://maps.brant.ca/arcgis/rest/services/CollectorData/PlanningURL_FS/FeatureServer/0/query";
export const PLANNING_FIELDS = [
  "OBJECTID",
  "APP_NUM",
  "FULL_ADDRESS",
  "APP_STATUS",
  "DETAIL_TYPE",
  "SUBDIV_STATUS",
  "ApplicationDecision",
  "MEETING_DATE",
  "InfoMeetingDate",
  "APP_ACCEPTED_DATE",
  "RECOMMEND_DATE",
  "LAST_EDITED_DATE",
] as const;
// Fixed, public query; all selected report centres within 5 km of Paris and
// their maximum 3 km radii are covered. No address or user coordinate goes to GIS.
export const PLANNING_ENVELOPE = "-80.5,43.10,-80.27,43.29";
export const PLANNING_FRESH_MS = 60 * 60 * 1000;
export { PROPERTY_STORAGE_KEY } from "./property-feature";
export const PROPERTY_LIMIT = 5;
export const radii = [1, 2, 3] as const;
export type PropertyRadius = (typeof radii)[number];
const radiusSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const coordinates = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});
export function withinParisReportArea(point: {
  latitude: number;
  longitude: number;
}) {
  return (
    Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude) &&
    haversine(community, point) <= 5
  );
}
export const propertyLocationSchema = coordinates
  .extend({
    label: z.string().trim().min(1).max(240),
    kind: z.enum(["address", "area"]),
  })
  .strict()
  .refine(withinParisReportArea);
export type PropertyLocation = z.infer<typeof propertyLocationSchema>;
const position = z.tuple([
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
]);
const ring = z
  .array(position)
  .min(4)
  .max(10000)
  .refine(
    (r) => r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1],
  );
const short = z.string().max(300).nullable();
const date = z.string().datetime().nullable();
export const planningRecordSchema = z
  .object({
    id: z.number().int().positive(),
    file: short,
    address: short,
    status: short,
    type: short,
    subdivisionStatus: short,
    decision: short,
    accepted: date,
    informationMeeting: date,
    meeting: date,
    recommendation: date,
    edited: date,
    rings: z.array(ring).min(1).max(100),
  })
  .strict();
export type PlanningRecord = z.infer<typeof planningRecordSchema>;
export const planningSnapshotSchema = z
  .object({
    checkedAt: z.string().datetime(),
    records: z.array(planningRecordSchema).max(2000),
  })
  .strict()
  .refine(
    ({ records }) =>
      new Set(records.map((r) => r.id)).size === records.length &&
      records.reduce(
        (sum, r) => sum + r.rings.reduce((n, ring) => n + ring.length, 0),
        0,
      ) <= 80000,
  );
export type PlanningSnapshot = z.infer<typeof planningSnapshotSchema>;

export function planningFreshness(checkedAt: string, now = Date.now()) {
  const elapsed = now - Date.parse(checkedAt);
  return (
    Number.isFinite(elapsed) &&
    elapsed >= -60_000 &&
    elapsed <= PLANNING_FRESH_MS
  );
}

export const propertyNoticeSchema = z
  .object({
    id: z.string().min(1).max(120),
    title: z.string().min(1).max(300),
    summary: z.string().max(4000),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    category: z.enum([
      "roads",
      "construction",
      "planning",
      "public_notice",
      "downtown",
      "transit",
    ]),
    address: z.string().max(1000).nullable(),
    area: z.string().max(1000).nullable(),
    latitude: z.number().min(-90).max(90).nullable(),
    longitude: z.number().min(-180).max(180).nullable(),
    radius: z.number().min(0).max(25).nullable(),
    verified: date,
    end: date,
    sourceName: z.string().max(200),
    sourceChecked: date,
    sourceState: z.enum(["current", "attention", "unknown"]),
  })
  .strict();
export type PropertyNotice = z.infer<typeof propertyNoticeSchema>;
export const propertyReportSchema = z
  .object({
    planning: planningSnapshotSchema.nullable(),
    notices: z.array(propertyNoticeSchema).max(100),
    noticeCoverage: z.enum(["available", "limited", "unavailable"]),
  })
  .strict();
export type PropertyReport = z.infer<typeof propertyReportSchema>;

// Local tangent approximation is appropriate for this short-distance map.
// Use the nearest mapped edge (or zero inside), rather than a parcel centroid.
// Even-odd membership handles multipart polygons and interior holes.
export function distanceToFootprint(
  point: PropertyLocation,
  rings: PlanningRecord["rings"],
) {
  const latScale = 111.195,
    lonScale = latScale * Math.cos((point.latitude * Math.PI) / 180);
  let inside = false,
    nearest = Infinity;
  for (const ring of rings) {
    const vertices = ring.map(
      ([lon, lat]) =>
        [
          (lon - point.longitude) * lonScale,
          (lat - point.latitude) * latScale,
        ] as const,
    );
    for (let i = 1; i < vertices.length; i++) {
      const [x1, y1] = vertices[i - 1],
        [x2, y2] = vertices[i];
      if (y1 > 0 !== y2 > 0 && x1 + ((x2 - x1) * -y1) / (y2 - y1) > 0)
        inside = !inside;
      const dx = x2 - x1,
        dy = y2 - y1,
        length = dx * dx + dy * dy;
      const t = length
        ? Math.max(0, Math.min(1, -(x1 * dx + y1 * dy) / length))
        : 0;
      nearest = Math.min(nearest, Math.hypot(x1 + t * dx, y1 + t * dy));
    }
  }
  return inside ? 0 : nearest;
}
export function nearbyPlanning(
  records: PlanningRecord[],
  location: PropertyLocation,
  radius: PropertyRadius,
) {
  return records
    .map((record) => ({
      record,
      distance: distanceToFootprint(location, record.rings),
    }))
    .filter((entry) => entry.distance <= radius)
    .sort((a, b) => a.distance - b.distance || a.record.id - b.record.id);
}
export function approximateDistance(km: number) {
  return km < 0.1 ? "Within about 100 m" : `About ${km.toFixed(1)} km`;
}
export function matchingPropertyNotices(
  notices: PropertyNotice[],
  location: PropertyLocation,
  radius: PropertyRadius,
  now = Date.now(),
) {
  return notices.flatMap((n) => {
    if (n.end && Date.parse(n.end) <= now) return [];
    if (n.latitude !== null && n.longitude !== null) {
      const distance = haversine(location, {
        latitude: n.latitude,
        longitude: n.longitude,
      });
      return distance <= radius + (n.radius || 0)
        ? [
            {
              notice: n,
              reason: approximateDistance(distance) + " to listed point",
            },
          ]
        : [];
    }
    if (
      location.kind === "address" &&
      mentionsSavedStreet(
        location.label,
        [n.address, n.area, n.summary].filter(Boolean).join(" "),
      )
    )
      return [
        { notice: n, reason: "Listed street match; distance unconfirmed" },
      ];
    if (
      /\b(all (of )?paris|town[ -]?wide|throughout paris)\b/i.test(n.area || "")
    )
      return [{ notice: n, reason: "Town-wide notice; not property-specific" }];
    return [];
  });
}

const recordBaselineSchema = z
  .object({
    id: z.number().int().positive(),
    file: short,
    address: short,
    status: short,
    subdivisionStatus: short,
    decision: short,
    type: short,
    accepted: date,
    informationMeeting: date,
    meeting: date,
    recommendation: date,
    edited: date,
  })
  .strict();
type RecordBaseline = z.infer<typeof recordBaselineSchema>;
export const savedPropertySchema = z
  .object({
    id: z.string().uuid(),
    location: propertyLocationSchema,
    radius: radiusSchema,
    reviewedAt: z.string().datetime().nullable(),
    baseline: z.array(recordBaselineSchema).max(2000),
  })
  .strict()
  .refine((p) => p.reviewedAt !== null || p.baseline.length === 0);
export type SavedProperty = z.infer<typeof savedPropertySchema>;
export const savedPropertiesSchema = z
  .array(savedPropertySchema)
  .max(PROPERTY_LIMIT)
  .refine((list) => new Set(list.map((p) => p.id)).size === list.length);
export function baselineFor(
  matches: ReturnType<typeof nearbyPlanning>,
): RecordBaseline[] {
  return matches
    .map(({ record: r }) => ({
      id: r.id,
      file: r.file,
      address: r.address,
      status: r.status,
      subdivisionStatus: r.subdivisionStatus,
      decision: r.decision,
      type: r.type,
      accepted: r.accepted,
      informationMeeting: r.informationMeeting,
      meeting: r.meeting,
      recommendation: r.recommendation,
      edited: r.edited,
    }))
    .sort((a, b) => a.id - b.id);
}
export function comparePlanning(
  baseline: RecordBaseline[],
  latest: RecordBaseline[],
) {
  const before = new Map(baseline.map((record) => [record.id, record]));
  const after = new Map(latest.map((record) => [record.id, record]));
  // Disappearance is never proof of approval, rejection, cancellation or completion.
  return {
    added: latest.filter((r) => !before.has(r.id)),
    changed: latest.filter(
      (r) =>
        before.has(r.id) &&
        JSON.stringify(recordBaselineSchema.parse(before.get(r.id))) !==
          JSON.stringify(recordBaselineSchema.parse(r)),
    ),
    missing: baseline.filter((r) => !after.has(r.id)),
  };
}
