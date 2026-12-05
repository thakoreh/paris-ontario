"use client";
import React from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { Notice } from "@/types";
import { useQueryState } from "@/lib/query-state";
import { searchSite } from "@/lib/site-search";

export function SiteSearch({ notices }: { notices: Notice[] }) {
  const [query, setQuery] = useQueryState("q");
  const results = searchSite(query, notices);
  return (
    <section className="edition-search" aria-label="Site search">
      <div className="edition-search-field">
        <Search size={19} aria-hidden="true" />
        <label className="sr-only" htmlFor="site-search">
          Search Paris Pulse
        </label>
        <input
          id="site-search"
          type="search"
          aria-describedby="edition-search-help"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Paris Pulse"
        />
      </div>
      <p className="sr-only" id="edition-search-help">
        Search services, guides, places to explore and local notices.
      </p>
      {query.trim() && (
        <div className="edition-search-results" aria-live="polite">
          {results.length ? (
            <>
              <h2>Search results</h2>
              {results.map((result) => (
                <article className="panel" key={result.id}>
                  <span>{result.kind}</span>
                  <h3>
                    <Link href={result.href}>{result.title}</Link>
                  </h3>
                  <p>{result.description}</p>
                  <a href={result.sourceUrl}>Original source ↗</a>
                </article>
              ))}
            </>
          ) : (
            <p>
              No matches yet. Try a shorter search, or browse{" "}
              <Link href="/services">Services</Link> and{" "}
              <Link href="/explore">Explore</Link>.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
