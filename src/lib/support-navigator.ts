import {
  type SupportNeed,
  type SupportResource,
} from "@/data/support-resources";

export type SupportMode = "all" | "phone" | "no-travel";
export type SupportFilters = {
  need: SupportNeed | "all";
  mode: SupportMode;
  query: string;
};
export const PLAN_LIMIT = 10;
export const SOURCE_REVIEW_DAYS = 90;
export const emptySupportFilters: SupportFilters = {
  need: "all",
  mode: "all",
  query: "",
};
const tidy = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const tags: Record<SupportNeed, string> = {
  food: "hungry groceries pantry meals hunger nutrition food bank",
  housing: "rent eviction homeless shelter violence housing tenant",
  health: "doctor nurse health medical dental mental wellness care",
  family: "children child parent kids baby families daycare childcare",
  transport:
    "transportation ride transit bus car wheelchair non driver appointment",
  senior: "seniors older elder caregiver care home dementia disability respite",
  money:
    "benefits income finance financial electricity energy utility job tax bills",
  newcomer:
    "newcomer immigrant immigration settlement english language library internet",
};

export function filterSupportResources(
  filters: SupportFilters,
  entries: readonly SupportResource[],
) {
  const tokens = tidy(filters.query).split(/\s+/).filter(Boolean);
  const matches = entries.filter((entry) => {
    if (filters.need !== "all" && !entry.needs.includes(filters.need))
      return false;
    // Phone access specifically requires a source-reviewed public phone number.
    if (
      filters.mode === "phone" &&
      !(entry.phone && entry.access.includes("phone"))
    )
      return false;
    // No-travel indicates at-home or remote first contact, not that an entire
    // program can be completed remotely or delivers to every address.
    if (
      filters.mode === "no-travel" &&
      !entry.access.some(
        (a) => a === "phone" || a === "online" || a === "at-home",
      )
    )
      return false;
    const haystack = tidy(
      [
        entry.title,
        entry.provider,
        entry.description,
        entry.who,
        entry.location,
        ...entry.needs.map((n) => tags[n]),
      ]
        .filter(Boolean)
        .join(" "),
    );
    return tokens.every((token) => haystack.includes(token));
  });
  // Present programs primarily intended for the selected need first.
  return filters.need === "all"
    ? matches
    : matches.sort(
        (a, b) =>
          Number(b.needs[0] === filters.need) -
          Number(a.needs[0] === filters.need),
      );
}

export function sourceReviewCurrent(reviewedOn: string, today: string) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(reviewedOn) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(today)
  )
    return false;
  for (const date of [reviewedOn, today]) {
    const timestamp = Date.parse(date + "T00:00:00Z");
    if (
      !Number.isFinite(timestamp) ||
      new Date(timestamp).toISOString().slice(0, 10) !== date
    )
      return false;
  }
  const days =
    (Date.parse(today + "T00:00:00Z") - Date.parse(reviewedOn + "T00:00:00Z")) /
    86400000;
  return Number.isFinite(days) && days >= 0 && days <= SOURCE_REVIEW_DAYS;
}

export function phoneHref(phone: string) {
  const digits = phone.replace(/[^0-9]/g, "");
  if (/^\d{3}$/.test(digits)) return "tel:" + digits;
  if (/^1\d{10}$/.test(digits)) return "tel:+" + digits;
  if (/^\d{10}$/.test(digits)) return "tel:+1" + digits;
  throw Error("Invalid public service phone number");
}

export function toggleSupportPlan(
  ids: readonly string[],
  id: string,
  entries: readonly SupportResource[],
) {
  if (ids.includes(id)) return ids.filter((existing) => existing !== id);
  if (!entries.some((entry) => entry.id === id) || ids.length >= PLAN_LIMIT)
    return [...ids];
  return [...ids, id];
}

export function resolveSupportPlan(
  ids: readonly string[],
  entries: readonly SupportResource[],
) {
  const indexed = new Map(entries.map((entry) => [entry.id, entry]));
  return [...new Set(ids)]
    .slice(0, PLAN_LIMIT)
    .flatMap((id) => indexed.get(id) ?? []);
}
