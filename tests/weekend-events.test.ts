import { describe, expect, it } from "vitest";
import { createSeed } from "@/data/seed";
import { weekendEventListings } from "@/lib/paris-events";

const base = new Date("2026-10-14T16:00:00Z");
const eventOn = (id: string, start_at: string) => ({
  ...createSeed(base).notices[0],
  id,
  category: "event" as const,
  is_sample: false,
  verification_status: "verified" as const,
  published_at: "2026-12-01T12:00:00Z",
  verified_at: "2026-12-01T12:00:00Z",
  start_at,
  end_at: null,
  expires_at: null,
  official_url: "https://www.parisfairgrounds.com/events",
  address_text: "Test venue",
});

// Thursday, December 17, 2026 in Toronto.
const thursday = new Date("2026-12-17T17:00:00Z");
const saturdayEvent = {
  ...eventOn("sat", "2026-12-19T15:00:00Z"), // Sat Dec 19, 10 am ET
  end_at: "2026-12-19T20:00:00Z",
};
const fridayEvent = eventOn("fri", "2026-12-18T23:00:00Z"); // Fri Dec 18, 6 pm ET
const mondayEvent = eventOn("mon", "2026-12-21T15:00:00Z"); // Mon Dec 21
const nextFridayEvent = eventOn("next-fri", "2026-12-25T15:00:00Z"); // Fri Dec 25

describe("weekendEventListings", () => {
  it("covers Friday through Sunday of the coming weekend from a Thursday", () => {
    const ids = weekendEventListings(
      [saturdayEvent, fridayEvent, mondayEvent, nextFridayEvent],
      thursday,
    ).map((listing) => listing.notice.id);
    expect(ids).toContain("sat");
    expect(ids).toContain("fri");
    expect(ids).not.toContain("mon");
    expect(ids).not.toContain("next-fri");
  });

  it("uses the current weekend when today is Saturday", () => {
    const ids = weekendEventListings(
      [saturdayEvent, mondayEvent],
      new Date("2026-12-19T17:00:00Z"),
    ).map((listing) => listing.notice.id);
    expect(ids).toContain("sat");
    expect(ids).not.toContain("mon");
  });

  it("looks ahead to the coming weekend from a Monday", () => {
    const ids = weekendEventListings(
      [saturdayEvent, nextFridayEvent],
      new Date("2026-12-14T17:00:00Z"),
    ).map((listing) => listing.notice.id);
    expect(ids).toContain("sat");
    expect(ids).not.toContain("next-fri");
  });
});
