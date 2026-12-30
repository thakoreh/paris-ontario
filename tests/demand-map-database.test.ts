import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { demandSnapshotSchema } from "@/lib/demand-map";
import { community } from "@/config/community";
const id = community.id;
const hash = (n: number) => n.toString(16).padStart(64, "0");
let db: PGlite;
const submit = async (voter: number, network: number, area = "downtown", categories = ["groceries", "health"]) =>
  (await db.query<{ status: string }>("select public.submit_demand_ballot($1,$2,$3,$4,$5) as status", [id, hash(voter), hash(network), area, categories])).rows[0].status;
const snapshot = async (voter = 999) => demandSnapshotSchema.parse(
  (await db.query<{ snapshot: unknown }>("select public.demand_map_snapshot($1,$2) as snapshot", [id, hash(voter)])).rows[0].snapshot,
);
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema public,auth to anon,authenticated,service_role;
    alter default privileges in schema public grant all on tables to authenticated,service_role;
    alter default privileges in schema public grant select on tables to anon;`);
  for (const file of ["202609070001_initial.sql", "202612280001_demand_map.sql"]) await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8").replace("create extension if not exists pgcrypto;", ""));
  await db.exec(`insert into public.communities(id,slug,name,province,country,latitude,longitude) values ('${id}','paris-ontario','Paris','Ontario','Canada',43.19,-80.38);`);
}, 30_000);
beforeEach(async () => { await db.exec("reset role; begin; set role service_role;"); });
afterEach(async () => { await db.exec("rollback; reset role;"); });
afterAll(async () => { await db.close(); });

describe("Demand Map database", () => {
  it("starts empty and hides all counts under five, including town total", async () => {
    for (let i = 1; i <= 4; i++) expect(await submit(i, i)).toBe("accepted");
    const result = await snapshot(1);
    expect(result.voted).toBe(true);
    expect(result.areas.every((row) => row.participants === null && !row.priorities.length)).toBe(true);
    expect((await snapshot()).voted).toBe(false);
  });
  it("deduplicates retries, does not overwrite a ballot, and only exposes banded results", async () => {
    for (let i=1;i<=7;i++) expect(await submit(i,i)).toBe("accepted");
    expect(await submit(1,9,"north-paris",["dining"])).toBe("already_voted");
    expect(await submit(8,8,"all-paris",["groceries"])).toBe("accepted");
    const report = await snapshot();
    expect(report.areas.find(a=>a.area==="town")).toEqual({area:"town",participants:5,priorities:[{category:"groceries",lower:5},{category:"health",lower:5}]});
    expect(report.areas.find(a=>a.area==="downtown")?.participants).toBe(5);
    expect(report.areas.find(a=>a.area==="north-paris")?.participants).toBeNull();
    expect(JSON.stringify(report)).not.toContain(hash(1));
  });
  it("limits distinct devices on the same network but preserves idempotent retries", async () => {
    for (let i=1;i<=6;i++) expect(await submit(i,1)).toBe("accepted");
    expect(await submit(7,1)).toBe("rate_limited");
    expect(await submit(2,1)).toBe("already_voted");
    expect(await submit(7,2)).toBe("accepted");
    expect((await db.query("select * from demand_map_ballots")).rows).toHaveLength(7);
  });
  it("enforces the hourly global budget", async () => {
    await db.exec("insert into demand_map_rate_limits values ('global_hour','',date_trunc('hour',clock_timestamp()),120)");
    expect(await submit(1,1)).toBe("rate_limited");
  });
  it.each([[],["groceries","groceries"],["unknown"],["health","dining","retail","fitness"]].map(categories => ({ categories })))("rejects invalid choices %j at the database boundary", async ({categories}) => {
    await expect(submit(1,1,"downtown",categories)).rejects.toThrow();
  });
  it("expires old ballots, excludes them from snapshots, and purges old rate windows", async () => {
    await db.exec(`insert into demand_map_ballots values ('${id}','${hash(1)}','downtown',array['health'],now()-interval '181 days');
      insert into demand_map_rate_limits values ('network_day','${hash(1)}',now()-interval '49 hours',1);`);
    expect((await snapshot(1)).voted).toBe(false);
    await db.exec("select public.purge_expired_demand_map()");
    expect((await db.query("select * from demand_map_ballots")).rows).toHaveLength(0);
    expect((await db.query("select * from demand_map_rate_limits")).rows).toHaveLength(0);
    expect(await submit(1,1)).toBe("accepted");
  });
  it.each(["anon", "authenticated"])("denies %s direct ballots, rate limits and RPC access", async (role) => {
    await db.exec(`set role ${role}`);
    const permissions = (await db.query<Record<string,boolean>>(`select
      has_table_privilege(current_user,'public.demand_map_ballots','SELECT') as ballot,
      has_table_privilege(current_user,'public.demand_map_rate_limits','SELECT') as rate,
      has_function_privilege(current_user,'public.submit_demand_ballot(uuid,text,text,text,text[])','EXECUTE') as submit,
      has_function_privilege(current_user,'public.demand_map_snapshot(uuid,text)','EXECUTE') as snapshot,
      has_function_privilege(current_user,'public.purge_expired_demand_map()','EXECUTE') as purge`)).rows[0];
    expect(Object.values(permissions)).toEqual([false,false,false,false,false]);
  });
  it("fails snapshot readiness if write permission is missing", async () => {
    await db.exec("reset role; revoke insert on public.demand_map_ballots from service_role; set role service_role;");
    await expect(snapshot()).rejects.toThrow(/permissions incomplete/);
  });
});
