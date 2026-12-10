import { describe, expect, it } from "vitest";
import {
  communitySubmissionSchema,
  composeEventBody,
} from "@/lib/community-submissions";

describe("organizer event submissions", () => {
  it("composes the event facts into a fixed-shape body", () => {
    const body = composeEventBody({
      date: "2027-01-16",
      time: "19:00",
      venue: "Paris Legion Hall",
      cost: "$10 at the door",
      details: "Euchre night, all welcome. Drop in, no registration needed.",
    });
    expect(body).toContain("When: Saturday, January 16, 2027 at 7:00 p.m.");
    expect(body).toContain("Where: Paris Legion Hall.");
    expect(body).toContain("Cost: $10 at the door.");
    expect(body).toContain("Euchre night");
  });

  it("omits time and cost when blank", () => {
    const body = composeEventBody({
      date: "2027-01-16",
      time: "",
      venue: "Syl Apps Community Centre",
      cost: "",
      details: "Free family skate, helmets required for children.",
    });
    expect(body).not.toContain("Cost:");
    expect(body).toContain("When: Saturday, January 16, 2027.");
  });

  it("passes the shared submission schema as an event", () => {
    const parsed = communitySubmissionSchema.safeParse({
      title: "Euchre night at the Legion",
      body: composeEventBody({
        date: "2027-01-16",
        time: "19:00",
        venue: "Paris Legion Hall",
        cost: "",
        details: "Euchre night, all welcome. Drop in, no registration needed.",
      }),
      category: "event",
      area: "downtown",
      source_url: "https://example.org/euchre-night",
      public_details_only: true,
      website: "",
    });
    expect(parsed.success).toBe(true);
  });
});
