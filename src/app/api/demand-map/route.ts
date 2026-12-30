import { community } from "@/config/community";
import { demandBallotSchema, demandSnapshotSchema } from "@/lib/demand-map";
import { demandMapConfig, demandToken, newDemandToken, demandCookie, demandVoterHash, demandNetworkHash } from "@/lib/demand-map-server";
import { isSubmissionOrigin, readSubmissionJson, submissionResponse as reply, submissionServiceClient } from "@/lib/submission-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const unavailable = () => reply({ error: "The demand map is temporarily unavailable." }, 503);

export async function GET(request: Request) {
  const config = demandMapConfig();
  if (!config.ready) return reply({ accepting: false });
  if (request.headers.get("sec-fetch-site") === "cross-site") return reply({ error: "Open Paris Pulse to view the map." }, 403);
  const existing = demandToken(request);
  const token = existing ?? newDemandToken();
  try {
    const db = submissionServiceClient();
    if (!db) return unavailable();
    const { data, error } = await db.rpc("demand_map_snapshot", {
      p_community_id: community.id, p_voter_hash: demandVoterHash(token, config),
    });
    const snapshot = demandSnapshotSchema.safeParse(data);
    if (error || !snapshot.success) return unavailable();
    return reply({ accepting: true, snapshot: snapshot.data }, 200,
      existing ? {} : { "Set-Cookie": demandCookie(token, config) });
  } catch {
    return unavailable();
  }
}

export async function POST(request: Request) {
  const config = demandMapConfig();
  if (!config.ready) return unavailable();
  if (!isSubmissionOrigin(request)) return reply({ error: "Please vote from Paris Pulse." }, 403);
  const token = demandToken(request);
  const network = demandNetworkHash(request, config);
  if (!token) return reply({ error: "Please reload the map and allow the essential ballot cookie." }, 409);
  if (!network) return unavailable();
  let input;
  try {
    input = demandBallotSchema.parse(await readSubmissionJson(request));
  } catch (error) {
    return reply({ error: "Choose an area and one to three different priorities." }, error instanceof Error && error.message === "size" ? 413 : 400);
  }
  try {
    const db = submissionServiceClient();
    if (!db) return unavailable();
    const { data, error } = await db.rpc("submit_demand_ballot", {
      p_community_id: community.id,
      p_voter_hash: demandVoterHash(token, config), p_network_hash: network,
      p_area: input.area, p_categories: input.categories,
    });
    if (error) return unavailable();
    if (data === "rate_limited") return reply({ error: "The voting limit was reached. Please try again tomorrow." }, 429, { "Retry-After": "86400" });
    if (data !== "accepted" && data !== "already_voted") return unavailable();
    return reply({ status: data }, data === "accepted" ? 201 : 200, { "Set-Cookie": demandCookie(token, config) });
  } catch {
    return unavailable();
  }
}
