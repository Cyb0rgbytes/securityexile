import { sql } from "drizzle-orm";
import { json } from "@/lib/agents/http";
import { AGENT_API_VERSION } from "@/lib/agents/site";
import { getDb } from "@/lib/db/client";

/** Liveness for the API catalog's "status" link. Not rate limited; reads nothing but `select 1`. */
export async function GET() {
  try {
    await getDb().run(sql`select 1`);
    return json({ status: "ok", version: AGENT_API_VERSION }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return json({ status: "degraded", version: AGENT_API_VERSION }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
