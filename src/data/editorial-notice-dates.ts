import type { Notice } from "@/types";

/** Source-verified corrections for already-published 2026 records whose one-day
 * closure was given the publisher's generic TTL. Existing URLs stay readable in
 * the archive; this is bounded to those County articles and publication year. */
const pastParades: Record<string, string> = {
  "road-closure-notice-paris-santa-claus-parade": "2026-12-06T05:00:00Z",
  "road-closure-notice-st-george-santa-claus-parade": "2026-12-13T05:00:00Z",
  "road-closure-notice-burford-santa-claus-parade": "2026-12-13T05:00:00Z",
};

export function editorialEnd(notice: Pick<Notice, "official_url" | "published_at">): string | null {
  if (!notice.published_at.startsWith("2026-")) return null;
  const match = notice.official_url.match(
    /^https:\/\/www\.brant\.ca\/(?:news|news-and-notices)\/posts\/([a-z0-9-]+)\/$/,
  );
  return match ? pastParades[match[1]] || null : null;
}
