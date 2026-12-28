import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { PropertyIntelligence } from "@/components/property-intelligence";
import { propertyIntelligenceVisible } from "@/lib/property-feature";
import { PROPERTY_PATH } from "@/lib/property-intelligence";
import { publicRouteMetadata, privateRouteMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export function generateMetadata() {
  return propertyIntelligenceVisible()
    ? publicRouteMetadata({
        title: "Paris property & neighbourhood intelligence",
        description:
          "Explore County planning applications around a Paris address, check local notices, compare saved properties and find official school and grant resources.",
        path: PROPERTY_PATH,
      })
    : privateRouteMetadata("Property & neighbourhood intelligence");
}
export default function PropertyPage() {
  return (
    <div className="page-wrap revamp-page">
      <PageIntro
        section="Services"
        title="Neighbourhood intelligence"
        action={
          <Link href="/services" className="button outline">
            Back to services
          </Link>
        }
      >
        Research a Paris, Ontario address or area before moving, renovating or
        planning a project.
      </PageIntro>
      {propertyIntelligenceVisible() ? (
        <PropertyIntelligence />
      ) : (
        <section className="panel">
          <h2>Property reports are currently closed</h2>
          <p>
            Explore existing local updates and the County&apos;s original
            planning information.
          </p>
          <Link className="button outline" href="/roads">
            See roadwork
          </Link>
          <a
            className="button outline"
            href="https://www.brant.ca/planning-and-development/active-applications/"
          >
            County planning applications
          </a>
        </section>
      )}
    </div>
  );
}
