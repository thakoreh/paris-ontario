import Link from "next/link";
import { publicRouteMetadata } from "@/lib/seo";
import { normalizePublicUrl, sitePath } from "@/lib/site";
import { visitorCheckedAt } from "@/data/visitor-content";

export const metadata = publicRouteMetadata({
  title: "Penman’s Dam, Paris Ontario: viewpoint, parking and safety",
  description:
    "Visit Penman’s Dam in Paris, Ontario: the 1918 dam on the Grand River at 116 Willow Street, with a boardwalk viewpoint, paddle portage, picnic benches, evening lighting, parking and low-head dam safety notes.",
  path: "/explore/visiting/penmans-dam",
});

function DamStructuredData() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    name: "Penman&apos;s Dam",
    description:
      "Curved concrete dam built in 1918 across the Grand River in Paris, Ontario, with a public viewpoint and boardwalk in Penmans Dam Park.",
    url: sitePath(normalizePublicUrl(), "/explore/visiting/penmans-dam"),
    address: {
      "@type": "PostalAddress",
      streetAddress: "116 Willow Street",
      addressLocality: "Paris",
      addressRegion: "ON",
      addressCountry: "CA",
    },
    containedInPlace: {
      "@type": "City",
      name: "Paris, Ontario",
    },
    isAccessibleForFree: true,
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export default function PenmansDamPage() {
  return (
    <div className="page-wrap revamp-page">
      <DamStructuredData />
      <p className="section-kicker">Paris landmark</p>
      <h1>Penman&apos;s Dam</h1>
      <p>
        Penman&apos;s Dam is the postcard view of Paris: a curved concrete dam
        across the Grand River at Penmans Dam Park, 116 Willow Street. The
        water drops over the crest in a wide sheet, the railway bridge from
        about 1860 crosses above it, and in the evening the falls are lit.
        It takes ten minutes to see and most visitors stay for half an hour.
      </p>

      <section aria-labelledby="dam-history">
        <h2 id="dam-history">Why it is here</h2>
        <p>
          Penman&apos;s Limited, the woollen and knit goods company that built
          much of industrial Paris, built the dam in 1918 to divert Grand
          River water to power its neighbouring textile mills. The structure
          is about 150 metres long and 3 metres high, with wingwalls tying it
          into both banks. The mills are gone; the dam stayed, and it is now
          the town&apos;s best known landmark.
        </p>
      </section>

      <section aria-labelledby="dam-see">
        <h2 id="dam-see">Seeing the dam</h2>
        <ul>
          <li>
            <strong>From the park:</strong> Penmans Dam Park on Willow Street
            has the closest viewpoint, a boardwalk along the dam, and picnic
            benches.
          </li>
          <li>
            <strong>From the bridge:</strong> the William Street bridge gives
            the wide postcard angle, dam in front and downtown behind you.
          </li>
          <li>
            <strong>In the evening:</strong> the falls are lit each night at
            dusk, a community project led by the Paris Firefighter&apos;s Club.
            Come at blue hour for the best photographs.
          </li>
        </ul>
      </section>

      <section aria-labelledby="dam-paddle">
        <h2 id="dam-paddle">Paddling and the portage</h2>
        <p>
          The dam is a popular Grand River portage point. The Grand River
          Conservation Authority lists shore access and a portage landing on
          the east bank at Penman&apos;s Dam Park: lift out above the dam, follow
          the boardwalk past it, and relaunch below by Elm Street. Check
          river conditions with the{" "}
          <a className="text-link" href="https://www.grandriver.ca/">
            GRCA
          </a>{" "}
          before you go, and treat the dam itself as a hard stop, never a
          ride.
        </p>
      </section>

      <section aria-labelledby="dam-safety">
        <h2 id="dam-safety">Safety: low-head dams are dangerous</h2>
        <p>
          Penman&apos;s Dam is a low-head dam. The water rolling back on itself at
          the base, the boil, can trap swimmers, paddlers and boats, and
          people have drowned at dams that look this calm. Stay on the paths,
          the boardwalk and the marked viewpoints. Do not wade, swim or boat
          in the water immediately below the dam, and keep back from the
          crest. Enjoy it from the bank; that is what the park is for.
        </p>
      </section>

      <section aria-labelledby="dam-parking">
        <h2 id="dam-parking">Parking and getting there</h2>
        <p>
          The park has a small parking lot off Willow Street; it fills on
          summer weekends. The municipal Paris Dam lot at the top of Elm
          Street, near the river, is the closest alternative, and downtown
          lots are a short walk away. Follow posted signs for any time limits
          or restrictions where you stop. From Grand River Street North, the
          park is roughly a 15 minute walk via Willow Street, or a few
          minutes by car.
        </p>
        <p>
          <Link className="text-link" href="/explore/visiting">
            Back to the visitor hub: parking, washrooms and itineraries
          </Link>
        </p>
      </section>

      <section aria-labelledby="dam-sources">
        <h2 id="dam-sources">Sources</h2>
        <p>
          Checked on{" "}
          <time dateTime={visitorCheckedAt}>December 17, 2026</time> against
          the Grand River Conservation Authority&apos;s river access information,
          the Heritage River Inventory entry for the dam, and the community
          lighting coverage cited on the dam&apos;s reference pages.
        </p>
        <ul>
          <li>
            <a className="text-link" href="https://www.grandriver.ca/">
              Grand River Conservation Authority
            </a>
          </li>
          <li>
            <a
              className="text-link"
              href="https://www.brant.ca/community-and-support/public-washrooms/"
            >
              County of Brant visitor information
            </a>
          </li>
        </ul>
      </section>
    </div>
  );
}
