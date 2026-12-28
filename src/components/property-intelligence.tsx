"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  Building2,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { AddressAutocomplete } from "./address-autocomplete";
import { parisNeighbourhoods } from "@/data/paris-neighbourhoods";
import {
  propertyResources,
  propertyResourcesReviewed,
} from "@/data/property-resources";
import {
  approximateDistance,
  baselineFor,
  comparePlanning,
  matchingPropertyNotices,
  nearbyPlanning,
  planningFreshness,
  propertyLocationSchema,
  propertyReportSchema,
  radii,
  savedPropertiesSchema,
  PROPERTY_LIMIT,
  PROPERTY_STORAGE_KEY,
  PLANNING_SOURCE,
  type PropertyLocation,
  type PropertyRadius,
  type PropertyReport,
  type SavedProperty,
} from "@/lib/property-intelligence";
import styles from "./property-intelligence.module.css";
const endpoint = "/api/property-intelligence";
const day = (value: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
const time = (value: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    year: "numeric",
  }).format(new Date(value));
// County date-only fields are encoded at UTC midnight: keep the source calendar
// date rather than shifting midnight to the preceding day in Ontario.
const countyDay = (value: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
const dayKey = (value: number) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
type LoadState = "loading" | "ready" | "unavailable";
type Baseline = SavedProperty["baseline"][number];
const trackedFields = [
  ["file", "File number"],
  ["address", "Address"],
  ["status", "Status"],
  ["type", "Application type"],
  ["subdivisionStatus", "Subdivision"],
  ["decision", "Decision"],
  ["accepted", "Application accepted"],
  ["informationMeeting", "Information meeting"],
  ["meeting", "Meeting"],
  ["recommendation", "Recommendation date"],
  ["edited", "Record edited"],
] as const;
function changeDetails(previous: Baseline | undefined, current: Baseline) {
  if (!previous) return [];
  return trackedFields.flatMap(([key, label]) => {
    if (previous[key] === current[key]) return [];
    const display = (value: string | null) =>
      !value
        ? "Not listed"
        : key === "edited"
          ? time(value)
          : [
                "accepted",
                "informationMeeting",
                "meeting",
                "recommendation",
              ].includes(key)
            ? countyDay(value)
            : value;
    return [
      { label, before: display(previous[key]), after: display(current[key]) },
    ];
  });
}

export function PropertyIntelligence() {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState<PropertyLocation | null>(null);
  const [radius, setRadius] = useState<PropertyRadius>(2);
  const [state, setState] = useState<LoadState>("loading");
  const [report, setReport] = useState<PropertyReport | null>(null);
  const [saved, setSaved] = useState<SavedProperty[]>([]);
  const [activeWatch, setActiveWatch] = useState<string | null>(null);
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [message, setMessage] = useState("");
  const [addressError, setAddressError] = useState("");
  const [limit, setLimit] = useState(8);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PROPERTY_STORAGE_KEY);
      if (raw) setSaved(savedPropertiesSchema.parse(JSON.parse(raw)));
    } catch {
      setStorageError(true);
    } finally {
      setStorageLoaded(true);
    }
  }, []);
  // Keep the freshness gate honest while the report remains open.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const refresh = useCallback(async (signal?: AbortSignal) => {
    setState("loading");
    try {
      const response = await fetch(endpoint, {
        cache: "no-store",
        credentials: "same-origin",
        signal,
      });
      if (!response.ok) throw Error();
      const parsed = propertyReportSchema.parse(await response.json());
      if (signal?.aborted) return;
      setReport(parsed);
      setState("ready");
      setNow(Date.now());
    } catch {
      if (!signal?.aborted) {
        setState("unavailable");
        setReport(null);
      }
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  function select(
    next: PropertyLocation,
    watchId: string | null = null,
    nextRadius?: PropertyRadius,
  ) {
    const valid = propertyLocationSchema.safeParse(next);
    if (!valid.success) {
      setAddressError(
        "Choose a result within 5 km of central Paris, Ontario, or select a neighbourhood below.",
      );
      return;
    }
    setLocation(valid.data);
    setActiveWatch(watchId);
    setAddressError("");
    setLimit(8);
    setMessage("");
    if (nextRadius) setRadius(nextRadius);
  }
  const matches = useMemo(
    () =>
      location && report?.planning
        ? nearbyPlanning(report.planning.records, location, radius)
        : [],
    [location, report, radius],
  );
  const noticeMatches = useMemo(
    () =>
      location
        ? matchingPropertyNotices(report?.notices || [], location, radius, now)
        : [],
    [location, report, radius, now],
  );
  const fresh =
    state === "ready" &&
    !!report?.planning &&
    planningFreshness(report.planning.checkedAt, now);
  const watched = saved.find((p) => p.id === activeWatch);
  const latest = useMemo(() => baselineFor(matches), [matches]);
  const canCompare =
    fresh &&
    !!watched?.reviewedAt &&
    !!report?.planning &&
    Date.parse(report.planning.checkedAt) >= Date.parse(watched.reviewedAt);
  const changes =
    canCompare && watched ? comparePlanning(watched.baseline, latest) : null;
  const meetings = matches.filter(({ record }) =>
    [record.informationMeeting, record.meeting].some(
      (d) => d && d.slice(0, 10) >= dayKey(now),
    ),
  ).length;
  const duplicate = location
    ? saved.find(
        (p) =>
          p.radius === radius &&
          p.location.kind === location.kind &&
          p.location.latitude === location.latitude &&
          p.location.longitude === location.longitude &&
          p.location.label === location.label,
      )
    : undefined;

  function persist(next: SavedProperty[], text: string) {
    if (!storageLoaded || storageError) return false;
    try {
      localStorage.setItem(
        PROPERTY_STORAGE_KEY,
        JSON.stringify(savedPropertiesSchema.parse(next)),
      );
      setSaved(next);
      setMessage(text);
      return true;
    } catch {
      setStorageError(true);
      setMessage("Couldn’t save this change in your browser.");
      return false;
    }
  }
  function save() {
    if (!location || !storageLoaded || storageError) return;
    if (duplicate) {
      setActiveWatch(duplicate.id);
      return;
    }
    if (saved.length >= PROPERTY_LIMIT) return;
    const item: SavedProperty = {
      id: crypto.randomUUID(),
      location,
      radius,
      reviewedAt: fresh ? report!.planning!.checkedAt : null,
      baseline: fresh ? latest : [],
    };
    if (
      persist(
        [...saved, item],
        "Saved in this browser. Reopen to check for planning changes.",
      )
    )
      setActiveWatch(item.id);
  }
  function review() {
    if (!watched || !fresh || !report?.planning) return;
    if (
      watched.reviewedAt &&
      Date.parse(report.planning.checkedAt) < Date.parse(watched.reviewedAt)
    )
      return;
    persist(
      saved.map((p) =>
        p.id === watched.id
          ? { ...p, reviewedAt: report.planning!.checkedAt, baseline: latest }
          : p,
      ),
      "Planning changes marked reviewed.",
    );
  }
  function clear() {
    try {
      localStorage.removeItem(PROPERTY_STORAGE_KEY);
      setSaved([]);
      setActiveWatch(null);
      setStorageError(false);
      setMessage("Saved reports cleared from this browser.");
    } catch {
      setStorageError(true);
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.layout}>
        <section className={styles.controls} aria-labelledby="property-select">
          <h2 id="property-select">Choose a property or area</h2>
          <p>
            Find a location using address search, or choose an approximate
            neighbourhood without sharing an address.
          </p>
          <AddressAutocomplete
            value={query}
            onChange={setQuery}
            fallbackMessage="Choose one of the neighbourhoods below instead."
            onSelect={(suggestion) => {
              setQuery(suggestion.label);
              select({
                label: suggestion.address,
                latitude: suggestion.latitude,
                longitude: suggestion.longitude,
                kind: "address",
              });
            }}
          />
          {addressError && (
            <p role="alert" className={styles.error}>
              {addressError}
            </p>
          )}
          <div
            className={styles.areas}
            role="group"
            aria-label="Approximate Paris areas"
          >
            {parisNeighbourhoods.map((area) => (
              <button
                className="button outline"
                type="button"
                key={area.name}
                aria-pressed={
                  location?.kind === "area" && location.label === area.name
                }
                onClick={() => {
                  setQuery("");
                  select({
                    label: area.name,
                    latitude: area.latitude,
                    longitude: area.longitude,
                    kind: "area",
                  });
                }}
              >
                {area.name}
              </button>
            ))}
          </div>
          <p className={styles.note}>
            Coverage: within 5 km of central Paris. These are approximate
            points, not municipal or parcel boundaries.
          </p>
          <fieldset className={styles.radius}>
            <legend>Search radius</legend>
            <div>
              {radii.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={radius === r}
                  className="button outline"
                  onClick={() => {
                    if (r !== radius) {
                      setRadius(r);
                      setActiveWatch(null);
                      setLimit(8);
                      setMessage("");
                    }
                  }}
                >
                  {r} km
                </button>
              ))}
            </div>
          </fieldset>
          {location && (
            <a
              className={"button primary " + styles.jumpReport}
              href="#property-report"
            >
              View report for {location.label}
            </a>
          )}
          <div className={styles.privacy}>
            <ShieldCheck size={20} aria-hidden="true" />
            <p>
              Matching is performed in your browser against a shared County
              dataset. Only address-search queries go to the existing geocoder.
              Saved reports stay in this browser; nothing is sent to an account.
            </p>
          </div>
        </section>
        <section className={styles.watch} aria-labelledby="property-watch">
          <div className={styles.heading}>
            <Bookmark aria-hidden="true" size={22} />
            <h2 id="property-watch">Saved properties</h2>
          </div>
          <p>
            Save up to {PROPERTY_LIMIT} locations and check what changed when
            you come back. No background alerts.
          </p>
          {storageError ? (
            <div>
              <p role="status">
                Saved reports couldn’t be read or written. You can reset this
                browser’s shortlist.
              </p>
              <button className="button outline" onClick={clear}>
                Clear saved reports
              </button>
            </div>
          ) : saved.length ? (
            <ul className={styles.savedList}>
              {saved.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-pressed={activeWatch === p.id}
                    onClick={() => {
                      setQuery("");
                      select(p.location, p.id, p.radius);
                    }}
                  >
                    <strong>{p.location.label}</strong>
                    <span>
                      {p.radius} km ·{" "}
                      {p.reviewedAt
                        ? `Last reviewed ${day(p.reviewedAt)}`
                        : "Not reviewed yet"}
                    </span>
                  </button>
                  <button
                    className="button outline"
                    type="button"
                    aria-label={`Remove ${p.location.label}`}
                    onClick={() => {
                      if (
                        persist(
                          saved.filter((s) => s.id !== p.id),
                          "Saved report removed.",
                        ) &&
                        activeWatch === p.id
                      )
                        setActiveWatch(null);
                    }}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.note}>
              {storageLoaded
                ? "No saved reports yet. Select a location to start."
                : "Loading your browser’s saved reports…"}
            </p>
          )}
          {!storageError && saved.length > 0 && (
            <button className="button outline" type="button" onClick={clear}>
              Clear all saved reports
            </button>
          )}
          <Link href="/privacy" className="text-link">
            Privacy and data use
          </Link>
        </section>
      </div>

      <section className={styles.report} aria-labelledby="property-report">
        <header className={styles.reportHeader}>
          <div>
            <h2 id="property-report">
              {location ? location.label : "Your neighbourhood report"}
            </h2>
            <p>
              {location
                ? `${radius} km radius · ${location.kind === "area" ? "Approximate neighbourhood anchor" : "Approximate address-search result"}`
                : "Select an address or neighbourhood to explore its local context."}
            </p>
          </div>
          <div className={styles.reportActions}>
            <button
              className="button outline"
              disabled={state === "loading"}
              onClick={() => void refresh()}
            >
              <RefreshCw aria-hidden="true" size={17} />
              {state === "loading" ? "Checking sources…" : "Refresh sources"}
            </button>
            {location && (
              <>
                {!watched && (
                  <button
                    className="button primary"
                    disabled={
                      !storageLoaded ||
                      storageError ||
                      (!duplicate && saved.length >= PROPERTY_LIMIT)
                    }
                    onClick={save}
                  >
                    <Bookmark aria-hidden="true" size={17} />
                    {duplicate ? "Open saved report" : "Save report"}
                  </button>
                )}
                <button
                  className="button outline"
                  onClick={() => window.print()}
                >
                  Print report
                </button>
              </>
            )}
          </div>
        </header>
        {message && (
          <p role="status" className={styles.feedback}>
            {message}
          </p>
        )}
        {location && saved.length >= PROPERTY_LIMIT && !duplicate && (
          <p className={styles.note}>
            Your shortlist is full. Remove a saved report to add another.
          </p>
        )}
        {state === "loading" && (
          <p role="status">
            Checking the County planning map and Paris Pulse notices…
          </p>
        )}
        {state === "unavailable" && (
          <p role="alert" className={styles.warning}>
            Live report data couldn’t be loaded. Refresh sources to retry, or
            use the official checks below.
          </p>
        )}
        {location && state === "ready" && (
          <>
            <div className={styles.summary}>
              <div>
                <strong>{report?.planning ? matches.length : "—"}</strong>
                <span>Mapped planning records</span>
              </div>
              <div>
                <strong>{report?.planning ? meetings : "—"}</strong>
                <span>Records with upcoming listed meetings</span>
              </div>
              <div>
                <strong>
                  {report?.noticeCoverage !== "unavailable"
                    ? noticeMatches.length
                    : "—"}
                </strong>
                <span>Matched local notices</span>
              </div>
            </div>
            {watched && (
              <section
                className={styles.changes}
                aria-labelledby="property-changes"
              >
                <h3 id="property-changes">Changes since your last review</h3>
                {!fresh ? (
                  <p>
                    Current planning data is required before comparing or
                    updating your saved baseline.
                  </p>
                ) : watched.reviewedAt && !canCompare ? (
                  <p>
                    The current dataset is older than your saved review. Refresh
                    the sources before comparing.
                  </p>
                ) : !watched.reviewedAt ? (
                  <p>
                    Review the mapped records below, then set your first
                    comparison baseline.
                  </p>
                ) : (
                  changes && (
                    <>
                      <p>
                        Compared with the County data checked{" "}
                        {time(watched.reviewedAt)} ET. This tracks planning
                        records, not property prices or permits.
                      </p>
                      {changes.added.length +
                        changes.changed.length +
                        changes.missing.length ===
                      0 ? (
                        <p>
                          <strong>
                            No changes found in the mapped records.
                          </strong>
                        </p>
                      ) : (
                        <div className={styles.changeList}>
                          {[
                            {
                              kind: "Newly listed in this report",
                              records: changes.added,
                            },
                            {
                              kind: "Record details changed",
                              records: changes.changed,
                            },
                            {
                              kind: "No longer returned in this report",
                              records: changes.missing,
                            },
                          ]
                            .filter((c) => c.records.length)
                            .map((c) => (
                              <div key={c.kind}>
                                <h4>
                                  {c.kind} ({c.records.length})
                                </h4>
                                <ul>
                                  {c.records.map((r) => (
                                    <li key={r.id}>
                                      {r.file || "File not listed"} ·{" "}
                                      {r.address || "Address not listed"}
                                      {c.kind === "Record details changed" && (
                                        <ul>
                                          {changeDetails(
                                            watched.baseline.find(
                                              (p) => p.id === r.id,
                                            ),
                                            r,
                                          ).map((d) => (
                                            <li key={d.label}>
                                              <strong>{d.label}:</strong>{" "}
                                              {d.before} → {d.after}
                                            </li>
                                          ))}
                                        </ul>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                        </div>
                      )}
                      {changes.missing.length > 0 && (
                        <p className={styles.note}>
                          A missing record may reflect a map or coverage change;
                          it does not prove approval, rejection or completion.
                        </p>
                      )}
                    </>
                  )
                )}
                <button
                  className="button outline"
                  disabled={
                    !fresh ||
                    (!canCompare && !!watched.reviewedAt) ||
                    storageError
                  }
                  onClick={review}
                >
                  {watched.reviewedAt
                    ? "Mark planning reviewed"
                    : "Set comparison baseline"}
                </button>
              </section>
            )}
            <section
              className={styles.section}
              aria-labelledby="planning-records"
            >
              <div className={styles.heading}>
                <Building2 aria-hidden="true" size={22} />
                <h3 id="planning-records">
                  Nearby development & planning records
                </h3>
              </div>
              {report?.planning ? (
                <>
                  <p className={styles.note}>
                    County of Brant GIS · checked{" "}
                    {time(report.planning.checkedAt)} ET. Distances are
                    approximate straight-line distances to mapped footprints.
                    Multiple records may refer to one application. Dates are the
                    calendar dates listed in the County dataset; confirm meeting
                    details in the official notice.
                  </p>
                  {!fresh && (
                    <p className={styles.warning} role="status">
                      This snapshot is stale. Verify the original source; saved
                      comparisons are paused until fresh data is available.
                    </p>
                  )}
                  {matches.length === 0 ? (
                    <p className={styles.empty}>
                      No mapped records returned for this radius. This is not
                      confirmation that there are no planning applications or
                      future developments.
                    </p>
                  ) : (
                    <ul className={styles.records}>
                      {matches.map(({ record: r, distance }, index) => (
                        <li
                          key={r.id}
                          className={
                            index >= limit ? styles.printOnly : undefined
                          }
                        >
                          <div className={styles.recordHeading}>
                            <div>
                              <h4>{r.address || "Address not listed"}</h4>
                              <p>
                                {r.file
                                  ? `File ${r.file}`
                                  : "File number not provided"}{" "}
                                · {r.type || "Type not provided"}
                              </p>
                            </div>
                            <span className={styles.distance}>
                              {approximateDistance(distance)}
                            </span>
                          </div>
                          <p>
                            <strong>County status:</strong>{" "}
                            {r.status || "Not provided"}
                            {r.subdivisionStatus
                              ? ` · Subdivision: ${r.subdivisionStatus}`
                              : ""}
                            {r.decision ? ` · Decision: ${r.decision}` : ""}
                          </p>
                          <dl className={styles.timeline}>
                            {[
                              {
                                label: "Application accepted",
                                date: r.accepted,
                              },
                              {
                                label: "Information meeting",
                                date: r.informationMeeting,
                              },
                              { label: "Meeting", date: r.meeting },
                              {
                                label: "Recommendation date",
                                date: r.recommendation,
                              },
                              { label: "County record edited", date: r.edited },
                            ]
                              .filter((d) => d.date)
                              .map((d) => (
                                <div key={d.label}>
                                  <dt>{d.label}</dt>
                                  <dd>
                                    <time dateTime={d.date!}>
                                      {d.label === "County record edited"
                                        ? day(d.date!)
                                        : countyDay(d.date!)}
                                    </time>
                                    {d.label !== "County record edited" &&
                                    d.label !== "Application accepted" &&
                                    d.date!.slice(0, 10) < dayKey(now)
                                      ? " · past date"
                                      : ""}
                                  </dd>
                                </div>
                              ))}
                          </dl>
                          <a
                            className="text-link"
                            href={PLANNING_SOURCE}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Verify file in County map and notices{" "}
                            <ArrowUpRight size={14} aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                  {matches.length > limit && (
                    <button
                      className="button outline"
                      onClick={() => setLimit((n) => n + 8)}
                    >
                      Show more planning records ({matches.length - limit}{" "}
                      remaining)
                    </button>
                  )}
                </>
              ) : (
                <p className={styles.warning}>
                  The County planning layer is unavailable. No record count or
                  comparison can be confirmed.
                </p>
              )}
              <p className={styles.note}>
                Planning status is as reported by the County. A proposal or
                approval is not a construction schedule or permit.{" "}
                <a href={PLANNING_SOURCE} target="_blank" rel="noreferrer">
                  Open County planning applications
                </a>
                .
              </p>
            </section>
            <section
              className={styles.section}
              aria-labelledby="property-notices"
            >
              <div className={styles.heading}>
                <MapPin aria-hidden="true" size={22} />
                <h3 id="property-notices">Local roads & civic notices</h3>
              </div>
              <p className={styles.note}>
                Recent verified official-source notices from Paris Pulse. Street
                matches and town-wide notices aren’t guaranteed to affect the
                selected property.
              </p>
              {report?.noticeCoverage !== "available" && (
                <p className={styles.warning}>
                  Notice coverage is{" "}
                  {report?.noticeCoverage === "limited"
                    ? "limited"
                    : "unavailable"}
                  . Check official sources and the Roads page.
                </p>
              )}
              {noticeMatches.length ? (
                <ul className={styles.records}>
                  {noticeMatches.map(({ notice: n, reason }) => (
                    <li key={n.id}>
                      <h4>
                        <Link href={`/notice/${n.slug}`}>{n.title}</Link>
                      </h4>
                      <p>
                        {reason} · {n.sourceName}
                      </p>
                      <p>{n.summary}</p>
                      <p className={styles.note}>
                        {n.sourceState !== "current"
                          ? "Source check is overdue or unconfirmed. "
                          : ""}
                        {n.sourceChecked
                          ? `Source last checked successfully ${time(n.sourceChecked)} ET`
                          : "Source check time unavailable"}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.empty}>
                  No matched notices in the available feed. That does not
                  establish that the area is clear or unaffected.
                </p>
              )}
              <Link className="button outline" href="/roads">
                See all roadwork in Paris
              </Link>
            </section>
          </>
        )}
      </section>
      <section className={styles.resources} aria-labelledby="property-checks">
        <h2 id="property-checks">Official property checks</h2>
        <p>
          Use these original sources for address-level zoning, schools,
          regulated areas, permits and grants. Paris Pulse does not calculate
          eligibility or certify property conditions.
        </p>
        {[...new Set(propertyResources.map((r) => r.group))].map((group) => (
          <section key={group} className={styles.resourceGroup}>
            <h3>{group}</h3>
            <div className={styles.resourceGrid}>
              {propertyResources
                .filter((r) => r.group === group)
                .map((r) => (
                  <article key={r.title}>
                    <h4>{r.title}</h4>
                    <p>{r.description}</p>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-link"
                    >
                      {r.action} <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                    <p className={styles.note}>
                      {r.organization} · link reviewed{" "}
                      {propertyResourcesReviewed}
                    </p>
                  </article>
                ))}
            </div>
          </section>
        ))}
        <p className={styles.note}>
          This is a research aid, not a property inspection, legal opinion,
          school assignment, valuation, flood assessment or guarantee of
          funding. Verify important decisions directly with the responsible
          authority.
        </p>
      </section>
    </div>
  );
}
