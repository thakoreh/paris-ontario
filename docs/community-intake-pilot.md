# Private community intake pilot

Status: code prepared, not open. No hosting settings, database records or public
submissions were changed to prepare this release.

## What a participant sees

- Community organizers can send a source-backed listing through `/submit-event`;
  residents can share a local tip through `/share-update` or suggest a correction
  through `/suggest-correction`. Give only public details and an original public
  source. A correction uses the title of the affected notice or listing and the
  updated source; it does not edit the article. If the intake is closed, the
  pages show a status and links to existing public information, without forms.
- The browser reads an availability signal that contains no queue records,
  account data or service errors. A successful submission only confirms it is
  pending editor review. It does not send an email or notification, publish
  anything, or promise a response. No recipient address is exposed.
- Initial pilot: use a few invited organizers and residents with public source
  pages. The form is anonymous, not access-controlled by invitation; if these
  flags open on the public site, anyone with access can use it within the
  existing limits. Run the initial limited group in an authorized private
  staging environment if membership must be enforced. Do not invite or contact
  anyone without separate permission.

## Before setting either production flag

1. Name a primary editor and backup; agree on a daily review check for the pilot
   and shut intake if nobody can cover it. Keep correction, event and tip
   decisions in the private queue. Confirm venue, date/time, cost, audience,
   public source, geographic relevance, cancellation and duplication. Reject
   private addresses, unsubstantiated claims, personal accusations and items
   whose source cannot be checked. “Ready” is an internal decision, not approval
   to publish or notify.
2. Approve and document a retention schedule, who can perform cleanup, exception
   handling and provider backup retention. There is no automatic deletion of
   submissions in this release. Proposed for approval: resolve or discard
   pending items within 14 days; remove rejected items after 30 days; remove
   approved raw evidence after 60 days, keeping only the separately verified
   public listing and correction log. If sensitive details are accidentally
   received, notify the operator for expedited removal; do not copy them to
   review notes, logs, issue trackers or public drafts. The existing app service
   role intentionally cannot delete submitted records.
3. Keep a dated weekly cleanup check with an authorized database operator: count
   eligible rows privately by age/state without exporting bodies, reconcile
   exceptions with the editor, authorize the scoped cleanup, then verify the
   eligible count and log aggregate counts only. Keep abuse counters separate:
   the existing intake transaction removes batches of expired counters older
   than 48 hours during traffic. Review any residual counters after shutdown.
   Do not add service-role delete, bulk-export or a web cleanup endpoint.
4. Verify the existing private intake migration and read-only readiness RPC in
   staging, canonical site origin, restricted ingress, proxy-supplied header,
   secret storage and provider privileges. The app must be unreachable directly
   around the trusted proxy. Mitigate abuse with the existing per-client/global
   budgets and provider limits, and monitor aggregate accepted/rejected/error
   counts without storing raw addresses. Verify privacy copy against the policy
   actually adopted. Do not copy secrets into branches or deploy screenshots.
5. In approved staging only, set both `COMMUNITY_SUBMISSIONS_ENABLED` and
   `COMMUNITY_PILOT_OPERATIONS_CONFIRMED` after verifying these gates. Test a
   synthetic update, event and correction, confirm one private pending record
   each, verify no public listing or notification, confirm anonymous visitors
   cannot read the editor queue, and test submission errors and duplicates.
   Reset staging flags afterwards. Separately approve production activation,
   who will review it and how it will be turned off.

## Pause and close

Set `COMMUNITY_SUBMISSIONS_ENABLED=false` to stop receiving new submissions; the
other gate defaults to false too. Verify the readiness response reports closed,
the POST route declines, and direct public form pages only show fallback links.
The editor queue remains available to authorized staff to resolve or privately
remove already received material under the approved process. No new provider,
contact address or subscription is required.
