import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/demand-map/route";
import { DEMAND_COOKIE } from "@/lib/demand-map-server";
const mock = vi.hoisted(() => ({ client: vi.fn() }));
vi.mock("@/lib/submission-server", async (original) => ({
  ...(await original<typeof import("@/lib/submission-server")>()),
  submissionServiceClient: mock.client,
}));
const origin = "https://parispulse.ca";
const rpc = vi.fn();
const token = "a".repeat(64);
const snapshot = { voted: false, areas: ["town","north-paris","south-paris","east-paris","west-paris","downtown"].map(area => ({area,participants:null,priorities:[]})) };
const valid = { area:"downtown", categories:["groceries","health"] };
const get = (headers: Record<string,string> = {}) => GET(new Request(origin + "/api/demand-map", {headers}));
const post = (body: unknown = valid, headers: Record<string,string> = {}) => POST(new Request(origin+"/api/demand-map", {
  method:"POST", headers:{origin,"content-type":"application/json","x-real-ip":"192.0.2.1",cookie:`${DEMAND_COOKIE}=${token}`,...headers}, body:JSON.stringify(body)
}));
beforeEach(() => {
  vi.resetAllMocks();
  for (const [key,value] of Object.entries({
    DEMAND_MAP_ENABLED:"true", DEMAND_MAP_OPERATIONS_CONFIRMED:"true", DEMAND_MAP_SECRET:"demand-test-secret-".repeat(3),
    NEXT_PUBLIC_APP_URL:origin, SUBMISSION_TRUSTED_IP_HEADER:"x-real-ip", NEXT_PUBLIC_SUPABASE_URL:"https://example.supabase.co", SUPABASE_SERVICE_ROLE_KEY:"test-only",
  })) vi.stubEnv(key,value);
  mock.client.mockReturnValue({ rpc });
});
afterEach(()=>vi.unstubAllEnvs());
it("stays closed and makes no backend calls unless explicitly enabled and operationally confirmed",async()=>{
  vi.stubEnv("DEMAND_MAP_OPERATIONS_CONFIRMED","false");
  expect(await (await get()).json()).toEqual({accepting:false});
  expect((await post()).status).toBe(503);
  expect(mock.client).not.toHaveBeenCalled();
});
it("initializes an essential secure cookie and only returns validated aggregate data",async()=>{
  rpc.mockResolvedValue({data:snapshot,error:null});
  const response=await get();
  expect(response.headers.get("set-cookie")).toMatch(/pp_demand_ballot=[a-f0-9]{64}; Path=\/api\/demand-map; Max-Age=15552000; HttpOnly; SameSite=Strict; Secure/);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(await response.json()).toEqual({accepting:true,snapshot});
  expect(rpc).toHaveBeenCalledWith("demand_map_snapshot",expect.objectContaining({p_voter_hash:expect.stringMatching(/^[a-f0-9]{64}$/)}));
});
it("refuses malformed snapshots and missing schema instead of returning invented results",async()=>{
  rpc.mockResolvedValue({data:{...snapshot,raw_votes:[]},error:null});
  expect((await get()).status).toBe(503);
  rpc.mockResolvedValue({data:null,error:{message:"migration missing"}});
  expect((await get()).status).toBe(503);
});
it("accepts only a same-origin cookie-bearing validated ballot and hashes both identifiers",async()=>{
  rpc.mockResolvedValue({data:"accepted",error:null});
  const response=await post();
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({status:"accepted"});
  expect(rpc).toHaveBeenCalledExactlyOnceWith("submit_demand_ballot",expect.objectContaining({
    p_voter_hash:expect.stringMatching(/^[a-f0-9]{64}$/),p_network_hash:expect.stringMatching(/^[a-f0-9]{64}$/),p_area:"downtown",p_categories:valid.categories,
  }));
  expect(JSON.stringify(rpc.mock.calls)).not.toContain(token);
  expect(JSON.stringify(rpc.mock.calls)).not.toContain("192.0.2.1");
});
it("fails closed on missing trusted IP or cookie, cross-origin, duplicates, invalid fields or excessive choices",async()=>{
  expect((await post(valid,{origin:"https://evil.example"})).status).toBe(403);
  expect((await post(valid,{cookie:""})).status).toBe(409);
  expect((await post(valid,{"x-real-ip":"","x-forwarded-for":"192.0.2.1"})).status).toBe(503);
  expect((await post({...valid,categories:["health","health"]})).status).toBe(400);
  expect((await post({...valid,name:"not needed"})).status).toBe(400);
  expect((await post({...valid,categories:["health","dining","fitness","retail"]})).status).toBe(400);
  expect(rpc).not.toHaveBeenCalled();
});
it("maps idempotent retries, rate-limits and unverified failures honestly",async()=>{
  rpc.mockResolvedValue({data:"already_voted",error:null});
  expect(await (await post()).json()).toEqual({status:"already_voted"});
  rpc.mockResolvedValue({data:"rate_limited",error:null});
  expect((await post()).status).toBe(429);
  rpc.mockResolvedValue({data:null,error:{message:"private"}});
  expect((await post()).status).toBe(503);
});
