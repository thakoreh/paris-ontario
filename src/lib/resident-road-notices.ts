import type { Notice } from "@/types";
import type { RoadReport } from "./county-roadworks";
import { impactDates, roadImpactSources, type RoadImpactId } from "./road-impact";

function countySlug(url: string) {
  return /^https:\/\/www\.brant\.ca\/(?:news|news-and-notices)\/posts\/([a-z0-9-]+)\/?$/.exec(url)?.[1];
}

export function roadNoticeId(notice: Notice): RoadImpactId | null {
  if (notice.category !== "roads" && notice.category !== "construction") return null;
  const slug = countySlug(notice.official_url);
  if (slug === "temporary-road-closure-notice-bethel-road" ||
      slug === "road-closure-update-bethel-road-closure-extension") return "bethel-folsetter";
  return slug === "road-closure-notice-woodslee-avenue-in-paris"
    ? "woodslee-grand-river-north" : null;
}

/** Reuse the same direct-source result across Roads, Today, detail and local
 * maps. This only changes display; an original article and saved ID survive,
 * and an uncertain road status is never treated as an alert or a reopening. */
export function roadNoticeDisplay(notice: Notice, report: RoadReport | null) {
  const id = roadNoticeId(notice);
  if (!id || !report) return notice;
  const impact = report.impacts.find(item => item.id === id);
  const unavailable = report.unverifiedSources.find(item => item.id === id);
  if (!impact && !unavailable) return notice;
  const summary = impact && !["past", "unconfirmed"].includes(impact.status)
    ? `${impactDates(impact)}. ${impact.summary}`
    : "Current closure status is unconfirmed. Check the latest County information before travelling.";
  return {
    ...notice,
    summary,
    body: null,
    affected_area_text: impact?.affectedSegment || unavailable?.name,
    start_at: null,
    end_at: null,
    official_url: roadImpactSources[id],
    verified_at: impact && impact.status !== "unconfirmed" ? impact.sourceCheckedAt : null,
  };
}

/** For the active browsing surfaces only. The saved list and detail URLs
 * retain the records even when their road windows have ended. */
export function liveRoadNoticeDisplays(notices: Notice[], report: RoadReport | null): Notice[] {
  if (!report) return notices;
  const tracked = new Set([
    ...report.impacts.map(item => item.id),
    ...report.unverifiedSources.map(item => item.id),
  ]);
  const chosen = new Map<RoadImpactId, Notice>();
  for (const notice of notices) {
    const id = roadNoticeId(notice);
    if (!id || !tracked.has(id)) continue;
    const previous = chosen.get(id);
    const canonical = countySlug(roadImpactSources[id]);
    if (!previous || (countySlug(previous.official_url) !== canonical &&
        countySlug(notice.official_url) === canonical)) chosen.set(id, notice);
  }
  return notices.flatMap(notice => {
    const id = roadNoticeId(notice);
    if (!id || !tracked.has(id)) return [notice];
    if (chosen.get(id)?.id !== notice.id || report.impacts.find(item => item.id === id)?.status === "past")
      return [];
    return [roadNoticeDisplay(notice, report)];
  });
}
