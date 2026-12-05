"use client";
import React, { useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Construction,
  Waves,
  CloudSun,
  ArrowUpRight,
} from "lucide-react";
import type { Deadline, Match, Notice, Source } from "@/types";
import { essentials, quickTasks, todayContent } from "@/lib/today";
import { rankMatches, relevantDeadline, scoreNotice } from "@/lib/relevance";
import { changedSinceVisit } from "@/lib/resident-experience";
import { contentFreshness, formatSourceCheck } from "@/lib/site";
import { isPublicNotice } from "@/lib/public-content";
import { AreaContextBar } from "./shell";
import { usePersonal } from "./provider";
import { NoticeCard, DeadlineCard } from "./cards";
import { BriefingRefresh } from "./briefing-refresh";
import { SiteSearch } from "./site-search";

const icons = [Construction, CalendarDays, Waves, CloudSun];

export function TodayPage({
  notices,
  deadlines,
  sources,
  unavailable = false,
  now = new Date(),
  roadSchedule,
  hasRoadProjects = false,
}: {
  notices: Notice[];
  deadlines: Deadline[];
  sources: Source[];
  unavailable?: boolean;
  now?: Date;
  roadSchedule?: React.ReactNode;
  hasRoadProjects?: boolean;
}) {
  const p = usePersonal();
  const [limit, setLimit] = useState(6);
  const places = p.areaScope === "nearby" ? p.locations : [];
  const nearby = places.length > 0;
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  const matches = rankMatches(
    notices.flatMap((notice) => {
      if (!isPublicNotice(notice, now) || p.dismissed.includes(notice.id))
        return [];
      const match = scoreNotice(notice, places, p.preferences, now, deadlines);
      return match ? [match] : [];
    }),
    (id) => sourceById.get(id)?.authority_level || "",
  );
  const deadlineList = nearby
    ? deadlines.filter((d) => relevantDeadline(d, places, p.preferences))
    : deadlines;
  const content = todayContent(
    matches.map((m) => m.notice),
    deadlineList,
    now,
  );
  // Weekend events retain a dedicated calendar section. Other verified events
  // still belong in the local briefing, including weekday and upcoming listings.
  const weekendIds = new Set(content.weekend.map((n) => n.id));
  const stories = matches.filter((m) => !weekendIds.has(m.notice.id));
  const leadWithRoads = !nearby && !stories.length && hasRoadProjects;
  const showEmpty =
    !stories.length &&
    (nearby || (!hasRoadProjects && !content.weekend.length));
  const fresh = contentFreshness(sources, now);
  const renderCard = (m: Match) => (
    <div key={m.notice.id}>
      {changedSinceVisit(m.notice, p.lastVisitAt, now) && (
        <span className="brief-new">New since your visit</span>
      )}
      <NoticeCard
        notice={m.notice}
        source={sourceById.get(m.notice.source_id)}
        match={nearby ? m : undefined}
      />
    </div>
  );

  return (
    <div className="page-wrap revamp-page today-page">
      <header className="brief-masthead">
        <div>
          <p className="brief-dateline">
            {new Intl.DateTimeFormat("en-CA", {
              timeZone: "America/Toronto",
              weekday: "long",
              month: "long",
              day: "numeric",
            }).format(now)}
          </p>
          <h1>The Paris briefing</h1>
          <p>What’s changed, what’s coming up, and what matters near you.</p>
        </div>
        <BriefingRefresh />
      </header>
      <div className="brief-toolbar">
        <AreaContextBar />
      </div>
      <SiteSearch notices={notices} />
      <nav className="essentials-strip" aria-label="Today essentials">
        {essentials.map((tile, i) => {
          const Icon = icons[i];
          return (
            <Link className="panel" href={tile.url} key={tile.title}>
              <Icon size={20} aria-hidden="true" />
              <strong>{tile.title}</strong>
              <ArrowUpRight
                className="shortcut-arrow"
                size={14}
                aria-hidden="true"
              />
            </Link>
          );
        })}
      </nav>
      <div className="brief-layout">
        <div className="today-main">
          {leadWithRoads && roadSchedule}
          <section className="brief-stories">
            <p className="section-kicker">Town briefing</p>
            <h2>{nearby ? "Near your places" : "Local notices"}</h2>
            <div className="brief-source">
              <span>
                {unavailable
                  ? "Some notice data is unavailable."
                  : fresh.state === "attention"
                    ? "Some sources are overdue."
                    : fresh.state === "unknown"
                      ? "Source check history unavailable."
                      : "Sources checked on schedule."}
              </span>
              <Link href="/sources">
                {fresh.newestCheck
                  ? formatSourceCheck(fresh.newestCheck, now)
                  : "View sources"}
              </Link>
            </div>
            {stories.slice(0, limit).map(renderCard)}
            {stories.length > limit && (
              <button
                className="button outline"
                onClick={() => setLimit((n) => n + 6)}
              >
                Show more updates
              </button>
            )}
            {showEmpty && (
              <div className="panel brief-empty">
                <strong>
                  {unavailable
                    ? "We couldn’t load all local updates."
                    : nearby
                      ? "No matching notices near your places."
                      : "No other verified notices to show."}
                </strong>
                <p>
                  {nearby
                    ? "Widen your view to include notices across town."
                    : "Check the roadwork schedule and upcoming events below."}
                </p>
                {nearby && (
                  <button
                    className="button outline"
                    onClick={() => p.setAreaScope("all")}
                  >
                    Show all Paris
                  </button>
                )}
              </div>
            )}
          </section>
          {content.weekend.length > 0 && (
            <section>
              <div className="section-heading">
                <h2>This weekend</h2>
                <Link href="/events">All events</Link>
              </div>
              {content.weekend.map((n) => (
                <NoticeCard
                  key={n.id}
                  notice={n}
                  source={sourceById.get(n.source_id)}
                />
              ))}
            </section>
          )}
        </div>
        <aside className="today-explore brief-rail" aria-label="Around Paris">
          {!leadWithRoads && roadSchedule}
          {content.deadlines.length > 0 && (
            <section className="brief-deadlines">
              <h2>Deadlines</h2>
              {content.deadlines.slice(0, 3).map((d) => (
                <DeadlineCard key={d.id} deadline={d} />
              ))}
              <Link className="brief-link" href="/deadlines">
                All deadlines
              </Link>
            </section>
          )}
          <section className="brief-tasks">
            <h2>Quick tasks</h2>
            <nav aria-label="Quick tasks">
              {quickTasks.map((task) => (
                <Link key={task.title} href={task.href}>
                  {task.title}
                </Link>
              ))}
            </nav>
          </section>
        </aside>
      </div>
    </div>
  );
}
