import { isExpired } from "@/lib/relevance";
import type { Deadline, Notice } from "@/types";

export function isPublicNotice(notice: Notice, now = new Date()): boolean {
  const publishedAt = new Date(notice.published_at).getTime();
  return (
    notice.verification_status === "verified" &&
    !notice.is_sample &&
    Number.isFinite(publishedAt) &&
    publishedAt <= now.getTime() &&
    !isExpired(notice, now)
  );
}

export function isPublicDeadline(
  deadline: Deadline,
  now = new Date(),
): boolean {
  const deadlineAt = new Date(deadline.deadline_at).getTime();
  return (
    !deadline.is_sample &&
    Boolean(deadline.verified_at) &&
    Number.isFinite(deadlineAt) &&
    deadlineAt > now.getTime()
  );
}

// Archive gates: the same trust checks as the public gates, but without the
// expiry conditions. Used only by the detail-page archive lookups so past
// notices and deadlines keep working at their own URLs; listings, feeds and
// the sitemap keep using the public gates above.
export function isArchivedNotice(notice: Notice, now = new Date()): boolean {
  const publishedAt = new Date(notice.published_at).getTime();
  return (
    notice.verification_status === "verified" &&
    !notice.is_sample &&
    Number.isFinite(publishedAt) &&
    publishedAt <= now.getTime()
  );
}

export function isArchivedDeadline(
  deadline: Deadline,
  _now = new Date(),
): boolean {
  const deadlineAt = new Date(deadline.deadline_at).getTime();
  return (
    !deadline.is_sample &&
    Boolean(deadline.verified_at) &&
    Number.isFinite(deadlineAt)
  );
}

type DatedContent = {
  source_updated_at?: string | null;
  published_at?: string | null;
  verified_at?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
};

export function contentLastModified(content: DatedContent): string | null {
  const value =
    content.source_updated_at ||
    content.verified_at ||
    content.published_at ||
    content.updated_at ||
    content.created_at;
  if (!value || !Number.isFinite(new Date(value).getTime())) return null;
  return value;
}
