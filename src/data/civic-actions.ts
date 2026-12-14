import type { Deadline } from "@/types";

export type DeadlineAction = { label: string; href: string; dateOnly?: true };

const woodsleeSurvey =
  "https://engagebrant.ca/woodsleepark/surveys/park-expansion-survey";
const winterGuide =
  "https://www.brant.ca/recreation-and-parks/community-services-guides/";
const registration = "https://www.brant.ca/COBConnect";

// Action links for the existing standing deadline records. Source-backed dates
// without an official hour must not show a database sort/expiry time as a fact.
export function residentDeadlineAction(
  deadline: Pick<Deadline, "id" | "official_url">,
): DeadlineAction | null {
  switch (deadline.id) {
    case "6ff4c7ac-8d0a-53b3-acd6-d6ba998e6a82":
      return { label: "Take the Woodslee Park survey", href: woodsleeSurvey, dateOnly: true };
    case "05f29dbc-533d-5bce-972a-cc62e780d5fe":
      return { label: "Open the County recreation guide", href: winterGuide, dateOnly: true };
    case "7a8691b9-b84b-517b-a1a8-ddce01c19f84":
    case "ed0d472c-6fde-5d8b-abc1-e9750ae0d5e3":
      return { label: "Open COB Connect", href: registration };
    default:
      try {
        const url = new URL(deadline.official_url);
        return url.protocol === "https:" && !url.username && !url.password
          ? { label: "Open the official source", href: url.href }
          : null;
      } catch {
        return null;
      }
  }
}

export const civicLinks = [
  {
    title: "Find a consultation or share feedback",
    description: "Find official projects, surveys and public meetings. Look for a Paris project and check how and when you can participate.",
    action: "Browse EngageBrant",
    href: "https://engagebrant.ca/",
  },
  {
    title: "Follow the Paris East study",
    description: "See the study area for future land use, transportation and infrastructure. This is a planning study, not a development approval. The project page explains how to ask the team questions.",
    action: "Open the Paris East project",
    href: "https://engagebrant.ca/ParisEast",
  },
  {
    title: "Check a council agenda",
    description: "Find upcoming County Council and committee meetings, agendas and minutes, or watch via the County’s livestream.",
    action: "Open the Council and Committee calendar",
    href: "https://www.brant.ca/CouncilCalendar",
  },
  {
    title: "Speak at a meeting",
    description: "If you want to address Council or a committee, check the Clerk’s instructions for applying and sending your materials in advance.",
    action: "Read the County’s delegation instructions",
    href: "https://www.brant.ca/council-and-county-administration/council-and-committees/speaking-before-council/",
  },
] as const;
