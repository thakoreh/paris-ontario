import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { createSeed } from "@/data/seed";
import { reviewedParisEvents } from "@/data/reviewed-paris-events";
import { EventsPage } from "@/components/events-page";
import { filterParisEventListings, parisEventCoverage, parisEventListings, reviewedParisEventById, validParisReviewedEvent } from "@/lib/paris-events";
import type { Notice } from "@/types";

const now = new Date("2026-12-14T20:00:00Z");
const week = { when: "week" as const, tags: [] };
const publisher = (overrides: Partial<Notice> = {}): Notice => ({
  ...createSeed(now).notices[0],
  id: "editorial-event", slug: "editorial-event", city: "Paris", category: "event",
  verification_status: "verified", is_sample: false, verified_at: "2026-12-14T18:00:00Z",
  published_at: "2026-12-14T18:00:00Z", expires_at: null,
  start_at: "2026-12-16T23:30:00Z", end_at: "2026-12-17T01:00:00Z",
  title: "Another real event", official_url: "https://example.org/organizer/event", tags_json: [],
  ...overrides,
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }), usePathname: () => "/events", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/lib/repository", () => ({ deadlineById: vi.fn(), eventById: vi.fn() }));

describe("reviewed Paris events", () => {
  it("validates every reviewed occurrence and only trusted organizer paths and times", () => {
    const row = reviewedParisEvents[0];
    expect(reviewedParisEvents.every(validParisReviewedEvent)).toBe(true);
    expect(new Set(parisEventListings([], now).map(({ notice }) => notice.id)).size).toBe(reviewedParisEvents.length);
    for (const url of [
      "http://www.brantlibrary.ca/events-calendar/paris-programs/x?id=11-22",
      "https://www.brantlibrary.ca.evil.test/events-calendar/paris-programs/x?id=11-22",
      "https://untrusted@www.brantlibrary.ca/events-calendar/paris-programs/x?id=11-22",
      "https://www.brantlibrary.ca/events-calendar/burford-programs/x?id=11-22",
      "https://www.brantlibrary.ca/events-calendar/paris-programs/x?redirect=https://evil.test",
    ]) expect(validParisReviewedEvent({ ...row, url })).toBe(false);
    expect(validParisReviewedEvent({ ...row, start: "2026-12-15T10:30:00" })).toBe(false);
    expect(validParisReviewedEvent({ ...row, start: "2026-12-15T10:30:00-04:00" })).toBe(false);
    expect(validParisReviewedEvent({ ...row, end: "2026-12-15T09:00:00-05:00" })).toBe(false);
  });

  it("fills the actual week with checked dates and direct organizer actions when the database is empty", () => {
    const listed = filterParisEventListings([], week, now);
    expect(listed.map(row => row.notice.title)).toEqual([
      "English Conversation Circle", "Slow Stitch", "Casual Knit & Chat", "Mahjong", "Fiction Writing Drop-In",
    ]);
    expect(listed.every(row => row.href.includes("brantlibrary.ca/events-calendar/paris-programs/") && !!row.sourceLabel)).toBe(true);
    expect(filterParisEventListings([], { ...week, tags: ["free"] }, now).map(row => row.notice.title)).toEqual(["Mahjong"]);
    expect(filterParisEventListings([], { when: "month", tags: ["free"] }, now).filter(row => row.notice.title === "Free holiday public skate")).toHaveLength(2);
  });

  it("keeps reviewed and verified Paris rows together but excludes other regions, samples, and drafts", () => {
    const data = [
      publisher(),
      publisher({ id: "nonlocal", title: "Burford event", city: "Burford" }),
      publisher({ id: "noncommunity", community_id: "outside" }),
      publisher({ id: "draft", verification_status: "draft" }),
      publisher({ id: "sample", is_sample: true }),
      publisher({ id: "duplicate-knit", title: "CASUAL Knit and Chat", official_url: reviewedParisEvents[2].url }),
    ];
    const rows = filterParisEventListings(data, week, now);
    expect(rows).toHaveLength(6);
    expect(rows.find(row => row.notice.id === "editorial-event")?.href).toBe("/notice/editorial-event");
  });

  it("hides canceled, ended, not yet reviewed, and overdue events without calling the town quiet", () => {
    const row = reviewedParisEvents[2];
    expect(parisEventListings([publisher({ title: row.title, official_url: row.url })], now, [{ ...row, status: "cancelled" }])).toEqual([]);
    expect(parisEventListings([], new Date("2026-12-14T18:00:00Z"))).toEqual([]);
    expect(parisEventListings([], new Date("2026-12-17T01:00:00Z"), [row])).toEqual([]);
    const after = new Date("2026-12-23T06:00:00Z");
    expect(parisEventListings([], after)).toEqual([]);
    expect(parisEventCoverage(now).state).toBe("partial");
    expect(parisEventCoverage(after).state).toBe("stale");
    expect(parisEventCoverage(after, true).state).toBe("unavailable");
    expect(parisEventCoverage(now, true).state).toBe("partial");
    expect(parisEventListings([], new Date("2027-12-14T20:00:00Z"))).toEqual([]);
  });

  it("shows both official calendars and reviewed events during a feed interruption", () => {
    const html = renderToStaticMarkup(React.createElement(EventsPage, { notices: [], sources: [], unavailable: true, now: now.toISOString() }));
    expect(html).toContain("The published feed is unavailable");
    expect(html).toContain("Casual Knit &amp; Chat");
    expect(html).toContain("Paris Branch library programs");
    expect(html).toContain("County recreation and public skates");
    expect(html).toContain("Map to venue");
    const after = renderToStaticMarkup(React.createElement(EventsPage, { notices: [], sources: [], unavailable: true, now: "2026-12-23T06:00:00Z" }));
    expect(after).toContain("No verified listings for this period");
    expect(after).toContain("Events may still be happening");
    expect(after).not.toContain("Casual Knit &amp; Chat");
  });

  it("resolves only available reviewed calendar dates and uses their exact Toronto times", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    try {
      const knit = parisEventListings([], now).find(row => row.notice.title === "Casual Knit & Chat")!.notice;
      const { GET } = await import("@/app/api/calendar/[id]/route");
      const response = await GET(new Request("https://example.test"), { params: Promise.resolve({ id: knit.id }) });
      expect(response.status).toBe(200);
      const content = await response.text();
      expect(content).toContain("DTSTART;TZID=America/Toronto:20261216T183000");
      expect(content).toContain("LOCATION:Paris Branch");
      expect(reviewedParisEventById(knit.id, new Date("2026-12-20T13:00:00Z"))).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
