import type { Deadline, Match, Notice, Source } from "@/types";
import { isPublicDeadline } from "./public-content";
import { localDateKey } from "./resident-briefing";

const outsideNames: [RegExp, string][] = [
  [/\bst\.?\s+george\b/i, "St. George"],
  [/\bburford\b/i, "Burford"],
  [/\bscotland\b/i, "Scotland"],
  [/\boakland\b/i, "Oakland"],
  [/\bglen morris\b/i, "Glen Morris"],
  [/\bmount pleasant\b/i, "Mount Pleasant"],
  [/\bbrantford\b/i, "Brantford"],
];

/** Only put a story in Nearby towns when the source makes its place explicit.
 * Paris Road is a road name, not evidence an item happens in the town. However,
 * never demote a cross-town notice that names Paris as an affected place. */
export function nearbyTown(notice: Notice): string | null {
  const place = [notice.title, notice.address_text, notice.affected_area_text]
    .filter((value) => value && !/^paris(?:, ontario)?$/i.test(value.trim()))
    .join(" ");
  if (/\bparis\b(?!\s+(?:road|rd)\b)/i.test(place)) return null;
  const titleAndAddress = [notice.title, notice.address_text].filter(Boolean).join(" ");
  const matches = outsideNames.filter(([pattern]) => pattern.test(titleAndAddress));
  return matches.length === 1 ? matches[0][1] : null;
}

/** Town-wide notices ranked independently of the resident's private radius. */
export function splitParisMatches(matches: Match[]) {
  return {
    nearbyPlaces: matches.filter((match) => match.location_id !== null && !nearbyTown(match.notice)),
    paris: matches.filter((match) => !nearbyTown(match.notice)),
    nearbyTowns: matches.filter((match) => nearbyTown(match.notice)),
  };
}

export function withinResidentWeek(value: string, now: Date): boolean {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : localDateKey(value);
  const today = localDateKey(now);
  if (!day || !today) return false;
  const normalized = Date.parse(`${day}T00:00:00Z`);
  const start = Date.parse(`${today}T00:00:00Z`);
  return normalized >= start && normalized < start + 7 * 86400000;
}

/** Prefer an actual open civic action; don't present future forms as open. */
export function civicThisWeek(deadlines: Deadline[], now: Date): Deadline | null {
  return deadlines
    .filter((deadline) => deadline.category === "planning" &&
      isPublicDeadline(deadline, now) &&
      (!deadline.starts_at || Date.parse(deadline.starts_at) <= now.getTime()) &&
      withinResidentWeek(deadline.deadline_at, now))
    .sort((a, b) => Date.parse(a.deadline_at) - Date.parse(b.deadline_at))[0] || null;
}

export function officialSourceLabel(notice: Notice, sourceById: Map<string, Source>): string {
  return sourceById.get(notice.source_id)?.organization || "Original source";
}
