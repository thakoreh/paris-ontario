import { PageIntro } from "@/components/page-intro";
import { RoadSchedule } from "@/components/road-report";
import { loadRoadworks } from "@/lib/load-roadworks";
import { publicRouteMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = publicRouteMetadata({
  title: "Roadwork in Paris, Ontario",
  description:
    "County of Brant project names and expected dates for road and bridge work in Paris, Ontario.",
  path: "/roads",
});

export default async function RoadsPage() {
  return (
    <div className="page-wrap revamp-page roads-page">
      <PageIntro section="Roads" title="Roadwork in Paris">
        Projects the County lists for Paris, with its expected start and end
        dates. A project can run for months and affect traffic on only some
        days.
      </PageIntro>
      <RoadSchedule report={await loadRoadworks()} />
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
