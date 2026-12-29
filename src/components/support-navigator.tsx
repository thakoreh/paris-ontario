"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Bus,
  Check,
  ClipboardList,
  HeartPulse,
  House,
  Phone,
  Printer,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Users,
  Wallet,
  HandHeart,
  Languages,
} from "lucide-react";
import {
  supportHelpSources,
  supportNeeds,
  type SupportResource,
} from "@/data/support-resources";
import {
  emptySupportFilters,
  filterSupportResources,
  phoneHref,
  PLAN_LIMIT,
  resolveSupportPlan,
  sourceReviewCurrent,
  toggleSupportPlan,
  type SupportFilters,
  type SupportMode,
} from "@/lib/support-navigator";
import styles from "./support-navigator.module.css";

const categoryIcons = {
  food: ShoppingBasket,
  housing: House,
  health: HeartPulse,
  family: Users,
  transport: Bus,
  senior: HandHeart,
  money: Wallet,
  newcomer: Languages,
};
const accessNames = {
  phone: "Phone",
  online: "Online",
  "in-person": "In person",
  "at-home": "At-home service",
};
const costNames = {
  free: "No fee listed / free program",
  eligibility: "Eligibility or program rules apply",
  "fees-may-apply": "Fees may apply",
};
const scopeNames = {
  Paris: "Paris",
  "Brant & Brantford": "Brant area",
  Ontario: "Ontario",
  Canada: "Canada",
};
const modes: { id: SupportMode; label: string }[] = [
  { id: "all", label: "Any way to contact" },
  { id: "phone", label: "Call a provider" },
  { id: "no-travel", label: "Start from home" },
];
const chunk = 10;
const dateLabel = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(iso + "T00:00:00Z"));

function ResourcePhone({ entry }: { entry: SupportResource }) {
  return (
    entry.phone && (
      <a
        className="button outline"
        href={phoneHref(entry.phone)}
        aria-label={`Call ${entry.title} at ${entry.phone}${entry.phoneExtension ? ", extension " + entry.phoneExtension : ""}`}
      >
        <Phone aria-hidden size={17} />
        <span>
          {entry.phone}
          {entry.phoneExtension && ` ext. ${entry.phoneExtension}`}
        </span>
      </a>
    )
  );
}
function ResourceCard({
  entry,
  today,
  selected,
  full,
  onToggle,
}: {
  entry: SupportResource;
  today: string;
  selected: boolean;
  full: boolean;
  onToggle: () => void;
}) {
  const current = sourceReviewCurrent(entry.reviewedOn, today);
  return (
    <article
      className={styles.resource}
      aria-labelledby={"support-" + entry.id}
    >
      <div className={styles.resourceTop}>
        <div className={styles.meta}>
          {scopeNames[entry.scope]} · {entry.provider}
        </div>
        {selected && (
          <strong className={styles.added}>
            <Check size={15} aria-hidden /> On checklist
          </strong>
        )}
      </div>
      <h3 id={"support-" + entry.id}>{entry.title}</h3>
      <p>{entry.description}</p>
      {entry.location && (
        <p className={styles.meta}>
          <strong>Location:</strong> {entry.location}
        </p>
      )}
      <dl>
        <div>
          <dt>Who it may help</dt>
          <dd>{entry.who}</dd>
        </div>
        <div>
          <dt>Next step</dt>
          <dd>{entry.next}</dd>
        </div>
      </dl>
      <div className={styles.tags}>
        <span>{costNames[entry.cost]}</span>
        <span>{entry.access.map((a) => accessNames[a]).join(" · ")}</span>
      </div>
      {!current && (
        <p className={styles.caution}>
          Source review is overdue. Confirm details with the provider or 211
          before relying on them.
        </p>
      )}
      <div className={styles.resourceActions}>
        <ResourcePhone entry={entry} />
        <a
          className="button outline"
          href={entry.source}
          rel="noreferrer"
          aria-label={"Open official information: " + entry.title}
        >
          Official information <ArrowUpRight aria-hidden size={15} />
        </a>
        <button
          type="button"
          className="button outline"
          aria-pressed={selected}
          disabled={full && !selected}
          aria-label={
            (selected ? "Remove " : "Add ") +
            entry.title +
            (selected ? " from" : " to") +
            " checklist"
          }
          onClick={onToggle}
        >
          {selected ? (
            <>
              <Check size={17} aria-hidden /> Remove from checklist
            </>
          ) : (
            "Add to checklist"
          )}
        </button>
      </div>
      <p className={styles.source}>
        Source: {entry.sourceName} · reviewed{" "}
        <time dateTime={entry.reviewedOn}>{dateLabel(entry.reviewedOn)}</time>
      </p>
    </article>
  );
}

export function SupportNavigator({
  resources,
  today,
}: {
  resources: readonly SupportResource[];
  today: string;
}) {
  const [filters, setFilters] = useState<SupportFilters>(emptySupportFilters);
  const [plan, setPlan] = useState<string[]>([]);
  const [largeText, setLargeText] = useState(false);
  const [limit, setLimit] = useState(chunk);
  const [notice, setNotice] = useState("");
  // Back/forward cache can restore a document. Clear sensitive temporary
  // choices on restoration; there is never a browser-storage or URL write.
  useEffect(() => {
    function restored(event: PageTransitionEvent) {
      if (event.persisted) {
        setFilters(emptySupportFilters);
        setPlan([]);
        setLimit(chunk);
        setNotice("");
      }
    }
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);
  const matches = useMemo(
    () => filterSupportResources(filters, resources),
    [filters, resources],
  );
  const checklist = useMemo(
    () => resolveSupportPlan(plan, resources),
    [plan, resources],
  );
  const transit = resources.find((r) => r.id === "brant-transit");
  const medicalRide = resources.find((r) => r.id === "red-cross-transport");
  const selectedNeed = supportNeeds.find((need) => need.id === filters.need);
  const overdue = resources.filter(
    (entry) => !sourceReviewCurrent(entry.reviewedOn, today),
  ).length;
  const reviewed = resources.length - overdue;
  const update = (next: Partial<SupportFilters>) => {
    setFilters((previous) => ({ ...previous, ...next }));
    setLimit(chunk);
  };
  function toggle(entry: SupportResource) {
    const present = plan.includes(entry.id);
    setPlan((previous) => toggleSupportPlan(previous, entry.id, resources));
    setNotice(
      present
        ? entry.title + " removed from checklist."
        : entry.title + " added to checklist.",
    );
  }
  function clearAll() {
    setFilters(emptySupportFilters);
    setPlan([]);
    setLimit(chunk);
    setNotice("Checklist and filters cleared.");
  }
  return (
    <div
      className={`${styles.root} ${largeText ? styles.large : ""} support-navigator-root`}
    >
      <div className={styles.screenOnly}>
        <section className={styles.help} aria-label="Get help now">
          <div className={styles.emergency}>
            <strong>Immediate danger or medical emergency?</strong>{" "}
            <a href="tel:911">Call 911</a>.{" "}
            <a
              className={styles.sourceLink}
              href={supportHelpSources.emergency}
              rel="noreferrer"
            >
              When to call
            </a>
          </div>
          <div className={styles.helpline}>
            <div className={styles.phoneIcon}>
              <Phone size={26} aria-hidden />
            </div>
            <div>
              <h2>Not sure where to start?</h2>
              <p>
                211 Ontario connects you to community supports, free and
                confidential, by phone any time. Ask about urgent shelter, food
                or another local service.
              </p>
              <a
                className={styles.sourceLink}
                href={supportHelpSources.referral}
                rel="noreferrer"
              >
                211 Ontario contact options
              </a>
            </div>
            <a className="button primary" href="tel:211">
              Call 211
            </a>
          </div>
        </section>
        <section className={styles.panel} aria-labelledby="support-choose">
          <div className={styles.sectionHead}>
            <div>
              <h2 id="support-choose">What do you need help with?</h2>
              <p>
                Choose a topic. You don’t need to share your name, address,
                income or health information.
              </p>
            </div>
            <button
              className="button outline"
              type="button"
              aria-pressed={largeText}
              onClick={() => setLargeText((value) => !value)}
            >
              {largeText ? "Standard text" : "Larger text"}
            </button>
          </div>
          <div
            className={styles.categories}
            role="group"
            aria-label="Choose a support need"
          >
            {supportNeeds.map((need) => {
              const Icon = categoryIcons[need.id];
              return (
                <button
                  type="button"
                  key={need.id}
                  className={styles.category}
                  aria-pressed={filters.need === need.id}
                  onClick={() =>
                    update({ need: filters.need === need.id ? "all" : need.id })
                  }
                >
                  <Icon size={25} aria-hidden />
                  <span>
                    <strong>{need.label}</strong>
                    <small>{need.detail}</small>
                  </span>
                  {filters.need === need.id && <Check aria-hidden size={20} />}
                </button>
              );
            })}
          </div>
          <div className={styles.filters}>
            <div className={styles.search}>
              <label htmlFor="support-search">
                Search programs or services
              </label>
              <div>
                <Search size={20} aria-hidden />
                <input
                  id="support-search"
                  type="search"
                  autoComplete="off"
                  maxLength={100}
                  value={filters.query}
                  onChange={(e) => update({ query: e.target.value })}
                  placeholder="e.g. pantry, childcare, rent"
                />
              </div>
            </div>
            <fieldset className={styles.contactMode}>
              <legend>How would you prefer to start?</legend>
              <div>
                {modes.map((mode) => (
                  <button
                    key={mode.id}
                    className="button outline"
                    type="button"
                    aria-pressed={filters.mode === mode.id}
                    onClick={() => update({ mode: mode.id })}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              <p className={styles.meta}>
                Start from home shows remote first contact or at-home services,
                not a guarantee of remote delivery.
              </p>
            </fieldset>
          </div>
          <div className={styles.filterFooter}>
            <p className={styles.meta}>
              <ShieldCheck size={17} aria-hidden /> Your selections and search
              stay in this page. No account or stored checklist.
            </p>
            <button
              type="button"
              className="button outline"
              onClick={() => {
                setFilters(emptySupportFilters);
                setLimit(chunk);
              }}
            >
              Reset filters
            </button>
          </div>
        </section>

        <div className={styles.mainGrid}>
          <section className={styles.results} aria-labelledby="support-results">
            <div className={styles.sectionHead}>
              <div>
                <h2 id="support-results">
                  {selectedNeed ? selectedNeed.label : "All support programs"}
                </h2>
                <p role="status" aria-live="polite">
                  {matches.length} matching{" "}
                  {matches.length === 1 ? "program" : "programs"} · {reviewed}{" "}
                  of {resources.length} source reviews current
                </p>
              </div>
              <a className="button outline" href="#support-checklist">
                Checklist ({checklist.length})
              </a>
            </div>
            <p className={styles.meta}>
              These are starting points, not eligibility decisions or real-time
              availability. Confirm intake, accessibility, fees and appointment
              details with each provider. Brant area listings may be based
              outside Paris.
            </p>
            {overdue > 0 && (
              <p className={styles.caution} role="status">
                {overdue} directory entries are overdue for source review. Use
                their original source or 211 for current details.
              </p>
            )}
            {matches.length ? (
              <>
                <div className={styles.list}>
                  {matches.slice(0, limit).map((entry) => (
                    <ResourceCard
                      key={entry.id}
                      entry={entry}
                      today={today}
                      selected={plan.includes(entry.id)}
                      full={plan.length >= PLAN_LIMIT}
                      onToggle={() => toggle(entry)}
                    />
                  ))}
                </div>
                {matches.length > limit && (
                  <button
                    type="button"
                    className="button outline"
                    onClick={() => setLimit((previous) => previous + chunk)}
                  >
                    Show more programs ({matches.length - limit} remaining)
                  </button>
                )}
              </>
            ) : (
              <div className={styles.empty}>
                <h3>No matching programs</h3>
                <p>
                  Try a shorter search or reset the filters. This directory is
                  not exhaustive. For a wider search or an urgent need, contact
                  211.
                </p>
                <button
                  type="button"
                  className="button outline"
                  onClick={() => {
                    setFilters(emptySupportFilters);
                    setLimit(chunk);
                  }}
                >
                  Show all programs
                </button>
                <a className="button primary" href="tel:211">
                  Call 211
                </a>
              </div>
            )}
          </section>
          <aside className={styles.sidebar}>
            <section
              className={styles.panel}
              aria-labelledby="support-checklist"
            >
              <div className={styles.checklistHead}>
                <ClipboardList aria-hidden size={25} />
                <h2 id="support-checklist">Your checklist</h2>
              </div>
              <p>
                Add up to {PLAN_LIMIT} programs to make a practical call or
                visit list. Nothing is submitted.
              </p>
              <p role="status" aria-live="polite" className={styles.status}>
                {notice}
              </p>
              {checklist.length > 0 ? (
                <ol className={styles.checklist}>
                  {checklist.map((entry) => (
                    <li key={entry.id}>
                      <div>
                        <strong>{entry.title}</strong>
                        <p className={styles.meta}>{entry.provider}</p>
                      </div>
                      <button
                        type="button"
                        className="button outline"
                        aria-label={"Remove " + entry.title + " from checklist"}
                        onClick={() => toggle(entry)}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className={styles.meta}>
                  Your list is empty. Add a program from the results.
                </p>
              )}
              {plan.length >= PLAN_LIMIT && (
                <p className={styles.caution}>
                  Your checklist is full. Remove an item to add another.
                </p>
              )}
              <button
                type="button"
                className="button primary"
                disabled={!checklist.length}
                onClick={() => window.print()}
              >
                <Printer size={19} aria-hidden /> Print checklist (
                {checklist.length})
              </button>
              <button
                type="button"
                className="button outline"
                onClick={clearAll}
              >
                Clear checklist and filters
              </button>
              <p className={styles.meta}>
                This temporary list is not stored or linked to an account. A
                printed list or browser history can be visible to others. Use a
                safe device and clear the list when finished.
              </p>
              <Link href="/privacy" className={styles.sourceLink}>
                Privacy and data use
              </Link>
            </section>
            <section className={styles.panel} aria-labelledby="support-travel">
              <div className={styles.checklistHead}>
                <Bus size={24} aria-hidden />
                <h2 id="support-travel">Need a ride?</h2>
              </div>
              <p>
                Before leaving home, contact the program to confirm the
                appointment and arrange a ride. Ask about wheelchair access and
                whether a phone or virtual appointment is possible.
              </p>
              {transit && (
                <a
                  className="button outline"
                  href={transit.source}
                  rel="noreferrer"
                >
                  Brant Transit <ArrowUpRight size={15} aria-hidden />
                </a>
              )}
              {medicalRide && (
                <a
                  className="button outline"
                  href={medicalRide.source}
                  rel="noreferrer"
                >
                  Medical ride support <ArrowUpRight size={15} aria-hidden />
                </a>
              )}
              <button
                className="button outline"
                type="button"
                onClick={() => {
                  setFilters({ need: "transport", query: "", mode: "all" });
                  setLimit(chunk);
                  document
                    .getElementById("support-results")
                    ?.scrollIntoView({ block: "start" });
                }}
              >
                See transport programs
              </button>
            </section>
            <section className={styles.panel} aria-labelledby="support-sources">
              <div className={styles.checklistHead}>
                <BookOpen size={23} aria-hidden />
                <h2 id="support-sources">More places to check</h2>
              </div>
              <p>
                Directory entries are reviewed against public sources, not
                confirmed appointment openings. If a provider cannot help, try
                these broader directories.
              </p>
              <a
                className={styles.sourceLink}
                href={supportHelpSources.brantCares}
                rel="noreferrer"
              >
                County of Brant — Brant Cares
              </a>
              <a
                className={styles.sourceLink}
                href={supportHelpSources.referral}
                rel="noreferrer"
              >
                211 Ontario — community referrals
              </a>
              <a
                className={styles.sourceLink}
                href={supportHelpSources.health}
                rel="noreferrer"
              >
                Ontario — healthcare navigation
              </a>
            </section>
          </aside>
        </div>
      </div>
      <section
        className={styles.printOnly}
        aria-label="Printable support checklist"
      >
        <h1>My support checklist</h1>
        <p>
          Paris Pulse · Prepared {dateLabel(today)}. Confirm details
          independently; no service availability or eligibility is guaranteed.
          211 connects to community services. Immediate danger or medical
          emergency: 911.
        </p>
        {checklist.length ? (
          <ol>
            {checklist.map((entry) => (
              <li key={entry.id}>
                <h2>☐ {entry.title}</h2>
                <p>
                  {entry.provider} · {scopeNames[entry.scope]}
                </p>
                {entry.phone && (
                  <p>
                    <strong>Phone:</strong> {entry.phone}
                    {entry.phoneExtension && " ext. " + entry.phoneExtension}
                  </p>
                )}
                {entry.location && (
                  <p>
                    <strong>Location:</strong> {entry.location}
                  </p>
                )}
                <p>
                  <strong>Next step:</strong> {entry.next}
                </p>
                <p>
                  <strong>Source:</strong> {entry.source} (reviewed{" "}
                  {dateLabel(entry.reviewedOn)}
                  {!sourceReviewCurrent(entry.reviewedOn, today)
                    ? "; review overdue"
                    : ""}
                  )
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p>No programs selected. Call 211 for help finding a program.</p>
        )}
        <p>Keep this list private if it contains sensitive choices.</p>
      </section>
    </div>
  );
}
