import { afterEach, describe, expect, it, vi } from "vitest";
import { community } from "@/config/community";
const mocks = vi.hoisted(() => ({
  planning: vi.fn(),
  data: vi.fn(),
  roads: vi.fn(),
}));
vi.mock("@/lib/load-property-planning", () => ({
  loadCountyPlanning: mocks.planning,
}));
vi.mock("@/lib/repository", () => ({ publicData: mocks.data }));
vi.mock("@/lib/load-roadworks", () => ({ loadRoadworks: mocks.roads }));
import { GET } from "@/app/api/property-intelligence/route";
import { propertyReportSchema } from "@/lib/property-intelligence";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});
describe("Property report API", () => {
  it("is closed by default, including preview mode, without touching any sources", async () => {
    vi.stubEnv("PROPERTY_INTELLIGENCE_ENABLED", "false");
    vi.stubEnv("PARIS_PULSE_TEST_MODE", "1");
    expect((await GET()).status).toBe(503);
    expect(mocks.planning).not.toHaveBeenCalled();
    expect(mocks.data).not.toHaveBeenCalled();
    expect(mocks.roads).not.toHaveBeenCalled();
  });
  it("responds honestly if both inputs fail", async () => {
    vi.stubEnv("PROPERTY_INTELLIGENCE_ENABLED", "true");
    mocks.planning.mockRejectedValue(Error("provider"));
    mocks.data.mockRejectedValue(Error("feed"));
    mocks.roads.mockRejectedValue(Error("roads"));
    const r = await GET();
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    expect(propertyReportSchema.parse(await r.json())).toEqual({
      planning: null,
      notices: [],
      noticeCoverage: "unavailable",
    });
  });
  it("includes only verified active notices from official sources, excluding arbitrary fields", async () => {
    vi.stubEnv("PROPERTY_INTELLIGENCE_ENABLED", "true");
    const now = new Date(),
      day = new Date(+now - 10000).toISOString();
    const source = {
      id: "official",
      organization: "County",
      active: true,
      authority_level: "official",
      last_checked_at: day,
      last_success_at: day,
      refresh_interval_minutes: 30,
    };
    const n = {
      id: "safe",
      title: "Public works",
      summary: "Public summary",
      slug: "public-works",
      category: "roads",
      community_id: community.id,
      verification_status: "verified",
      is_sample: false,
      published_at: day,
      verified_at: day,
      official_url: "https://www.brant.ca/",
      source_id: "official",
      address_text: "William Street",
      affected_area_text: null,
      latitude: 43.194,
      longitude: -80.386,
      affected_radius_km: 0,
      end_at: null,
      expires_at: null,
      body: "Not forwarded",
    };
    mocks.planning.mockResolvedValue(null);
    mocks.roads.mockResolvedValue(null);
    mocks.data.mockResolvedValue({
      sources: [
        source,
        { ...source, id: "other", authority_level: "community" },
      ],
      notices: [
        n,
        { ...n, id: "unofficial", source_id: "other" },
        { ...n, id: "sample", is_sample: true },
        { ...n, id: "expired", expires_at: day },
        { ...n, id: "wrong", community_id: "other" },
        { ...n, id: "unverified", verification_status: "unverified" },
        { ...n, id: "invalid", latitude: 100 },
      ],
      error: null,
    });
    const report = propertyReportSchema.parse(await (await GET()).json());
    expect(report.noticeCoverage).toBe("limited");
    expect(report.notices).toHaveLength(1);
    expect(report.notices[0]).toMatchObject({
      id: "safe",
      sourceName: "County",
    });
    expect(JSON.stringify(report)).not.toContain("Not forwarded");
  });
});
