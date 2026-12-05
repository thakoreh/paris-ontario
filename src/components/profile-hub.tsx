"use client";
import React from "react";
import Link from "next/link";
import { PageIntro } from "./page-intro";
import { usePersonal } from "./provider";

const profileLinks = [
  ["/app/area", "My area"],
  ["/app/saved", "Saved"],
  ["/app/locations", "My locations"],
  ["/app/alerts", "Alerts"],
  ["/app/settings", "Account settings"],
] as const;

export function ProfileHub() {
  const personal = usePersonal();
  return (
    <div className="page-wrap narrow">
      <PageIntro section="Account" title="Your profile">Your area, saved updates and alert preferences in one place.</PageIntro>
      {!personal.ready ? (
        <p>Loading your profile…</p>
      ) : personal.profile ? (
        <nav className="profile-links panel" aria-label="Profile tools">
          {profileLinks.map(([href, label]) => (
            <Link
              className="button outline"
              key={href}
              href={href}
              prefetch={false}
            >
              {label}
            </Link>
          ))}
        </nav>
      ) : (
        <section className="panel">
          <h2>Sign in to your Paris Pulse</h2>
          <p>
            Manage your area, saved updates, locations, alerts and account
            settings.
          </p>
          <Link className="button primary" href="/login">
            Sign in
          </Link>
        </section>
      )}
      <Link className="button outline" href="/share-update">
        Share an update
      </Link>
    </div>
  );
}
