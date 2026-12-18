import type { Source } from "@/types";

export const SITE_NAME = "Paris Pulse";
export const SITE_DESCRIPTION =
  "Paris, Ontario events, things to do, places to eat and source-linked local updates: Penman's Dam, downtown, road closures, outages and deadlines.";

export function normalizePublicUrl(value = process.env.NEXT_PUBLIC_APP_URL): URL | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    url.pathname = "/";
    url.search = "";
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

export function sitePath(base: URL | null, path = "/"): string | null {
  if (!base) return null;
  return new URL(path.replace(/^\//, ""), base).toString();
}

function validatedHostname(hostHeader: string | null): string | null {
  if (!hostHeader || hostHeader.trim() !== hostHeader || /[\s,]/.test(hostHeader))
    return null;
  try {
    const parsed = new URL(`https://${hostHeader}`);
    if (
      parsed.username ||
      parsed.password ||
      parsed.pathname !== "/" ||
      parsed.search ||
      parsed.hash
    )
      return null;
    return parsed.hostname;
  } catch {
    return null;
  }
}

export function canonicalWwwRedirect(
  configuredUrl: string | undefined,
  requestUrl: URL,
  hostHeader: string | null,
): URL | null {
  const canonical = normalizePublicUrl(configuredUrl);
  const requestHostname = validatedHostname(hostHeader);
  if (!canonical || requestHostname !== `www.${canonical.hostname}`) return null;
  const redirect = new URL(canonical);
  redirect.pathname = requestUrl.pathname;
  redirect.search = requestUrl.search;
  return redirect;
}

const CLOCK_SKEW_MS = 5 * 60_000;

export function formatSourceCheck(value: string | null, now = new Date()): string {
  const checked = value ? new Date(value) : null;
  if (!checked || Number.isNaN(checked.getTime())) return "Not checked yet";
  if (checked.getTime() > now.getTime() + CLOCK_SKEW_MS)
    return "Check time unavailable";
  return `Last checked ${new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(checked)} ET`;
}

export type ContentFreshness = {
  state: "current" | "attention" | "unknown";
  checkedSources: number;
  staleSources: number;
  newestCheck: string | null;
  failedSources: number;
};

export function contentFreshness(
  sources: Source[],
  now = new Date(),
): ContentFreshness {
  const active = sources.filter((source) => source.active);
  if (!active.length)
    return {
      state: "unknown",
      checkedSources: 0,
      staleSources: 0,
      newestCheck: null,
      failedSources: 0,
    };

  const validTime = (value: string | null) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isFinite(+date) && +date <= now.getTime() + CLOCK_SKEW_MS ? date : null;
  };
  const checks = active.map((source) => {
    const validCheck = validTime(source.last_checked_at);
    const success = validTime(source.last_success_at);
    // Both the scheduled ingester and reference-link checker record attempts
    // separately from successful checks. A recent attempt is not fresh data.
    const failed = Boolean(validCheck && (!success || +validCheck > +success));
    const reliable = success;
    const intervalMs = Math.max(source.refresh_interval_minutes, 15) * 60_000;
    const overdue = failed || !reliable || now.getTime() - +reliable > intervalMs;
    return { validCheck, overdue, failed };
  });
  const currentChecks = checks.filter((check) => check.validCheck && !check.overdue);
  const newest = checks
    .flatMap((check) => (check.validCheck ? [check.validCheck] : []))
    .sort((a, b) => b.getTime() - a.getTime())[0];

  return {
    state: currentChecks.length === active.length ? "current" : "attention",
    checkedSources: checks.filter((check) => check.validCheck).length,
    staleSources: checks.filter((check) => check.overdue).length,
    newestCheck: newest?.toISOString() || null,
    failedSources: checks.filter((check) => check.failed).length,
  };
}
