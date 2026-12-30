import Link from "next/link";
import { DemandMap } from "@/components/demand-map";
import { demandMapVisible } from "@/lib/demand-map-server";
import { publicRouteMetadata, privateRouteMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export function generateMetadata() {
  return demandMapVisible() ? publicRouteMetadata({
    title: "Paris Demand Map",
    description: "Tell us what businesses, services and amenities Paris, Ontario needs, and explore aggregated neighbourhood priorities.",
    path: "/community/demand-map",
  }) : privateRouteMetadata("Paris Demand Map");
}

export default function DemandMapPage() {
  return <div className="page-wrap revamp-page">
    <header>
      <Link href="/community" className="text-link">← Paris community</Link>
      <h1>What does Paris need?</h1>
      <p>Help local businesses and community planners understand what neighbours want closer to home.</p>
    </header>
    {demandMapVisible() ? <DemandMap /> : <section className="panel">
      <h2>Voting is currently closed</h2>
      <p>The survey isn’t accepting responses right now. You can still explore local places and services.</p>
      <Link className="button outline" href="/explore">Explore Paris</Link>
    </section>}
  </div>;
}
