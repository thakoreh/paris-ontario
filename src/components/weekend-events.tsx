import Link from "next/link";
import { weekendEventListings } from "@/lib/paris-events";
import type { Notice } from "@/types";
import { EventStructuredData } from "./structured-data";

const dayLabel = (value: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
const timeLabel = (value: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    timeStyle: "short",
  }).format(new Date(value));

/**
 * "This weekend in Paris": Friday to Sunday listings drawn from the same
 * verified event data as /events. When nothing is listed, the block says so
 * plainly and points at the parts of a Paris visit that are always on,
 * rather than padding the weekend with undated filler.
 */
export function WeekendEvents({
  notices,
  now,
  headingId = "this-weekend",
}: {
  notices: Notice[];
  now: Date;
  headingId?: string;
}) {
  const listings = weekendEventListings(notices, now);
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId}>This weekend in Paris</h2>
      {listings.length > 0 ? (
        <>
          <p>
            Dated listings for Friday through Sunday, from the same verified
            sources as the full events page. Confirm details with the organizer
            before heading out.
          </p>
          <div className="explore-grid">
            {listings.map(({ notice: n, href, sourceLabel }) => (
              <article className="panel explore-entry" key={n.id}>
                <h3>
                  <a href={href}>{n.title}</a>
                </h3>
                <p>
                  {dayLabel(n.start_at!)} ·{" "}
                  <time dateTime={n.start_at!}>{timeLabel(n.start_at!)}</time>
                  {" ET · "}
                  {n.address_text || "Venue: see organizer listing"}
                </p>
                {n.summary && <p>{n.summary}</p>}
                <p className="muted">
                  {sourceLabel || "Organizer listing"} · checked{" "}
                  <time dateTime={n.verified_at!}>
                    {new Intl.DateTimeFormat("en-CA", {
                      timeZone: "America/Toronto",
                      dateStyle: "long",
                    }).format(new Date(n.verified_at!))}
                  </time>
                </p>
                <EventStructuredData notice={n} />
              </article>
            ))}
          </div>
          <p>
            <Link className="text-link" href="/events?when=weekend">
              Browse weekend events
            </Link>
          </p>
        </>
      ) : (
        <>
          <p>
            No dated events are listed for this Friday through Sunday yet.
            Weekends fill in as organizers publish, so check again before you
            come.
          </p>
          <p>
            <Link className="text-link" href="/events?when=weekend">
              Browse weekend events
            </Link>
          </p>
          <div className="explore-grid">
            <article className="panel explore-entry">
              <h3>The dam at dusk</h3>
              <p>
                Pair a visit to Penman&apos;s Dam with dinner downtown and the
                William Street bridge view. Check current conditions before
                heading out.
              </p>
              <Link className="text-link" href="/explore/visiting/penmans-dam">
                Penman&apos;s Dam guide
              </Link>
            </article>
            <article className="panel explore-entry">
              <h3>Market and downtown shops</h3>
              <p>
                Explore the Wincey Mills market hall and Grand River Street
                North shops. Check individual business hours, especially on
                holidays.
              </p>
              <Link className="text-link" href="/explore/places">
                Market and downtown listings
              </Link>
            </article>
            <article className="panel explore-entry">
              <h3>Check the official calendars</h3>
              <p>
                Library programs, County skates and downtown events are also
                published on the organizers&apos; own calendars.
              </p>
              <a
                className="text-link"
                href="https://www.brantlibrary.ca/events-calendar"
              >
                Library calendar
              </a>{" "}
              <a className="text-link" href="https://downtownparis.ca/events/">
                Downtown BIA events
              </a>
            </article>
          </div>
        </>
      )}
    </section>
  );
}
