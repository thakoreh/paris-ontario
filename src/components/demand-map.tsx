"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import {
  areaKeys, categoryKeys, demandAreas, demandCategories, demandBallotSchema,
  demandSnapshotSchema, demandBandLabel, type DemandArea, type DemandCategory,
  type DemandSnapshot, type ResultArea,
} from "@/lib/demand-map";
import styles from "./demand-map.module.css";

const endpoint = "/api/demand-map";
const mapAreas: Exclude<ResultArea, "town">[] = ["north-paris", "west-paris", "downtown", "east-paris", "south-paris"];
type LoadState = "loading" | "closed" | "unavailable" | "ready";

export function DemandMap() {
  const [state, setState] = useState<LoadState>("loading");
  const [snapshot, setSnapshot] = useState<DemandSnapshot | null>(null);
  const [area, setArea] = useState<DemandArea | "">("");
  const [categories, setCategories] = useState<DemandCategory[]>([]);
  const [filter, setFilter] = useState<ResultArea>("town");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(false);
  const lock = useRef(false);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    setState("loading");
    try {
      const response = await fetch(endpoint, { cache: "no-store", credentials: "same-origin", signal });
      if (!response.ok) throw Error();
      const body = await response.json();
      if (signal?.aborted) return;
      if (body.accepting === false) {
        setState("closed");
        setSnapshot(null);
        return;
      }
      const parsed = demandSnapshotSchema.parse(body.snapshot);
      if (body.accepting !== true) throw Error();
      setSnapshot(parsed);
      setState("ready");
    } catch {
      if (!signal?.aborted) setState("unavailable");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || state !== "ready" || snapshot?.voted || receipt) return;
    const input = demandBallotSchema.safeParse({ area, categories });
    if (!input.success) { setError("Choose an area and one to three priorities."); return; }
    lock.current = true;
    setSending(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        credentials: "same-origin", body: JSON.stringify(input.data),
      });
      const body = await response.json();
      if (!response.ok || !["accepted", "already_voted"].includes(body.status)) {
        setError(typeof body.error === "string" ? body.error : "We couldn't confirm your vote. Try again.");
        return;
      }
      setReceipt(true);
      setSnapshot((previous) => previous ? { ...previous, voted: true } : previous);
      setFilter(input.data.area === "all-paris" ? "town" : input.data.area);
      await refresh();
    } catch {
      setError("We couldn't confirm your vote. Please try again; your ballot will only count once.");
    } finally {
      setSending(false);
      lock.current = false;
    }
  }

  const result = snapshot?.areas.find((row) => row.area === filter);
  const total = snapshot?.areas.find((row) => row.area === "town")?.participants;
  const voted = receipt || snapshot?.voted;
  const choices = [...(result?.priorities || [])].sort((a, b) => b.lower - a.lower || demandCategories[a.category].localeCompare(demandCategories[b.category]));
  return <div className={styles.layout}>
    <section className={styles.vote} aria-labelledby="demand-vote">
      <h2 id="demand-vote">Have your say</h2>
      <a className={styles.resultsLink} href="#demand-results">View community results ↓</a>
      {voted && <div className={styles.receipt} role="status">
        <CheckCircle2 aria-hidden="true" size={24} />
        <div><strong>{receipt ? "Thanks for sharing your priorities." : "You've already voted from this browser."}</strong>
          <p>Your ballot is counted once. Explore the community results.</p></div>
      </div>}
      {!voted && state === "ready" && <form onSubmit={submit}>
        <p>Pick up to three things you would use if they were available closer to home. One ballot per browser, no account required.</p>
        <label className={styles.field} htmlFor="demand-area">Which part of Paris should they serve?</label>
        <select id="demand-area" value={area} onChange={(event) => setArea(event.target.value as DemandArea | "")} required disabled={sending}>
          <option value="">Choose an area</option>
          {areaKeys.map((key) => <option key={key} value={key}>{demandAreas[key]}</option>)}
        </select>
        <fieldset disabled={sending} className={styles.choices}>
          <legend>What would you like to see more of?</legend>
          <p className={styles.hint} id="demand-limit" aria-live="polite">{categories.length} of 3 priorities selected</p>
          {categoryKeys.map((key) => {
            const checked = categories.includes(key);
            return <label key={key} className={styles.choice} data-selected={checked}>
              <input type="checkbox" checked={checked} disabled={!checked && categories.length === 3}
                onChange={() => setCategories((current) => current.includes(key) ? current.filter((item) => item !== key) : current.length < 3 ? [...current, key] : current)} aria-describedby="demand-limit" />
              <span>{demandCategories[key]}</span>
            </label>;
          })}
        </fieldset>
        <p className={styles.privacy}><ShieldCheck size={20} aria-hidden="true" /> No name, address or account. Your choices are shown only as grouped results.</p>
        <p className={styles.hint}>Ballots cannot be edited after submission. An essential browser cookie helps prevent repeat votes. <Link href="/privacy">Read how we protect your data.</Link></p>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className="button primary" type="submit" disabled={sending || !area || !categories.length}>{sending ? "Submitting…" : "Submit priorities"} <ArrowRight aria-hidden="true" size={18} /></button>
      </form>}
      {!voted && state === "loading" && <p role="status">Loading the survey…</p>}
      {!voted && state === "closed" && <p role="status">Voting is currently closed.</p>}
      {state === "unavailable" && <div role="status"><p>We couldn’t load the survey or latest results. Please try again.</p><button className="button outline" onClick={() => void refresh()}>Try again</button></div>}
    </section>
    <section className={styles.results} aria-labelledby="demand-results">
      <header>
        <h2 id="demand-results">Paris Demand Map</h2>
        <p>See where neighbours are asking for more local options.</p>
      </header>
      {state === "ready" && snapshot && <>
        <div className={styles.metric}>
          <div><strong>{total ? demandBandLabel(total) : "Getting started"}</strong><p>{total ? "Participating browsers · last 180 days" : "Participation appears once enough ballots arrive."}</p></div>
          <MapPin size={28} aria-hidden="true" />
        </div>
        <div className={styles.map}>
          <div className={styles.mapHeader}><h3>Explore by area</h3><span>Approximate areas, not boundaries</span></div>
          <button type="button" className={styles.town} aria-pressed={filter === "town"} onClick={() => setFilter("town")}>All Paris responses</button>
          <div className={styles.zones} role="group" aria-label="Neighbourhood result filters">
            {mapAreas.map((key) => {
              const participants = snapshot.areas.find((row) => row.area === key)?.participants;
              return <button type="button" data-zone={key} aria-pressed={filter === key} key={key} onClick={() => setFilter(key)}>
                <strong>{demandAreas[key]}</strong><span>{participants ? demandBandLabel(participants) : "Not enough data"}</span>
              </button>;
            })}
          </div>
        </div>
        <div className={styles.priorityResults} aria-live="polite">
          <h3>{filter === "town" ? "All Paris" : demandAreas[filter]} priorities</h3>
          {choices.length ? <ul className={styles.rankList}>
            {choices.map(({ category, lower }) => <li key={category}>
              <div><span>{demandCategories[category]}</span><strong>{demandBandLabel(lower)} votes</strong></div>
              <progress value={lower} max={result?.participants || lower} aria-label={`${demandCategories[category]}: ${demandBandLabel(lower)} votes`} />
            </li>)}
          </ul> : <div className={styles.empty}><strong>Not enough responses yet</strong><p>Results appear in groups of five or more. Every valid ballot helps build a clearer picture.</p></div>}
        </div>
      </>}
      {state !== "ready" && <p className={styles.hint}>{state === "loading" ? "Loading community results…" : "Community results are unavailable right now."}</p>}
      <div className={styles.method}>
        <h3>How to read these results</h3>
        <p>These are voluntary responses, not a representative survey or a prediction of customer demand. People can select up to three priorities. Counts are rounded into ranges of five, and small groups are hidden to protect privacy. Results include the last 180 days.</p>
        <p>Area choices are self-reported and approximate. All Paris includes people who didn’t specify a neighbourhood. No demographics or home addresses are collected.</p>
      </div>
    </section>
  </div>;
}
