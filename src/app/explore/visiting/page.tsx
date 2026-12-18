import Link from "next/link";
import { ExploreEntryCard } from "@/components/explore-entry";
import { WeekendEvents } from "@/components/weekend-events";
import { visitingEntries } from "@/lib/explore-content";
import { loadParisEventData } from "@/lib/load-paris-events";
import { publicRouteMetadata } from "@/lib/seo";
import {
  driveTimes,
  itineraries,
  parkingLots,
  visitorCheckedAt,
  visitorFaqs,
  visitorHighlights,
  visitorSources,
  washrooms,
} from "@/data/visitor-content";

export const dynamic = "force-dynamic";
export const metadata = publicRouteMetadata({
  title: "Visiting Paris, Ontario: things to do, Penman’s Dam, dining and parking",
  description:
    "Plan a visit to Paris, Ontario: Penman’s Dam, downtown dining and shops on Grand River Street North, the Wincey Mills market, parking, washrooms, drive times and half and full day itineraries.",
  path: "/explore/visiting",
});

function FaqStructuredData() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: visitorFaqs.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export default async function VisitingPage() {
  const now = new Date();
  const { notices } = await loadParisEventData(now);
  return (
    <div className="page-wrap revamp-page">
      <FaqStructuredData />
      <p className="section-kicker">Visiting Paris</p>
      <h1>Plan a visit to Paris, Ontario</h1>
      <p>
        Paris is a small town where the Nith River meets the Grand, about 20
        minutes from Brantford and 30 from Cambridge. Most people spend 3 to
        5 hours here: a wander down Grand River Street North, a meal by the
        river, and Penman&apos;s Dam. This page pulls the trip together: what to
        see, where to eat, where to park, and what is on while you are here.
      </p>
      <nav aria-label="Plan your visit" className="action-row explore-chips">
        <a className="button outline" href="#highlights">
          Highlights
        </a>
        <a className="button outline" href="#this-weekend">
          This weekend
        </a>
        <a className="button outline" href="#itineraries">
          Itineraries
        </a>
        <a className="button outline" href="#getting-here">
          Parking and getting here
        </a>
        <a className="button outline" href="#visitor-faq">
          Visitor questions
        </a>
      </nav>

      <section aria-labelledby="highlights">
        <h2 id="highlights">The highlights</h2>
        <div className="explore-grid">
          {visitorHighlights.map((highlight) => (
            <article className="panel explore-entry" key={highlight.id}>
              <h3>{highlight.title}</h3>
              <p>{highlight.description}</p>
              {highlight.href.startsWith("/") ? (
                <Link className="text-link" href={highlight.href}>
                  {highlight.linkLabel}
                </Link>
              ) : (
                <a className="text-link" href={highlight.href}>
                  {highlight.linkLabel}
                </a>
              )}
            </article>
          ))}
        </div>
      </section>

      <WeekendEvents notices={notices} now={now} />

      <section aria-labelledby="eat-and-drink">
        <h2 id="eat-and-drink">Eat and drink downtown</h2>
        <p>
          Grand River Street North does the heavy lifting: a French bistro, an
          Italian bakery restaurant, sushi, a bookshop café and a bakery on
          one strip, most with patios facing the river, plus the Wincey Mills
          market hall and the Paris Beer Company on Mechanic Street. The full
          shortlist, with addresses and official links, is on the places page.
        </p>
        <p>
          <Link className="button outline" href="/explore/places">
            Where to eat and shop in Paris
          </Link>
        </p>
      </section>

      <section aria-labelledby="itineraries">
        <h2 id="itineraries">Two ways to spend the day</h2>
        <div className="explore-grid">
          {itineraries.map((itinerary) => (
            <article className="panel explore-entry" key={itinerary.id}>
              <h3>{itinerary.title}</h3>
              <p>{itinerary.summary}</p>
              <ul>
                {itinerary.stops.map((stop) => (
                  <li key={stop.time}>
                    <strong>{stop.time}:</strong> {stop.text}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <p>
          On now in December: the dam is lit every evening, downtown shops are
          dressed for the season, and holiday public skates run at the Brant
          Sports Complex. Dates and times are on the{" "}
          <Link className="text-link" href="/events">
            events page
          </Link>
          .
        </p>
      </section>

      <section aria-labelledby="getting-here">
        <h2 id="getting-here">Parking, washrooms and getting here</h2>
        <h3>Parking</h3>
        <p>
          Downtown parking is free. Municipal lots and street parking carry no
          charge; downtown street spaces are time limited, three hours in the
          core, and some signed spaces are reserved for resident permit
          holders, so read the signs where you stop. The Downtown BIA keeps a{" "}
          <a className="text-link" href="https://downtownparis.ca/visiting-us/">
            visitor guide and parking map
          </a>
          . Downtown reconstruction is under way and can close individual
          spaces; check the{" "}
          <Link className="text-link" href="/roads">
            roads page
          </Link>{" "}
          for current closures.
        </p>
        <ul>
          {parkingLots.map((lot) => (
            <li key={lot.name}>
              <strong>{lot.name}:</strong> {lot.detail}
            </li>
          ))}
        </ul>
        <h3>Public washrooms</h3>
        <p>From the County of Brant&apos;s public washroom list:</p>
        <ul>
          {washrooms.map((room) => (
            <li key={room.name}>
              <strong>
                {room.name}, {room.address}:
              </strong>{" "}
              {room.detail}
            </li>
          ))}
        </ul>
        <h3>Getting here</h3>
        <ul>
          {driveTimes.map((drive) => (
            <li key={drive.from}>
              <strong>From {drive.from}:</strong> {drive.detail}
            </li>
          ))}
        </ul>
        <p>
          There is no passenger rail service to Paris; the nearest VIA Rail
          station is Brantford.{" "}
          <a
            className="text-link"
            href="https://www.brant.ca/roads-parking-and-public-transit/brant-transit/"
          >
            Brant Transit
          </a>{" "}
          is a pre-booked shared ride service rather than a fixed route bus.
        </p>
      </section>

      <section aria-labelledby="visitor-faq">
        <h2 id="visitor-faq">Visitor questions</h2>
        {visitorFaqs.map((faq) => (
          <div key={faq.question}>
            <h3>{faq.question}</h3>
            <p>{faq.answer}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="official-guides">
        <h2 id="official-guides">Official guides and resources</h2>
        <div className="explore-grid">
          {visitingEntries.map((entry) => (
            <ExploreEntryCard entry={entry} key={entry.id} />
          ))}
        </div>
      </section>

      <section aria-labelledby="visitor-sources">
        <h2 id="visitor-sources">Sources</h2>
        <p>
          Facts on this page were checked on{" "}
          <time dateTime={visitorCheckedAt}>December 17, 2026</time> against:
        </p>
        <ul>
          {visitorSources.map((source) => (
            <li key={source.url}>
              <a className="text-link" href={source.url}>
                {source.title}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
