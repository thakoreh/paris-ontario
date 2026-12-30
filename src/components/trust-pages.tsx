import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ContributionLink } from "./contribution-link";
export type TrustPageKind =
  "editorial-policy" | "privacy" | "terms" | "contact";

export function TrustPage({ kind }: { kind: TrustPageKind }) {
  const content = {
    "editorial-policy": {
      eyebrow: "HOW INFORMATION EARNS A PLACE HERE",
      title: "Editorial policy",
      sections: (
        <>
          <h2>Original sources first</h2>
          <p>
            Paris Pulse prioritizes the County of Brant, public agencies, and
            other named local organizations. Every published notice must include
            its original source URL. Links to a source homepage are not enough
            for time-sensitive claims.
          </p>
          <h2>Review before publishing</h2>
          <p>
            Editors compare the title, details, location, dates and expiry with
            the original source. Unreviewed items stay in the editorial queue.
            We correct, expire or remove a notice when its source changes.
          </p>
          <h2>Freshness is visible</h2>
          <p>
            Source review times appear on the Sources page. A source that is
            overdue or has not been checked is shown as needing attention, not
            as current coverage.
          </p>
          <h2>What we do not do</h2>
          <p>
            We do not publish anonymous claims as authoritative updates, invent
            event details, scrape private groups, or represent Paris Pulse as an
            official government service.
          </p>
        </>
      ),
    },
    privacy: {
      eyebrow: "PRIVACY & DATA USE",
      title: "Your information stays yours.",
      sections: (
        <>
          <h2>Locations and preferences</h2>
          <p>
            Saved locations are used only to personalize relevance. Map views can
            show your saved places only in your own browser; other residents
            cannot see them. Guest data
            remains in this browser; signed-in data is protected by
            account-level access controls.
          </p>
          <h2>Service providers</h2>
          <p>
            Map tiles are served by OpenStreetMap. Authentication and private
            storage use Supabase when configured. Email contributions are
            currently unavailable.
          </p>
          <h2>Address search</h2>
          <p>
            When you type an address in the location search, the query is sent
            through our server to Photon (Komoot), a public geocoder using
            OpenStreetMap data. Suggestions can be approximate. You can instead
            place a pin manually. Map tiles are supplied by OpenStreetMap.
          </p>
          <h2>Browser notifications</h2>
          <p>
            If you enable browser notifications, we store your push endpoint and
            encryption keys in Supabase, linked to this browser’s subscription.
            Your places and preferences themselves stay on your device. Your
            browser’s push provider delivers encrypted notification payloads.
            Editors may send verified notices that match your saved places,
            radius, selected interests and minimum importance. Notices without a
            verified map position require an explicit All Paris radius. Your
            saved places are used for matching and are not included in
            notification payloads. Push preferences and quiet hours are checked
            before each send. Quiet hours use Paris, Ontario time
            (America/Toronto); sends are skipped, not queued. Delivery records
            help prevent duplicate sends. Turning off Push in Settings stops
            future sends. Disabling a subscription removes its endpoint, keys
            and linked delivery records when server cleanup succeeds. You can
            also revoke browser permission. These are not emergency alerts;
            delivery is not guaranteed.
          </p>
          <p>
            <Link className="text-link" href="/app/alerts#browser-notifications">
              Manage browser notifications
            </Link>
          </p>
          <h2>Community submissions and visit history</h2>
          <p>When enabled, public-source tips, event details and corrections go to a private editor queue. We ask only for public details, coarse area and a public source, not your name, contact information or home location. A deployment-specific keyed fingerprint of your network address limits spam; neither the raw address nor its fingerprint is stored with submissions. Rate counters are cleaned after their windows expire as new updates arrive. An operator must agree to an editorial review and retention process before opening the queue. Sending a submission does not publish an update or send notifications. The forms are hidden when the intake is closed. Email contributions are currently unavailable.
          </p>
          <p>Your area-scope choice and last-visit timestamp stay in this browser. New-since-last-visit labels compare source update or publication times, not the time an editor last checked a source. Clear browser data in Settings to remove guest data and browser history.</p>
          <h2>Support Navigator</h2>
          <p>When the directory is available, your support selections, search terms and temporary print checklist stay in the open page. Paris Pulse does not save those selections to browser storage or your account, send them to a provider, or use them for analytics. Reload or choose Clear checklist and filters to remove this temporary state. The site suppresses its Google Analytics tag in the support directory; visited pages and provider websites may still have their own logs. Visiting a provider or dialling a number uses that service and may create browser or phone history. Printed lists can contain sensitive resource choices; use and store them carefully.</p>
          <h2>Neighbourhood intelligence</h2>
          <p>When property reports are open, area matching uses a shared public County planning dataset in your browser. Choosing a neighbourhood does not send an address. Typing an address uses the existing Photon search described above. If you explicitly save a report, its selected address or area, coordinates, radius and last reviewed public planning records are stored in this browser only, not linked to your account. Anyone using this browser may be able to see them. Remove individual saved properties or clear them on the report page, with the guest Clear browser data action in Settings, or in your browser’s site-data settings. There is no background notification or automatic sharing of saved addresses with the original sources.</p>
          <h2>Paris Demand Map</h2>
          <p>When voting is open, a browser cookie with a random ballot token lasts up to 180 days. We store a keyed hash of that token, a broad area you choose, and your selected priorities, without linking them to an account or collecting a name, precise address or demographics. A separately keyed network fingerprint limits abuse; raw network addresses are not stored in the survey database. Network counters expire after 48 hours and ballots expire after 180 days. Only grouped count ranges of five or more are shown publicly. Votes cannot be edited; clearing the cookie does not cancel a submitted ballot. The results are voluntary responses, not official statistics.</p>
          <h2>Newcomer checklist</h2>
          <p>
            Checklist progress is saved only in this browser. Use Reset
            checklist on the newcomer page or clear browser data to remove it.
          </p>
          <h2>Your choices</h2>
          <p>
            You can update or clear browser-stored guest data in Settings. Use
            the contact page to check support availability for account-access
            or deletion requests. Support requests are currently unavailable.
          </p>
        </>
      ),
    },
    terms: {
      eyebrow: "TERMS OF USE",
      title: "Use Paris Pulse as a guide, not the final authority.",
      sections: (
        <>
          <h2>Information may change</h2>
          <p>
            Paris Pulse summarizes public information for convenience. Verify
            decisions, travel, deadlines, eligibility and safety details with
            the original source. Paris Pulse is not an emergency, outage, flood
            or weather-warning service.
          </p>
          <h2>Respectful use</h2>
          <p>
            Do not misuse the service, attempt to access another person’s saved
            information, or use the site to make decisions for others without
            checking the linked source.
          </p>
          <h2>Independent service</h2>
          <p>
            Paris Pulse is independent and is not affiliated with the County of
            Brant unless an official relationship is explicitly stated.
          </p>
        </>
      ),
    },
    contact: {
      eyebrow: "CONTACT & CORRECTIONS",
      title: "Help keep local information accurate.",
      sections: (
        <>
          <h2>Report a correction</h2>
          <p>
            Check the original source linked from each notice for current
            information. If the private intake is open, you can send an editor
            a source-backed correction.
          </p>
          <p><ContributionLink kind="correction" className="text-link" /></p>
          <h2>Local contributions</h2>
          <p>
            Email contributions are currently unavailable.
          </p>
          <p><ContributionLink className="text-link" /></p>
          <h2>Account and privacy requests</h2>
          <p>
            Support requests are currently unavailable, including account-access,
            deletion and privacy requests. Do not rely on Paris Pulse for
            time-sensitive support.
          </p>
        </>
      ),
    },
  }[kind];

  return (
    <div className="page-wrap prose">
      <span className="eyebrow">{content.eyebrow}</span>
      <h1>{content.title}</h1>
      <div className="trust-explainer">
        <ShieldCheck />
        <p>
          For emergencies, call 911 and follow official emergency authorities.
        </p>
      </div>
      {content.sections}
      <p>
        <Link className="text-link" href="/sources">
          Review our sources
        </Link>
        {" · "}
        <Link className="text-link" href="/editorial-policy">
          Read the editorial policy
        </Link>
      </p>
    </div>
  );
}
