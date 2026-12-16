import { agentRateLimit, json, tooManyJson } from "@/lib/agents/http";
import { handleMcp, parseBody, type McpTool } from "@/lib/agents/mcp";
import { AGENT_API_VERSION } from "@/lib/agents/site";
import { inputJsonSchema, TOOLS, type ToolName } from "@/lib/agents/tools";
import { getDb } from "@/lib/db/client";

const MAX_BODY = 64 * 1024;

/** Stateless MCP over Streamable HTTP: one JSON-RPC request per POST, answered with JSON. */
export async function POST(req: Request) {
  const rl = await agentRateLimit(req);
  if (!rl.ok) return tooManyJson(rl.retryAfter);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return json({ error: "Request too large" }, { status: 413 });
  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ error: "Request too large" }, { status: 413 });

  const parsed = parseBody(raw);
  const reply = parsed.ok ? await handleMcp(parsed.msg, tools(), AGENT_API_VERSION) : parsed.reply;
  return reply.body === null ? new Response(null, { status: reply.status }) : json(reply.body, { status: reply.status });
}

/** No server-initiated stream and no sessions. */
function notAllowed() {
  return json({ error: "Use POST with a JSON-RPC request." }, { status: 405, headers: { Allow: "POST" } });
}
export const GET = notAllowed;
export const DELETE = notAllowed;

function tools(): Record<string, McpTool> {
  const db = getDb();
  return Object.fromEntries(
    (Object.keys(TOOLS) as ToolName[]).map((name) => {
      const t = TOOLS[name];
      const tool: McpTool = {
        description: t.description,
        inputSchema: inputJsonSchema(name),
        parse: (args) => {
          const r = t.input.safeParse(args);
          return r.success ? { ok: true, data: r.data } : { ok: false, error: r.error.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ") };
        },
        run: (input) => (t.run as (db: unknown, i: unknown, now: number) => Promise<unknown>)(db, input, Date.now()),
      };
      return [name, tool];
    }),
  );
}
