# Roadwork source reconciliation

Today and Roads share `loadRoadworks`. There are two kinds of records:

- County project schedule rows are planning dates. A row does not prove a closure is active. Rows with a passed, recognizable end date move to **Earlier dates, reopening not confirmed** on Roads.
- A closure bulletin identifies an affected segment and an effective date window. While a segment is tracked, its recognized project row cannot override the bulletin. The site re-reads the approved original URL (five-minute cache), shows the article date and check date separately, and keeps the date tentative or approximate if the notice does.

The registry initially tracks the Bethel Road closure west of Folsetter Drive and the Woodslee Avenue closure at Grand River Street North. Both County articles are read directly; the originally observed dates are regression cases, not values used to replace a date that the original page changes. This is a deliberately narrow parser, not a general interpretation of all County road notices. The registry in `src/lib/county-roadworks.ts` specifies which rows it reconciles, the date range to monitor, and the expected notice wording. Add new closures or new URLs only after verifying the official source, affected segment, timing and wording. If the authority publishes an updated notice at a different URL, replace the tracked bulletin after review rather than running overlapping records for the same incident.

If a source is unavailable, overdue for a check (30 minutes), changed beyond the recognized wording, or past its scheduled date, the site cannot verify current conditions. It links to the County or Municipal511 and does not conclude that the road reopened. A tentative date never becomes a confirmed closure even when that day arrives. Rapid, traffic-critical changes still warrant checking the County or Municipal511. The weekly view is a decision aid, not a live traffic map or a routing service.

The Woodslee bulletin establishes an access change for watermain work. It is not evidence that there is, or is not, a drinking-water advisory. The status strip uses the bulletin's qualified dates and drops unrelated assurance when that is its linked source. The road view does not create map geometries, notify subscribers, or change published notice records.

Verification: run `npm test -- tests/county-roadworks.test.ts tests/status.test.ts tests/roads-resident.test.tsx`. Before rollout, compare both original notices with the Dates and County links on Today and Roads; sanity-check the unavailable-source state separately. Keep original project and bulletin links accessible even when the expected end has passed.
