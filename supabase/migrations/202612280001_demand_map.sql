-- Independent opt-in survey. No account, name, address, free text or personal demographics.
create table public.demand_map_ballots (
  community_id uuid not null references public.communities(id),
  voter_hash text not null check (voter_hash ~ '^[a-f0-9]{64}$'),
  area text not null check (area in ('all-paris','north-paris','west-paris','downtown','east-paris','south-paris')),
  categories text[] not null check (
    array_ndims(categories) = 1 and array_lower(categories,1) = 1
    and cardinality(categories) between 1 and 3
    and array_position(categories, null) is null
    and categories <@ array['groceries','dining','health','childcare','fitness','retail','trades','transit','public']::text[]
    and (cardinality(categories) < 2 or categories[1] <> categories[2])
    and (cardinality(categories) < 3 or (categories[1] <> categories[3] and categories[2] <> categories[3]))
  ),
  created_at timestamptz not null default now(),
  primary key (community_id, voter_hash)
);
create index demand_map_ballots_created_idx on public.demand_map_ballots(created_at);
create table public.demand_map_rate_limits (
  scope text not null check (scope in ('network_day','global_hour')),
  network_hash text not null,
  window_start timestamptz not null,
  ballots integer not null check (ballots > 0),
  primary key(scope,network_hash,window_start),
  check (
    (scope = 'network_day' and network_hash ~ '^[a-f0-9]{64}$' and ballots <= 6)
    or (scope = 'global_hour' and network_hash = '' and ballots <= 120)
  )
);
create index demand_map_rate_limits_window_idx on public.demand_map_rate_limits(window_start);

alter table public.demand_map_ballots enable row level security;
alter table public.demand_map_rate_limits enable row level security;
revoke all on public.demand_map_ballots, public.demand_map_rate_limits from public, anon, authenticated, service_role;
grant select, insert, delete on public.demand_map_ballots to service_role;
grant select, insert, update, delete on public.demand_map_rate_limits to service_role;

-- Distinct transaction lock from community tip intake. Network counters and
-- ballots commit together; retries do not consume a second vote or rate budget.
create function public.submit_demand_ballot(
  p_community_id uuid, p_voter_hash text, p_network_hash text, p_area text, p_categories text[]
) returns text
language plpgsql security invoker set search_path = '' as $$
declare
  at_time timestamptz;
  day_start timestamptz;
  hour_start timestamptz;
begin
  if p_voter_hash is null or p_voter_hash !~ '^[a-f0-9]{64}$'
     or p_network_hash is null or p_network_hash !~ '^[a-f0-9]{64}$'
     or not exists (select 1 from public.communities where id=p_community_id and slug='paris-ontario' and active) then
    raise exception 'Invalid demand map request' using errcode='22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(1347433557, 2);
  at_time := pg_catalog.clock_timestamp();
  day_start := pg_catalog.date_trunc('day',at_time at time zone 'UTC') at time zone 'UTC';
  hour_start := pg_catalog.date_trunc('hour',at_time at time zone 'UTC') at time zone 'UTC';
  -- Bounded cleanup during intake; the operator also runs the purge daily.
  delete from public.demand_map_rate_limits where (scope,network_hash,window_start) in (
    select scope,network_hash,window_start from public.demand_map_rate_limits
    where window_start < at_time - interval '48 hours' order by window_start limit 256
  );
  delete from public.demand_map_ballots where (community_id,voter_hash) in (
    select community_id,voter_hash from public.demand_map_ballots
    where created_at <= at_time - interval '180 days' order by created_at limit 256
  );
  delete from public.demand_map_ballots where community_id=p_community_id and voter_hash=p_voter_hash
    and created_at <= at_time - interval '180 days';
  if exists (select 1 from public.demand_map_ballots where community_id=p_community_id and voter_hash=p_voter_hash) then
    return 'already_voted';
  end if;
  if exists (select 1 from public.demand_map_rate_limits
    where (scope='network_day' and network_hash=p_network_hash and window_start=day_start and ballots>=6)
       or (scope='global_hour' and network_hash='' and window_start=hour_start and ballots>=120)) then
    return 'rate_limited';
  end if;
  insert into public.demand_map_ballots(community_id,voter_hash,area,categories,created_at)
    values(p_community_id,p_voter_hash,p_area,p_categories,at_time);
  insert into public.demand_map_rate_limits as counters(scope,network_hash,window_start,ballots)
    values ('network_day',p_network_hash,day_start,1), ('global_hour','',hour_start,1)
    on conflict(scope,network_hash,window_start) do update set ballots=counters.ballots+1;
  return 'accepted';
end;
$$;

-- No exact counts, individual choices, identifiers, or fine-grained geography
-- leave this RPC. 'town' includes ballots that chose any area of Paris.
create function public.demand_map_snapshot(p_community_id uuid,p_voter_hash text)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  result jsonb;
begin
  if not exists (select 1 from public.communities where id=p_community_id and slug='paris-ontario' and active) then
    raise exception 'Demand map unavailable' using errcode='22023';
  end if;
  if not (
    (select bool_and(pg_catalog.has_table_privilege(current_user,'public.demand_map_ballots',priv)) from unnest(array['SELECT','INSERT','DELETE']) priv)
    and (select bool_and(pg_catalog.has_table_privilege(current_user,'public.demand_map_rate_limits',priv)) from unnest(array['SELECT','INSERT','UPDATE','DELETE']) priv)
    and pg_catalog.has_function_privilege(current_user,'public.submit_demand_ballot(uuid,text,text,text,text[])','EXECUTE')
    and pg_catalog.has_function_privilege(current_user,'public.purge_expired_demand_map()','EXECUTE')
  ) then
    raise exception 'Demand map permissions incomplete' using errcode='42501';
  end if;
  with live as (
    select voter_hash,area,categories from public.demand_map_ballots
    where community_id=p_community_id and created_at > now() - interval '180 days'
  ), areas(area) as (
    values ('town'),('north-paris'),('west-paris'),('downtown'),('east-paris'),('south-paris')
  ), summaries as (
    select a.area,
      (select count(*)::int from live b where a.area='town' or b.area=a.area) as participants,
      (select coalesce(jsonb_agg(jsonb_build_object('category',category,'lower',lower) order by lower desc,category),'[]'::jsonb)
       from (
         select c.category,(count(*)::int / 5)*5 as lower from live b cross join unnest(b.categories) c(category)
         where a.area='town' or b.area=a.area group by c.category having count(*)>=5
       ) grouped) as priorities
    from areas a
  )
  select jsonb_build_object(
    'voted',exists(select 1 from live where voter_hash=p_voter_hash),
    'areas',jsonb_agg(jsonb_build_object('area',area,'participants',
      case when participants>=5 then (participants/5)*5 else null end,'priorities',priorities) order by area)
  ) into result from summaries;
  return result;
end;
$$;

-- Daily operator job, also when there are no new votes. Never removes other data.
create function public.purge_expired_demand_map()
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(1347433557,2);
  delete from public.demand_map_ballots where created_at <= now()-interval '180 days';
  delete from public.demand_map_rate_limits where window_start < now()-interval '48 hours';
end;
$$;

revoke all on function public.submit_demand_ballot(uuid,text,text,text,text[]), public.demand_map_snapshot(uuid,text), public.purge_expired_demand_map() from public, anon, authenticated, service_role;
grant execute on function public.submit_demand_ballot(uuid,text,text,text,text[]), public.demand_map_snapshot(uuid,text), public.purge_expired_demand_map() to service_role;
