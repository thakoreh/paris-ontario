import Link from "next/link";
import { publicRouteMetadata } from "@/lib/seo";

export const metadata = publicRouteMetadata({
  title: "Where to eat and shop in Paris, Ontario",
  description:
    "Find sit-down restaurants, cafés, bakeries, independent shops and an indoor market in Paris, Ontario, with addresses and links to check before you go.",
  path: "/explore/places",
});

type Place = {
  name: string;
  address: string;
  note: string;
  url: string;
  opening?: { label: string; source: string };
};

const sections: readonly { id: string; title: string; places: readonly Place[] }[] = [
  {
    id: "restaurants",
    title: "Sit-down meals",
    places: [
      {
        name: "Juniper Dining Co.",
        address: "7 Grand River St N",
        note: "A French-inspired dinner spot, with a menu drawing on Lyon’s cooking.",
        url: "https://www.juniperdiningco.ca/",
      },
      {
        name: "Il Posto Giusto Ristorante e Bakeria",
        address: "91 Grand River St N",
        note: "Go for an Italian dinner, or stop in for cannoli and baked treats.",
        url: "https://ilpostogiusto.ca/",
        opening: {
          label: "Grand opening: May 2026",
          source: "https://www.granthaven.com/post/new-italian-eatery-brings-more-flavour-to-downtown-paris",
        },
      },
      {
        name: "Tora Sushi",
        address: "3 Elm St, Unit 4",
        note: "Sushi and Japanese and Korean dishes.",
        url: "https://www.torasushi.ca/",
      },
    ],
  },
  {
    id: "coffee-and-bakeries",
    title: "Coffee & bakeries",
    places: [
      {
        name: "Dog-Eared Café",
        address: "121 Grand River St N",
        note: "Pick up a coffee and browse the second-hand books.",
        url: "https://www.dogearedcafe.ca/",
      },
      {
        name: "Paris Bakery",
        address: "81 Grand River St N",
        note: "Look for hand-rolled bagels and sandwiches on house bread.",
        url: "https://www.parisbakery.ca/",
      },
    ],
  },
  {
    id: "shops-and-market",
    title: "Shops & market",
    places: [
      {
        name: "Chocolate Sensations",
        address: "89 Grand River St N",
        note: "Browse handmade chocolates and fudge for a treat or a gift.",
        url: "https://www.chocolatesensations.ca/pages/paris",
      },
      {
        name: "One Sixty One",
        address: "77 Grand River St N",
        note: "A stop for cards and gifts from Canadian makers.",
        url: "https://onesixtyone.ca/",
      },
      {
        name: "Riverside Bookshelf",
        address: "32A Dundas St W",
        note: "An independent bookstore that also hosts local literary events.",
        url: "https://www.riversidebookshelf.com/contact",
      },
      {
        name: "The Paris Wincey Mills Co.",
        address: "31 Mechanic St",
        note: "An indoor market hall with local vendors and places to grab a bite. Check individual vendor hours.",
        url: "https://winceymills.ca/directory/",
      },
    ],
  },
];

function directions(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${address}, Paris, Ontario, Canada`,
  )}`;
}

export default function Page() {
  return (
    <div className="page-wrap revamp-page">
      <p className="section-kicker">Places to try</p>
      <h1>Where to eat and shop in Paris</h1>
      <p>
        Find a dinner spot, a coffee break or a local shop to browse. These are
        a few editorial picks, not rankings or a complete directory.
      </p>
      <nav aria-label="Places by category" className="action-row explore-chips">
        {sections.map(({ id, title }) => (
          <a key={id} className="button outline" href={`#${id}`}>{title}</a>
        ))}
      </nav>
      <p>
        Listings checked December 17, 2026. Confirm hours, menus and holiday
        schedules with the business before heading out.
      </p>
      {sections.map(({ id, title, places }) => (
        <section key={id} aria-labelledby={id}>
          <h2 id={id}>{title}</h2>
          <div className="explore-grid">
            {places.map(({ name, address, note, url, opening }) => (
              <article key={name} className="panel explore-entry">
                <h3>{name}</h3>
                <p>{address} · Paris, Ontario</p>
                <p>{note}</p>
                {opening && (
                  <p>{opening.label} · <a className="text-link" href={opening.source}>Paris Independent</a></p>
                )}
                <div className="action-row">
                  <a className="text-link" href={url} aria-label={`Official site for ${name}`}>Official site</a>
                  <a className="text-link" href={directions(address)} aria-label={`Directions to ${name}`}>Directions</a>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
      <section aria-labelledby="more-places">
        <h2 id="more-places">Keep exploring</h2>
        <div className="action-row">
          <Link className="button outline" href="/explore/visiting">Plan a visit</Link>
          <a className="button outline" href="https://downtownparis.ca/visiting-us/">Downtown Paris BIA directory and parking</a>
        </div>
      </section>
    </div>
  );
}
