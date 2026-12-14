import type { Deadline, Notice } from "@/types";
import { filterEvents } from "./events";
import { isPublicDeadline, isPublicNotice } from "./public-content";
const briefingDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto",
  month: "short",
  day: "numeric",
});

export function formatBriefingDate(date: string) {
  // An all-day date is a local calendar label, not UTC midnight.
  const value = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T12:00:00Z` : date;
  return briefingDate.format(new Date(value));
}

export const essentials = [
  { title: "Roadwork", url: "/roads" },
  { title: "Local events", url: "/events" },
  { title: "Trails & river", url: "/explore/trails" },
  { title: "Storm & outages", url: "/storm" },
];
export const quickTasks = [
  { title: "Waste collection", href: "/services?q=trash" },
  { title: "Brant Transit", href: "/services?q=transit" },
  { title: "Council meetings", href: "/services/council" },
  { title: "Neighbourhood map", href: "/app/map" },
];
export function todayContent(
  notices: Notice[],
  deadlines: Deadline[],
  now = new Date(),
) {
  return {
    weekend: filterEvents(notices, { when: "weekend", tags: [] }, now).slice(
      0,
      3,
    ),
    deadlines: deadlines
      .filter((d) => isPublicDeadline(d, now))
      .sort((a, b) => Date.parse(a.deadline_at) - Date.parse(b.deadline_at)),
    notices: notices.filter(
      (n) => isPublicNotice(n, now) && n.category !== "event",
    ),
  };
}
export function isQuietWeek(content: ReturnType<typeof todayContent>): boolean {
  return (
    content.weekend.length === 0 &&
    content.deadlines.length === 0 &&
    content.notices.length === 0
  );
}

export function parisGreeting(now = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Toronto",
      hour: "numeric",
      hourCycle: "h23",
    }).format(now),
  );
  return `Good ${hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"}, Paris`;
}
