import { unstable_cache } from "next/cache";
import {
  parseRoadProjects,
  roadSource,
  type RoadReport,
} from "./county-roadworks";

const readCounty = unstable_cache(
  async (): Promise<RoadReport> => {
    const response = await fetch(roadSource, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(4500),
      headers: {
        Accept: "text/html",
        "User-Agent": "ParisPulse/1.0 (+https://parispulse.ca/sources)",
      },
    });
    if (
      !response.ok ||
      !response.headers.get("content-type")?.includes("text/html") ||
      !response.body
    )
      throw Error("County schedule unavailable");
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
    const projects = parseRoadProjects(page + decoder.decode());
    return { projects, checkedAt: new Date().toISOString() };
  },
  ["paris-county-roadworks-v1"],
  { revalidate: 300 },
);

export async function loadRoadworks(): Promise<RoadReport | null> {
  if (
    process.env.NODE_ENV !== "production" &&
    process.env.PARIS_PULSE_TEST_MODE === "1"
  )
    return null;
  try {
    const report = await readCounty();
    return Date.now() - Date.parse(report.checkedAt) < 24 * 60 * 60_000
      ? report
      : null;
  } catch {
    return null;
  }
}
