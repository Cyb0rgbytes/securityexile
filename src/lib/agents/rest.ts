import "server-only";
import { getDb } from "@/lib/db/client";
import { agentRateLimit, json, jsonError, tooManyJson } from "./http";
import { TOOLS, type ToolName } from "./tools";

/** One /api/v1 GET: rate limit, validate, run the shared operation, 404 when it isn't public. */
export async function apiGet(req: Request, name: ToolName, raw: Record<string, unknown>): Promise<Response> {
  const rl = await agentRateLimit(req);
  if (!rl.ok) return tooManyJson(rl.retryAfter);
  const t = TOOLS[name];
  const parsed = t.input.safeParse(raw);
  if (!parsed.success) return jsonError(400, `Invalid parameters: ${parsed.error.issues.map((i) => `${i.path.join(".") || "input"} ${i.message}`).join("; ")}`);
  const data = await (t.run as (db: unknown, i: unknown, now: number) => Promise<unknown>)(getDb(), parsed.data, Date.now());
  if (data === null) return jsonError(404, "Not found, or not public.");
  return json({ data }, { headers: { "Cache-Control": "public, max-age=60" } });
}

/** Query string as a plain object; repeated keys keep the first value. */
export function queryOf(req: Request): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of new URL(req.url).searchParams) if (!(k in out)) out[k] = v;
  return out;
}
