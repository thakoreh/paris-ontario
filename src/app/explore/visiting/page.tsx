import Link from "next/link";
import { visitingEntries } from "@/lib/explore-content";
import { ExploreEntryCard } from "@/components/explore-entry";
import { publicRouteMetadata } from "@/lib/seo";

export const metadata = publicRouteMetadata({
  title: "Plan a visit to Paris, Ontario",
  description: "Three easy ways to spend time in Paris, Ontario: a first downtown visit, a rainy-day outing, or a weekend walk with local events.",
  path: "/explore/visiting",
});

export default function Page() {
  return (
    <div className="page-wrap revamp-page">
      <p className="section-kicker">Visitor guide</p>
      <h1>Plan a visit to Paris, Ontario</h1>
      <p>Spend some time downtown, duck indoors, or pair a walk with something happening in town.</p>
      <section aria-labelledby="visitor-plans">
        <h2 id="visitor-plans">Three ways to spend your day</h2>
        <div className="explore-grid">
          <article className="panel explore-entry">
            <h3>First time downtown</h3>
            <p>Start with a wander along Grand River Street North. Pick a coffee, lunch or shopping stop from our local places guide, then leave time to explore the side streets.</p>
            <Link className="text-link" href="/explore/places">Where to eat and shop</Link>
            <p>Driving in? Check the BIA parking map and follow posted signs.</p>
            <a className="text-link" href="https://downtownparis.ca/visiting-us/">Downtown BIA visitor guide and parking map</a>
          </article>
          <article className="panel explore-entry">
            <h3>Rainy-day outing</h3>
            <p>Start at the Paris Branch library, 12 William Street. Check holiday hours before heading out, then pick somewhere downtown to eat or browse.</p>
            <a className="text-link" href="https://brantlibrary.ca/about/hours-locations">Check Paris Branch hours</a>
            <Link className="text-link" href="/events">Look for local programs and events</Link>
          </article>
          <article className="panel explore-entry">
            <h3>A weekend walk and an event</h3>
            <p>In winter, try the Lions Park loop from the playground along the Nith River and around the baseball diamonds. Check conditions before going, then see what’s listed for your dates.</p>
            <a className="text-link" href="https://www.brant.ca/recreation-and-parks/outdoor-courts-sports-and-trails/winter-outdoor-activities/">County winter walking guide</a>
            <Link className="text-link" href="/events?when=weekend">Browse weekend events</Link>
          </article>
        </div>
      </section>
      <section aria-labelledby="visitor-resources">
        <h2 id="visitor-resources">Parking, dining and more local guides</h2>
        <div className="explore-grid">
          {visitingEntries.map((entry) => (
            <ExploreEntryCard key={entry.id} entry={entry} headingLevel={3} />
          ))}
        </div>
      </section>
      <Link className="button outline" href="/explore">Explore Paris</Link>
    </div>
  );
}
