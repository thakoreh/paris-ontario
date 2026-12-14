import { PageIntro } from "@/components/page-intro";
import { RoadSchedule } from "@/components/road-report";
import { loadRoadworks } from "@/lib/load-roadworks";
import { publicRouteMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = publicRouteMetadata({
  title: "Roadwork in Paris, Ontario",
  description:
    "Source-linked closures and County of Brant project dates for road and bridge work in Paris, Ontario.",
  path: "/roads",
});

export default async function RoadsPage() {
  const now = new Date();
  return (
    <div className="page-wrap revamp-page roads-page">
      <PageIntro section="Roads" title="Roadwork in Paris">
        Check affected road segments, scheduled closures and longer projects.
        Dates can change, and a project listed for months may affect travel
        on only some days.
      </PageIntro>
      <RoadSchedule report={await loadRoadworks(now)} now={now} />
      <a
        className="brief-link"
        href="https://www.municipal511.ca/"
        target="_blank"
        rel="noreferrer"
      >
        Check current closures on Municipal511
      </a>
    </div>
  );
}
