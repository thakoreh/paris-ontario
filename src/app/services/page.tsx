import { supportNavigatorVisible, SUPPORT_PATH } from "@/lib/support-feature";
import { propertyIntelligenceVisible } from "@/lib/property-feature";
import { PageIntro } from "@/components/page-intro";
import { ShareButton } from "@/components/share-button";
import { normalizePublicUrl } from "@/lib/site";
import Link from "next/link";
import { publicRouteMetadata } from "@/lib/seo";
import { ServicesDirectory } from "@/components/services-directory";
import { HouseholdAgenda } from "@/components/household-agenda";
import { householdActions } from "@/data/household-actions";
import "@/components/resident-guide.css";
// Roll the seven-day household window as Toronto dates change.
export const revalidate = 900;

export const metadata = publicRouteMetadata({
  title: "Paris Ontario resident services",
  description:
    "Find official links for council, garbage collection, transit, library, recreation, property tax and help settling into Paris, Ontario.",
  path: "/services",
});
export default function Page() {
  return (
    <div className="page-wrap revamp-page edition-services">
      <PageIntro section="Services" title="Services" action={<ShareButton base={normalizePublicUrl()?.toString() || ""} publicPath="/services" title="Paris Ontario resident services" />}>Quick access to waste pickup, transit, the library, council and other everyday services.</PageIntro>
      {supportNavigatorVisible() && (
        // Full document navigation intentionally avoids carrying analytics into the private guide.
        <a className="panel service-entry" href={SUPPORT_PATH}>
          <strong>Brant Support Navigator ›</strong>
          <span>Find local help with food, housing, health, transportation, family needs and more.</span>
        </a>
      )}
      {propertyIntelligenceVisible() && <Link className="panel service-entry" href="/services/property">
        <strong>Neighbourhood intelligence ›</strong>
        <span>Research a Paris address: mapped planning applications, nearby civic notices and official property checks.</span>
      </Link>}
      <HouseholdAgenda actions={householdActions()} />
      <Link className="panel service-entry" href="/services/council">
        <strong>Council & elections ›</strong>
        <span>
          Local projects, public consultations, agendas, councillors and wards · County of Brant
        </span>
      </Link>
      <section>
        <h2>Everyday</h2>
        <ServicesDirectory />
      </section>
      <section>
        <h2>When things go wrong</h2>
        <div className="panel service-rows">
          <Link className="service-row" href="/storm">
            <strong>Storm & outages ›</strong>
          </Link>
          <Link className="service-row" href="/roads">
            <strong>Roadwork in Paris</strong>
            <span>Expected project dates from the County of Brant</span>
          </Link>
        </div>
      </section>
      <section>
        <h2>New to Paris</h2>
        <Link className="panel service-entry" href="/new-to-paris">
          <strong>New to Paris checklist ›</strong>
          <span>Work through the essentials at your own pace.</span>
        </Link>
      </section>
      <Link className="button outline" href="/deadlines">
        Upcoming deadlines
      </Link>
    </div>
  );
}
