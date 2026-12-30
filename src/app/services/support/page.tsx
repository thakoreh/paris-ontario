import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { SupportNavigator } from "@/components/support-navigator";
import { supportHelpSources, supportResources } from "@/data/support-resources";
import { SUPPORT_PATH, supportNavigatorVisible } from "@/lib/support-feature";
import { privateRouteMetadata, publicRouteMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export function generateMetadata() {
  return supportNavigatorVisible()
    ? publicRouteMetadata({
        title: "Brant Support Navigator",
        description:
          "Find source-reviewed food, housing, health, family, transportation, senior, financial and newcomer support for residents of Paris and Brant County.",
        path: SUPPORT_PATH,
      })
    : privateRouteMetadata("Brant Support Navigator");
}
export default function SupportPage() {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return (
    <div className="page-wrap revamp-page">
      <PageIntro
        section="Services"
        title="Brant Support Navigator"
        action={
          <Link href="/services" className="button outline">
            Back to services
          </Link>
        }
      >
        Find practical help in Paris and the surrounding Brant area. Start with
        what you need, not the name of an agency.
      </PageIntro>
      {supportNavigatorVisible() ? (
        <SupportNavigator resources={supportResources} today={today} />
      ) : (
        <section className="panel">
          <h2>The support directory is not open yet</h2>
          <p>
            For help finding community services, <a href="tel:211">call 211</a>{" "}
            or visit{" "}
            <a href={supportHelpSources.referral} rel="noreferrer">
              211 Ontario
            </a>
            . For an immediate emergency, call 911.
          </p>
          <Link href="/services" className="button outline">
            Explore resident services
          </Link>
        </section>
      )}
    </div>
  );
}
