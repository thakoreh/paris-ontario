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
import type { Deadline, Location, Match, Notice, Source } from "@/types";
import type { RoadImpact } from "@/lib/road-impact";
import { householdActions } from "@/data/household-actions";
import { filterParisEventListings } from "@/lib/paris-events";
import { civicThisWeek, nearbyTown, splitParisMatches, withinResidentWeek } from "@/lib/resident-week";
import { essentials, formatBriefingDate, quickTasks, todayContent } from "@/lib/today";
import { rankMatches, relevantDeadline, scoreNotice } from "@/lib/relevance";
import { changedSinceVisit } from "@/lib/resident-experience";
import { contentFreshness, formatSourceCheck } from "@/lib/site";
import { isPublicNotice } from "@/lib/public-content";
import { isStatusNotice, statusLanes } from "@/lib/status";
import { usePersonal } from "./provider";
import { NoticeCard, DeadlineCard } from "./cards";
import { BriefingRefresh } from "./briefing-refresh";
import { PushSubscribe } from "./push-subscribe";
import { SiteSearch } from "./site-search";
import { ResidentWeek } from "./resident-week";
import { ContributionLink } from "./contribution-link";

const icons = [Construction, CalendarDays, Waves, CloudSun];

export function TodayPage({
  notices,
  deadlines,
  sources,
  unavailable = false,
  now = new Date(),
  roadSchedule,
  hasRoadProjects = false,
  roadImpacts = [],
  eventNotices,
  pushPublicKey = null,
}: {
  notices: Notice[];
  deadlines: Deadline[];
  sources: Source[];
  unavailable?: boolean;
  now?: Date;
  roadSchedule?: React.ReactNode;
  hasRoadProjects?: boolean;
  roadImpacts?: RoadImpact[];
  eventNotices?: Notice[];
  pushPublicKey?: string | null;
}) {
  const p = usePersonal();
  const [limit, setLimit] = useState(6);
  const savedPlaces = p.preferences.radius_km > 0 ? p.locations : [];
  const places = p.areaScope === "nearby" ? savedPlaces : [];
  const nearby = places.length > 0;
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  const publicNow = notices.filter((notice) => isPublicNotice(notice, now));
  const lanes = statusLanes(publicNow, now, roadImpacts);
  const feedNotices = publicNow.filter((notice) => !isStatusNotice(notice));
  const activeNotices = feedNotices.filter((notice) =>
    notice.category !== "event" && !p.dismissed.includes(notice.id));
  const rankFor = (locations: Location[]) => rankMatches(activeNotices.flatMap((notice) => {
    const match = scoreNotice(notice, locations, p.preferences, now, deadlines);
    return match ? [match] : [];
  }), (id) => sourceById.get(id)?.authority_level || "");
  const townMatches = splitParisMatches(rankFor([]));
  const savedMatches = savedPlaces.length ? splitParisMatches(rankFor(savedPlaces)).nearbyPlaces : [];
  const stories = nearby ? savedMatches : townMatches.paris;
  const townHall = stories.filter((m) => m.notice.category === "planning");
  const briefing = stories.filter((m) => m.notice.category !== "planning");
  const deadlineList = nearby
    ? deadlines.filter((d) => relevantDeadline(d, places, p.preferences))
    : deadlines;
  const content = todayContent([], deadlineList, now);
  const [nextDeadline] = content.deadlines;
  const combinedEventNotices = eventNotices || publicNow;
  const weekEvents = filterParisEventListings(combinedEventNotices, { when: "week", tags: [] }, now);
  const weekendEvents = filterParisEventListings(combinedEventNotices, { when: "weekend", tags: [] }, now);
  const updateSummary = nearby
    ? `Near your home: ${stories.length} update${stories.length === 1 ? "" : "s"}`
    : `Town briefing: ${stories.length} update${stories.length === 1 ? "" : "s"}`;
  const weekendSummary = weekendEvents.length
    ? `This weekend: ${weekendEvents.length} listed event${weekendEvents.length === 1 ? "" : "s"}`
    : "Weekend listings are being updated";
  const leadWithRoads = !nearby && !stories.length && hasRoadProjects;
  const showEmpty = !stories.length && (nearby || !hasRoadProjects);
  const fresh = contentFreshness(sources, now);
  const incomplete = unavailable || fresh.state !== "current";
  const roadsOfWeek = roadImpacts.filter((impact) =>
    impact.status === "active" ||
    (["upcoming", "tentative"].includes(impact.status) && withinResidentWeek(impact.startOn, now))).slice(0, 2);
  const townHeadline = townMatches.paris.find((match) =>
    match.notice.id !== savedMatches[0]?.notice.id);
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
          <p className="status-summary">
            {updateSummary} ·{" "}
            {nextDeadline ? (
              <>
                Next date:{" "}
                <time dateTime={nextDeadline.deadline_at}>
                  {formatBriefingDate(nextDeadline.deadline_at)}
                </time>
                {" · "}{nextDeadline.title}
              </>
            ) : "Dates: nothing due soon"}
            {" · "}{weekendSummary}
          </p>
        </div>
        <BriefingRefresh />
      </header>
      <SiteSearch notices={feedNotices} />
      {lanes.length > 0 ? (
        <section className="status-strip" aria-label="Paris status">
          {lanes.map((lane) => (
            <div className="status-lane" key={lane.key}>
              <p className={lane.alert ? "status-label alert" : "status-label"}>
                {lane.label}
              </p>
              <p className="status-text">{lane.text}</p>
              <p className="status-checked">
                Checked{" "}
                {new Intl.DateTimeFormat("en-CA", {
                  timeZone: "America/Toronto",
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                }).format(new Date(lane.checkedAt))}
                {" · "}
                <a href={lane.href} aria-label={`Official source for ${lane.label.toLowerCase()}`}>
                  Official source
                </a>
              </p>
            </div>
          ))}
        </section>
      ) : null}
      <ResidentWeek
        now={now}
        hasPlace={savedPlaces.length > 0}
        incomplete={incomplete}
        near={savedMatches[0]}
        town={townHeadline}
        roads={roadsOfWeek}
        events={weekEvents}
        household={householdActions(now)[0]}
        civic={civicThisWeek(deadlines, now)}
        sourceById={sourceById}
      />
      <nav className="explore-grid edition-town-links" aria-label="Discover more in Paris">
        <Link className="panel explore-entry" href="/explore/visiting">
          <strong>Visiting Paris?</strong>
          <span>Penman&apos;s Dam, downtown dining, parking and a half or full day plan.</span>
        </Link>
        <Link className="panel explore-entry" href="/explore/places">
          <strong>Places to try</strong>
          <span>Find a dinner spot, a good coffee or a local shop.</span>
        </Link>
        <Link className="panel explore-entry" href="/community">
          <strong>Paris community</strong>
          <span>Local trivia, conversation starters and ways to share a tip.</span>
        </Link>
      </nav>
      <PushSubscribe publicKey={pushPublicKey} />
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
            <p className="section-kicker">
              {nearby ? "For your street first" : "The front page"}
            </p>
            <h2>{nearby ? "Near your home" : "Town briefing"}</h2>
            <div className="brief-source">
              <span>
                {unavailable
                  ? "Some notice data is unavailable."
                  : fresh.state === "attention"
                    ? fresh.failedSources
                      ? "Some source checks could not be verified."
                      : "Some sources are overdue."
                    : fresh.state === "unknown"
                      ? "Source check history unavailable."
                      : "Sources checked on schedule."}
              </span>
              <Link href="/sources">
                {fresh.newestCheck
                  ? formatSourceCheck(fresh.newestCheck, now)
                  : "The Record"}
              </Link>
            </div>
            {briefing.slice(0, limit).map(renderCard)}
            {briefing.length > limit && (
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
                    ? incomplete
                      ? "We couldn’t verify all sources for this area. Check the town briefing or original sources."
                      : "A quiet feed isn’t a guarantee there are no disruptions. You can still browse across Paris."
                    : "Check roadwork, this week’s events, and original sources."}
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
          {townHall.length > 0 && (
            <section className="brief-stories town-hall">
              <p className="section-kicker">Planning and council</p>
              <h2>Town Hall</h2>
              {townHall.map(renderCard)}
            </section>
          )}
          {!nearby && townMatches.nearbyTowns.length > 0 && (
            <section className="brief-stories today-outside" aria-label="Nearby towns">
              <p className="section-kicker">Outside Paris</p>
              <h2>Nearby towns</h2>
              {townMatches.nearbyTowns.slice(0, 3).map(({ notice }) => (
                <p key={notice.id}><Link href={`/notice/${notice.slug}`}>{notice.title}</Link> · {nearbyTown(notice)}</p>
              ))}
            </section>
          )}
        </div>
        <aside className="today-explore brief-rail" aria-label="Around Paris">
          {!leadWithRoads && roadSchedule}
          {content.deadlines.length > 0 && (
            <section className="brief-deadlines">
              <h2>Dates to Note</h2>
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
          <section className="brief-tasks" aria-label="Contribute to Paris Pulse">
            <h2>From neighbours</h2>
            <ContributionLink />
            <Link href="/contact">Contact the team</Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
