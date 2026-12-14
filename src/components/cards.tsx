"use client";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  Clock,
  MapPin,
  Construction,
  Landmark,
  TreePine,
  CalendarDays,
  Bus,
  CloudLightning,
  Info,
  Download,
  Store,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import type { Notice, Deadline, Match, Source } from "@/types";
import { categoryLabels } from "@/types";
import { formatDate } from "@/lib/utils";
import { localDateKey, noticeDateLabel } from "@/lib/resident-briefing";
import { latestPublicChangeAt, noticeKind } from "@/lib/resident-experience";
import { calendarEvent, countdown } from "@/lib/calendar";
import { usePersonal } from "./provider";
import { ShareButton } from "./share-button";
import { noticeSharePath } from "@/lib/share-link";
import { residentDeadlineAction } from "@/data/civic-actions";
const categoryIcons = {
  roads: Construction,
  construction: Construction,
  downtown: Construction,
  planning: Landmark,
  recreation: TreePine,
  facility: TreePine,
  event: CalendarDays,
  transit: Bus,
  storm: CloudLightning,
  outage: CloudLightning,
  emergency: CloudLightning,
  public_notice: Info,
  waste: Info,
  other: Info,
};
export function SampleBadge() {
  return <span className="sample-badge">Sample data</span>;
}
export function NoticeCard({
  notice: n,
  source,
  match,
  compact = false,
}: {
  notice: Notice;
  source?: Source;
  match?: Match;
  compact?: boolean;
}) {
  const p = usePersonal();
  const kind = noticeKind(n);
  const Icon = kind === "business" ? Store : categoryIcons[n.category];
  const eventDate =
    kind === "event" && n.start_at && localDateKey(n.start_at)
      ? new Date(n.start_at)
      : null;
  const scopedArea = n.affected_area_text?.trim();
  const namedArea = scopedArea && !/^paris(?:, ontario)?$/i.test(scopedArea)
    ? scopedArea : null;
  const publicChange = latestPublicChangeAt(n);
  const updated =
    publicChange &&
    new Date(publicChange).getTime() > new Date(n.published_at).getTime();
  const tags = n.tags_json.filter((tag) =>
    ["free", "family", "downtown"].includes(tag.toLowerCase()),
  );
  return (
    <article
      className={`notice-card notice-${kind} ${compact ? "compact" : ""} ${p.read.includes(n.id) ? "is-read" : ""}`}
      data-notice-id={n.id}
    >
      {eventDate ? (
        <div className="event-date-badge" aria-label={noticeDateLabel(n)}>
          <span>
            {eventDate.toLocaleDateString("en-CA", {
              month: "short",
              timeZone: "America/Toronto",
            })}
          </span>
          <strong>
            {eventDate.toLocaleDateString("en-CA", {
              day: "numeric",
              timeZone: "America/Toronto",
            })}
          </strong>
        </div>
      ) : (
        <div className={`category-icon cat-${n.category}`}>
          <Icon size={21} />
        </div>
      )}
      <div className="notice-main">
        <div className="card-eyebrow">
          <span>
            {kind === "business" ? "Local opening" : categoryLabels[n.category]}
          </span>
          <span>·</span>
          <span>
            {updated ? "Source updated" : "Published"}{" "}
            {formatDate(updated ? publicChange! : n.published_at).split(",")[0]}
          </span>
          {n.is_sample && <SampleBadge />}
        </div>
        {match && (
          <p className="near-flag">
            {match.match_reasons_json.find((r) => /km|street|road/i.test(r)) ||
              match.match_reasons_json[0] ||
              "Near your home"}
          </p>
        )}
        <Link href={`/notice/${n.slug}`} className="notice-title">
          {n.title}
        </Link>
        {!compact && <p className="notice-summary">{n.summary}</p>}
        {(n.start_at || kind === "event") && (
          <p className="notice-timing">
            <CalendarDays size={15} />
            {n.start_at && localDateKey(n.start_at)
              ? noticeDateLabel(n)
              : "Event date not listed"}
          </p>
        )}
        {kind === "change" && namedArea && !compact && (
          <p className="notice-impact">
            <strong>Affected area</strong> {namedArea}
          </p>
        )}
        {kind === "business" && !compact && (
          <p className="notice-impact">
            <strong>Opening details</strong> See the full notice for dates and
            hours
          </p>
        )}
        {kind === "event" && tags.length > 0 && (
          <div className="notice-tags">
            {tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        )}
        <div className="notice-meta">
          <span>
            <MapPin size={13} />
            {match?.match_reasons_json[0] || n.address_text || namedArea || "Area not specified"}
          </span>
          {n.severity === "important" && (
            <span className="importance">Important</span>
          )}
          {n.severity === "urgent" && (
            <span className="urgency">
              {n.is_sample ? "Urgent example" : "Urgent"}
            </span>
          )}
        </div>
        <div className="notice-card-sharing">
          <ShareButton
            compact
            base={process.env.NEXT_PUBLIC_APP_URL || "https://parispulse.ca"}
            publicPath={noticeSharePath(n.slug)}
            title={n.title}
          />
        </div>
        {!compact && (
          <p className="card-source">
            <a href={n.official_url} target="_blank" rel="noreferrer">
              {source?.organization || "Official source"}
            </a>
            {", "}
            {n.is_sample
              ? "demo, not verified"
              : n.verification_status === "verified" && n.verified_at
                ? `checked ${new Date(n.verified_at).toLocaleDateString("en-CA", { month: "short", day: "numeric", timeZone: "America/Toronto" })}`
                : "verification pending"}
          </p>
        )}
        {match && !compact && (
          <details className="reasons">
            <summary>Why you’re seeing this</summary>
            <ul>
              {match.match_reasons_json.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <button
        className={`icon-button bookmark ${p.saved.includes(n.id) ? "selected" : ""}`}
        aria-label={
          p.saved.includes(n.id) ? `Unsave ${n.title}` : `Save ${n.title}`
        }
        onClick={() =>
          void p.toggleNotice(n.id, "saved").catch((e) => p.notify(e.message))
        }
      >
        <Bookmark
          size={18}
          fill={p.saved.includes(n.id) ? "currentColor" : "none"}
        />
      </button>
    </article>
  );
}
export function DeadlineCountdown({ date }: { date: string }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="countdown">
      <Clock size={12} />
      {now ? countdown(date, now) : "Upcoming"}
    </span>
  );
}
export function downloadCalendar(d: Deadline) {
  const url = URL.createObjectURL(
    new Blob([calendarEvent(d)], { type: "text/calendar;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `paris-pulse-${d.id}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
export function DeadlineCard({
  deadline: d,
  full = false,
}: {
  deadline: Deadline;
  full?: boolean;
}) {
  const date = new Date(d.deadline_at);
  const action = residentDeadlineAction(d);
  const dateOnly = action?.dateOnly === true;
  const dateLabel = dateOnly
    ? date.toLocaleDateString("en-CA", {
        timeZone: "America/Toronto",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : `${formatDate(d.deadline_at)} ET`;
  return (
    <article className="deadline-card">
      <div className="deadline-date">
        <span>
          {date.toLocaleDateString("en-CA", {
            month: "short",
            timeZone: "America/Toronto",
          })}
        </span>
        <strong>
          {date.toLocaleDateString("en-CA", {
            day: "numeric",
            timeZone: "America/Toronto",
          })}
        </strong>
      </div>
      <div className="deadline-main">
        <div className="card-eyebrow">
          <span>{categoryLabels[d.category]}</span>
          {d.is_sample && <SampleBadge />}
        </div>
        <Link href={`/deadline/${d.id}`} className="deadline-title">
          {d.title}
        </Link>
        <div className="deadline-meta">
          <time dateTime={dateOnly ? localDateKey(d.deadline_at) : d.deadline_at}>
            {dateLabel}
          </time>
          {!dateOnly && <DeadlineCountdown date={d.deadline_at} />}
        </div>
        {!full && action && action.label !== "Open the official source" && (
          <a className="brief-link" href={action.href}>
            {action.label}
          </a>
        )}
        {full && (
          <>
            <p>{d.description}</p>
            <div className="action-row">
              <button
                className="button outline small"
                onClick={() => downloadCalendar(d)}
              >
                <Download size={15} /> Add to calendar
              </button>
              {action && (
                <a className="button outline small" href={action.href}>
                  {action.label}
                </a>
              )}
            </div>
            {action && action.label !== "Open the official source" && action.href !== d.official_url && (
              <p className="card-source">
                <a href={d.official_url} target="_blank" rel="noreferrer">
                  Official source
                </a>
              </p>
            )}
          </>
        )}
      </div>
      {!full && (
        <Link
          aria-label={`View ${d.title}`}
          href={`/deadline/${d.id}`}
          className="icon-button"
        >
          <ArrowUpRight size={17} />
        </Link>
      )}
    </article>
  );
}
export function SectionHeading({
  title,
  href,
  label = "View all",
  note,
}: {
  title: string;
  href?: string;
  label?: string;
  note?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {note && <p>{note}</p>}
      </div>
      {href && (
        <Link href={href} aria-label={label || `View ${title}`}>
          {label}
          <ArrowRight size={15} />
        </Link>
      )}
    </div>
  );
}
export function EmptyState({
  title = "You’re all caught up.",
  description = "No notices match these filters. Try a broader category or distance.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Check />
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}
