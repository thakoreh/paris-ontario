// Small editor-reviewed snapshots, not a live feed or a complete town calendar.
// See docs/paris-events-operations.md before adding, changing or republishing an occurrence.
export const parisEventOrganizers = {
  library: {
    name: "County of Brant Public Library",
    venue: "Paris Branch, 12 William Street, Paris",
    calendar: "https://www.brantlibrary.ca/events-calendar",
    id: "reviewed-paris-branch",
    hosts: ["www.brantlibrary.ca", "brantlibrary.ca"],
    path: /^\/events-calendar\/paris-programs\/[a-z0-9-]+\/?$/,
  },
  countySkating: {
    name: "County of Brant Recreation",
    venue: "Brant Sports Complex, 944 Powerline Road, Paris",
    calendar: "https://www.brant.ca/recreation-and-parks/explore-popular-programs/ice-skating/",
    id: "reviewed-brant-recreation",
    hosts: ["www.brant.ca", "brant.ca"],
    path: /^\/recreation-and-parks\/explore-popular-programs\/ice-skating\/?$/,
  },
} as const;

export type ParisReviewedEvent = {
  organizer: keyof typeof parisEventOrganizers;
  start: string;
  end: string;
  title: string;
  key: string;
  details: string;
  url: string;
  checkedAt: string;
  reviewBy: string;
  status: "scheduled" | "cancelled";
  tags: readonly ("family" | "free" | "markets" | "outdoors" | "arts")[];
};

const reviewed = {
  checkedAt: "2026-12-14T14:05:00-05:00",
  reviewBy: "2026-12-23T00:00:00-05:00",
  status: "scheduled",
} as const;

// Recheck organizer cancellations before the current review cutoff.
const holidayReviewed = { ...reviewed, checkedAt: "2026-12-15T08:58:00-05:00" } as const;

export const reviewedParisEvents: readonly ParisReviewedEvent[] = [
  { ...reviewed, organizer: "library", key: "english-conversation-circle", title: "English Conversation Circle",
    start: "2026-12-15T10:30:00-05:00", end: "2026-12-15T12:00:00-05:00",
    details: "Practice conversational English with other adults. Children can use the colouring table during the session.",
    url: "https://www.brantlibrary.ca/events-calendar/paris-programs/english-conversation-circle2?id=1797348600-225172", tags: [] },
  { ...reviewed, organizer: "library", key: "slow-stitch", title: "Slow Stitch",
    start: "2026-12-15T14:00:00-05:00", end: "2026-12-15T16:00:00-05:00",
    details: "A Paris Branch sewing session. See the organizer listing for program details.",
    url: "https://brantlibrary.ca/events-calendar/paris-programs/slow-stitch2?id=1797361200-225192", tags: ["arts"] },
  { ...reviewed, organizer: "library", key: "casual-knit-chat", title: "Casual Knit & Chat",
    start: "2026-12-16T18:30:00-05:00", end: "2026-12-16T20:00:00-05:00",
    details: "Bring your knitting to Paris Branch. The library says registration is not required.",
    url: "https://www.brantlibrary.ca/events-calendar/paris-programs/casual-knit-chat2?id=1797463800-225212", tags: ["arts"] },
  { ...reviewed, organizer: "library", key: "mahjong", title: "Mahjong",
    start: "2026-12-17T13:30:00-05:00", end: "2026-12-17T16:00:00-05:00",
    details: "A free drop-in session for new and returning players.",
    url: "https://www.brantlibrary.ca/events-calendar/paris-programs/mahjong2?id=1797532200-225284", tags: ["free"] },
  { ...reviewed, organizer: "library", key: "fiction-writing-drop-in", title: "Fiction Writing Drop-In",
    start: "2026-12-17T17:30:00-05:00", end: "2026-12-17T19:30:00-05:00",
    details: "An evening for writing short fiction, trying prompts and sharing feedback.",
    url: "https://www.brantlibrary.ca/events-calendar/paris-programs/fiction-writing-drop-in?id=1797546600-225597", tags: ["arts"] },
  { ...reviewed, organizer: "countySkating", key: "free-holiday-skate", title: "Free holiday public skate",
    start: "2026-12-21T09:30:00-05:00", end: "2026-12-21T10:30:00-05:00",
    details: "A public skate at the Brant Sports Complex, sponsored by the Lions Club of Paris. Check the County schedule before leaving.",
    url: "https://www.brant.ca/recreation-and-parks/explore-popular-programs/ice-skating/", tags: ["family", "free"] },
  { ...reviewed, organizer: "countySkating", key: "free-holiday-skate", title: "Free holiday public skate",
    start: "2026-12-22T18:30:00-05:00", end: "2026-12-22T19:30:00-05:00",
    details: "An evening public skate at the Brant Sports Complex, sponsored by the Lions Club of Paris. Check the County schedule before leaving.",
    url: "https://www.brant.ca/recreation-and-parks/explore-popular-programs/ice-skating/", tags: ["family", "free"] },
  { ...holidayReviewed, organizer: "countySkating", key: "free-holiday-beginner-skate", title: "Free New Year's Eve beginner skate",
    start: "2026-12-31T09:00:00-05:00", end: "2026-12-31T10:00:00-05:00",
    details: "A beginner session at the Brant Sports Complex, sponsored by the Paris Optimist Club. Check the County's holiday schedule before heading out.",
    url: parisEventOrganizers.countySkating.calendar, tags: ["family", "free"] },
  { ...holidayReviewed, organizer: "countySkating", key: "free-holiday-skate", title: "Free New Year's Eve public skate",
    start: "2026-12-31T10:30:00-05:00", end: "2026-12-31T11:30:00-05:00",
    details: "A public skate at the Brant Sports Complex, sponsored by the Paris Optimist Club. This is a separate session from the earlier beginner skate.",
    url: parisEventOrganizers.countySkating.calendar, tags: ["family", "free"] },
  { ...holidayReviewed, organizer: "countySkating", key: "free-holiday-skate", title: "Free January 2 public skate",
    start: "2027-01-02T18:00:00-05:00", end: "2027-01-02T19:00:00-05:00",
    details: "An evening public skate at the Brant Sports Complex, sponsored by Forward Church. Check the County's holiday schedule before heading out.",
    url: parisEventOrganizers.countySkating.calendar, tags: ["family", "free"] },
];
