import { community } from "@/config/community";
import { propertyIntelligenceEnabled } from "@/lib/property-feature";
import { loadCountyPlanning } from "@/lib/load-property-planning";
import {
  propertyNoticeSchema,
  type PropertyNotice,
} from "@/lib/property-intelligence";
import { publicData } from "@/lib/repository";
import { loadRoadworks } from "@/lib/load-roadworks";
import { liveRoadNoticeDisplays } from "@/lib/resident-road-notices";
import { isPublicNotice } from "@/lib/public-content";
import { contentFreshness } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const iso = (value: string | null | undefined) =>
  value && Number.isFinite(Date.parse(value))
    ? new Date(value).toISOString()
    : null;
function empty() {
  return {
    notices: [],
    deadlines: [],
    sources: [],
    demo: false,
    error: "Unavailable",
  };
}
export async function GET() {
  if (!propertyIntelligenceEnabled())
    return Response.json(
      { error: "Property intelligence is currently closed." },
      { status: 503, headers },
    );
  const now = new Date();
  const [planning, data, roads] = await Promise.all([
    loadCountyPlanning().catch(() => null),
    publicData(now).catch(empty),
    loadRoadworks(now).catch(() => null),
  ]);
  const sources = new Map(data.sources.map((s) => [s.id, s]));
  const notices: PropertyNotice[] = [];
  const officialSources = data.sources.filter(
    (s) =>
      s.active && ["official", "official_agency"].includes(s.authority_level),
  );
  const noOfficialSources = officialSources.length === 0;
  let incomplete =
    !!data.error ||
    noOfficialSources ||
    data.notices.length >= 100 ||
    !roads ||
    roads.scheduleStale ||
    roads.unverifiedSources.length > 0;
  for (const notice of liveRoadNoticeDisplays(data.notices, roads)) {
    const source = sources.get(notice.source_id);
    if (
      notice.community_id !== community.id ||
      !isPublicNotice(notice, now) ||
      !source ||
      !source.active ||
      !["official", "official_agency"].includes(source.authority_level)
    )
      continue;
    if (
      ![
        "roads",
        "construction",
        "planning",
        "public_notice",
        "downtown",
        "transit",
      ].includes(notice.category)
    )
      continue;
    // A missing road bulletin confirmation is not current property evidence.
    if (!notice.verified_at) {
      incomplete = true;
      continue;
    }
    const normalized = propertyNoticeSchema.safeParse({
      id: notice.id,
      title: notice.title,
      summary: notice.summary,
      slug: notice.slug,
      category: notice.category,
      address: notice.address_text || null,
      area: notice.affected_area_text || null,
      latitude: notice.latitude,
      longitude: notice.longitude,
      radius: notice.affected_radius_km ?? null,
      verified: iso(notice.verified_at),
      end: iso([notice.end_at, notice.expires_at].filter(Boolean).sort()[0]),
      sourceName: source.organization,
      sourceChecked: iso(source.last_success_at),
      sourceState: contentFreshness([source], now).state,
    });
    if (normalized.success) {
      notices.push(normalized.data);
      if (normalized.data.sourceState !== "current") incomplete = true;
    } else incomplete = true;
  }
  return Response.json(
    {
      planning,
      notices,
      noticeCoverage:
        (data.error || noOfficialSources) && !notices.length
          ? "unavailable"
          : incomplete
            ? "limited"
            : "available",
    },
    { headers },
  );
}
