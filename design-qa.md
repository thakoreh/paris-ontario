# Paris Pulse — Everyday Companion visual QA

## Reference and intent

The owner selected Option 1 on December 26, 2026: a modern, illustrated town-companion homepage with a compact bridge wordmark, DM Sans, fresh white and evergreen surfaces, visible source-linked local conditions, an address-aware search/area control, and a supporting upcoming-date/discovery rail. The former newspaper masthead, serif hierarchy and ruled feed were not the target.

## Rendered comparison and corrections

- Captured the actual existing Next.js app at 1440 × 1000 and 390 × 900 using the isolated relative-data test fixture, and compared both with the owner's selected mockup and the live previous design.
- Desktop: the intended green sans-serif wordmark, illustrated river banner, area selector, search, white briefing surface and illustrated discovery rail are present. Mobile intentionally drops the decorative hero art to put search and local conditions earlier; the five destinations remain reachable. Source text and state are not hardcoded to the concept's sample events.
- The first local render exposed a real missing-art route (404). Registered only the exact static illustration paths and the existing river SVG in middleware; a regression test checks real image content and confirms unknown art paths still return 404. Captured the corrected artwork loading in the actual app.
- Events now starts with its h1 and search controls, rather than presenting weekend inspiration before the page's title. Places uses a three-, two-, or one-column responsive directory, with distinct 44px source/directions actions and no invented ratings/photos/hours.
- On the local fixture, source coverage and the recorded notice/deadline differ from live data; the design preserves this distinction. Fresh/alert and stale-status ordering is tested separately. The illustrations are generic, decorative, not documentary pictures or current hazard maps.
- 52 route entries checked at 320, 390, 768 and 1440 CSS px (208 observations): zero document/inspected-child horizontal overflow or captured JS page errors. Route entries include signed-out/gated surfaces, redirects and framework not-found views; this is not a signed-in staff or production data audit. Final minor service grid/source-link alignment refinements are rechecked separately.
- Initial 26 targeted desktop/mobile browser regressions passed, including axe A/AA, keyboard skip focus, 200% root text, area/filter/search persistence and image availability. Subsequent focused regressions exercise the final Events/directory changes. Full CI on the PR remains the release gate.

## Boundaries

No changes to production data, source ingestion, authentication or subscriptions, public posting, or private location handling. The sole routing adjustment allows the exact named public art assets. Local fixture verification is not a hosted branch preview or a claim of full WCAG compliance. The production site remains on the earlier release pending merge/deployment approval.

**Visual QA for the local fixture: passed.** Hosted verification and full regression CI are separate release gates.
