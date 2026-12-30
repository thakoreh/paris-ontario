# Brant Support Navigator — release and editorial operations

## Product scope

A free, read-only guided directory for Paris and Brant-area residents. It is not
a clinical triage, safety planning, benefits adjudication, legal advice,
emergency dispatch, shelter reservation or ride-booking service. It makes no
claims about current openings, stock, wait times, coverage at an address,
benefit amounts or a user's eligibility.

The module provides 55 distinct public resources across eight needs: food,
housing/safety, health, children/families, transportation, seniors/caregivers,
financial/employment and settlement. Each item has a source URL, source label,
review date, audience/eligibility caveat, cost caveat, practical next step and
contact modes. Public phone numbers are included when reviewed. Providers are
not ranked or paid for placement. 211 is an always-present alternative;
immediate emergencies are directed to 911. Phone-only entries explicitly
require a reviewed telephone number. "Start from home" is remote first contact
or at-home service, not a promise that a provider can complete the service
remotely or deliver to a specific address.

## Curation and verification

All initial records were reviewed against provider, municipal, provincial,
federal or recognized community-directory information on 2026-12-28. The
sources include the County's Brant Cares directory, the regional housing and
childcare service manager (City of Brantford), Canadian Red Cross, Grand Erie
Public Health, local nonprofit providers and the original Ontario/Canada
program pages. Entries sharing a source describe distinct named services;
for example, the Housing Resource Centre, Housing Stability Fund and
Identification Clinic are separate supports listed by the City.

There are 48 distinct resource URLs. In a bounded read-only HTTP link probe on
2026-12-28, 42 returned HTTP 200. Three Ontario government pages blocked the
automated request (HTTP 403) and three Grand Erie Public Health pages gave
HTTP 202; their content was independently retrieved through public search
results. These responses are not proof of broken user-facing links or of
availability. Confirm those six pages in a normal staging browser and check
the original contacts before public launch. No providers were contacted,
appointments booked or private information supplied.

**Do not** advance a review date merely because a page responds with 200.
At least monthly, and immediately after a provider reports a change:

1. Open each original page and check its program name, service geography,
   contact, phone, eligibility wording, intake method, location and costs.
2. Correct conflicting or discontinued details; remove unconfirmed services
   rather than inventing replacements. If a provider has no published phone,
   provide the source link and 211 alternative instead of guessing.
3. Update each changed/rechecked resource's review date individually (the
   common initial review date is currently a constant; an individual resource
   can be given its own reviewedOn date when rechecking). A source older than
   90 days is visibly overdue. If all sources become stale, leave the 211
   alternative prominent and re-review before promoting the guide.
4. Re-run directory, phone/link format, UI and production-gate tests. Provider
   pages are not scraped at request time. Do not add real-time claims unless
   a reliable and permitted current source actually supports them.

## Privacy

No forms asking for sensitive details, geolocation, backend endpoint,
database migration, account-linked records, localStorage/sessionStorage
writes, messaging or background tracking. Search and checklist state are
temporary in-page memory, never appended to URLs; back-forward cache restore
clears them. No application is filed by the guide. The user's browser/phone
may retain navigation history, and printed material can contain sensitive
program choices. Explicit clear/reset, print-only checklist and privacy
information are included.

The Services entry intentionally uses a full document navigation. The
existing optional Google Analytics script is not rendered on the guide
route, and the per-measurement disabling flag is set on the guide if a
client-side navigation starts from an already-instrumented page. No custom
guide events are emitted. Verify the site-wide GA configuration and actual
network traffic in staging (including outbound provider links) before
enabling; if any additional tag manager or replay integration is introduced,
exclude this route too. The test uses an inert measurement ID and intercepts
all external HTTPS requests.

## Launch checklist

1. Review this independently of Demand Map and Neighbourhood Intelligence.
   Require unit, typecheck, lint, build, publisher and both viewport browser
   checks to pass. No merges or deployments without owner approval.
2. Keep `SUPPORT_NAVIGATOR_ENABLED=false` or unset at build/deploy. The
   direct `/services/support` screen is closed/noindex with a 211 fallback;
   Services and sitemap do not advertise it. No extra external requests.
3. In staging set `SUPPORT_NAVIGATOR_ENABLED=true` and rebuild/redeploy
   (Services and sitemap retain existing static/ISR behaviour). Confirm
   entry, metadata, sitemap, directory count, category search, phone links,
   print layout, checklist clearing, larger text, narrow screen, provider
   sources (including the six bot-restricted pages), 211/911 labels and
   Google Analytics suppression. Use a synthetic search, not resident data.
   Confirm the editorial team can maintain monthly reviews and correct
   outdated entries. The development-only preview flag makes the UI
   available for deterministic browser tests but has no production effect.
4. Only after owner approval set the same flag in the production deployment
   environment, rebuild/redeploy and smoke-test the guide and existing site
   routes. No paid services, advertising, sponsorship, institutional
   licensing or provider integration are activated.
5. Rollback: switch the flag off and rebuild/redeploy, clearing cached
   Services/sitemap if necessary. Verify closed/noindex direct page and no
   discovery. No database rollback, retention work or accounts are needed.

Commercial licensing or sponsored listings, multilingual interpretation,
real-time intake, applications, reservations and expansion beyond reviewed
service geography need separate product/editorial validation. The free
resident tool is complete within its stated directory scope.
