import { createHmac, randomBytes } from "node:crypto";
import { submissionOrigin, submissionClientHash } from "@/lib/submission-server";

export const DEMAND_COOKIE = "pp_demand_ballot";
const COOKIE_SECONDS = 180 * 24 * 60 * 60;

export function demandMapConfig() {
  const header = process.env.SUBMISSION_TRUSTED_IP_HEADER || "";
  const salt = process.env.DEMAND_MAP_SECRET || "";
  const origin = submissionOrigin();
  const ready = process.env.DEMAND_MAP_ENABLED === "true" &&
    process.env.DEMAND_MAP_OPERATIONS_CONFIRMED === "true" &&
    ["x-real-ip", "cf-connecting-ip"].includes(header) && salt.length >= 32 &&
    !!origin && !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
  return { ready, header, salt, origin };
}

// No preview or test switch may turn on the API, just the local UI test link.
export function demandMapVisible() {
  return demandMapConfig().ready ||
    (process.env.NODE_ENV !== "production" && process.env.PARIS_PULSE_TEST_MODE === "1");
}

export function demandToken(request: Request) {
  const token = request.headers.get("cookie")?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${DEMAND_COOKIE}=`))?.slice(DEMAND_COOKIE.length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}
export function newDemandToken() {
  return randomBytes(32).toString("hex");
}
export function demandVoterHash(token: string, config = demandMapConfig()) {
  return createHmac("sha256", config.salt).update(`ballot:${token}`).digest("hex");
}
export function demandNetworkHash(request: Request, config = demandMapConfig()) {
  return submissionClientHash(request, { ...config, salt: `demand-rate:${config.salt}` });
}
export function demandCookie(token: string, config = demandMapConfig()) {
  return `${DEMAND_COOKIE}=${token}; Path=/api/demand-map; Max-Age=${COOKIE_SECONDS}; HttpOnly; SameSite=Strict${config.origin.startsWith("https:") ? "; Secure" : ""}`;
}
