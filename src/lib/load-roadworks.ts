import { unstable_cache } from "next/cache";
import {
  parseCountyRoadImpact,
  parseRoadProjects,
  resolveRoadReport,
  roadSource,
  shouldCheckRoadImpact,
  type RoadReport,
} from "./county-roadworks";
import { roadImpactSources, type RoadImpactId } from "./road-impact";

async function readCountyPage(source: string) {
  const response = await fetch(source, {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(4500),
    headers: {
      Accept: "text/html",
      "User-Agent": "ParisPulse/1.0 (+https://parispulse.ca/sources)",
    },
  });
  if (!response.ok || !response.headers.get("content-type")?.includes("text/html") || !response.body)
    throw Error("County information unavailable");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let page = "";
  let size = 0;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    size += chunk.value.byteLength;
    if (size > 1_000_000) {
      await reader.cancel();
      throw Error("County response too large");
    }
    page += decoder.decode(chunk.value, { stream: true });
  }
  return { page: page + decoder.decode(), checkedAt: new Date().toISOString() };
}

const readSchedule = unstable_cache(async () => {
  const { page, checkedAt } = await readCountyPage(roadSource);
  return { projects: parseRoadProjects(page), checkedAt };
}, ["paris-county-roadworks-v2"], { revalidate: 300 });

const readImpact = unstable_cache(async (id: RoadImpactId) => {
  const { page, checkedAt } = await readCountyPage(roadImpactSources[id]);
  try {
    return parseCountyRoadImpact(id, page, checkedAt);
  } catch {
    // A changed or withdrawn bulletin is different from a broken network.
    // Replace the previous cached interpretation rather than refreshing it.
    return null;
  }
}, ["paris-county-closure-bulletin-v1"], { revalidate: 300 });

export async function loadRoadworks(now = new Date()): Promise<RoadReport | null> {
  if (process.env.NODE_ENV !== "production" && process.env.PARIS_PULSE_TEST_MODE === "1")
    return null;
  const ids = (Object.keys(roadImpactSources) as RoadImpactId[])
    .filter((id) => shouldCheckRoadImpact(id, now));
  const [schedule, bulletins] = await Promise.all([
    readSchedule().catch(() => null),
    Promise.all(ids.map((id) => readImpact(id).catch(() => null))),
  ]);
  return resolveRoadReport(schedule, bulletins.filter((bulletin) => bulletin !== null), now);
}
