import { community } from "@/config/community";
import { parisEventOrganizers, reviewedParisEvents, type ParisReviewedEvent } from "@/data/reviewed-paris-events";
import type { Notice } from "@/types";
import { eventDay, filterEvents, realEvents, type EventFilters } from "./events";

export type ParisEventListing = { notice: Notice; href: string; sourceLabel?: string; action: string };
export type ParisEventCoverage = {
  // Partial even after a review: the official links cover more than we list.
  state: "partial" | "stale" | "unavailable";
  reviewedAt: string | null;
  calendarHref: string;
};

const torontoDay = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}-0[45]:00$/;
export const reviewedEventPrefix = "reviewed-event-";
const torontoClock = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
function isTorontoTimestamp(value: string) {
  const timestamp = Date.parse(value);
  if (!torontoDay.test(value) || !Number.isFinite(timestamp)) return false;
  const parts = Object.fromEntries(torontoClock.formatToParts(timestamp).map(part => [part.type, part.value]));
  return value.slice(0, 19) === `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`;
}

export function validParisReviewedEvent(row: ParisReviewedEvent) {
  const organizer = parisEventOrganizers[row.organizer];
  if (!organizer || !/^[a-z0-9-]+$/.test(row.key) || !row.title.trim() || !row.details.trim()) return false;
  const [start, end, checked, reviewBy] = [row.start, row.end, row.checkedAt, row.reviewBy];
  if (![start, end, checked, reviewBy].every(isTorontoTimestamp)) return false;
  if (!(+new Date(start) < +new Date(end) && +new Date(checked) < +new Date(reviewBy))) return false;
  try {
    const url = new URL(row.url);
    return url.protocol === "https:" && !url.port && !url.username && !url.password &&
      (organizer.hosts as readonly string[]).includes(url.hostname) && organizer.path.test(url.pathname) &&
      (row.organizer !== "library" || /^\?id=\d+-\d+$/.test(url.search));
  } catch {
    return false;
  }
}
const checkedAt = (row: ParisReviewedEvent) => Date.parse(row.checkedAt);
const reviewedId = (row: ParisReviewedEvent) => `${reviewedEventPrefix}${row.organizer}-${row.key}-${row.start.slice(0, 10)}-${row.start.slice(11, 16).replace(":", "")}`;

function toListing(row: ParisReviewedEvent): ParisEventListing {
  const organizer = parisEventOrganizers[row.organizer];
  const id = reviewedId(row);
  return {
    notice: {
      id, slug: id, community_id: community.id, source_id: organizer.id,
      category: "event", city: "Paris",
      verification_status: "verified", severity: "info", confidence_score: 1,
      is_sample: false, official_url: row.url, title: row.title, summary: row.details,
      published_at: row.checkedAt, retrieved_at: row.checkedAt, verified_at: row.checkedAt,
      start_at: row.start, end_at: row.end, expires_at: row.reviewBy,
      address_text: organizer.venue, latitude: null, longitude: null, tags_json: [...row.tags],
    },
    href: row.url, sourceLabel: organizer.name,
    action: row.organizer === "countySkating" ? "Check the skate schedule" : "View organizer details",
  };
}

function occurrenceKey(notice: Notice) {
  return `${notice.start_at ? eventDay(notice.start_at) : ""}:${Date.parse(notice.start_at || "")}:${notice.title.normalize("NFKC").toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim()}`;
}
function urlSlot(notice: Notice) {
  try {
    const u = new URL(notice.official_url);
    if (u.protocol !== "https:" || u.username || u.password) return "";
    // Dates and times remain in the key: one organizer page can list many occurrences.
    u.hash = "";
    u.hostname = u.hostname.replace(/^www\./, "");
    if (/^\?id=\d+-\d+$/.test(u.search) === false) u.search = "";
    return `${Date.parse(notice.start_at || "")}:${u.href.replace(/\/$/, "")}`;
  } catch { return ""; }
}
export function isParisEvent(n: Notice) {
  return /^paris(?:,\s*(?:on|ontario))?$/i.test(n.city.trim()) && n.community_id === community.id;
}

export function parisEventListings(notices: Notice[], now = new Date(), review: readonly ParisReviewedEvent[] = reviewedParisEvents): ParisEventListing[] {
  const reviewed = review.filter(row => validParisReviewedEvent(row) && checkedAt(row) <= +now);
  // Keep explicit cancellations as suppressors even when older records remain in the public feed.
  const blocked = reviewed.filter(row => row.status === "cancelled").map(toListing).map(value => value.notice);
  const blockedKeys = new Set(blocked.map(occurrenceKey));
  const blockedUrls = new Set(blocked.map(urlSlot).filter(Boolean));
  const scheduled = reviewed.filter(row => row.status === "scheduled" && +now < Date.parse(row.reviewBy)).map(toListing);
  const editorialRows = realEvents(notices.filter(isParisEvent), now)
    .map(notice => ({ notice, href: `/notice/${encodeURIComponent(notice.slug)}`, action: "View event details" }));
  const found = new Set<string>();
  const urls = new Set<string>();
  return [...scheduled, ...editorialRows].filter(({ notice }) => {
    const when = Date.parse(notice.start_at || "");
    if (!realEvents([notice], now).length || (!(notice.end_at) && when < +now)) return false;
    const key = occurrenceKey(notice);
    const url = urlSlot(notice);
    if (!url || blockedKeys.has(key) || blockedUrls.has(url) || found.has(key) || urls.has(url)) return false;
    found.add(key);
    urls.add(url);
    return true;
  }).sort((a, b) => Date.parse(a.notice.start_at!) - Date.parse(b.notice.start_at!));
}

function addDays(day: string, count: number) {
  return new Date(Date.parse(`${day}T12:00:00Z`) + count * 86400000).toISOString().slice(0, 10);
}

/**
 * Listings for the Friday to Sunday weekend: the weekend containing today
 * when today is Friday, Saturday or Sunday, otherwise the coming weekend.
 * Days are Toronto calendar days, matching eventDay.
 */
export function weekendEventListings(notices: Notice[], now = new Date()): ParisEventListing[] {
  const today = eventDay(now);
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  const offset = weekday === 6 ? -1 : weekday === 0 ? -2 : (5 - weekday + 7) % 7;
  const friday = addDays(today, offset);
  const end = addDays(friday, 3);
  return parisEventListings(notices, now).filter(({ notice }) => {
    const day = eventDay(notice.start_at!);
    return day >= friday && day < end;
  });
}

export function filterParisEventListings(notices: Notice[], filters: EventFilters, now = new Date()) {
  const entries = parisEventListings(notices, now);
  const visible = new Set(filterEvents(entries.map(item => item.notice), filters, now).map(item => item.id));
  return entries.filter(item => visible.has(item.notice.id));
}

export function parisEventCoverage(now = new Date(), databaseUnavailable = false): ParisEventCoverage {
  const previous = reviewedParisEvents.filter(row => validParisReviewedEvent(row) && checkedAt(row) <= +now);
  const latest = [...previous].sort((a, b) => checkedAt(b) - checkedAt(a))[0];
  return {
    state: previous.some(row => +now < Date.parse(row.reviewBy)) ? "partial" :
      databaseUnavailable ? "unavailable" : "stale",
    reviewedAt: latest?.checkedAt || null,
    calendarHref: parisEventOrganizers.library.calendar,
  };
}

export function reviewedParisEventById(id: string, now = new Date()): Notice | null {
  if (!id.startsWith(reviewedEventPrefix)) return null;
  return parisEventListings([], now).find(({ notice }) => notice.id === id)?.notice || null;
}
