import { CoverageStatus } from "./coverage-status";
import Link from "next/link";
import {
  ArrowUpRight,
  CloudLightning,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import type { Notice, Source } from "@/types";
import { NoticeCard, SectionHeading } from "./cards";
import { isExpired } from "@/lib/relevance";
import { contentFreshness, formatSourceCheck } from "@/lib/site";
export function StormPage({
  notices,
  sources,
}: {
  notices: Notice[];
  sources: Source[];
}) {
  const active = notices.filter(
    (n) =>
      ["storm", "outage", "emergency", "roads"].includes(n.category) &&
      n.verification_status === "verified" &&
      !isExpired(n),
  );
  return (
    <div className="page-wrap">
      <span className="eyebrow">WHEN THINGS CHANGE QUICKLY</span>
      <h1>Storm & disruption.</h1>
      <p className="page-intro">
        Official information and essential tools, in one calm place.
      </p>
      <div className="emergency-banner">
        <CloudLightning size={23} />
        <div>
          <strong>
            For emergencies, call 911 and follow official emergency authorities.
          </strong>
          <p>
            Paris Pulse is not an emergency service. Live outage and flood
            status are not monitored here.
          </p>
        </div>
      </div>
      <div className="three-grid storm-tools">
        {[
          [
            "Power & outages",
            "Open the provider’s live tool. No outage status or restoration time is available in Paris Pulse.",
            "GrandBridge outage map",
          ],
          [
            "Roads & closures",
            "View official closure information before travelling.",
            "Municipal511",
          ],
          [
            "River & flood information",
            "Read the latest watershed bulletins directly from the conservation authority.",
            "Flood messages",
          ],
        ].map(([title, description, name]) => (
          <article className="panel" key={name}>
            <span className="external-badge">Linked external tool</span>
            <h2>{title}</h2>
            <p>{description}</p>
            <a
              className="text-link"
              href={sources.find((s) => s.name === name)?.url || "/sources"}
              target="_blank"
              rel="noreferrer"
            >
              Open {name}
              <ArrowUpRight size={15} />
            </a>
          </article>
        ))}
      </div>
      <p className="message-box">
        Electricity providers vary by address.{" "}
        <a
          href="https://www.hydroone.com/power-outages-and-safety"
          target="_blank"
          rel="noreferrer"
        >
          Check Hydro One
        </a>{" "}
        if that is your provider. For municipal emergency information, visit the{" "}
        <a href="https://www.brant.ca/" target="_blank" rel="noreferrer">
          County of Brant
        </a>
        .
      </p>
      <SectionHeading
        title="Disruption notices"
        note="Only verified notices appear here. For a live outage or flood warning, open the official tool above."
      />
      <div className="notice-list">
        {active.map((n) => (
          <NoticeCard
            key={n.id}
            notice={n}
            source={sources.find((s) => s.id === n.source_id)}
          />
        ))}
      </div>
    </div>
  );
}
export function SourcesPage({ sources, demo = false }: { sources: Source[]; demo?: boolean }) {
  const freshness = contentFreshness(sources);
  return (
    <div className="page-wrap">
      <span className="eyebrow">THE RECORD</span>
      <h1>The Record.</h1>
      <p className="page-intro">
        Every source this paper reads, when it was last checked, and what
        changed. Corrections are noted here too.
      </p>
      <div className="trust-explainer">
        <ShieldCheck />
        <p>
          Government → official agencies → local organizations → local media →
          community signals. Unverified community signals cannot trigger
          authoritative alerts.
        </p>
      </div>
      <CoverageStatus sources={sources} demo={demo} />
      <div className="message-box" role="status">
        <strong>
          {freshness.state === "current"
            ? "Source review is current."
            : freshness.state === "attention"
              ? "Some source reviews need attention."
              : "Source review history is not available yet."}
        </strong>{" "}
        {freshness.state === "unknown"
          ? "No active source has a recorded review time."
          : `${freshness.checkedSources} of ${sources.filter((s) => s.active).length} active sources have a recorded check; ${freshness.staleSources} need review.`}
      </div>
      <div className="two-grid">
        {sources.map((s) => (
          <article className="panel source-card" key={s.id}>
            <div className="card-eyebrow">
              {s.authority_level.replaceAll("_", " ")}
            </div>
            <h2>{s.name}</h2>
            <p>{s.organization}</p>
            <small>{s.description}</small>
            <dl>
              <div>
                <dt>Ingestion</dt>
                <dd>
                  {s.ingestion_type} ·{" "}
                  {s.ingestion_enabled ? "enabled" : "not automated"}
                </dd>
              </div>
              <div>
                <dt>Review status</dt>
                <dd>{!s.last_checked_at ? "Not checked yet" : contentFreshness([s]).state === "current" ? "Within schedule" : "Needs review"}</dd>
              </div>
              <div>
                <dt>Last checked</dt>
                <dd>
                  {formatSourceCheck(s.last_checked_at)}
                </dd>
              </div>
            </dl>
            <a
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="text-link"
            >
              Visit source <ExternalLink size={14} />
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
export function LostPetGuide() {
  return (
    <div className="page-wrap prose">
      <span className="eyebrow">LOST &amp; FOUND · PARIS AND BRANT</span>
      <h1>Lost a pet, or found one?</h1>
      <p>
        Do these in order. In Paris, the fastest sightings still move
        through neighbours, but the official pickup route is short, and it
        is the one that gets an animal home from a kennel.
      </p>
      <h2>If your pet is lost</h2>
      <ol>
        <li>
          <strong>Call Hillside Kennels first.</strong> They hold the
          County of Brant animal services contract, so a picked-up animal
          goes to them: 1-888-469-3247 or 519-536-4131. Have a description
          of your pet ready, plus the dog tag number and microchip number
          if there is one.
        </li>
        <li>
          <strong>Call the Brant County SPCA</strong> at 519-756-6620 and
          file a lost report. You can also email a report with a photo to
          contact@brantcountyspca.com, and check their found pets listings
          while you search.
        </li>
        <li>
          <strong>Post where Paris actually looks:</strong> the Paris
          Facebook groups (Paris Ontario Canada and Paris Community and
          Bulletin Board). One clear photo, the nearest intersection, and
          the time the animal was last seen. That is where same-hour
          sightings happen.
        </li>
        <li>
          <strong>To bring your pet home from animal control</strong> you
          arrange pickup with the shelter, and pay the impound and
          boarding fees, any veterinary costs, and a licence fee if the
          pet is not registered. Bring photo ID, proof of ownership, and a
          leash or carrier.
        </li>
      </ol>
      <h2>If you found an animal</h2>
      <ol>
        <li>
          <strong>Report it to the County.</strong> A stray dog, or a sick
          or injured animal in the County of Brant, goes to the County
          Bylaw Enforcement Division through the County&apos;s lost pets
          page.
        </li>
        <li>
          <strong>File a found report with the SPCA</strong> at
          519-756-6620 or contact@brantcountyspca.com, with a photo if you
          can. Their lost and found listings are how owners check.
        </li>
        <li>
          <strong>Post the sighting in the Paris groups</strong> with the
          intersection and time, and hold back one identifying detail so
          the owner can prove the animal is theirs.
        </li>
      </ol>
      <p>
        Paris Pulse does not run a lost-pet listings board: listings go
        stale in hours, and a stale board is worse than none. The kennel,
        the SPCA and the groups above are the live channels.
      </p>
      <p>
        Sources:{" "}
        <Link href="https://www.brant.ca/bylaws-and-animal-services/lost-pets-and-stray-animals/">
          County of Brant, Lost Pets and Stray Animals
        </Link>{" "}
        and{" "}
        <Link href="https://www.brantcountyspca.com/lost-and-found-new/">
          Brant County SPCA, Lost and Found
        </Link>
        , checked December 9, 2026.
      </p>
    </div>
  );
}

export function AboutPage({ privacy = false }: { privacy?: boolean }) {
  return (
    <div className="page-wrap prose">
      <span className="eyebrow">INDEPENDENT. LOCAL. USEFUL.</span>
      <h1>
        {privacy ? "Your trust matters." : "Less noise. More neighbourhood."}
      </h1>
      {privacy ? (
        <>
          <h2>Information & emergencies</h2>
          <p>
            Information can change. Verify important details with the original
            source. Paris Pulse is not an official County of Brant service.
          </p>
          <p>
            <strong>
              For emergencies, call 911 and follow official emergency
              authorities.
            </strong>{" "}
            Paris Pulse is not an emergency service, outage monitor, or
            replacement for official warnings.
          </p>
          <h2>How updates are verified</h2>
          <p>
            Paris Pulse publishes only verified records with an original source
            link. Check important details with that source, because public
            information can change after it is published here.
          </p>
          <h2>Your locations stay private</h2>
          <p>
            Saved addresses are used to calculate relevance. Your own map can
            show your places and radius, but they are not published to other
            residents. We do not sell precise location data. Private records are
            protected with row-level security; guest preferences stay in your
            browser.
          </p>
          <h2>External services</h2>
          <p>
            Map tiles are provided by OpenStreetMap. Your browser sends tile
            requests to its servers. Authentication and private storage use
            Supabase when configured. Optional email delivery uses the
            configured provider only.
          </p>
          <h2>Data control</h2>
          <p>
            You can remove saved locations and update preferences in Settings.
            Clearing your browser data in Settings removes everything stored
            on this device. Paris Pulse has no reader accounts, so there is
            nothing to delete on a server.
          </p>
          <h2>Alerts and reminders</h2>
          <p>
            Opt-in browser notifications deliver editor-selected verified
            notices that match your saved places, radius, interests and minimum
            importance. Push is enabled on each browser. Quiet hours use Paris, Ontario time
            (America/Toronto); sends are skipped, not queued. Notices without a
            verified map position require an explicit All Paris radius. Email
            alerts, automated scheduling and reminder delivery are not enabled.
            Do not depend on this app for time-critical notifications.
          </p>
        </>
      ) : (
        <>
          <p className="detail-lead">
            What changed around me that I should care about?
          </p>
          <p>
            Paris Pulse brings trusted public information together for people
            who live in Paris, Ontario. Roads, planning, recreation, deadlines,
            storms: the useful things that are easy to miss when they’re
            scattered across websites.
          </p>
          <h2>Built around your everyday places</h2>
          <p>
            Save Home, Work or School. Pick the topics you care about and how
            far to look. Your feed explains why each update is relevant, with a
            clear path to the original source.
          </p>
          <h2>Independent, with official sources first</h2>
          <p>
            We are not a County service, newspaper or social network. There are
            no comments or likes. Residents can suggest a local update without
            an account. Suggestions are checked against an original public
            source before publication; sending one does not publish it.
          </p>
          <h2>How updates are published</h2>
          <p>
            Every update is reviewed against its original source before it is
            published. Sources are checked manually until a reliable, reviewable
            integration is in place.
          </p>
          <Link href="/app/area" className="button primary">
            Find your local Pulse <ArrowUpRight size={16} />
          </Link>
        </>
      )}
    </div>
  );
}
