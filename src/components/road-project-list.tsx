"use client";

import {
  impactDates,
  type RoadImpact,
  type RoadImpactStatus,
} from "@/lib/road-impact";
import type { RoadProject } from "@/lib/county-roadworks";
import { mentionsSavedStreet } from "@/lib/relevance";
import { usePersonal } from "./provider";

export function RoadProjectList({ projects, compact }: { projects: RoadProject[]; compact: boolean }) {
  const { locations, areaScope } = usePersonal();
  const rows = projects.map(project => ({
    project,
    mentionsStreet: areaScope === "nearby" && locations.some(place => mentionsSavedStreet(place.address_line, project.name)),
  })).sort((a, b) => Number(b.mentionsStreet) - Number(a.mentionsStreet));

  return <ul>{(compact ? rows.slice(0, 3) : rows).map(({ project, mentionsStreet }) => (
    <li key={[project.name, project.start, project.end].join("|")}>
      {mentionsStreet && <span className="brief-new">Mentions your saved street</span>}
      <strong>{project.name}</strong>
      <span>{project.start || "Start date unlisted"} – {project.end || "End date unlisted"}</span>
    </li>
  ))}</ul>;
}

const descriptions: Record<RoadImpactStatus, string> = {
  active: "Closure reported by County",
  upcoming: "Scheduled closure",
  tentative: "Tentative closure; check before travelling",
  unconfirmed: "Current status unconfirmed",
  past: "Scheduled window passed; reopening not confirmed",
};
const order: Record<RoadImpactStatus, number> = {
  active: 0, tentative: 1, upcoming: 2, unconfirmed: 3, past: 4,
};
const sourceCheck = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto", month: "short", day: "numeric",
  hour: "numeric", minute: "2-digit",
});

export function RoadImpactList({ impacts, compact }: { impacts: RoadImpact[]; compact: boolean }) {
  const { locations, areaScope } = usePersonal();
  const ordered = [...impacts].sort((a, b) => order[a.status] - order[b.status]);
  return <ul>{(compact ? ordered.slice(0, 2) : ordered).map((impact) => (
    <li id={`closure-${impact.id}`} key={impact.id}>
      {areaScope === "nearby" && locations.some((p) =>
        mentionsSavedStreet(p.address_line, impact.affectedSegment),
      ) && <span className="brief-new">Mentions your saved street</span>}
      <strong>{impact.name}</strong>
      <span>{descriptions[impact.status]}</span>
      <span>{impactDates(impact)}</span>
      <span>{impact.affectedSegment}</span>
      {!compact && (impact.status === "active" || impact.status === "upcoming" || impact.status === "tentative") && <span>{impact.summary}</span>}
      <span>County notice <time dateTime={impact.sourcePublishedOn}>{impact.sourcePublishedOn}</time>{" · Checked "}
        <time dateTime={impact.sourceCheckedAt}>{sourceCheck.format(new Date(impact.sourceCheckedAt))} ET</time>
      </span>
      <a href={impact.sourceUrl} className="brief-link" aria-label={`County notice for ${impact.name}`}>Open County notice</a>
    </li>
  ))}</ul>;
}
