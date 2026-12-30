# Neighbourhood intelligence: launch and rollback

This is a read-only address and neighbourhood research feature, not a property
inspection, a school-boundary determination, a permit/approval determination or a
commercial valuation. It is independent of the community demand map.

## What ships

- `/services/property` is discoverable from Services when enabled. Select a
  geocoded Paris-area address or one of five approximate neighbourhood anchors,
  and a 1, 2 or 3 km radius.
- The County of Brant public planning GIS layer supplies mapped application
  records, statuses and listed dates. Matching measures approximate distance to
  mapped polygons (including holes), not distance to a centroid or a property
  boundary. Record counts are not unique application counts.
- Active verified, official-source Paris Pulse notices are matched by point,
  listed street or explicit town-wide scope. Partial or unavailable coverage is
  reported. These are not certified road conditions.
- Up to five reports can be saved without an account. Each saves the selected
  coordinates, label, radius and reviewed planning snapshot in local storage.
  Comparing on a later visit identifies added, altered and no-longer-returned
  records; disappearance does **not** prove an application was completed or
  decided. With stale/missing planning data, comparisons cannot advance.
- Print and original-source links are provided. The school, zoning, building
  permit, conservation and improvement-funding links are manual official checks,
  not inferred results. No paid reports, billing, geocoding on a saved report,
  emails, background notifications, database migrations or writes.

## Source contract and operational limits

Official planning landing page:
https://www.brant.ca/planning-and-development/active-applications/

Read-only GIS query:
https://maps.brant.ca/arcgis/rest/services/CollectorData/PlanningURL_FS/FeatureServer/0/query

The API uses a fixed WGS84 bounding envelope `-80.5,43.10,-80.27,43.29` covering
report centres within 5 km of central Paris and their 3 km maximum search radius.
Only allowlisted public record identifiers, site addresses, types, statuses,
decision and date fields and mapped footprints are requested. No applicant,
agent, owner or roll-number fields, unrestricted proposal text or attachments
are included. No selected property coordinates or search terms are forwarded
to the County endpoint. Address search uses the existing Photon service;
neighbourhood selection and reopen do not trigger it.

Server-side shared cached query, revalidate after 15 minutes; snapshots older
than one hour are marked stale in the browser and cannot advance comparison.
The request has an 8-second timeout; redirect, non-JSON, error, wrong CRS,
invalid geometry, incomplete field schema, duplicate records, transfer limit
or size overflow fail closed. A cache may serve the prior snapshot during an
upstream revalidation; its original checked-at timestamp is preserved.
Do not treat a map result as exhaustive planning coverage or listed dates as
confirmed meeting schedules. Calendar date fields encoded at UTC midnight
are displayed as the County's encoded calendar date; record edit timestamps
use Toronto time. Verify dates and status with the County's original notices.

Development check against the real layer on 2026-12-28: 85 mapped polygon
records in the fixed envelope; 22 within 2 km of the approximate Downtown
Paris anchor. These counts are an observed development check, not fixtures or
promised deployment results. No live dataset is stored in the repository.

Review the eight official resource links in
`src/data/property-resources.ts` after launch and at least monthly. Check GIS
schema/availability and source attribution on staging before enabling and
after a provider change. Confirm the source's public access and applicable
reuse conditions before public enablement.

## Release steps

1. Review PR and require all lint/type/unit/production build, publisher and
   browser jobs to pass. Merge/deploy only with owner approval.
2. Default `PROPERTY_INTELLIGENCE_ENABLED=false` (or absent) in the deployment
   environment. Existing Services and sitemap must not advertise the route; direct
   access shows a closed/noindex screen. API returns HTTP 503 without any source
   request. The development-only preview flag exposes UI for mocked browser tests,
   not the API.
3. Set `PROPERTY_INTELLIGENCE_ENABLED=true` in a non-production preview/staging
   environment and rebuild/redeploy (Services has ISR). Confirm the public
   source is reachable with the real deployed server's egress and that the API
   returns a fresh planning snapshot. Verify notice feed availability with the
   stage database, compare a public neighbourhood anchor against the County
   map, verify each official link and test address select/empty/error cases.
   Check narrow mobile layout, keyboard accessibility, shortlist save/reload,
   change review, print, stale-source and outage states. No personal addresses
   are necessary for the smoke test; do not write account data.
4. When owner approves, set the same flag and rebuild/redeploy production.
   Check Services link, route metadata, sitemap, real API, existing Roads and
   Services routes and site logs. Do not simulate a development or notice.
5. Roll back by setting the feature flag to false and rebuilding/redeploying,
   including clearing old cached Services HTML if necessary. Confirm API 503,
   noindex and sitemap exclusion. No database rollback or backfill is needed.
   Local shortlists remain in the resident's browser until removed or cleared on the report page, with guest Clear browser data in Settings, or in browser site-data settings.

## Scope boundary

Commercial/paid reports, certified school eligibility, parcel zoning and
grant eligibility, house prices, and subscription or email monitoring require
separate user validation, licensed/authoritative data, consent and release
review. No placeholders imply that these capabilities exist today.
