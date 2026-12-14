import { RoadImpactList, RoadProjectList } from "./road-project-list";
import Link from "next/link";
import {
  roadSource,
  splitRoadProjects,
  type RoadReport,
} from "@/lib/county-roadworks";

export function RoadSchedule({
  report,
  compact = false,
  now = new Date(),
}: {
  report: RoadReport | null;
  compact?: boolean;
  now?: Date;
}) {
  const { listed, earlier } = splitRoadProjects(report?.projects ?? [], report?.checkedAt ?? null, now);
  const currentImpacts = report?.impacts.filter((impact) => impact.status !== "past") ?? [];
  const pastImpacts = report?.impacts.filter((impact) => impact.status === "past") ?? [];
  const subhead = (label: string) => compact ? <h3>{label}</h3> : <h2>{label}</h2>;
  return (
    <section className="road-schedule" aria-label="County roadwork schedule">
      {compact && <h2>Roadwork in Paris</h2>}
      {Boolean(currentImpacts.length || report?.unverifiedSources.length) && (
        <>
          {subhead("Current and scheduled closures")}
          {!!currentImpacts.length && <RoadImpactList impacts={currentImpacts} compact={compact} />}
          {!!report?.unverifiedSources.length && <p>The latest timing could not be verified for{" "}
            {report.unverifiedSources.map((source, i) => (
              <span key={source.id}>{i ? "; " : ""}<a href={source.sourceUrl}>{source.name}</a></span>
            ))}. Check the original notice or Municipal511 before travelling.</p>}
        </>
      )}
      {report?.checkedAt ? (
        <>
          {subhead("County project schedule")}
          <p className="source-line">
            County of Brant · {report.scheduleStale ? "Last checked" : "Checked"}{" "}
            <time dateTime={report.checkedAt}>
              {new Date(report.checkedAt).toLocaleString("en-CA", {
                timeZone: "America/Toronto",
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}{" "}
              ET
            </time>
          </p>
          {report.scheduleStale && <p>This schedule is overdue for a check. It does not confirm current travel conditions.</p>}
          {listed.length ? <RoadProjectList projects={listed} compact={compact} />
            : !earlier.length ? <p>The County table lists no other projects labelled Paris. Closures could still be in effect.</p>
              : <p>The table shows only earlier listed dates for the remaining projects.</p>}
        </>
      ) : (
        <p>The County’s project schedule could not be checked. Unlisted roads are not necessarily clear.</p>
      )}
      {!compact && !!(earlier.length || pastImpacts.length) && <>
        {subhead("Earlier dates, reopening not confirmed")}
        {earlier.length > 0 && <RoadProjectList projects={earlier} compact={false} />}
        {pastImpacts.length > 0 && <RoadImpactList impacts={pastImpacts} compact={false} />}
      </>}
      {compact ? (
        <Link className="brief-link" href="/roads">
          See roadwork details
        </Link>
      ) : (
        <a className="brief-link" href={roadSource} target="_blank" rel="noreferrer">
          Open the County schedule
        </a>
      )}
    </section>
  );
}
