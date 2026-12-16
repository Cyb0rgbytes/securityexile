import { agentRateLimit, tooManyMarkdown } from "@/lib/agents/http";
import { markdownResponse } from "@/lib/agents/markdown";
import { renderMarkdownPage } from "@/lib/agents/pages";
import { HOME_LINK_HEADER } from "@/lib/agents/site";
import { getDb } from "@/lib/db/client";

/**
 * Markdown for Agents. src/proxy.ts rewrites public pages here when the request prefers
 * text/markdown (src/lib/agents/negotiate.ts); browsers never reach it that way.
 */
export async function GET(req: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const rl = await agentRateLimit(req);
  if (!rl.ok) return tooManyMarkdown(rl.retryAfter);
  const path = (await params).path ?? [];
  const md = await renderMarkdownPage(getDb(), path, Date.now());
  if (md === null) return markdownResponse("# Not found\n\nThis page doesn't exist or isn't public.\n", { status: 404 });
  return markdownResponse(md, path.length === 0 ? { headers: { Link: HOME_LINK_HEADER } } : {});
}
