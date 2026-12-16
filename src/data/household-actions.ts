import { localDateKey } from "@/lib/resident-briefing";

export type HouseholdAction = {
  id: string;
  title: string;
  description: string;
  action: string;
  href: string;
  source: string;
  checkedAt: string;
};

export const householdLinks = {
  wasteApps: "https://www.brant.ca/garbage-and-recycling/garbage-and-recycling-in-brant/apps-for-garbage-and-reycling/",
  wasteSchedule: "https://www.brant.ca/garbage-and-recycling/garbage-and-recycling-in-brant/garbage-collection-guidelines-and-schedule/",
  recycling: "https://www.circularmaterials.ca/resident-communities/county-of-brant/",
  transit: "https://www.brant.ca/roads-parking-and-public-transit/brant-transit/",
  transitHoliday: "https://www.brant.ca/roads-parking-and-public-transit/brant-transit/brant-transit-holiday-schedule/",
  transitNotices: "https://www.brant.ca/news-and-notices/brant-transit/",
  food: "https://www.brant.ca/community-and-support/brant-cares/food-banks-and-food-supports/",
  help: "https://211ontario.ca/211-help-starts-here/",
} as const;

// Editorial review date, not a claim that a provider has been checked live.
const checkedAt = "2026-12-14";
const source = "County of Brant";

const standing: readonly HouseholdAction[] = [
  {
    id: "collection",
    title: "Find your collection day",
    description: "The County links to Recycle Coach for garbage and Circular Materials for blue-box recycling. Enter your address in the official tool; Paris Pulse doesn’t send your saved place or estimate pickup.",
    action: "Choose the official collection lookup",
    href: householdLinks.wasteApps,
    source,
    checkedAt,
  },
  {
    id: "transit-notices",
    title: "Plan a Brant Transit ride",
    description: "Use the County’s notices to check for changes before a trip. Brant Transit is pre-booked; check the booking window and holiday hours before you travel.",
    action: "Check Brant Transit notices",
    href: householdLinks.transitNotices,
    source,
    checkedAt,
  },
  {
    id: "food-support",
    title: "Find food support in Paris",
    description: "The County lists the Cedarview Church pantry, the Little Free Pantry and the Paris Salvation Army Food Bank. Check hours and eligibility before visiting.",
    action: "Open the food-support directory",
    href: householdLinks.food,
    source,
    checkedAt,
  },
];

type DatedAction = {
  startsOn: string;
  through: string;
  action: HouseholdAction;
};

const dated: readonly DatedAction[] = [
  {
    startsOn: "2026-12-25",
    through: "2026-12-26",
    action: {
      id: "collection-christmas-2026",
      title: "Christmas Friday pickup moves to Saturday",
      description: "If your route usually gets picked up Friday, the County moves Dec 25 pickup to Saturday, Dec 26. Check your official route before setting bins out.",
      action: "Check the County’s holiday collection schedule",
      href: householdLinks.wasteSchedule,
      source,
      checkedAt,
    },
  },
  {
    startsOn: "2026-12-25",
    through: "2026-12-26",
    action: {
      id: "transit-christmas-2026",
      title: "No Brant Transit on Christmas Day",
      description: "The County lists no service Dec 25 and regular service Dec 26. Check the official schedule for your travel date before booking.",
      action: "Check the Brant Transit holiday schedule",
      href: householdLinks.transitHoliday,
      source,
      checkedAt,
    },
  },
  {
    startsOn: "2027-01-01",
    through: "2027-01-02",
    action: {
      id: "collection-new-year-2027",
      title: "New Year’s Friday pickup moves to Saturday",
      description: "If your route usually gets picked up Friday, the County moves Jan 1 pickup to Saturday, Jan 2. Check your official route before setting bins out.",
      action: "Check the County’s holiday collection schedule",
      href: householdLinks.wasteSchedule,
      source,
      checkedAt,
    },
  },
  {
    startsOn: "2026-12-24",
    through: "2027-01-01",
    action: {
      id: "syl-apps-turf-winter-break-2026",
      title: "Syl Apps drop-in turf pauses Dec 24 to Jan 1",
      description: "There are no drop-in turf programs at the Syl Apps Community Centre during winter break. This is a program pause, not a closure of the entire centre.",
      action: "Check the County’s turf program schedule",
      href: "https://www.brant.ca/recreation-and-parks/explore-popular-programs/turf-programs/",
      source,
      checkedAt: "2026-12-16",
    },
  },
  ...[
    ["2027-01-04", "2027-01-08", "Jan 4–8"],
    ["2027-01-11", "2027-01-15", "Jan 11–15"],
  ].map(([startsOn, through, dates]): DatedAction => ({
    startsOn,
    through,
    action: {
      id: "trees-" + startsOn,
      title: "Christmas tree collection: " + dates,
      description: "Set the tree out on your regular collection day that week. Remove bags and decorations. Use the address lookup if you’re not sure which day applies.",
      action: "Check the County’s tree collection rules",
      href: householdLinks.wasteSchedule,
      source,
      checkedAt,
    },
  })),
];

/** Today and the next six calendar days in Paris. Never consumes a saved address. */
export function householdActions(now = new Date()): HouseholdAction[] {
  const today = localDateKey(now);
  if (!today) return [...standing];
  // Advance the calendar key, rather than adding time to a Toronto instant.
  const lastDay = new Date(today + "T12:00:00Z");
  lastDay.setUTCDate(lastDay.getUTCDate() + 6);
  const last = lastDay.toISOString().slice(0, 10);
  return [
    ...dated
      .filter((entry) => entry.through >= today && entry.startsOn <= last)
      .map((entry) => entry.action),
    ...standing,
  ];
}
