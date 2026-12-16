import { clerkClient } from "@clerk/nextjs/server";
import { json, tooManyJson } from "@/lib/agents/http";
import { handleMcp, McpToolError, parseBody, type McpTool } from "@/lib/agents/mcp";
import { MEMBER_MCP_INSTRUCTIONS, MEMBER_SERVER_INFO, MEMBER_TOOLS, memberByClerkId, memberInputJsonSchema, type MemberToolName, type TokenMember } from "@/lib/agents/member-tools";
import { wwwAuthenticate } from "@/lib/agents/oauth";
import { memberResourceFor } from "@/lib/agents/oauth-server";
import { AGENT_API_VERSION } from "@/lib/agents/site";
import { getDb, getEnv } from "@/lib/db/client";
import { hit, LIMITS } from "@/lib/security/rate-limit";

const MAX_BODY = 64 * 1024;

/**
 * MCP for one member, authorized by a Clerk OAuth access token (docs/AGENT-READY.md). Every
 * request carries the token; it must be issued by this site's Clerk instance for exactly this
 * resource (the `aud` claim), so a token minted for another client or API is refused.
 */
export async function POST(req: Request) {
  const resource = memberResourceFor(req);
  const tokenSent = /^Bearer\s+\S/i.test(req.headers.get("authorization") ?? "");
  const unauthorized = () =>
    json(
      { jsonrpc: "2.0", id: null, error: { code: -32001, message: "Authorization required: send a Clerk OAuth access token issued for this resource." } },
      { status: 401, headers: { "WWW-Authenticate": wwwAuthenticate(resource, tokenSent) } },
    );
  if (!tokenSent) return unauthorized();

  let clerkUserId: string | null = null;
  try {
    const state = await (await clerkClient()).authenticateRequest(req, { acceptsToken: "oauth_token", audience: resource });
    if (state.isAuthenticated) clerkUserId = state.toAuth().userId;
  } catch {
    clerkUserId = null;
  }
  if (!clerkUserId) return unauthorized();

  const rl = await hit(getEnv(), `agent-member:${clerkUserId}`, LIMITS.agentRead);
  if (!rl.ok) return tooManyJson(rl.retryAfter);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return json({ error: "Request too large" }, { status: 413 });
  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ error: "Request too large" }, { status: 413 });

  const db = getDb();
  const member = await memberByClerkId(db, clerkUserId);
  const parsed = parseBody(raw);
  const reply = parsed.ok
    ? await handleMcp(parsed.msg, tools(db, member), AGENT_API_VERSION, { ...MEMBER_SERVER_INFO, instructions: MEMBER_MCP_INSTRUCTIONS, notFound: "Not found among your writeups." })
    : parsed.reply;
  return reply.body === null ? new Response(null, { status: reply.status }) : json(reply.body, { status: reply.status, headers: { "Cache-Control": "no-store" } });
}

/** No server-initiated stream and no sessions. */
function notAllowed() {
  return json({ error: "Use POST with a JSON-RPC request and a Bearer token." }, { status: 405, headers: { Allow: "POST" } });
}
export const GET = notAllowed;
export const DELETE = notAllowed;

const NO_ACCOUNT = "Your Security Exile account isn't set up yet. Sign in at https://app.securityexile.com and choose a handle, then try again.";

function tools(db: ReturnType<typeof getDb>, member: TokenMember | "not_onboarded" | null): Record<string, McpTool> {
  return Object.fromEntries(
    (Object.keys(MEMBER_TOOLS) as MemberToolName[]).map((name) => {
      const t = MEMBER_TOOLS[name];
      const tool: McpTool = {
        description: t.description,
        inputSchema: memberInputJsonSchema(name),
        parse: (args) => {
          const r = t.input.safeParse(args);
          return r.success ? { ok: true, data: r.data } : { ok: false, error: r.error.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ") };
        },
        run: async (input) => {
          if (!member || member === "not_onboarded") throw new McpToolError(NO_ACCOUNT);
          return (t.run as (db: unknown, m: TokenMember, i: unknown, now: number) => Promise<unknown>)(db, member, input, Date.now());
        },
      };
      return [name, tool];
    }),
  );
}
