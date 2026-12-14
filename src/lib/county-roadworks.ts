import { parse, type DefaultTreeAdapterTypes } from "parse5";
import {
  roadImpactSources,
  type RoadImpact,
  type RoadImpactId,
  type RoadImpactStatus,
} from "./road-impact";

export const roadSource =
  "https://www.brant.ca/roads-parking-and-public-transit/construction-in-brant/bridge-and-road-construction-and-closures/";
export type RoadProject = { name: string; start: string; end: string };
type Node = DefaultTreeAdapterTypes.Node;

function elements(node: Node, tag: string): DefaultTreeAdapterTypes.Element[] {
  if ("tagName" in node && node.tagName === tag) return [node];
  return "childNodes" in node
    ? node.childNodes.flatMap((child) => elements(child, tag))
    : [];
}

function plainText(node: Node): string {
  if ("value" in node) return node.value;
  if (node.nodeName === "br") return " ";
  return "childNodes" in node ? node.childNodes.map(plainText).join("") : "";
}

function cells(row: DefaultTreeAdapterTypes.Element) {
  return row.childNodes
    .filter((node) => node.nodeName === "th" || node.nodeName === "td")
    .map((node) => plainText(node).replace(/\s+/g, " ").trim());
}

export function parseRoadProjects(page: string): RoadProject[] {
  const projects = new Map<string, RoadProject>();
  let recognized = false;
  for (const table of elements(parse(page), "table")) {
    const [header, ...rows] = elements(table, "tr").map(cells);
    if (!header) continue;
    const names = header.map((title) => title.toLowerCase());
    const project = names.indexOf("project name");
    const start = names.indexOf("expected start date");
    const end = names.indexOf("expected end date");
    if ([project, start, end].includes(-1)) continue;
    recognized = true;
    for (const row of rows) {
      if (!row.some(Boolean)) continue;
      if (!row[project] || row.length < Math.max(project, start, end) + 1)
        throw Error("Unexpected County project row");
      if (!/^Paris\s*[-–—]/i.test(row[project])) continue;
      const name = row[project].replace(/^Paris\s*[-–—]\s*/i, "").trim();
      if (!name) throw Error("Missing County project name");
      const record = { name, start: row[start], end: row[end] };
      projects.set(JSON.stringify(record), record);
    }
  }
  if (!recognized) throw Error("County project table unavailable");
  return [...projects.values()];
}

type RoadImpactBulletin = Omit<RoadImpact, "status">;
type ScheduleSnapshot = { projects: RoadProject[]; checkedAt: string };
export type RoadReport = {
  projects: RoadProject[];
  checkedAt: string | null;
  scheduleStale: boolean;
  impacts: RoadImpact[];
  unverifiedSources: { id: RoadImpactId; name: string; sourceUrl: string }[];
};

const impactNames: Record<RoadImpactId, string> = {
  "bethel-folsetter": "Bethel Road",
  "woodslee-grand-river-north": "Woodslee Avenue at Grand River Street North",
};

const monthNames = [
  "January", "February", "March", "April", "May", "June", "July", "August",
  "September", "October", "November", "December",
];
const dateInArticle = "(?:(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\\s+)?" +
  "([A-Za-z]+)\\s+(\\d{1,2}),?\\s+(\\d{4})";
const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const parisDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
function dateOnly(monthName: string, day: number, year: number): string {
  const month = monthNames.findIndex((name) =>
    [name, name.slice(0, 3)].some((n) => n.toLowerCase() === monthName.toLowerCase()),
  );
  if (month < 0 || year < 2000 || year > 2099) return "";
  const date = new Date(Date.UTC(year, month, day));
  return date.getUTCMonth() === month && date.getUTCDate() === day
    ? date.toISOString().slice(0, 10)
    : "";
}

function dayKey(now: Date) {
  const parts = parisDay.formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function nodeMatchingClass(root: Node, name: string) {
  const all: DefaultTreeAdapterTypes.Element[] = [];
  function visit(node: Node) {
    if ("attrs" in node && node.attrs.some((attr) =>
      attr.name === "class" && attr.value.split(/\s+/).includes(name),
    )) all.push(node);
    if ("childNodes" in node) node.childNodes.forEach(visit);
  }
  visit(root);
  return all;
}

function trimmed(node: Node) {
  return plainText(node).replace(/\s+/g, " ").trim();
}

/**
 * These two editor-reviewed official bulletin types have narrow grammars.
 * Re-read the original source instead of blindly trusting the generic table
 * or re-publishing an old closing date indefinitely. Unfamiliar wording,
 * conflicting windows, and withdrawn alerts need review.
 */
export function parseCountyRoadImpact(
  id: RoadImpactId,
  page: string,
  checkedAt: string,
): RoadImpactBulletin {
  const main = elements(parse(page), "main").find((node) =>
    node.attrs.some((attr) => attr.name === "id" && attr.value === "site-content"),
  );
  if (!main) throw Error("County project notice unavailable");
  const [heading] = elements(main, "h1");
  const [date] = nodeMatchingClass(main, "gs-news-details-date");
  const publication = date && new RegExp(`^${dateInArticle}$`, "i").exec(trimmed(date));
  const sourcePublishedOn = publication ? dateOnly(publication[1], +publication[2], +publication[3]) : "";
  const checked = new Date(checkedAt);
  if (!heading || !sourcePublishedOn || !Number.isFinite(checked.getTime()) || sourcePublishedOn > dayKey(checked))
    throw Error("County project publication date unavailable");
  const title = trimmed(heading);
  const baseText = nodeMatchingClass(main, "base-text");
  const text = baseText.map(trimmed).join(" ");
  const paragraphs = baseText.flatMap((body) => elements(body, "p").map(trimmed));
  if (/\b(reopened|cancelled|canceled|rescinded|lifted|no longer closed)\b/i.test(text))
    throw Error("County notice indicates a different status; review required");

  const shared = {
    id,
    name: impactNames[id],
    sourceUrl: roadImpactSources[id],
    sourcePublishedOn,
    sourceCheckedAt: checkedAt,
  };
  if (id === "bethel-folsetter") {
    const windows = paragraphs.flatMap((p) => {
      const m = new RegExp(
        `^The Bethel Road closure, extending approximately (\\d{1,4}) metres west from Folsetter Drive, will remain in effect until (approximately )?${dateInArticle}\\.`, "i",
      ).exec(p);
      return m ? [m] : [];
    });
    const [window] = windows;
    const endOn = window ? dateOnly(window[3], +window[4], +window[5]) : "";
    if (!/^Road Closure Update\s*-\s*Bethel Road Closure Extension$/i.test(title) || windows.length !== 1 ||
        !window || +window[1] < 1 || !endOn || endOn < sourcePublishedOn)
      throw Error("Bethel Road closure window is no longer verified");

    return {
      ...shared,
      summary: /Access to the intersection of Folsetter Drive and Bethel Road is to be maintained/i.test(text) && /detour will be posted/i.test(text)
        ? "County notice: follow the posted detour. Access to the Folsetter Drive intersection is to remain available."
        : "Check the latest County notice before travelling.",
      affectedSegment: `About ${+window[1]} metres of Bethel Road west of Folsetter Drive`,
      // The later notice confirms a closure was already in effect on its
      // publication day; it doesn't restate an original construction start.
      startOn: sourcePublishedOn,
      endOn,
      dateConfidence: window[2] ? "approximate" : "reported",
    };
  }

  const windows = paragraphs.flatMap((p) => {
    const m = new RegExp(
      `^Woodslee Avenue at Grand River Street North is scheduled for closure on ${dateInArticle},?\\s+and ${dateInArticle}\\s*(\\(dates tentative\\))?\\s+to allow for the replacement of watermain at the intersection\\.`,
      "i",
    ).exec(p);
    return m ? [m] : [];
  });
  const [window] = windows;
  const startOn = window ? dateOnly(window[1], +window[2], +window[3]) : "";
  const endOn = window ? dateOnly(window[4], +window[5], +window[6]) : "";
  if (!/^Road Closure Notice\s*-\s*Woodslee Avenue in Paris$/i.test(title) || windows.length !== 1 ||
      !window || !startOn || !endOn || startOn > endOn || sourcePublishedOn > startOn)
    throw Error("Woodslee Avenue closure window is no longer verified");
  return {
    ...shared,
    summary: /access Woodslee Avenue from Grand River Street North or access Grand River Street North from Woodslee Avenue/i.test(text)
      ? "Watermain work blocks turns between the two roads during the closure window. Follow posted detour signs."
      : "Scheduled for watermain work; see the County notice before travelling.",
    affectedSegment: "The Woodslee Avenue and Grand River Street North intersection",
    startOn,
    endOn,
    dateConfidence: window[7] ? "tentative" : "reported",
  };
}

const FRESH_MS = 30 * 60_000;
function isFresh(checkedAt: string, now: Date) {
  const age = now.getTime() - Date.parse(checkedAt);
  // The caller may have taken its snapshot of now just before this fetch.
  return Number.isFinite(age) && age >= -60_000 && age < FRESH_MS;
}

const trackedWindow = {
  "bethel-folsetter": { from: "2026-12-09", through: "2027-01-06", row: /^bethel\s+road$/i },
  "woodslee-grand-river-north": { from: "2026-12-11", through: "2026-12-30", row: /^woodslee\s+avenue$/i },
} satisfies Record<RoadImpactId, { from: string; through: string; row: RegExp }>;

export function shouldCheckRoadImpact(id: RoadImpactId, now: Date) {
  const day = dayKey(now);
  return day >= trackedWindow[id].from && day <= trackedWindow[id].through;
}

export function resolveRoadReport(
  schedule: ScheduleSnapshot | null,
  bulletins: RoadImpactBulletin[],
  now: Date,
): RoadReport {
  const today = dayKey(now);
  const ids = (Object.keys(roadImpactSources) as RoadImpactId[]).filter((id) => shouldCheckRoadImpact(id, now));
  const impacts: RoadImpact[] = [];
  const unverifiedSources: RoadReport["unverifiedSources"] = [];
  for (const id of ids) {
    const bulletin = bulletins.find((row) => row.id === id && row.sourcePublishedOn <= today);
    if (!bulletin) {
      unverifiedSources.push({ id, name: impactNames[id], sourceUrl: roadImpactSources[id] });
      continue;
    }
    const status: RoadImpactStatus = today > bulletin.endOn ? "past"
      : !isFresh(bulletin.sourceCheckedAt, now) ? "unconfirmed"
      : today < bulletin.startOn ? "upcoming"
      : bulletin.dateConfidence === "tentative" ? "tentative"
      : "active";
    impacts.push({ ...bulletin, status });
  }
  return {
    projects: (schedule?.projects ?? []).filter((row) =>
      // A generic table date is not a fallback for an affected segment's
      // active status, even if the project bulletin cannot be checked.
      !ids.some((id) => trackedWindow[id].row.test(row.name)),
    ),
    checkedAt: schedule?.checkedAt ?? null,
    scheduleStale: !schedule || !isFresh(schedule.checkedAt, now),
    impacts,
    unverifiedSources,
  };
}

// Recognize only complete calendar dates. For the County's yearless weekday
// format use the table's checked year, plus adjacent years near New Year's,
// and only when that weekday/date pair is plausible for this schedule.
export function projectEndDay(value: string, checkedAt: string): string {
  const match = /^(?:(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday),?\s+)?([A-Za-z]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?$/i.exec(value);
  if (!match) return "";
  const [, weekday, month, day, year] = match;
  if (year) return dateOnly(month, +day, +year);
  const checked = new Date(checkedAt);
  if (!weekday || !Number.isFinite(checked.getTime())) return "";
  const prior = +dayKey(checked).slice(0, 4);
  const target = [prior - 1, prior, prior + 1].map(y => dateOnly(month, +day, y))
    .filter(Boolean)
    .find((candidate) => {
      const d = new Date(`${candidate}T12:00:00Z`);
      return Math.abs(+d - +checked) <= 183 * 86_400_000 &&
        weekdays[d.getUTCDay()].toLowerCase() === weekday.toLowerCase();
    });
  return target ?? "";
}

export function splitRoadProjects(projects: RoadProject[], checkedAt: string | null, now: Date) {
  const listed: RoadProject[] = [];
  const earlier: RoadProject[] = [];
  for (const project of projects) {
    const endOn = checkedAt ? projectEndDay(project.end, checkedAt) : "";
    (endOn && endOn < dayKey(now) ? earlier : listed).push(project);
  }
  return { listed, earlier };
}
