import { householdLinks } from "@/data/household-actions";

export type ResidentService = {
  id: string;
  title: string;
  category: string;
  description: string;
  action: string;
  url: string;
  organization: string;
  checkedAt: string;
  keywords: string;
  relatedLinks?: ReadonlyArray<{ label: string; url: string }>;
};

// Editorial review of the linked pages, not a live service-status timestamp.
export const residentServices: ResidentService[] = [
  {
    id: "waste",
    title: "Garbage, recycling & yard waste",
    category: "Home & property",
    description:
      "The County points to Recycle Coach for garbage and Circular Materials for blue-box recycling. Enter your address in the official lookup; Paris Pulse does not send your saved address.",
    action: "Find my collection information",
    organization: "County of Brant",
    url: householdLinks.wasteApps,
    relatedLinks: [{ label: "Check blue-box recycling", url: householdLinks.recycling }],
    checkedAt: "2026-12-14",
    keywords:
      "trash rubbish bins collection pickup bulky leaves disposal transfer station",
  },
  {
    id: "transit",
    title: "Book a Brant Transit ride",
    category: "Getting around",
    description:
      "Brant Transit is a pre-booked, shared-ride service. Check booking rules, service area and accessibility information before planning your trip.",
    action: "See booking options",
    organization: "County of Brant",
    url: householdLinks.transit,
    relatedLinks: [
      { label: "Check transit service notices", url: householdLinks.transitNotices },
      { label: "Check holiday service hours", url: householdLinks.transitHoliday },
    ],
    checkedAt: "2026-12-14",
    keywords: "bus transportation travel ride wheelchair accessible",
  },
  {
    id: "library",
    title: "Get a library card",
    category: "Learning & recreation",
    description:
      "The County of Brant Public Library offers library cards and online-only memberships. Review identification requirements before visiting a branch.",
    action: "Check library membership options",
    organization: "County of Brant Public Library",
    url: "https://www.brantlibrary.ca/en/services/membership.aspx",
    checkedAt: "2026-09-15",
    keywords: "books ebooks reading digital membership children",
  },
  {
    id: "recreation",
    title: "Find recreation programs",
    category: "Learning & recreation",
    description:
      "Find the current recreation guide and activity numbers on the County page. Use COB Connect to confirm registration dates and availability.",
    action: "Browse the County recreation guides",
    organization: "County of Brant",
    url: "https://www.brant.ca/recreation-and-parks/community-services-guides/",
    relatedLinks: [{ label: "Check registration in COB Connect", url: "https://www.brant.ca/COBConnect" }],
    checkedAt: "2026-12-17",
    keywords:
      "swimming lessons sports kids family seniors camp fitness registration COB Connect",
  },
  {
    id: "tax",
    title: "Property tax payments",
    category: "Home & property",
    description:
      "The County lists four 2027 property tax instalment dates: February 26, April 30, July 30 and September 29. Penalty and interest of 1.25 percent monthly apply to unpaid balances. The payment options page still lists 2026 dates; use the 2027 dates page and your own tax bill to confirm when and how much to pay.",
    action: "Check 2027 property tax dates",
    organization: "County of Brant",
    url: "https://www.brant.ca/property-taxes/",
    relatedLinks: [{ label: "Check tax payment options", url: "https://www.brant.ca/property-taxes/paying-your-tax-bill/" }],
    checkedAt: "2027-01-01",
    keywords: "house homeowner property taxes bill finance payment",
  },
  {
    id: "report",
    title: "Report a municipal problem",
    category: "Home & property",
    description:
      "Use the County form for issues such as potholes, streetlights, sidewalks and bylaw concerns. If the form is unavailable, contact the County at 519-442-7268. This is not an emergency-reporting tool.",
    action: "Open the County report form",
    organization: "County of Brant",
    url: "https://webforms.brant.ca/Report-a-Problem",
    checkedAt: "2026-09-15",
    keywords:
      "pothole streetlight sidewalk noise parking bylaw complaint broken road",
  },
  {
    id: "address",
    title: "Update your Ontario address",
    category: "Moving & settling in",
    description:
      "Moving? Review ServiceOntario's address-change steps for your driver's licence, vehicle permit, health card and other provincial documents. Requirements and deadlines vary by document.",
    action: "Review address-change steps",
    organization: "Government of Ontario",
    url: "https://ontario.ca/page/change-my-address-ontario-services?type=faq",
    checkedAt: "2026-09-15",
    keywords:
      "newcomer moving moved settle licence license health card OHIP address",
  },
  {
    id: "willett",
    title: "Willett Urgent Care Centre",
    category: "Health & support",
    description:
      "Paris's walk-in urgent care at 238 Grand River Street North, for non-emergency illness and injury. Open Monday to Friday 9:00 am to 9:00 pm and weekends 10:00 am to 6:00 pm. Registration may close early when the centre reaches capacity, so check the live wait time on the hospital page before you go. It is not an emergency department; for an emergency call 911 or go to Brantford General Hospital.",
    action: "Check hours and the live wait time",
    organization: "Brant Community Healthcare System",
    url: "https://www.bchsys.org/care-services/urgent-care-centre/",
    checkedAt: "2026-12-09",
    keywords:
      "urgent care clinic walk-in doctor sick injury hospital willett wait time",
  },
  {
    id: "waste-holidays",
    title: "Waste: holiday shifts, yard waste & tree collection",
    category: "Home & property",
    description:
      "The County posts exceptions around Christmas Day and New Year's Day. Do not assume every route shifts. Use the official holiday schedule and your address lookup. Yard waste and Christmas tree collection have separate rules and dates.",
    action: "See collection rules and schedules",
    organization: "County of Brant",
    url: householdLinks.wasteSchedule,
    checkedAt: "2026-12-14",
    keywords:
      "garbage holiday shift christmas new year yard waste leaves tree collection pickup missed",
  },
  {
    id: "hazardous-waste",
    title: "Household hazardous waste days",
    category: "Home & property",
    description:
      "Paint, oil, solvents, batteries and chemicals go to the household hazardous waste events in Brantford, held on eight Saturdays a year; drop-off is free for County residents. The County posts the year's dates on its hazardous waste page; the 2027 dates had not been posted yet when this card was checked in December 2026.",
    action: "See hazardous waste dates",
    organization: "County of Brant",
    url: "https://www.brant.ca/garbage-and-recycling/garbage-and-recycling-in-brant/hazardous-waste/",
    checkedAt: "2026-12-09",
    keywords:
      "hazardous waste paint oil chemicals batteries disposal drop off",
  },
  {
    id: "transfer-station",
    title: "Paris Transfer Station",
    category: "Home & property",
    description:
      "The Paris Transfer Station on Railway Street takes household waste, recycling and bulky items that do not fit curbside collection. One caution: the County page lists two different Saturday closing times (4:00 pm in one list, 3:00 pm for winter in another, and a County news post supports the winter figure), so check the page or call ahead before a Saturday trip.",
    action: "Check transfer station hours",
    organization: "County of Brant",
    url: "https://www.brant.ca/garbage-and-recycling/",
    checkedAt: "2026-12-09",
    keywords:
      "transfer station dump landfill railway street bulky waste drop off hours",
  },
  {
    id: "rebates",
    title: "Rebates & home flooding programs",
    category: "Home & property",
    description:
      "Money back from the County: a $50 rebate when you replace an old toilet with a low-flow model, a $100 rebate on an efficient clothes washer, and the Basement Flooding Prevention Assistance Program, which contributes up to $5,000 toward work that keeps storm water out of your basement. Each program has its own form and proof requirements on the County water pages.",
    action: "See the rebate programs",
    organization: "County of Brant",
    url: "https://www.brant.ca/water-wastewater-and-stormwater/",
    checkedAt: "2026-12-09",
    keywords:
      "rebate toilet washer basement flooding prevention money back grant program",
  },
  {
    id: "well-water",
    title: "Free well water testing",
    category: "Health & support",
    description:
      "Households on a private well can have their water tested free through public health. Pick up sample bottles in Paris at the County Customer Service Office, 66 Grand River Street North; filled bottles are dropped off in Brantford. Test after spring runoff, heavy rain, or any change in taste, colour or smell.",
    action: "See how well testing works",
    organization: "Grand Erie Public Health",
    url: "https://geph.ca/",
    checkedAt: "2026-12-09",
    keywords: "well water testing drinking water bacteria sample bottle rural",
  },
  {
    id: "dog-licence",
    title: "Dog licence renewal",
    category: "Home & property",
    description:
      "Every dog in the County needs a licence, renewed each year on or before March 31. The 2027 fee schedule lists $27 for a spayed or neutered dog and $43 otherwise, with a $25 late penalty after the deadline. The renewal page still lists the old penalty; the 2027 fee schedule applies. Renewal is online through the County.",
    action: "Renew a dog licence",
    organization: "County of Brant",
    url: "https://www.brant.ca/dog",
    relatedLinks: [{ label: "Check the 2027 dog licence fees (PDF)", url: "https://www.brant.ca/media/d3riyg0r/emergency-protective-services-fees-enforcement-accessible.pdf" }],
    checkedAt: "2027-01-01",
    keywords: "dog licence license pet renewal tag animal",
  },
  {
    id: "food-support",
    title: "Food banks and pantries in Paris",
    category: "Health & support",
    description:
      "Find Cedarview Church Food Pantry on Cedar Street, the Little Free Pantry on Elm Street, and the Salvation Army Food Bank on Dundas Street West. Check the listing for hours, contact details and eligibility before going.",
    action: "Find Paris food supports",
    organization: "County of Brant",
    url: householdLinks.food,
    checkedAt: "2026-12-14",
    keywords: "food bank groceries pantry meals Cedarview donations food assistance",
  },
  {
    id: "community-support",
    title: "Find community and housing support with 211",
    category: "Health & support",
    description:
      "Call 211 for confidential help finding community services such as food, housing, income supports and programs for seniors. Online search is available from 211 Ontario.",
    action: "Find help with 211 Ontario",
    organization: "211 Ontario",
    url: householdLinks.help,
    relatedLinks: [{ label: "Call 211", url: "tel:211" }],
    checkedAt: "2026-12-14",
    keywords: "social services housing shelter food income senior support newcomer disability",
  },
  {
    id: "health",
    title: "Non-urgent health advice: Health811",
    category: "Health & support",
    description:
      "Ontario Health explains how to call 811 or use Health811 online for non-urgent health advice and help finding services. For a medical emergency, call 911 instead.",
    action: "Read how to access Health811",
    organization: "Ontario Health",
    url: "https://www.ontariohealth.ca/news/health811-resources-help-providers-support-patients-in-accessing",
    checkedAt: "2026-09-15",
    keywords: "doctor nurse healthcare health clinic medical advice 811",
  },
];

export function filterServices(query: string, category: string) {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return residentServices.filter((service) => {
    const text =
      `${service.title} ${service.description} ${service.keywords} ${service.organization}`.toLocaleLowerCase();
    return (
      (category === "all" || service.category === category) &&
      terms.every((term) => text.includes(term))
    );
  });
}
