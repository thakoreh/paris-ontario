import { parse, type DefaultTreeAdapterTypes } from "parse5";

export const roadSource =
  "https://www.brant.ca/roads-parking-and-public-transit/construction-in-brant/bridge-and-road-construction-and-closures/";
export type RoadProject = { name: string; start: string; end: string };
export type RoadReport = { projects: RoadProject[]; checkedAt: string };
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
