"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type IntakeKind = "update" | "event" | "correction";

export const contributionKinds = {
  update: {
    title: "Share a local update",
    href: "/share-update",
    closed: "Local update submissions are currently closed.",
  },
  event: {
    title: "Submit an event",
    href: "/submit-event",
    closed: "Event submissions are currently closed.",
  },
  correction: {
    title: "Suggest a correction",
    href: "/suggest-correction",
    closed: "Correction requests are currently unavailable.",
  },
} as const;

// Links on the same page can share an in-flight check. Do not cache the
// result: accessibility of the private queue can change between requests.
let inFlight: Promise<boolean> | undefined;
function loadAvailability() {
  if (inFlight) return inFlight;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  inFlight = fetch("/api/community-submissions", {
    cache: "no-store",
    signal: controller.signal,
  })
    .then(async (response) => {
      if (!response.ok) return false;
      const data = await response.json();
      return data?.accepting === true;
    })
    .catch(() => false)
    .finally(() => {
      clearTimeout(timeout);
      inFlight = undefined;
    });
  return inFlight;
}

export function useContributionAvailability() {
  const [accepting, setAccepting] = useState<boolean | null>(null);
  useEffect(() => {
    let mounted = true;
    void loadAvailability().then((value) => {
      if (mounted) setAccepting(value);
    });
    return () => { mounted = false; };
  }, []);
  return accepting;
}

export function ContributionLink({
  kind = "update",
  className,
}: {
  kind?: IntakeKind;
  className?: string;
}) {
  const accepting = useContributionAvailability();
  const item = contributionKinds[kind];
  return accepting === true ? (
    <Link href={item.href} className={className} prefetch={false}>
      {item.title}
    </Link>
  ) : (
    <span>
      {accepting === false ? item.closed : "Checking submission availability…"}
    </span>
  );
}
