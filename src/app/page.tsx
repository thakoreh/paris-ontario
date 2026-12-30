import { demandMapVisible } from "@/lib/demand-map-server";
import { RoadSchedule } from "@/components/road-report";
import { loadRoadworks } from "@/lib/load-roadworks";
import { getPushConfig } from "@/lib/push";
import { TodayPage } from "@/components/today-page";
import { publicData } from "@/lib/repository";
import { publicRouteMetadata } from "@/lib/seo";
import { loadParisEventData } from "@/lib/load-paris-events";
import { liveRoadNoticeDisplays } from "@/lib/resident-road-notices";

export const dynamic = "force-dynamic";
export const metadata = publicRouteMetadata({
  title: "Paris Pulse: Paris, Ontario events, things to do, news and local updates",
  description:
    "Paris, Ontario on one page: events and things to do, Penman's Dam and downtown dining for visitors, plus source-linked local news, road closures, power outage updates and deadlines for residents.",
  path: "/",
});

// Keep home outside the catch-all loading boundary: the footer must first paint
// with the complete feed, rather than below a short streaming fallback.
export default async function HomePage() {
  const now = new Date();
  const [data, roads, events] = await Promise.all([publicData(now), loadRoadworks(now), loadParisEventData(now)]);
  return (
    <TodayPage
      {...data}
      notices={liveRoadNoticeDisplays(data.notices, roads)}
      unavailable={!!data.error}
      now={now}
      hasRoadProjects={Boolean(roads && (roads.projects.length || roads.impacts.length))}
      roadImpacts={roads?.impacts}
      eventNotices={events.notices}
      demandMapAvailable={demandMapVisible()}
      pushPublicKey={getPushConfig().publicKey || null}
      roadSchedule={<RoadSchedule report={roads} now={now} compact />}
    />
  );
}
