import Link from "next/link";
import { ArrowUpRight, MapPin, Navigation } from "lucide-react";
import { PageIntro } from "@/components/page-intro";
import { publicRouteMetadata } from "@/lib/seo";

export const metadata = publicRouteMetadata({
  title: "Where to eat and shop in Paris, Ontario",
  description:
    "Find sit-down restaurants, riverside patios, cafés, bakeries, independent shops and an indoor market in Paris, Ontario, with addresses, cuisines and links to check before you go.",
  path: "/explore/places",
});

type Place = {
  name: string;
  address: string;
  note: string;
  url: string;
  cuisine?: string;
  setting?: string;
  opening?: { label: string; source: string };
};

const sections: readonly {
  id: string;
  title: string;
  places: readonly Place[];
}[] = [
  {
    id: "restaurants",
    title: "Sit-down meals",
    places: [
      {
        name: "Juniper Dining Co.",
        address: "7 Grand River St N",
        note: "A French-inspired dinner spot, with a menu drawing on Lyon’s cooking.",
        url: "https://www.juniperdiningco.ca/",
        cuisine: "French bistro, inspired by the bouchons of Lyon",
        setting: "Patio with a view over the Grand River",
      },
      {
        name: "Il Posto Giusto Ristorante e Bakeria",
        address: "91 Grand River St N",
        note: "Go for an Italian dinner, or stop in for cannoli and baked treats.",
        url: "https://ilpostogiusto.ca/",
        cuisine: "Italian restaurant and bakery",
        opening: {
          label: "Grand opening: May 2026",
          source:
            "https://www.granthaven.com/post/new-italian-eatery-brings-more-flavour-to-downtown-paris",
        },
      },
      {
        name: "Tora Sushi",
        address: "3 Elm St, Unit 4",
        note: "Sushi and Japanese and Korean dishes.",
        url: "https://www.torasushi.ca/",
        cuisine: "Japanese and Korean",
      },
    ],
  },
  {
    id: "riverside",
    title: "Riverside tables and patios",
    places: [
      {
        name: "2 Rivers",
        address: "25 Grand River St N",
        note: "A Southern smokehouse where the Nith meets the Grand, with live music on Friday and Saturday evenings.",
        url: "https://2riversrestaurant.com/",
        cuisine: "Smoked barbecue and Southern comfort food",
        setting: "Riverside patio at the river junction",
      },
      {
        name: "Capeesh Craft Kitchen & Cellar",
        address: "59 Grand River St N",
        note: "Handmade pastas, pizzas and Italian-American plates in the middle of the strip.",
        url: "https://capeeshparis.com/",
        cuisine: "Italian-American",
        setting: "Patios overlooking the Grand River",
      },
      {
        name: "Stillwaters Plate and Pour",
        address: "61 Grand River St N",
        note: "A bar and grill known for its two-level rooftop patio, the highest table in the town centre.",
        url: "https://www.stillwatersplateandpour.ca/",
        cuisine: "Canadian bar and grill",
        setting: "Two-level rooftop patio over the Grand River",
      },
      {
        name: "The Cobblestone Public House",
        address: "111 Grand River St N",
        note: "A gastropub at the north end of the strip, pouring local draught since 2008.",
        url: "https://www.cobblestonepub.ca/",
        cuisine: "Gastropub",
        setting: "Riverside patio",
      },
      {
        name: "The Paris Beer Company",
        address: "31 Mechanic St",
        note: "Paris's first taproom brewery, inside the Wincey Mills, with a scratch kitchen and a patio over the Nith River and Lions Park.",
        url: "https://parisbrewing.com/",
        cuisine: "Brewpub and scratch kitchen",
        setting: "Patio and biergarten overlooking the Nith River",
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
        note: "Pick up a coffee and browse the second-hand books. The café flooded in early November 2026 and has reopened; check its site before you go.",
        url: "https://www.dogearedcafe.ca/",
        cuisine: "Café inside a second-hand bookshop",
        setting: "River view from the back of the shop",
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

function PlacesStructuredData() {
  const restaurants = sections.flatMap((section) =>
    section.places.filter((place) => place.cuisine),
  );
  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Places to eat in Paris, Ontario",
    itemListElement: restaurants.map((place, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Restaurant",
        name: place.name,
        url: place.url,
        servesCuisine: place.cuisine,
        address: {
          "@type": "PostalAddress",
          streetAddress: place.address,
          addressLocality: "Paris",
          addressRegion: "ON",
          addressCountry: "CA",
        },
      },
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

function directions(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${address}, Paris, Ontario, Canada`,
  )}`;
}

export default function Page() {
  return (
    <div className="page-wrap revamp-page companion-places">
      <PlacesStructuredData />
      <PageIntro section="Places to try" title="Where to eat and shop in Paris">
        Find a dinner spot, a coffee break or a local shop to browse. These are
        a few editorial picks, not rankings or a complete directory.
      </PageIntro>
      <nav aria-label="Places by category" className="action-row explore-chips">
        {sections.map(({ id, title }) => (
          <a key={id} className="button outline" href={`#${id}`}>
            {title}
          </a>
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
            {places.map(
              ({ name, address, note, url, cuisine, setting, opening }) => (
                <article key={name} className="panel explore-entry">
                  <h3>{name}</h3>
                  <p className="companion-place-address">
                    <MapPin size={16} aria-hidden="true" /> {address} · Paris,
                    Ontario
                  </p>
                  <p>{note}</p>
                  {cuisine && <p>{cuisine}</p>}
                  {setting && <p>{setting}</p>}
                  {opening && (
                    <p>
                      {opening.label} ·{" "}
                      <a className="text-link" href={opening.source}>
                        Paris Independent
                      </a>
                    </p>
                  )}
                  <div className="action-row companion-place-actions">
                    <a
                      className="button outline"
                      href={url}
                      aria-label={`Official site for ${name}`}
                    >
                      Official site{" "}
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                    <a
                      className="button outline"
                      href={directions(address)}
                      aria-label={`Directions to ${name}`}
                    >
                      Directions <Navigation size={16} aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ),
            )}
          </div>
        </section>
      ))}
      <section aria-labelledby="more-places">
        <h2 id="more-places">Keep exploring</h2>
        <div className="action-row">
          <Link className="button outline" href="/explore/visiting">
            Plan a visit
          </Link>
          <a
            className="button outline"
            href="https://downtownparis.ca/visiting-us/"
          >
            Downtown Paris BIA directory and parking
          </a>
        </div>
      </section>
    </div>
  );
}
