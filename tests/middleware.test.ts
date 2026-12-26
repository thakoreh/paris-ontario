import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ createServerClient: vi.fn() }));

vi.mock("@supabase/ssr", () => ({
  createServerClient: mocks.createServerClient,
}));

import { createMiddleware } from "@/middleware";

describe("middleware public deadline eligibility", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-key";
  });

  afterEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.PARIS_PULSE_TEST_MODE;
    vi.clearAllMocks();
  });

  it.each([
    "/app/area",
    "/share-update",
    "/admin/submissions",
    "/explore",
    "/explore/trails",
    "/explore/visiting",
    "/services/council",
    "/profile",
    "/art/grand-river-lines.svg",
    "/art/river-companion.webp",
    "/art/discover-companion.webp",
  ])(
    "allows the new registered route %s through to its page guard",
    async (path) => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      const response = await createMiddleware()(
        new NextRequest(`http://localhost${path}`),
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("x-middleware-rewrite")).toBeNull();
    },
  );

  it("keeps the trust gates but no future-deadline filter for deadline details", async () => {
    const now = new Date("2099-01-01T00:00:00.000Z");
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      not: vi.fn().mockReturnThis(),
      gt: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null }),
    };
    mocks.createServerClient.mockReturnValue({
      from: vi.fn().mockReturnValue(query),
    });

    const middleware = createMiddleware(() => now);
    const response = await middleware(
      new NextRequest(
        "http://localhost/deadline/da111111-1111-4111-8111-111111111111",
      ),
    );

    expect(response.status).toBe(404);
    expect(query.eq).toHaveBeenCalledWith(
      "id",
      "da111111-1111-4111-8111-111111111111",
    );
    expect(query.eq).toHaveBeenCalledWith("is_sample", false);
    expect(query.not).toHaveBeenCalledWith("verified_at", "is", null);
    expect(query.gt).not.toHaveBeenCalledWith("deadline_at", expect.anything());
    expect(query.gte).not.toHaveBeenCalled();
  });

  it("lets a passed but verified deadline through when the row exists", async () => {
    const now = new Date("2099-01-01T00:00:00.000Z");
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      not: vi.fn().mockReturnThis(),
      gt: vi.fn().mockReturnThis(),
      maybeSingle: vi
        .fn()
        .mockResolvedValue({
          data: { id: "da111111-1111-4111-8111-111111111111" },
        }),
    };
    mocks.createServerClient.mockReturnValue({
      from: vi.fn().mockReturnValue(query),
    });

    const middleware = createMiddleware(() => now);
    const response = await middleware(
      new NextRequest(
        "http://localhost/deadline/da111111-1111-4111-8111-111111111111",
      ),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
    expect(query.gt).not.toHaveBeenCalledWith("deadline_at", expect.anything());
  });

  it("lets an expired but verified notice through without expiry filters", async () => {
    const now = new Date("2099-01-01T00:00:00.000Z");
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      maybeSingle: vi
        .fn()
        .mockResolvedValue({
          data: { id: "ca111111-1111-4111-8111-111111111111" },
        }),
    };
    mocks.createServerClient.mockReturnValue({
      from: vi.fn().mockReturnValue(query),
    });

    const middleware = createMiddleware(() => now);
    const response = await middleware(
      new NextRequest(
        "http://localhost/notice/street-lighting-installation-on-powerline-road",
      ),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
    expect(query.eq).toHaveBeenCalledWith(
      "slug",
      "street-lighting-installation-on-powerline-road",
    );
    expect(query.eq).toHaveBeenCalledWith("verification_status", "verified");
    expect(query.eq).toHaveBeenCalledWith("is_sample", false);
    expect(query.lte).toHaveBeenCalledWith("published_at", now.toISOString());
    expect(query.or).not.toHaveBeenCalled();
  });

  it("serves expired preview notices and deadlines in preview mode", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    process.env.PARIS_PULSE_TEST_MODE = "1";
    // The preview notice expired 2026-10-13 and its deadline passed
    // 2026-10-12; the archive gates must still let both through.
    const middleware = createMiddleware(
      () => new Date("2026-12-01T00:00:00.000Z"),
    );

    const noticeResponse = await middleware(
      new NextRequest(
        "http://localhost/notice/street-lighting-installation-on-powerline-road",
      ),
    );
    expect(noticeResponse.status).toBe(200);
    expect(noticeResponse.headers.get("x-middleware-rewrite")).toBeNull();

    const deadlineResponse = await middleware(
      new NextRequest(
        "http://localhost/deadline/da111111-1111-4111-8111-111111111111",
      ),
    );
    expect(deadlineResponse.status).toBe(200);
    expect(deadlineResponse.headers.get("x-middleware-rewrite")).toBeNull();

    const missingResponse = await middleware(
      new NextRequest("http://localhost/notice/no-such-notice"),
    );
    expect(missingResponse.status).toBe(404);
  });
});
