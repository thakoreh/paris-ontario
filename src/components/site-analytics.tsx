"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useLayoutEffect } from "react";
import { SUPPORT_PATH } from "@/lib/support-feature";

// Sensitive resource searches must not trigger GA enhanced-measurement events.
// Keep the existing site-wide behaviour elsewhere. The Support Navigator link
// also uses a full document navigation so a preloaded tag is not carried in.
export function SiteAnalytics({ measurementId }: { measurementId?: string }) {
  const path = usePathname();
  const privateGuide =
    path === SUPPORT_PATH || path.startsWith(SUPPORT_PATH + "/");
  useLayoutEffect(() => {
    if (measurementId) {
      (window as unknown as Record<string, unknown>)[
        "ga-disable-" + measurementId
      ] = privateGuide;
    }
  }, [measurementId, privateGuide]);
  if (!measurementId || privateGuide) return null;
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
        strategy="afterInteractive"
      />
      <Script
        id="ga4-init"
        strategy="afterInteractive"
      >{`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', ${JSON.stringify(measurementId)});`}</Script>
    </>
  );
}
