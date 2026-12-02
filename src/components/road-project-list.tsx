"use client";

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
