import { unstable_cache } from "next/cache";
import {
  PLANNING_ENVELOPE,
  PLANNING_FIELDS,
  PLANNING_LAYER,
  planningRecordSchema,
  planningSnapshotSchema,
  type PlanningRecord,
} from "./property-intelligence";

export function countyPlanningUrl() {
  const url = new URL(PLANNING_LAYER);
  url.search = new URLSearchParams({
    f: "json",
    where: "1=1",
    geometry: PLANNING_ENVELOPE,
    geometryType: "esriGeometryEnvelope",
    inSR: "4326",
    spatialRel: "esriSpatialRelIntersects",
    outFields: PLANNING_FIELDS.join(","),
    returnGeometry: "true",
    outSR: "4326",
    maxAllowableOffset: "0.00002",
    resultRecordCount: "2000",
    orderByFields: "OBJECTID",
  }).toString();
  return url;
}
function obj(x: unknown): Record<string, unknown> {
  if (!x || typeof x !== "object" || Array.isArray(x))
    throw Error("Invalid County planning record");
  return x as Record<string, unknown>;
}
function text(x: unknown) {
  if (x === null) return null;
  if (typeof x !== "string") throw Error("Unexpected County field");
  return x.trim() || null;
}
function stamp(x: unknown) {
  if (x === null) return null;
  if (
    typeof x !== "number" ||
    !Number.isFinite(x) ||
    x < Date.UTC(1900, 0, 1) ||
    x > Date.UTC(2100, 0, 1)
  )
    throw Error("Unexpected County date");
  return new Date(x).toISOString();
}
export function parseCountyPlanning(input: unknown, checkedAt: string) {
  const data = obj(input);
  if (
    data.error ||
    data.exceededTransferLimit === true ||
    data.geometryType !== "esriGeometryPolygon" ||
    obj(data.spatialReference).wkid !== 4326 ||
    !Array.isArray(data.fields) ||
    !Array.isArray(data.features) ||
    data.features.length >= 2000
  )
    throw Error("County planning coverage incomplete");
  const fields = new Set(data.fields.map((field) => obj(field).name));
  if (!PLANNING_FIELDS.every((field) => fields.has(field)))
    throw Error("County planning schema changed");
  const records: PlanningRecord[] = data.features.map((feature) => {
    const row = obj(feature),
      a = obj(row.attributes),
      geometry = obj(row.geometry);
    // Never request or forward applicant, agent, planner, owner, roll number,
    // attachments, unrestricted proposal text or arbitrary URLs.
    return planningRecordSchema.parse({
      id: a.OBJECTID,
      file: text(a.APP_NUM),
      address: text(a.FULL_ADDRESS),
      status: text(a.APP_STATUS),
      type: text(a.DETAIL_TYPE),
      subdivisionStatus: text(a.SUBDIV_STATUS),
      decision: text(a.ApplicationDecision),
      accepted: stamp(a.APP_ACCEPTED_DATE),
      informationMeeting: stamp(a.InfoMeetingDate),
      meeting: stamp(a.MEETING_DATE),
      recommendation: stamp(a.RECOMMEND_DATE),
      edited: stamp(a.LAST_EDITED_DATE),
      rings: geometry.rings,
    });
  });
  return planningSnapshotSchema.parse({ checkedAt, records });
}
export async function fetchCountyPlanning(fetcher: typeof fetch = fetch) {
  const response = await fetcher(countyPlanningUrl(), {
    method: "GET",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    headers: {
      Accept: "application/json",
      "User-Agent": "ParisPulse/1.0 (+https://parispulse.ca/sources)",
    },
  });
  if (
    !response.ok ||
    !response.body ||
    !response.headers.get("content-type")?.includes("json")
  )
    throw Error("County planning unavailable");
  const reader = response.body.getReader(),
    decoder = new TextDecoder();
  let body = "",
    size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4_000_000) {
        await reader.cancel();
        throw Error("County response too large");
      }
      body += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
  return parseCountyPlanning(
    JSON.parse(body + decoder.decode()),
    new Date().toISOString(),
  );
}
const cachedPlanning = unstable_cache(
  () => fetchCountyPlanning(),
  ["paris-property-planning-v1"],
  { revalidate: 900 },
);
export async function loadCountyPlanning() {
  try {
    return await cachedPlanning();
  } catch {
    return null;
  }
}
