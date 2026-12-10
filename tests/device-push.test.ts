import { describe, expect, it } from "vitest";
import { buildDigestNotification } from "@/lib/push";
// @ts-expect-error plain node script without type declarations
import { buildDigest, digestTag, isDeadStatus } from "../scripts/push_notify.mjs";

const items = [
  { title: "Grand River flood watch in effect", url: "/notice/flood-watch" },
  { title: "Willett Urgent Care hours change Friday", url: "/notice/willett-hours" },
  { title: "Winter program registration opens January 4", url: "/deadline/reg" },
];

describe("device push digest", () => {
  it("reads a single item like its own notice push", () => {
    const digest = buildDigestNotification([items[0]], "tag-1");
    expect(digest).toEqual({
      title: "Paris Pulse: Grand River flood watch in effect",
      body: "Grand River flood watch in effect",
      url: "/notice/flood-watch",
      tag: "tag-1",
    });
  });

  it("collapses several items into a count digest landing on home", () => {
    const digest = buildDigestNotification(items, "tag-2");
    expect(digest.title).toBe("3 new updates for Paris");
    expect(digest.body).toContain("Grand River flood watch in effect");
    expect(digest.body).toContain("Plus 1 more.");
    expect(digest.url).toBe("/");
  });

  it("refuses an empty digest", () => {
    expect(() => buildDigestNotification([], "tag")).toThrow();
  });

  it("the notify script builds the identical digest", () => {
    expect(buildDigest(items, "tag-2")).toEqual(
      buildDigestNotification(items, "tag-2"),
    );
    expect(buildDigest([items[0]], "tag-1")).toEqual(
      buildDigestNotification([items[0]], "tag-1"),
    );
  });

  it("tags are stable per item set and differ across sets", () => {
    expect(digestTag(items)).toBe(digestTag([...items]));
    expect(digestTag(items)).not.toBe(digestTag([items[0]]));
  });

  it("only 404 and 410 count as dead endpoints worth pruning", () => {
    expect(isDeadStatus(404)).toBe(true);
    expect(isDeadStatus(410)).toBe(true);
    expect(isDeadStatus(400)).toBe(false);
    expect(isDeadStatus(429)).toBe(false);
    expect(isDeadStatus(500)).toBe(false);
    expect(isDeadStatus(undefined)).toBe(false);
  });
});
