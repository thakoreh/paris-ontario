"use client";
import React, { useEffect, useState } from "react";

/**
 * Quiet device push opt-in for the home page. No account: Paris Pulse
 * personalizes by device, so the subscription belongs to this browser.
 * Permission is asked only on a tap, never on load, and the same
 * control turns alerts back off. Renders nothing when push is
 * unsupported or the server has no VAPID keys configured.
 */
export function PushSubscribe() {
  const [state, setState] = useState<
    "hidden" | "ready" | "subscribed" | "denied"
  >("hidden");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const canPush =
      window.isSecureContext &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;
    if (!canPush) return;
    let active = true;
    (async () => {
      try {
        const config = await fetch("/api/push").then((r) => r.json());
        if (!active || !config?.ready || !config?.publicKey) return;
        const registration = await navigator.serviceWorker.getRegistration("/");
        const existing = await registration?.pushManager.getSubscription();
        if (!active) return;
        setState(
          existing
            ? "subscribed"
            : Notification.permission === "denied"
              ? "denied"
              : "ready",
        );
      } catch {
        /* The control stays hidden when anything is unavailable. */
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function enable() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    let created: PushSubscription | null = null;
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "ready");
        setMessage(
          "Notifications were not allowed. You can change this in your browser's site settings.",
        );
        return;
      }
      const config = await fetch("/api/push").then((r) => r.json());
      if (!config?.ready || !config?.publicKey)
        throw new Error("Alerts are not configured on the server yet.");
      await navigator.serviceWorker.register("/push-sw.js", { scope: "/" });
      const registration = await navigator.serviceWorker.ready;
      let sub = await registration.pushManager.getSubscription();
      if (!sub) {
        const key = config.publicKey.replace(/-/g, "+").replace(/_/g, "/");
        const bytes = Uint8Array.from(
          atob(key.padEnd(Math.ceil(key.length / 4) * 4, "=")),
          (c) => c.charCodeAt(0),
        );
        sub = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: bytes,
        });
        created = sub;
      }
      const response = await fetch("/api/push/device", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!response.ok) throw new Error("Unable to save this device.");
      setState("subscribed");
      setMessage("Alerts are on for this device. New Paris updates will reach this browser after they are published and live.");
    } catch (error) {
      if (created) await created.unsubscribe().catch(() => false);
      setMessage(
        error instanceof Error ? error.message : "Unable to enable alerts.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const sub = await registration?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/device", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        }).catch(() => undefined);
        await sub.unsubscribe().catch(() => false);
      }
      setState("ready");
      setMessage("Alerts are off for this device.");
    } finally {
      setBusy(false);
    }
  }

  if (state === "hidden") return null;
  return (
    <div className="push-subscribe">
      <span className="push-subscribe-label">New updates, as they publish</span>
      {state === "subscribed" ? (
        <>
          <span className="push-subscribe-state">Alerts on for this device</span>
          <button type="button" className="push-subscribe-button" disabled={busy} onClick={disable}>
            Turn off
          </button>
        </>
      ) : state === "denied" ? (
        <span className="push-subscribe-state">
          Notifications are blocked in this browser&rsquo;s site settings
        </span>
      ) : (
        <button type="button" className="push-subscribe-button" disabled={busy} onClick={enable}>
          Get alerts on this device
        </button>
      )}
      {message && (
        <span className="push-subscribe-message" role="status">
          {message}
        </span>
      )}
    </div>
  );
}
