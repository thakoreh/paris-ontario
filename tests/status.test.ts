import { describe, expect, it } from "vitest";
import { isStatusNotice, statusLanes } from "@/lib/status";
import type { Notice } from "@/types";

function notice(partial: Partial<Notice>): Notice {
  return {
    id: partial.id ?? "n1",
    community_id: "c1",
    source_id: "s1",
    title: "Status",
    slug: "status-x",
    summary: "All clear.",
    category: "storm",
    severity: "info",
    official_url: "https://example.org/",
    published_at: "2026-12-09T12:00:00Z",
    retrieved_at: "2026-12-09T12:00:00Z",
    verified_at: "2026-12-09T12:00:00Z",
    expires_at: "2026-12-11T00:00:00Z",
    city: "Paris",
    tags_json: [],
    verification_status: "verified",
    confidence_score: 1,
    is_sample: false,
    ...partial,
  } as Notice;
}

describe("status lanes", () => {
  it("picks the newest notice per lane and keeps lane order", () => {
    const lanes = statusLanes([
      notice({ id: "old", tags_json: ["status-strip", "status:river"], summary: "Old.", retrieved_at: "2026-12-09T08:00:00Z" }),
      notice({ id: "new", tags_json: ["status-strip", "status:river"], summary: "New.", retrieved_at: "2026-12-09T12:00:00Z" }),
      notice({ id: "p", tags_json: ["status-strip", "status:power"], summary: "Power fine.", severity: "important" }),
      notice({ id: "plain", tags_json: [], summary: "Regular notice." }),
    ]);
    expect(lanes.map((l) => l.key)).toEqual(["power", "river"]);
    expect(lanes[1].text).toBe("New.");
    expect(lanes[0].alert).toBe(true);
  });

  it("flags status notices so feeds can exclude them", () => {
    expect(isStatusNotice(notice({ tags_json: ["status-strip"] }))).toBe(true);
    expect(isStatusNotice(notice({ tags_json: [] }))).toBe(false);
  });
});
