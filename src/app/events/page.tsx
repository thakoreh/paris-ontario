import { Suspense } from "react";
import { loadParisEventData } from "@/lib/load-paris-events";
import { publicRouteMetadata } from "@/lib/seo";
import { EventsPage } from "@/components/events-page";
import { WeekendEvents } from "@/components/weekend-events";
export const dynamic = "force-dynamic";
export const metadata = publicRouteMetadata({
  title: "Paris, Ontario events: what's on this weekend and coming up",
  description:
    "Events in Paris, Ontario: markets, library programs, public skates, live music and community listings with dates, times and sources, plus this weekend in Paris and the official calendars.",
  path: "/events",
});
export default async function Page() {
  const now = new Date();
  const data = await loadParisEventData(now);
  return (
    <Suspense
      fallback={
        <div className="page-wrap">
          <h1>What&apos;s on</h1>
        </div>
      }
    >
      <EventsPage
        notices={data.notices}
        sources={data.sources}
        unavailable={data.unavailable}
        now={now.toISOString()}
        weekend={<WeekendEvents notices={data.notices} now={now} />}
      />
    </Suspense>
  );
}
