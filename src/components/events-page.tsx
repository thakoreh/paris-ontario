"use client";
import React from "react";
import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Notice, Source } from "@/types";
import {
  eventDay,
  eventFilterUrl,
  eventPeriods,
  eventTags,
  parseEventFilters,
  type EventFilters,
} from "@/lib/events";
import {
  filterParisEventListings,
  parisEventCoverage,
  parisEventListings,
  type ParisEventListing,
} from "@/lib/paris-events";
import { parisEventOrganizers } from "@/data/reviewed-paris-events";
import { eventsFallback, officialEventCalendars } from "@/data/events-fallback";
import { ContributionLink } from "@/components/contribution-link";
import { PageIntro } from "./page-intro";
import { EventStructuredData } from "./structured-data";
const dateLabel = (value: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    dateStyle: "long",
  }).format(new Date(value));
const timeLabel = (value: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    timeStyle: "short",
  }).format(new Date(value));
export function EventsPage({
  notices,
  sources,
  unavailable,
  now,
  weekend,
}: {
  notices: Notice[];
  sources: Source[];
  unavailable: boolean;
  now: string;
  weekend?: React.ReactNode;
}) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const filters = parseEventFilters(new URLSearchParams(params.toString()));
  const update = (next: EventFilters) =>
    router.replace(
      eventFilterUrl(path, new URLSearchParams(params.toString()), next),
      { scroll: false },
    );
  const query = (params.get("q") || "").trim();
  const date = new Date(now);
  const coverage = parisEventCoverage(date, unavailable);
  const items = filterParisEventListings(notices, filters, date).filter(
    ({ notice }) =>
      `${notice.title} ${notice.summary} ${notice.address_text || ""}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const groups = new Map<string, ParisEventListing[]>();
  items.forEach((item) => {
    const day = eventDay(item.notice.start_at!);
    groups.set(day, [...(groups.get(day) || []), item]);
  });
  const clear = () => {
    const next = new URLSearchParams(params.toString());
    next.delete("q");
    router.replace(eventFilterUrl(path, next, { when: "month", tags: [] }), {
      scroll: false,
    });
  };
  return (
    <div className="page-wrap events-page">
      <PageIntro section="Events" title="What’s on">
        Find things to do across Paris, Ontario. These selected listings cover
        the town and are not limited to your saved area.
      </PageIntro>
      <div className="edition-filter-box">
        <form
          className="event-search"
          action={path}
          onSubmit={(e) => {
            e.preventDefault();
            const next = new URLSearchParams(params.toString());
            const value = String(
              new FormData(e.currentTarget).get("q") || "",
            ).trim();
            if (value) next.set("q", value);
            else next.delete("q");
            router.replace(eventFilterUrl(path, next, filters), {
              scroll: false,
            });
          }}
        >
          <label htmlFor="event-search">Search events</label>
          <input
            key={query}
            id="event-search"
            name="q"
            type="search"
            defaultValue={query}
          />
          <button className="button" type="submit" aria-label="Search events">
            <Search size={20} />
          </button>
        </form>
        <div className="event-chips" role="group" aria-label="When">
          {Object.entries(eventPeriods).map(([when, label]) => (
            <button
              key={when}
              aria-pressed={filters.when === when}
              onClick={() =>
                update({ ...filters, when: when as EventFilters["when"] })
              }
            >
              {label}
            </button>
          ))}
        </div>
        <div className="event-chips" role="group" aria-label="Event tags">
          {eventTags.map((tag) => (
            <button
              key={tag}
              aria-pressed={filters.tags.includes(tag)}
              onClick={() =>
                update({
                  ...filters,
                  tags: filters.tags.includes(tag)
                    ? filters.tags.filter((t) => t !== tag)
                    : [...filters.tags, tag],
                })
              }
            >
              {tag[0].toUpperCase() + tag.slice(1)}
            </button>
          ))}
        </div>
      </div>
      <p className="muted" aria-live="polite">
        {unavailable
          ? "The published feed is unavailable. We may still have recently reviewed organizer listings."
          : coverage.state === "stale"
            ? "Our organizer listings need another check. Use the official calendars for the latest."
            : "Coverage is partial. Confirm the schedule with the organizer before heading out."}
        {coverage.reviewedAt && (
          <>
            {" "}
            Organizer listings reviewed{" "}
            <time dateTime={coverage.reviewedAt}>
              {dateLabel(coverage.reviewedAt)}
            </time>
            .
          </>
        )}
      </p>
      {items.length === 0 && (
        <section className="panel">
          <h2>
            {query || filters.tags.length
              ? "No verified listings match these filters"
              : "No verified listings for this period"}
          </h2>
          <p>
            Events may still be happening. Check{" "}
            <a href={coverage.calendarHref}>Paris Branch library programs</a> or{" "}
            <a href={parisEventOrganizers.countySkating.calendar}>
              County recreation and skate schedules
            </a>
            .
          </p>
          {(filters.when !== "month" || query || filters.tags.length > 0) && (
            <button className="button" onClick={clear}>
              {query || filters.tags.length
                ? "Clear filters and see next 30 days"
                : "See next 30 days"}
            </button>
          )}
        </section>
      )}
      {Array.from(groups, ([day, events]) => (
        <section key={day}>
          <h2 className="event-date">{dateLabel(`${day}T12:00:00Z`)}</h2>
          {events.map(({ notice: n, href, sourceLabel, action }) => (
            <article className="panel event-card" key={n.id}>
              <h3>
                <a href={href}>{n.title}</a>
              </h3>
              <p>
                <time dateTime={n.start_at!}>{timeLabel(n.start_at!)}</time>
                {n.end_at && eventDay(n.end_at) === eventDay(n.start_at!) && (
                  <>
                    {" "}
                    – <time dateTime={n.end_at}>{timeLabel(n.end_at)}</time>
                  </>
                )}
                {" ET · "}
                {n.address_text || "Venue: see organizer listing"} ·{" "}
                {n.tags_json.includes("free")
                  ? "Free"
                  : "Cost: check organizer"}
              </p>
              {n.summary && <p>{n.summary}</p>}
              <p className="muted">
                <a href={n.official_url}>
                  {sourceLabel ||
                    sources.find((s) => s.id === n.source_id)?.name ||
                    "Organizer source"}
                </a>{" "}
                · checked{" "}
                <time dateTime={n.verified_at!}>
                  {dateLabel(n.verified_at!)}
                </time>
              </p>
              <div className="event-actions">
                <a className="button" href={n.official_url}>
                  {sourceLabel ? action : "Check organizer details"}
                </a>
                <a
                  className="button"
                  href={`/api/calendar/${encodeURIComponent(n.id)}`}
                >
                  Add to calendar
                </a>
                {n.address_text && (
                  <a
                    className="button"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(n.address_text)}`}
                  >
                    Map to venue
                  </a>
                )}
              </div>
              <EventStructuredData notice={n} />
            </article>
          ))}
        </section>
      ))}
      {weekend && <div className="companion-weekend">{weekend}</div>}
      <section>
        <h2>Official calendars</h2>
        {officialEventCalendars.map((entry) => (
          <article className="panel" key={entry.title}>
            <h3>
              <a href={entry.source_url}>{entry.title}</a>
            </h3>
            <p>{entry.description}</p>
            <p>Reviewed {entry.reviewed_at}</p>
          </article>
        ))}
      </section>
      {parisEventListings(notices, date).length === 0 && (
        <section>
          <h2>Always in Paris</h2>
          {eventsFallback.map((entry) => (
            <article className="panel" key={entry.title}>
              <h3>
                <a href={entry.source_url}>{entry.title}</a>
              </h3>
              <p>{entry.description}</p>
              <p>Reviewed {entry.reviewed_at}</p>
            </article>
          ))}
        </section>
      )}
      <ContributionLink kind="event" />
    </div>
  );
}
