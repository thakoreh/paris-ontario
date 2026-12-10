import { it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

it("device push subscriptions are service-role only and key on endpoint", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon; create role authenticated; create role service_role; alter default privileges in schema public grant all on tables to authenticated;`,
    );
    await db.exec(
      readFileSync(
        "supabase/migrations/202612090001_device_push.sql",
        "utf8",
      ),
    );
    const privileges = await db.query<{
      role_name: string;
      can_select: boolean;
      can_insert: boolean;
    }>(
      `select unnest(array['anon','authenticated','service_role']) as role_name,
              has_table_privilege(unnest(array['anon','authenticated','service_role']), 'public.device_push_subscriptions', 'SELECT') as can_select,
              has_table_privilege(unnest(array['anon','authenticated','service_role']), 'public.device_push_subscriptions', 'INSERT') as can_insert`,
    );
    const byRole = Object.fromEntries(
      privileges.rows.map((row) => [row.role_name, row]),
    );
    expect(byRole.anon).toMatchObject({ can_select: false, can_insert: false });
    expect(byRole.authenticated).toMatchObject({
      can_select: false,
      can_insert: false,
    });
    expect(byRole.service_role).toMatchObject({
      can_select: true,
      can_insert: true,
    });

    await db.query(
      `insert into public.device_push_subscriptions (endpoint, p256dh, auth, area)
       values ('https://fcm.googleapis.com/fcm/send/a', 'key-a', 'auth-a', 'north-paris')`,
    );
    await expect(
      db.query(
        `insert into public.device_push_subscriptions (endpoint, p256dh, auth)
         values ('https://fcm.googleapis.com/fcm/send/a', 'key-b', 'auth-b')`,
      ),
    ).rejects.toThrow();
    await expect(
      db.query(
        `insert into public.device_push_subscriptions (endpoint, p256dh, auth, area)
         values ('https://fcm.googleapis.com/fcm/send/b', 'key-b', 'auth-b', 'atlantis')`,
      ),
    ).rejects.toThrow();
  } finally {
    await db.close();
  }
}, 60_000);
