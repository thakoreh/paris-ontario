// Visitor content for the Paris visitor hub and Penman's Dam page.
// Every factual claim below was checked against the cited source on the
// checked date. Do not add hours, prices or event details without a source.
export const visitorCheckedAt = "2026-12-17";

export type VisitorHighlight = {
  id: string;
  title: string;
  description: string;
  href: string;
  linkLabel: string;
};

export const visitorHighlights: VisitorHighlight[] = [
  {
    id: "penmans-dam",
    title: "Penman's Dam",
    description:
      "The town's signature sight: a curved dam built in 1918 to power the Penman textile mills, now a waterfall viewpoint in Penmans Dam Park on Willow Street. It is lit in the evening, and paddlers portage around it on the park boardwalk.",
    href: "/explore/visiting/penmans-dam",
    linkLabel: "Plan a dam visit",
  },
  {
    id: "downtown",
    title: "Grand River Street North",
    description:
      "The downtown strip: independent shops, riverside restaurant patios and the Cobblestone Common river viewpoint, all within a few walkable blocks between the William Street bridge and Mechanic Street.",
    href: "/explore/places",
    linkLabel: "Where to eat and shop",
  },
  {
    id: "wincey-mills",
    title: "Paris Wincey Mills",
    description:
      "An 1889 mill on Mechanic Street turned indoor market hall, with local food vendors, a coffee bar and the Paris Beer Company taproom and patio at the back.",
    href: "/explore/places",
    linkLabel: "See the market listing",
  },
  {
    id: "lions-park",
    title: "Lions Park",
    description:
      "The town's big green space on Laurel Street, along the Nith River: playgrounds, picnic areas, a splash pad and pool in summer, washrooms, and walking loops that connect back to downtown over the river.",
    href: "https://www.brant.ca/media-manager/media-pages/parks-and-facilities-pf/paris-lions-park/",
    linkLabel: "County park page",
  },
  {
    id: "rail-trail",
    title: "Cambridge to Paris Rail Trail",
    description:
      "A gentle former rail bed along the Grand River between Paris and Cambridge, about 18 km each way. Ride it, or walk the first stretch from the Paris trailhead and turn back when you like.",
    href: "/explore/trails",
    linkLabel: "Trail guide",
  },
  {
    id: "events",
    title: "What is on while you are here",
    description:
      "Library programs, public skates, markets and downtown events, listed with dates, times and sources, plus the official calendars the town's organizers publish.",
    href: "/events",
    linkLabel: "Browse events",
  },
];

export type ItineraryStop = { time: string; text: string };
export type Itinerary = {
  id: string;
  title: string;
  summary: string;
  stops: ItineraryStop[];
};

export const itineraries: Itinerary[] = [
  {
    id: "half-day",
    title: "A half day (about 3 hours)",
    summary:
      "The classic first visit: downtown, coffee, the dam, and a table by the river. Rough timings; Paris rewards lingering.",
    stops: [
      {
        time: "Start",
        text: "Park in a downtown municipal lot and start on Grand River Street North. Browse the shops and take in the river from Cobblestone Common.",
      },
      {
        time: "First hour",
        text: "Coffee and the used book shelves at the Dog-Eared Café, or a bakery stop on the strip.",
      },
      {
        time: "Second hour",
        text: "Walk or drive to Penmans Dam Park on Willow Street for the dam viewpoint and boardwalk. It is roughly a 15 minute walk from downtown, or a few minutes by car.",
      },
      {
        time: "Last hour",
        text: "Lunch on a riverside patio on Grand River Street North, or a pint at the Paris Beer Company in the Wincey Mills.",
      },
    ],
  },
  {
    id: "full-day",
    title: "A full day",
    summary:
      "Add the outdoors: a trail ride or a park loop in the morning, the market at midday, downtown in the afternoon, and the dam lit up at dusk.",
    stops: [
      {
        time: "Morning",
        text: "Ride or walk the Cambridge to Paris Rail Trail, or loop Lions Park along the Nith River and back over the bridge to downtown.",
      },
      {
        time: "Midday",
        text: "Browse the Paris Wincey Mills market hall on Mechanic Street and eat there, or at the Paris Beer Company patio overlooking Lions Park.",
      },
      {
        time: "Afternoon",
        text: "Grand River Street North for shops and galleries, then coffee. If the library has a program on at 12 William Street, visitors are welcome at most of them.",
      },
      {
        time: "Evening",
        text: "Dinner downtown, then finish at the William Street bridge or Penmans Dam Park to see the dam lit for the night.",
      },
    ],
  },
];

export const parkingLots: { name: string; detail: string }[] = [
  {
    name: "Cenotaph lot (Municipal Lot #3)",
    detail: "2 Grand River Street North, at the top of the downtown strip.",
  },
  {
    name: "Mechanic Street lots",
    detail:
      "Municipal Lot #11 at 28 Mechanic Street, and the lot at 27 to 31 Mechanic Street beside the Wincey Mills.",
  },
  {
    name: "Downtown BIA lot",
    detail: "Behind the BIA office, between Grand River Street North and Broadway Street West.",
  },
  {
    name: "Paris Dam lot",
    detail: "At the top of Elm Street near the river, the closest lot to Penman's Dam.",
  },
  {
    name: "Lions Park lot",
    detail: "70 Laurel Street, at the south end of Lions Park.",
  },
];

export const washrooms: { name: string; address: string; detail: string }[] = [
  {
    name: "County of Brant Paris Customer Service Office",
    address: "66 Grand River Street North",
    detail: "Outside access via Lisa's Way. Accessible. Daily 8:00 am to 8:00 pm.",
  },
  {
    name: "Paris Branch library",
    address: "12 William Street",
    detail: "Accessible. Open during library hours.",
  },
  {
    name: "Syl Apps Community Centre",
    address: "51 William Street",
    detail: "Accessible. Open daily.",
  },
  {
    name: "Lions Park Amphitheatre",
    address: "60 Laurel Street",
    detail: "Accessible. Seasonal, Victoria Day to Thanksgiving.",
  },
  {
    name: "Brant Sports Complex",
    address: "944 Powerline Road",
    detail: "Accessible. Open daily.",
  },
];

export const driveTimes: { from: string; detail: string }[] = [
  {
    from: "Brantford",
    detail: "About 15 to 20 minutes north on Highway 24 (Paris Road).",
  },
  {
    from: "Cambridge",
    detail: "About 30 minutes south on Highway 24.",
  },
  {
    from: "Hamilton",
    detail: "About 40 minutes via Highway 403 west, then Highway 24 north.",
  },
  {
    from: "Toronto",
    detail:
      "About 1 hour 15 minutes via Highway 401 to Highway 24 south at Cambridge, or Highway 403 through Hamilton. Traffic can add a lot on summer weekends.",
  },
];

export const visitorFaqs: { question: string; answer: string }[] = [
  {
    question: "How long should I spend in Paris, Ontario?",
    answer:
      "Most people spend 3 to 5 hours: downtown, a meal, and the dam fill a half day comfortably. Plan a full day if you paddle the Grand River or ride the rail trail.",
  },
  {
    question: "Where do I park downtown, and is parking free?",
    answer:
      "Downtown municipal lots and street parking are free. Downtown street spaces are time limited, three hours in the core, and some signed spaces are reserved for resident permit holders, so check the signs where you stop. The Cenotaph lot at 2 Grand River Street North and the Mechanic Street lots are the easiest starts.",
  },
  {
    question: "Can I get to Paris by train or bus?",
    answer:
      "There is no passenger rail service to Paris; the nearest VIA Rail station is Brantford. Brant Transit is a pre-booked shared ride service, not a walk-up bus, so most visitors drive.",
  },
  {
    question: "Where are the public washrooms?",
    answer:
      "The County lists public washrooms at its Paris Customer Service Office (66 Grand River Street North, daily 8 am to 8 pm), the Paris Branch library on William Street, the Syl Apps Community Centre, Lions Park in season, and the Brant Sports Complex. All of them are listed as accessible.",
  },
  {
    question: "Can I bring my dog?",
    answer:
      "Leashed dogs are welcome on the rail trail and in Lions Park. Some downtown patios welcome dogs; ask the restaurant first. Ontario rules keep dogs out of indoor food areas, service dogs excepted.",
  },
  {
    question: "What is there for kids?",
    answer:
      "Lions Park has playgrounds and, in summer, a splash pad and the Paris Community Pool. The Paris Branch library runs family programs visitors can join, and the Brant Sports Complex runs public skates through the winter.",
  },
  {
    question: "Is downtown Paris accessible?",
    answer:
      "The rebuilt Grand River Street North has new sidewalks and accessible parking spaces, and the County lists accessible washrooms at several downtown buildings. Grand River Street slopes down toward the river, and the rail trail is a former rail bed with gentle grades.",
  },
  {
    question: "When is Penman's Dam lit?",
    answer:
      "The dam is lit each evening at dusk, a community project led by the Paris Firefighter's Club. The best views are from the William Street bridge and Penmans Dam Park.",
  },
];

export const visitorSources = [
  {
    title: "County of Brant public washrooms",
    url: "https://www.brant.ca/community-and-support/public-washrooms/",
  },
  {
    title: "County of Brant parking and BIA permit lots",
    url: "https://www.brant.ca/bylaws-and-animal-services/parking/",
  },
  {
    title: "County of Brant, Paris Lions Park",
    url: "https://www.brant.ca/media-manager/media-pages/parks-and-facilities-pf/paris-lions-park/",
  },
  {
    title: "Grand River Conservation Authority",
    url: "https://www.grandriver.ca/",
  },
  {
    title: "Brant Transit",
    url: "https://www.brant.ca/roads-parking-and-public-transit/brant-transit/",
  },
];
