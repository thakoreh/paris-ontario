import type { Notice, Source } from "@/types";
import { community } from "@/config/community";
import { verifiedPreview } from "@/data/verified-preview";
import { realEvents } from "./events";
import { isParisEvent, parisEventListings } from "./paris-events";
import { serverClient } from "./supabase/server";

export type ParisEventData = { notices: Notice[]; sources: Source[]; unavailable: boolean };
type Db = NonNullable<Awaited<ReturnType<typeof serverClient>>>;
const unavailable: ParisEventData = { notices: [], sources: [], unavailable: true };
const fixtureMode = () => process.env.PARIS_PULSE_TEST_MODE === "1" && process.env.NODE_ENV !== "production";

function commonEventQuery(db: Db, current: string) {
  return db.from("notices").select("*").eq("community_id", community.id).eq("category", "event")
    .in("city", ["Paris", "Paris, ON", "Paris, Ontario"])
    .eq("verification_status", "verified").eq("is_sample", false)
    .not("verified_at", "is", null).lte("published_at", current)
    .not("start_at", "is", null)
    .or(`expires_at.is.null,expires_at.gt.${current}`)
    .or(`end_at.gt.${current},and(end_at.is.null,start_at.gte.${current})`);
}

/** Target events directly so general news cannot fill the resident calendar's result cap. */
export async function loadParisEventData(now = new Date()): Promise<ParisEventData> {
  if (fixtureMode()) {
    return {
      notices: realEvents(verifiedPreview.notices.filter(isParisEvent), now),
      sources: verifiedPreview.sources, unavailable: false,
    };
  }
  try {
    const db = await serverClient();
    if (!db) return unavailable;
    const current = now.toISOString();
    // Small buffer for an EDT/EST offset or an event starting on the 30th local day.
    const horizon = new Date(+now + 32 * 86_400_000).toISOString();
    const [events, sources] = await Promise.all([
      commonEventQuery(db, current).lt("start_at", horizon).order("start_at", { ascending: true }).limit(150),
      db.from("official_sources").select("*").eq("active", true),
    ]);
    return {
      notices: realEvents(((events.data || []) as Notice[]).filter(isParisEvent), now),
      sources: (sources.data || []) as Source[],
      unavailable: !!events.error,
    };
  } catch {
    return unavailable;
  }
}

export async function loadParisEventById(id: string, now = new Date()): Promise<Notice | null> {
  if (fixtureMode()) return parisEventListings(verifiedPreview.notices, now, []).find(row => row.notice.id === id)?.notice || null;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  try {
    const db = await serverClient();
    if (!db) return null;
    const { data, error } = await commonEventQuery(db, now.toISOString()).eq("id", id).maybeSingle();
    // Apply the same reviewed-cancellation gate as the listing.
    return !error && data
      ? parisEventListings([data as Notice], now).find(row => row.notice.id === id)?.notice || null
      : null;
  } catch {
    return null;
  }
}
