-- Device-based browser push subscriptions (no account).
--
-- Paris Pulse dropped reader accounts on 2026-12-09 in favour of
-- device-based personalization, so push subscriptions key on the push
-- endpoint itself instead of a user. The optional area is the area the
-- visitor picked as home on this device, in the submission-area
-- vocabulary; it is stored for a later targeting step and does not
-- filter delivery yet. All access is service-role only: the API route
-- writes with the service client, and the notify script reads and
-- prunes with it. Residents cannot read or write this table directly.
create table public.device_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  area text check (area is null or area in ('all-paris', 'downtown', 'north-paris', 'south-paris', 'east-paris', 'west-paris')),
  user_agent text,
  last_notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.device_push_subscriptions enable row level security;
revoke all on public.device_push_subscriptions from public, anon, authenticated;
grant all on public.device_push_subscriptions to service_role;
