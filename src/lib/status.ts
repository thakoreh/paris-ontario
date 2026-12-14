import type { Notice } from "@/types";
import { impactDates, roadImpactSources, type RoadImpact } from "./road-impact";

// The status strip is fed by standing notices written by status_check.py.
// A stopped checker must not leave a stale "all clear" on the homepage.
export const STATUS_TAG = "status-strip";
const STATUS_FRESH_MS = 36 * 60 * 60_000;

export interface StatusLane {
  key: string;
  label: string;
  text: string;
  href: string;
  alert: boolean;
  checkedAt: string;
}

const LANE_ORDER: { key: string; label: string }[] = [
  { key: "power", label: "Power" },
  { key: "weather", label: "Weather" },
  { key: "river", label: "River" },
  { key: "water", label: "Water" },
];

export function isStatusNotice(notice: Notice): boolean {
  return (notice.tags_json ?? []).includes(STATUS_TAG);
}

function sourceSlug(url: string) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.host === "www.brant.ca"
      ? /^\/(?:news|news-and-notices)\/posts\/([a-z0-9-]+)\/?$/.exec(parsed.pathname)?.[1]
      : undefined;
  } catch {
    return undefined;
  }
}

export function statusLanes(notices: Notice[], now = new Date(), roadImpacts: RoadImpact[] = []): StatusLane[] {
  const lanes: StatusLane[] = [];
  for (const { key, label } of LANE_ORDER) {
    const tag = `status:${key}`;
    const candidates = notices
      .filter((n) => isStatusNotice(n) && (n.tags_json ?? []).includes(tag))
      .filter((n) => {
        const age = now.getTime() - Date.parse(n.retrieved_at);
        return age >= 0 && age < STATUS_FRESH_MS &&
          (!n.expires_at || Date.parse(n.expires_at) > now.getTime());
      })
      .sort((a, b) => +new Date(b.retrieved_at) - +new Date(a.retrieved_at));
    const notice = candidates[0];
    if (!notice) continue;
    if (key === "water" && sourceSlug(notice.official_url) === sourceSlug(roadImpactSources["woodslee-grand-river-north"])) {
      const impact = roadImpacts.find((row) => row.id === "woodslee-grand-river-north");
      const ongoing = impact && impact.status !== "past" && impact.status !== "unconfirmed";
      const text = ongoing ? `Road access at Woodslee Avenue and Grand River Street North: ${impactDates(impact)} for watermain work. See the County notice for closure details.`
        : "The Woodslee Avenue notice concerns road access for watermain work. Current drinking-water status is not established by that notice.";
      lanes.push({
        key, label, text, href: notice.official_url, alert: Boolean(ongoing),
        checkedAt: impact?.sourceCheckedAt ?? notice.retrieved_at,
      });
      continue;
    }
    lanes.push({
      key,
      label,
      text: notice.summary,
      href: notice.official_url,
      alert: notice.severity === "important" || notice.severity === "urgent",
      checkedAt: notice.retrieved_at,
    });
  }
  return lanes;
}
