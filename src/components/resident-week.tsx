"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { CalendarDays, Construction, Landmark, MapPin } from "lucide-react";
import type { Deadline, Match, Source } from "@/types";
import { impactDates, type RoadImpact } from "@/lib/road-impact";
import type { HouseholdAction } from "@/data/household-actions";
import type { ParisEventListing } from "@/lib/paris-events";
import { formatBriefingDate } from "@/lib/today";
import { officialSourceLabel } from "@/lib/resident-week";
import { residentDeadlineAction } from "@/data/civic-actions";
import "./resident-week.css";

function WeekPanel({ id, title, icon, children }: {
  id: string; title: string; icon: ReactNode; children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="week-panel">
      <h3 id={id}>{icon}{title}</h3>
      {children}
    </section>
  );
}

const dayTime = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto", weekday: "short", month: "short", day: "numeric",
  hour: "numeric", minute: "2-digit",
});

function eventWhen(start: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(start)
    ? formatBriefingDate(start)
    : dayTime.format(new Date(start));
}

export function ResidentWeek({
  now, hasPlace, incomplete, near, roads, town, events, household, civic, sourceById,
}: {
  now: Date;
  hasPlace: boolean;
  incomplete: boolean;
  near?: Match;
  roads: RoadImpact[];
  town?: Match;
  events: ParisEventListing[];
  household?: HouseholdAction;
  civic: Deadline | null;
  sourceById: Map<string, Source>;
}) {
  const civicAction = civic ? residentDeadlineAction(civic) : null;
  return (
    <section className="resident-week" id="this-week" aria-labelledby="resident-week-title">
      <div className="resident-week-heading">
        <div>
          <p className="section-kicker">FOR RESIDENTS</p>
          <h2 id="resident-week-title">My Paris this week</h2>
          <p>Changes near you, useful dates, and things to do around town.</p>
        </div>
        <time dateTime={now.toISOString()}>Week from {formatBriefingDate(now.toISOString())}</time>
      </div>
      <div className="resident-week-grid">
        <WeekPanel id="week-nearby" title="Near my places" icon={<MapPin size={16} aria-hidden="true" />}>
          {!hasPlace ? (
            <>
              <p>Start with a neighbourhood or nearby landmark. No account or exact address required.</p>
              <Link href="/app/area">Choose my neighbourhood</Link>
            </>
          ) : near ? (
            <>
              <Link className="week-item-title" href={`/notice/${near.notice.slug}`}>{near.notice.title}</Link>
              <p>{near.distance_km === null ? "Mentions a saved street or area." : "Area match, not confirmation of an impact at your address."}</p>
              <details>
                <summary>Why this is nearby</summary>
                <p>{near.match_reasons_json[0]}. Source: {officialSourceLabel(near.notice, sourceById)}.</p>
              </details>
            </>
          ) : (
            <>
              <p>{incomplete ? "No local matches in the sources we could check. Coverage is incomplete." : "No matching notices in your radius right now."}</p>
              <Link href="#week-across-paris">See changes across Paris</Link>
            </>
          )}
        </WeekPanel>
        <WeekPanel id="week-across-paris" title="Across Paris" icon={<Construction size={16} aria-hidden="true" />}>
          {roads.length ? (
            <>
              {roads.map(road => (
                <div key={road.id} className="week-action">
                  <Link className="week-item-title" href={`/roads#closure-${road.id}`}>{road.name}</Link>
                  <p>{impactDates(road)} · {road.affectedSegment}</p>
                </div>
              ))}
              <Link href="/roads">All road impacts</Link>
            </>
          ) : town ? (
            <>
              <p className="week-item-title">{town.notice.title}</p>
              <Link href={`/notice/${town.notice.slug}`}>Read the local update</Link>
            </>
          ) : (
            <>
              <p>{incomplete ? "Some local sources could not be checked." : "No town-wide headline to highlight."}</p>
              <Link href="/roads">Check roadwork and detours</Link>
            </>
          )}
        </WeekPanel>
        <WeekPanel id="week-events" title="Things to do" icon={<CalendarDays size={16} aria-hidden="true" />}>
          {events.length ? (
            <ul className="week-events">
              {events.slice(0, 2).map(({ notice, href }) => (
                <li key={notice.id}>
                  <Link className="week-item-title" href={href}>{notice.title}</Link>
                  {notice.start_at && <time dateTime={notice.start_at}>{eventWhen(notice.start_at)}</time>}
                  {notice.address_text && <span>{notice.address_text}</span>}
                </li>
              ))}
            </ul>
          ) : <p>No events verified for this week in our listings yet. Organizer calendars may have more.</p>}
          <Link href="/events?when=week">This week’s events and calendars</Link>
        </WeekPanel>
        <WeekPanel id="week-civic" title="At home & have a say" icon={<Landmark size={16} aria-hidden="true" />}>
          {household && (
            <div className="week-action">
              <p className="week-item-title">{household.title}</p>
              <a href={household.href}>{household.action}</a>
              <p>{household.description}</p>
            </div>
          )}
          {civic ? (
            <div className="week-action">
              <Link className="week-item-title" href={`/deadline/${civic.id}`}>{civic.title}</Link>
              <p>Due <time dateTime={civic.deadline_at}>{formatBriefingDate(civic.deadline_at)}</time></p>
              {civicAction && <a href={civicAction.href}>{civicAction.label}</a>}
            </div>
          ) : (
            <Link href="/services/council">Council and ways to have a say</Link>
          )}
        </WeekPanel>
      </div>
    </section>
  );
}
