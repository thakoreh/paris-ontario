import type { Notice } from "@/types";

// The status strip is fed by standing status notices written by
// scripts/status_check.py (tag "status-strip", one lane tag each). They
// expire 36 hours after each check, so a stopped pipeline makes the
// strip disappear instead of showing stale status.
export const STATUS_TAG = "status-strip";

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

export function statusLanes(notices: Notice[]): StatusLane[] {
  const lanes: StatusLane[] = [];
  for (const { key, label } of LANE_ORDER) {
    const tag = `status:${key}`;
    const candidates = notices
      .filter((n) => (n.tags_json ?? []).includes(tag))
      .sort((a, b) => +new Date(b.retrieved_at) - +new Date(a.retrieved_at));
    const notice = candidates[0];
    if (!notice) continue;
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
