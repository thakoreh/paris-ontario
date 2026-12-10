#!/usr/bin/env node
/**
 * Send ONE digest push per deploy to device subscribers.
 *
 * Called by the daily run AFTER its deploy step has verified the new
 * release live on parispulse.ca, with the items that run published:
 *
 *   node scripts/push_notify.mjs --publish --items-file items.json
 *
 * items.json is a JSON array of { "title": "...", "url": "/notice/<slug>" }.
 * A single item reads like its own notice push; several collapse into a
 * count digest landing on the home page. Dry-run by default: without
 * --publish nothing is sent and nothing is written.
 *
 * Node rather than Python on purpose: Web Push needs RFC 8291 payload
 * encryption and VAPID signing, which the repo's own web-push package
 * (the same library src/lib/push.ts uses) already does. The Python
 * publisher scripts are stdlib-only by design and cannot do this.
 *
 * Options:
 *   --test                 send a single test digest instead of items
 *   --subscription-file f  read subscriptions from a JSON file instead
 *                          of Supabase (testing hook)
 *   --endpoint url         restrict the send to one subscription
 *   --publish              actually send (default is dry-run)
 *
 * Dead endpoints (404 or 410 from the push service) are pruned from
 * device_push_subscriptions. A JSON summary is printed on stdout.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PAGE_SIZE = 500;

/** Mirror of buildDigestNotification in src/lib/push.ts. Keep in sync. */
export function buildDigest(items, tag) {
  if (!items.length) throw new Error("A digest needs at least one item.");
  if (items.length === 1) {
    return {
      title: `Paris Pulse: ${items[0].title}`.slice(0, 120),
      body: items[0].title.slice(0, 250),
      url: items[0].url,
      tag,
    };
  }
  const named = items.slice(0, 2).map((item) => item.title);
  const rest = items.length - named.length;
  return {
    title: `${items.length} new updates for Paris`.slice(0, 120),
    body: (rest > 0
      ? `${named.join(". ")}. Plus ${rest} more.`
      : `${named.join(". ")}.`).slice(0, 250),
    url: "/",
    tag,
  };
}

export function digestTag(items) {
  const hash = createHash("sha256")
    .update(JSON.stringify(items))
    .digest("hex")
    .slice(0, 12);
  return `paris-pulse:digest:${hash}`;
}

export function isDeadStatus(status) {
  return status === 404 || status === 410;
}

function loadEnv() {
  const env = {};
  const text = readFileSync(join(REPO_ROOT, ".env.local"), "utf8");
  for (const line of text.split("\n")) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match) env[match[1]] = match[2].trim();
  }
  return env;
}

function supabase(env) {
  const base = `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1`;
  const headers = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    "Content-Type": "application/json",
  };
  return {
    async listSubscriptions() {
      const rows = [];
      for (let offset = 0; ; offset += PAGE_SIZE) {
        const response = await fetch(
          `${base}/device_push_subscriptions?select=id,endpoint,p256dh,auth&order=created_at.asc`,
          { headers: { ...headers, Range: `${offset}-${offset + PAGE_SIZE - 1}` } },
        );
        if (!response.ok)
          throw new Error(`Subscription read failed: HTTP ${response.status}`);
        const page = await response.json();
        rows.push(...page);
        if (page.length < PAGE_SIZE) return rows;
      }
    },
    async prune(id) {
      await fetch(`${base}/device_push_subscriptions?id=eq.${id}`, {
        method: "DELETE",
        headers,
      });
    },
    async markNotified(ids) {
      if (!ids.length) return;
      await fetch(
        `${base}/device_push_subscriptions?id=in.(${ids.join(",")})`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({ last_notified_at: new Date().toISOString() }),
        },
      );
    },
  };
}

function parseArgs(argv) {
  const args = { publish: false, test: false };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === "--publish") args.publish = true;
    else if (flag === "--test") args.test = true;
    else if (flag === "--items-file") args.itemsFile = argv[++i];
    else if (flag === "--subscription-file") args.subscriptionFile = argv[++i];
    else if (flag === "--endpoint") args.endpoint = argv[++i];
    else throw new Error(`Unknown argument: ${flag}`);
  }
  return args;
}

export async function main(argv) {
  const args = parseArgs(argv);
  const env = loadEnv();
  const items = args.test
    ? [{ title: "Paris Pulse push test", url: "/" }]
    : JSON.parse(readFileSync(args.itemsFile, "utf8"));
  if (!Array.isArray(items) || !items.length)
    throw new Error("No items to notify about.");
  for (const item of items) {
    if (typeof item?.title !== "string" || typeof item?.url !== "string")
      throw new Error("Each item needs a string title and url.");
  }
  const notification = buildDigest(items, digestTag(items));

  let subscriptions;
  let db = null;
  if (args.subscriptionFile) {
    subscriptions = JSON.parse(readFileSync(args.subscriptionFile, "utf8"));
  } else {
    if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY)
      throw new Error("Supabase env is not configured.");
    db = supabase(env);
    subscriptions = await db.listSubscriptions();
  }
  if (args.endpoint)
    subscriptions = subscriptions.filter((s) => s.endpoint === args.endpoint);

  const summary = {
    dryRun: !args.publish,
    subscriptions: subscriptions.length,
    notification,
    sent: 0,
    pruned: 0,
    failed: 0,
  };
  if (!args.publish || !subscriptions.length) {
    console.log(JSON.stringify(summary, null, 2));
    return summary;
  }

  if (!env.PUSH_VAPID_PUBLIC_KEY || !env.PUSH_VAPID_PRIVATE_KEY || !env.PUSH_VAPID_SUBJECT)
    throw new Error("PUSH_VAPID_* env vars are not configured.");
  const webpush = (await import("web-push")).default;
  webpush.setVapidDetails(
    env.PUSH_VAPID_SUBJECT,
    env.PUSH_VAPID_PUBLIC_KEY,
    env.PUSH_VAPID_PRIVATE_KEY,
  );
  const deliveredIds = [];
  for (const sub of subscriptions) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(notification),
        { TTL: 3600, timeout: 15000 },
      );
      summary.sent += 1;
      if (sub.id) deliveredIds.push(sub.id);
    } catch (error) {
      const status = error?.statusCode ?? error?.status;
      if (isDeadStatus(status)) {
        summary.pruned += 1;
        if (db && sub.id) await db.prune(sub.id);
      } else {
        summary.failed += 1;
        console.error(`Send failed for ${sub.endpoint}: HTTP ${status ?? "?"} ${error?.body ?? error?.message ?? ""}`);
      }
    }
  }
  if (db) await db.markNotified(deliveredIds);
  console.log(JSON.stringify(summary, null, 2));
  if (summary.failed > 0 && summary.sent === 0) process.exitCode = 1;
  return summary;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
