import { createServiceClient, getPushConfig } from "@/lib/push";
import {
  isSameOrigin,
  parsePushSubscription,
  parseUnsubscribeRequest,
  readBoundedJson,
} from "@/lib/push-validation";
import { submissionAreas } from "@/lib/community-submissions";

export const runtime = "nodejs";

/**
 * Device push subscriptions: no account. Paris Pulse dropped reader
 * accounts for device-based personalization, so a subscription belongs
 * to the browser endpoint itself. Possession of the endpoint is the
 * credential, exactly as it is for the browser's own unsubscribe.
 * All writes go through the service client; the table grants nothing
 * to anon or authenticated roles.
 */

function parseArea(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(submissionAreas, value)
  )
    return value;
  throw new Error("Unknown area.");
}

export async function POST(request: Request) {
  if (!isSameOrigin(request))
    return Response.json(
      { error: "Cross-origin request rejected." },
      { status: 403 },
    );
  const admin = createServiceClient();
  // Storing a subscription needs no VAPID keys: only senders sign, and
  // the digest sender runs outside this app. The public key is what
  // gates the feature, and the client checks it before subscribing.
  if (!admin || !getPushConfig().publicKey)
    return Response.json(
      { error: "Push service is not configured." },
      { status: 503 },
    );
  try {
    const body = (await readBoundedJson(request)) as Record<string, unknown>;
    const sub = parsePushSubscription(body);
    const area = parseArea(body?.area);
    const userAgent = (request.headers.get("user-agent") || "").slice(0, 300);
    const { error } = await admin.from("device_push_subscriptions").upsert(
      {
        endpoint: sub.endpoint,
        p256dh: sub.keys.p256dh,
        auth: sub.keys.auth,
        area,
        user_agent: userAgent || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "endpoint" },
    );
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (error) {
    const status =
      error && typeof error === "object" && "status" in error
        ? Number(error.status)
        : 500;
    return Response.json(
      {
        error:
          status === 400 && error instanceof Error
            ? error.message
            : "Unable to save push subscription.",
      },
      { status: [400, 413].includes(status) ? status : 500 },
    );
  }
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request))
    return Response.json(
      { error: "Cross-origin request rejected." },
      { status: 403 },
    );
  const admin = createServiceClient();
  if (!admin)
    return Response.json(
      { error: "Push service is not configured." },
      { status: 503 },
    );
  try {
    const { endpoint } = parseUnsubscribeRequest(
      await readBoundedJson(request),
    );
    const { data, error } = await admin
      .from("device_push_subscriptions")
      .delete()
      .eq("endpoint", endpoint)
      .select("id");
    if (error) throw error;
    return Response.json({ ok: true, removed: data?.length || 0 });
  } catch {
    return Response.json(
      { error: "Unable to remove subscription." },
      { status: 400 },
    );
  }
}
