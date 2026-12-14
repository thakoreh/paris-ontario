export const roadImpactSources = {
  "bethel-folsetter":
    "https://www.brant.ca/news-and-notices/posts/road-closure-update-bethel-road-closure-extension/",
  "woodslee-grand-river-north":
    "https://www.brant.ca/news-and-notices/posts/road-closure-notice-woodslee-avenue-in-paris/",
} as const;

export type RoadImpactId = keyof typeof roadImpactSources;
export type RoadImpactStatus = "active" | "upcoming" | "tentative" | "past" | "unconfirmed";
export type RoadImpact = {
  id: RoadImpactId;
  name: string;
  summary: string;
  affectedSegment: string;
  /** Affected calendar days in America/Toronto, inclusive. */
  startOn: string;
  endOn: string;
  sourceUrl: string;
  sourcePublishedOn: string;
  sourceCheckedAt: string;
  dateConfidence: "reported" | "tentative" | "approximate";
  status: RoadImpactStatus;
};

const shortDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "UTC", month: "short", day: "numeric",
});

export function impactDates(impact: RoadImpact) {
  const fmt = (day: string) => shortDay.format(new Date(`${day}T12:00:00Z`));
  if (impact.id === "bethel-folsetter")
    return `Expected end: ${impact.dateConfidence === "approximate" ? "about " : ""}${fmt(impact.endOn)}`;
  const range = impact.startOn === impact.endOn
    ? fmt(impact.startOn) : `${fmt(impact.startOn)}–${fmt(impact.endOn)}`;
  return `${range}${impact.dateConfidence === "tentative" ? " (tentative)" : ""}`;
}

