"use client";
import { useCallback, useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export function BriefingRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const lastRequest = useRef(0);
  const refresh = useCallback(() => {
    lastRequest.current = Date.now();
    startTransition(() => router.refresh());
  }, [router]);
  useEffect(() => {
    if (!lastRequest.current) lastRequest.current = Date.now();
    function check() {
      if (
        !pending &&
        document.visibilityState === "visible" &&
        navigator.onLine &&
        Date.now() - lastRequest.current >= 60_000
      )
        refresh();
    }
    const timer = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, [pending, refresh]);
  return (
    <button
      type="button"
      className="brief-refresh"
      onClick={refresh}
      disabled={pending}
      aria-label="Refresh local updates"
    >
      <RefreshCw size={16} aria-hidden="true" />
      <span>{pending ? "Checking…" : "Refresh"}</span>
    </button>
  );
}
