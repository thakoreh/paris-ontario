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
  ["/app/settings", "Settings"],
] as const;

export function ProfileHub() {
  const personal = usePersonal();
  const staff =
    personal.profile &&
    (personal.profile.role === "editor" || personal.profile.role === "admin");
  return (
    <div className="page-wrap narrow">
      <PageIntro section="On this device" title="Your profile">
        Your area, saved updates and alert preferences, kept on this device.
        No account needed.
      </PageIntro>
      {!personal.ready ? (
        <p>Loading your profile…</p>
      ) : (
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
          {staff && (
            <Link className="button outline" href="/admin" prefetch={false}>
              Editor tools
            </Link>
          )}
        </nav>
      )}
      <Link className="button outline" href="/share-update">
        Share an update
      </Link>
    </div>
  );
}
