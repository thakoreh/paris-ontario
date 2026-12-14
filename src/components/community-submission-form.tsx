"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { categoryLabels } from "@/types";
import {
  communitySubmissionSchema,
  composeEventBody,
  reviewChecks,
  submissionAreas,
  submissionCategories,
  type CommunitySubmission,
  type ReviewChecks,
} from "@/lib/community-submissions";
import { usePersonal } from "./provider";
import { contributionKinds, useContributionAvailability } from "./contribution-link";
import "./contributions.css";

type Draft = {
  title: string;
  body: string;
  category: string;
  area: string;
  source_url: string;
  public_details_only: boolean;
  website: string;
};
const emptyDraft: Draft = {
  title: "",
  body: "",
  category: "public_notice",
  area: "all-paris",
  source_url: "",
  public_details_only: false,
  website: "",
};
function ContributionUnavailable({
  kind,
}: {
  kind: keyof typeof contributionKinds;
}) {
  const event = kind === "event";
  const correction = kind === "correction";
  return (
    <div className="page-wrap contribution-page">
      <div className="contribution-heading">
        <span className="eyebrow">COMMUNITY CONTRIBUTIONS</span>
        <h1>{contributionKinds[kind].title}</h1>
      </div>
      <section className="panel contribution-form" aria-label="Submission availability">
        <p role="status">{contributionKinds[kind].closed}</p>
        <p>
          {event
            ? "If you’re organizing an event, keep the date, venue, cost and registration details up to date on your public event page."
            : correction
              ? "Check the original source linked from the notice for the current details. There’s no correction or email form open right now."
              : "The private editor queue isn’t open. There’s no form or email intake available right now."}
        </p>
        <div className="action-row">
          <Link className="button outline" href={event ? "/events" : "/"}>
            {event ? "Browse local events" : "Back to Today"}
          </Link>
          <Link className="text-link" href={event ? "/editorial-policy" : "/sources"}>
            {event ? "Read our editorial policy" : "Check our sources"}
          </Link>
        </div>
      </section>
    </div>
  );
}

export function CommunitySubmissionForm({ correction = false }: { correction?: boolean }) {
  const kind = correction ? "correction" : "update";
  const title = contributionKinds[kind].title;
  const accepting = useContributionAvailability();
  const [draft, setDraft] = useState(emptyDraft);
  const [preview, setPreview] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const field = (name: keyof Draft, value: string | boolean) =>
    setDraft((current) => ({ ...current, [name]: value }));
  const payload = () => ({
    ...draft,
    title: correction && draft.title.trim().length >= 8
      ? `Correction: ${draft.title.trim()}`
      : draft.title,
  });
  async function submit() {
    if (inFlight.current || !accepting || sent) return;
    const parsed = communitySubmissionSchema.safeParse(payload());
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message || "Check the details and retry.",
      );
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/community-submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await response.json();
      if (!response.ok || data.status !== "pending")
        throw Error(
          data.error ||
            "We could not confirm receipt. Please wait before retrying.",
        );
      setSent(true);
      setDraft(emptyDraft);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to send. Your draft is still here; please retry later.",
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  if (accepting === null)
    return (
      <div className="page-wrap contribution-page">
        <h1>{title}</h1>
        <p role="status">Checking whether submissions are available…</p>
        <Link className="button" href="/">Back to Today</Link>
      </div>
    );
  if (!accepting) return <ContributionUnavailable kind={kind} />;
  return (
    <div className="page-wrap contribution-page">
      <div className="contribution-heading">
        <span className="eyebrow">FROM NEIGHBOURS · CHECKED BY EDITORS</span>
        <h1>{title}</h1>
        <p>
          {correction
            ? "Tell us which notice or listing needs a correction and link to an up-to-date public source. An editor checks the details."
            : "A new business, an event, a useful change. Help us find the original source so an editor can check it."}
        </p>
      </div>
      <div className="contribution-layout">
        <section
          className="panel contribution-form"
          aria-label={title}
        >
          {sent ? (
            <div className="submission-receipt" role="status">
              <CheckCircle2 size={34} />
              <h2>{correction ? "Thanks. Your correction is pending editor review." : "Thanks. Your update is pending editor review."}</h2>
              <p>
                It has not been published or sent as an alert. Editors verify
                the source, details and local relevance before deciding what to
                include. Publication and review timing are not guaranteed.
              </p>
              <Link className="button primary" href="/">
                Back to Today
              </Link>
            </div>
          ) : (
            <>
              {!preview ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    setError("");
                    const parsed = communitySubmissionSchema.safeParse(payload());
                    if (!parsed.success) {
                      setError(
                        parsed.error.issues[0]?.message || "Check your update.",
                      );
                      return;
                    }
                    setPreview(true);
                  }}
                >
                  <label>
                    {correction ? "Notice or listing title" : "Update title"}
                    <input
                      value={draft.title}
                      onChange={(e) => field("title", e.target.value)}
                      minLength={8}
                      maxLength={correction ? 128 : 140}
                      required
                      placeholder="A short, factual description"
                    />
                  </label>
                  <label>
                    {correction ? "What needs to be corrected?" : "What should neighbours know?"}
                    <textarea
                      value={draft.body}
                      onChange={(e) => field("body", e.target.value)}
                      minLength={20}
                      maxLength={2000}
                      rows={6}
                      required
                      placeholder={correction ? "What does the original source now say? Include a link to the Paris Pulse page if useful." : "What is changing, where and when? Include only details supported by your source."}
                    />
                  </label>
                  <div className="two-grid">
                    <label>
                      Category
                      <select
                        value={draft.category}
                        onChange={(e) => field("category", e.target.value)}
                      >
                        {submissionCategories.map((category) => (
                          <option key={category} value={category}>
                            {categoryLabels[category]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Area
                      <select
                        value={draft.area}
                        onChange={(e) => field("area", e.target.value)}
                      >
                        {Object.entries(submissionAreas).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label>
                    Original source URL
                    <input
                      type="url"
                      value={draft.source_url}
                      onChange={(e) => field("source_url", e.target.value)}
                      maxLength={2048}
                      required
                      placeholder="https://…"
                    />
                  </label>
                  <p className="form-help">
                    Use a public announcement from the organizer, business or
                    responsible agency. Private-group posts, account links and
                    sign-in tokens do not belong here.
                  </p>
                  <div className="submission-honeypot" aria-hidden="true">
                    <label>
                      Website
                      <input
                        value={draft.website}
                        onChange={(e) => field("website", e.target.value)}
                        autoComplete="off"
                        tabIndex={-1}
                      />
                    </label>
                  </div>
                  <label className="check-row">
                    <input
                      type="checkbox"
                      checked={draft.public_details_only}
                      onChange={(e) =>
                        field("public_details_only", e.target.checked)
                      }
                      required
                    />
                    This contains public details only, with no private home
                    information, personal accusations or unnecessary personal
                    data.
                  </label>
                  <button className="button primary" type="submit">
                    {correction ? "Review my correction" : "Review my update"}
                    <ArrowRight size={16} />
                  </button>
                </form>
              ) : (
                <div className="submission-preview">
                  <span className="eyebrow">YOUR PREVIEW · NOT PUBLISHED</span>
                  <h2>{payload().title}</h2>
                  <p className="submission-body">{draft.body}</p>
                  <dl>
                    <div>
                      <dt>Category</dt>
                      <dd>
                        {
                          categoryLabels[
                            draft.category as keyof typeof categoryLabels
                          ]
                        }
                      </dd>
                    </div>
                    <div>
                      <dt>Area</dt>
                      <dd>
                        {
                          submissionAreas[
                            draft.area as keyof typeof submissionAreas
                          ]
                        }
                      </dd>
                    </div>
                  </dl>
                  <a
                    className="text-link"
                    href={draft.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Check original source
                  </a>
                  <p>
                    Sending adds these details to a private editor queue.
                    An editor checks the facts before making a separate decision about publication.
                  </p>
                  <div className="action-row">
                    <button
                      className="button outline"
                      disabled={busy}
                      onClick={() => {
                        setPreview(false);
                        setError("");
                      }}
                    >
                      <ArrowLeft size={16} />
                      Back to edit
                    </button>
                    <button
                      className="button primary"
                      disabled={busy}
                      onClick={() => void submit()}
                    >
                      {busy ? "Sending…" : "Send for editor review"}
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </section>
        <aside className="contribution-aside">
          <ShieldCheck size={25} />
          <h2>A useful tip starts with a source.</h2>
          <ol>
            <li>Share public, local information</li>
            <li>An editor checks the source and facts</li>
            <li>Only approved information can be published separately</li>
          </ol>
          <p>
            No account or contact information is needed. The private queue uses
            only the public details you provide.
          </p>
          <Link href="/editorial-policy">Our editorial policy</Link>
          <Link href="/privacy">Privacy details</Link>
        </aside>
      </div>
    </div>
  );
}

type EventDraft = {
  title: string;
  date: string;
  time: string;
  venue: string;
  cost: string;
  details: string;
  area: string;
  source_url: string;
  public_details_only: boolean;
  website: string;
};
const emptyEventDraft: EventDraft = {
  title: "",
  date: "",
  time: "",
  venue: "",
  cost: "",
  details: "",
  area: "all-paris",
  source_url: "",
  public_details_only: false,
  website: "",
};

// Organizers are the source for the events that only ever appear on
// social media. This form feeds the same private editor queue as
// neighbour updates, with the category fixed to Event and the date,
// time and venue composed into the body in a fixed shape.
export function EventSubmissionForm() {
  const accepting = useContributionAvailability();
  const [draft, setDraft] = useState(emptyEventDraft);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const field = (name: keyof EventDraft, value: string | boolean) =>
    setDraft((current) => ({ ...current, [name]: value }));
  async function submit() {
    if (inFlight.current || !accepting || sent) return;
    const parsed = communitySubmissionSchema.safeParse({
      title: draft.title,
      body: composeEventBody(draft),
      category: "event",
      area: draft.area,
      source_url: draft.source_url,
      public_details_only: draft.public_details_only,
      website: draft.website,
    });
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ||
          "Check the event details and retry.",
      );
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/community-submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await response.json();
      if (!response.ok || data.status !== "pending")
        throw Error(
          data.error ||
            "We could not confirm receipt. Please wait before retrying.",
        );
      setSent(true);
      setDraft(emptyEventDraft);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to send. Your draft is still here; please retry later.",
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  if (accepting === null)
    return (
      <div className="page-wrap contribution-page">
        <h1>Submit an event</h1>
        <p role="status">Checking whether submissions are available…</p>
        <Link className="button" href="/events">Browse local events</Link>
      </div>
    );
  if (!accepting) return <ContributionUnavailable kind="event" />;
  return (
    <div className="page-wrap contribution-page">
      <div className="contribution-heading">
        <span className="eyebrow">FOR ORGANIZERS · CHECKED BY EDITORS</span>
        <h1>Submit an event</h1>
        <p>
          Running something in Paris that neighbours should know about? A
          class, a market, a Legion night, a fundraiser. You are the source
          for your own event: send the facts here and an editor checks them
          before anything is published.
        </p>
      </div>
      <div className="contribution-layout">
        <section className="panel contribution-form" aria-label="Submit an event">
          {sent ? (
            <div className="submission-receipt" role="status">
              <CheckCircle2 size={34} />
              <h2>Thanks. Your event is pending editor review.</h2>
              <p>
                It is in the private editor queue. If the facts check out
                against your source link, it can be published as an event
                listing. Nothing appears on the site automatically.
              </p>
              <Link className="button primary" href="/events">
                See what is on
              </Link>
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submit();
              }}
            >
              <label>
                Event name
                <input
                  value={draft.title}
                  onChange={(e) => field("title", e.target.value)}
                  minLength={8}
                  maxLength={140}
                  required
                  placeholder="A short, factual name"
                />
              </label>
              <div className="two-grid">
                <label>
                  Date
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => field("date", e.target.value)}
                    required
                  />
                </label>
                <label>
                  Start time
                  <input
                    type="time"
                    value={draft.time}
                    onChange={(e) => field("time", e.target.value)}
                  />
                </label>
              </div>
              <p className="form-help">Use the local time in Paris, Ontario.</p>
              <div className="two-grid">
                <label>
                  Venue
                  <input
                    value={draft.venue}
                    onChange={(e) => field("venue", e.target.value)}
                    maxLength={120}
                    required
                    placeholder="Hall, church, farm, arena…"
                  />
                </label>
                <label>
                  Area
                  <select
                    value={draft.area}
                    onChange={(e) => field("area", e.target.value)}
                  >
                    {Object.entries(submissionAreas).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Cost (if known)
                <input
                  value={draft.cost}
                  onChange={(e) => field("cost", e.target.value)}
                  maxLength={80}
                  placeholder="Free, $10 at the door, or by donation…"
                />
              </label>
              <label>
                What should neighbours know?
                <textarea
                  value={draft.details}
                  onChange={(e) => field("details", e.target.value)}
                  minLength={20}
                  maxLength={1200}
                  rows={5}
                  required
                  placeholder="What happens, who it is for, whether to register or just drop in."
                />
              </label>
              <label>
                Your event link
                <input
                  type="url"
                  value={draft.source_url}
                  onChange={(e) => field("source_url", e.target.value)}
                  maxLength={2048}
                  required
                  placeholder="https://…"
                />
              </label>
              <p className="form-help">
                A public page where the event appears: your site, your
                organization page, or your event post. Editors check the
                facts against it.
              </p>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={draft.public_details_only}
                  onChange={(e) =>
                    field("public_details_only", e.target.checked)
                  }
                  required
                />
                These details are public and contain no private information.
              </label>
              <input
                type="text"
                value={draft.website}
                onChange={(e) => field("website", e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                style={{ display: "none" }}
              />
              <div className="action-row">
                <button
                  className="button primary"
                  disabled={busy}
                  type="submit"
                >
                  {busy ? "Sending…" : "Send for editor review"}
                  <ArrowRight size={16} />
                </button>
              </div>
            </form>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </section>
        <aside className="contribution-aside">
          <ShieldCheck size={25} />
          <h2>Why a form, not a post?</h2>
          <ol>
            <li>Your event page or post is the source</li>
            <li>An editor checks the date, place and facts</li>
            <li>Approved events appear in the events listings</li>
          </ol>
          <p>
            No account or contact information is needed. The queue holds
            only the public details you provide.
          </p>
          <Link href="/editorial-policy">Our editorial policy</Link>
          <Link href="/privacy">Privacy details</Link>
        </aside>
      </div>
    </div>
  );
}

export function SubmissionReviewQueue() {
  const p = usePersonal();
  const [status, setStatus] =
    useState<CommunitySubmission["status"]>("pending");
  const [offset, setOffset] = useState(0);
  const requestSequence = useRef(0);
  const [rows, setRows] = useState<CommunitySubmission[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const canReview = !!p.profile && ["editor", "admin"].includes(p.profile.role);
  const load = useCallback(async () => {
    const sequence = ++requestSequence.current;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `/api/admin/submissions?status=${status}&offset=${offset}`,
        { cache: "no-store" },
      );
      const data = await response.json();
      if (!response.ok)
        throw Error(data.error || "Unable to load submissions.");
      if (sequence === requestSequence.current) setRows(data.submissions);
    } catch (e) {
      if (sequence === requestSequence.current) {
        setError(
          e instanceof Error ? e.message : "Unable to load submissions.",
        );
        setRows([]);
      }
    } finally {
      if (sequence === requestSequence.current) setLoading(false);
    }
  }, [status, offset]);
  useEffect(() => {
    if (p.ready && canReview) void load();
  }, [p.ready, canReview, load]);
  if (!p.ready) return <div className="page-wrap">Checking editor access…</div>;
  if (!canReview)
    return (
      <div className="page-wrap narrow">
        <section className="panel">
          <ShieldCheck />
          <h1>Editor access required</h1>
          <p>
            Sign in with an editor or admin account to review private
            submissions.
          </p>
          <Link className="button primary" href="/login">
            Sign in
          </Link>
        </section>
      </div>
    );
  return (
    <div className="page-wrap contribution-page">
      <span className="eyebrow">PRIVATE EDITORIAL QUEUE</span>
      <h1>Community submissions</h1>
      <p>
        Submissions are unverified leads. Marking one ready records editorial
        checks only. It never creates a public notice or sends notifications.
      </p>
      <Link className="text-link" href="/admin">
        Back to editorial workspace
      </Link>
      <label className="submission-status-filter">
        Review status
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as CommunitySubmission["status"]);
            setOffset(0);
          }}
        >
          <option value="pending">Pending</option>
          <option value="ready">Ready for separate publication review</option>
          <option value="rejected">Rejected</option>
        </select>
      </label>
      {loading ? (
        <p role="status">Loading submissions…</p>
      ) : rows.length ? (
        rows.map((row) => (
          <SubmissionReviewItem key={row.id} row={row} onDone={load} />
        ))
      ) : (
        !error && <p>No submissions in this view.</p>
      )}
      {!loading && !error && (
        <nav aria-label="Submission pages" className="action-row">
          <button
            className="button outline"
            disabled={offset === 0}
            onClick={() => setOffset(Math.max(0, offset - 25))}
          >
            Previous submissions
          </button>
          <span>Page {Math.floor(offset / 25) + 1}</span>
          <button
            className="button outline"
            disabled={rows.length < 25}
            onClick={() => setOffset(offset + 25)}
          >
            Next submissions
          </button>
        </nav>
      )}
      {error && (
        <div role="alert">
          <p>{error}</p>
          <button className="button outline" onClick={() => void load()}>
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
function SubmissionReviewItem({
  row,
  onDone,
}: {
  row: CommunitySubmission;
  onDone: () => Promise<void>;
}) {
  const [checks, setChecks] = useState<ReviewChecks>({
    source_verified: false,
    geography_verified: false,
    facts_verified: false,
    privacy_checked: false,
    ...row.review_checks,
  });
  const [notes, setNotes] = useState(row.review_notes || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function review(status: "ready" | "rejected") {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: row.id,
          status,
          review_notes: notes,
          review_checks: checks,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Unable to record review.");
      await onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to record review.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="panel submission-review-item">
      <span className="eyebrow">
        {row.status.toUpperCase()} · {submissionAreas[row.area]}
      </span>
      <h2>{row.title}</h2>
      <p className="submission-body">{row.body}</p>
      <a
        className="text-link"
        href={row.source_url}
        rel="noopener noreferrer"
        target="_blank"
      >
        Open submitted source
      </a>
      <p>
        Submitted{" "}
        {new Date(row.created_at).toLocaleString("en-CA", {
          timeZone: "America/Toronto",
        })}{" "}
        (Toronto time)
      </p>
      <fieldset>
        <legend>Required editorial checks</legend>
        {Object.entries(reviewChecks).map(([key, label]) => (
          <label className="check-row" key={key}>
            <input
              type="checkbox"
              checked={checks[key as keyof ReviewChecks]}
              onChange={(e) =>
                setChecks({ ...checks, [key]: e.target.checked })
              }
              disabled={busy || row.status !== "pending"}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <label>
        Review notes
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          minLength={10}
          maxLength={2000}
          disabled={busy || row.status !== "pending"}
        />
      </label>
      {row.status === "pending" && (
        <div className="action-row">
          <button
            className="button primary"
            disabled={
              busy ||
              notes.trim().length < 10 ||
              !Object.values(checks).every(Boolean)
            }
            onClick={() => void review("ready")}
          >
            Mark ready for publication review
          </button>
          <button
            className="button outline"
            disabled={busy || notes.trim().length < 10}
            onClick={() => void review("rejected")}
          >
            Reject submission
          </button>
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </article>
  );
}
