import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeed } from "@/data/seed";
import { community } from "@/config/community";
import { loadParisEventById, loadParisEventData } from "@/lib/load-paris-events";
import { serverClient } from "@/lib/supabase/server";
import type { Notice } from "@/types";

vi.mock("@/lib/supabase/server", () => ({ serverClient: vi.fn() }));
const now = new Date("2026-12-14T20:00:00Z");
const id = "9cd61c3d-7f0e-4cc2-9854-143eb9539a9a";
const event: Notice = {
  ...createSeed(now).notices[0], community_id: community.id,
  id, city: "Paris", category: "event", verification_status: "verified", is_sample: false,
  verified_at: "2026-12-14T18:00:00Z", published_at: "2026-12-14T18:00:00Z",
  expires_at: null, start_at: "2026-12-16T23:00:00Z", end_at: "2026-12-17T00:00:00Z",
  title: "Local fixture", official_url: "https://example.org/organizer/local-event", tags_json: [],
};

function db(events: Notice[] = [event], error: { message: string } | null = null) {
  const noticed = Promise.resolve({ data: events, error });
  const query = {
    select: vi.fn(), eq: vi.fn(), in: vi.fn(), not: vi.fn(), lte: vi.fn(), lt: vi.fn(), or: vi.fn(),
    order: vi.fn(), limit: vi.fn().mockReturnValue(noticed),
    maybeSingle: vi.fn().mockResolvedValue({ data: events[0] || null, error }),
  };
  for (const k of ["select", "eq", "in", "not", "lte", "lt", "or", "order"] as const) query[k].mockReturnValue(query);
  const source = { select: vi.fn(), eq: vi.fn().mockResolvedValue({ data: [], error: null }) };
  source.select.mockReturnValue(source);
  const from = vi.fn().mockImplementation((table: string) => table === "notices" ? query : source);
  vi.mocked(serverClient).mockResolvedValue({ from } as never);
  return { query, from };
}
beforeEach(() => { vi.stubEnv("PARIS_PULSE_TEST_MODE", "0"); vi.clearAllMocks(); });
afterEach(() => { vi.unstubAllEnvs(); });

describe("event-specific reads", () => {
  it("bounds the dedicated Paris event query by kind, locality, review, time and result count", async () => {
    const { query } = db([event, { ...event, id: "mixed-city", city: "Brantford" }]);
    const result = await loadParisEventData(now);
    expect(result.notices).toEqual([event]);
    expect(result.unavailable).toBe(false);
    expect(query.eq).toHaveBeenCalledWith("category", "event");
    expect(query.eq).toHaveBeenCalledWith("community_id", community.id);
    expect(query.eq).toHaveBeenCalledWith("verification_status", "verified");
    expect(query.eq).toHaveBeenCalledWith("is_sample", false);
    expect(query.in).toHaveBeenCalledWith("city", ["Paris", "Paris, ON", "Paris, Ontario"]);
    expect(query.or).toHaveBeenCalledWith("end_at.gt.2026-12-14T20:00:00.000Z,and(end_at.is.null,start_at.gte.2026-12-14T20:00:00.000Z)");
    expect(query.order).toHaveBeenCalledWith("start_at", { ascending: true });
    expect(query.limit).toHaveBeenCalledWith(150);
  });

  it("separates a valid empty response from an unavailable feed", async () => {
    db();
    vi.mocked(serverClient).mockResolvedValueOnce(null);
    expect(await loadParisEventData(now)).toEqual({ notices: [], sources: [], unavailable: true });
    db([]);
    expect(await loadParisEventData(now)).toEqual({ notices: [], sources: [], unavailable: false });
    db([], { message: "lookup interrupted" });
    expect(await loadParisEventData(now)).toEqual({ notices: [], sources: [], unavailable: true });
  });

  it("resolves an exact verified id without searching the recent news limit", async () => {
    const { query } = db();
    expect(await loadParisEventById(id, now)).toEqual(event);
    expect(query.eq).toHaveBeenCalledWith("id", id);
    expect(query.maybeSingle).toHaveBeenCalledOnce();
    expect(query.limit).not.toHaveBeenCalled();
    expect(await loadParisEventById("not-an-id", now)).toBeNull();
    db([{ ...event, end_at: "2026-12-13T00:00:00Z" }]);
    expect(await loadParisEventById(id, now)).toBeNull();
  });
});
