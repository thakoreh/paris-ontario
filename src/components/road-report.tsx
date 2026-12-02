import { RoadProjectList } from "./road-project-list";
import Link from "next/link";
import { roadSource, type RoadReport } from "@/lib/county-roadworks";

export function RoadSchedule({
  report,
  compact = false,
}: {
  report: RoadReport | null;
  compact?: boolean;
}) {
  return (
    <section className="road-schedule" aria-label="County roadwork schedule">
      {compact && <h2>Roadwork in Paris</h2>}
      {report ? (
        <>
          <p className="source-line">
            County of Brant · Checked{" "}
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
          {report.projects.length ? (
            <RoadProjectList projects={report.projects} compact={compact} />
          ) : (
            <p>The County table lists no projects labelled Paris.</p>
          )}
        </>
      ) : (
        <p>The County’s roadwork schedule is temporarily unavailable.</p>
      )}
      {compact ? (
        <Link className="brief-link" href="/roads">
          See roadwork details
        </Link>
      ) : (
        <a
          className="brief-link"
          href={roadSource}
          target="_blank"
          rel="noreferrer"
        >
          Open the County schedule
        </a>
      )}
    </section>
  );
}
