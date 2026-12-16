import { z } from "zod";
import { agentRateLimit, tooManyMarkdown } from "@/lib/agents/http";
import { markdownResponse } from "@/lib/agents/markdown";
import { listPublicWriteups, searchPublicEvents, searchPublicTeams } from "@/lib/agents/public";
import { formatSearchResults, searchPages } from "@/lib/agents/search";
import { getDb } from "@/lib/db/client";

const querySchema = z.string().trim().min(1).max(100);

/** Search for Agents: site-wide search as Markdown (docs/AGENT-READY.md). Public content only. */
export async function GET(req: Request) {
  const parsed = querySchema.safeParse(new URL(req.url).searchParams.get("q") ?? "");
  if (!parsed.success) {
    return markdownResponse("# Bad request\n\nPass a search query of 1 to 100 characters: `/.well-known/search?q={query}`.\n", { status: 400 });
  }
  const rl = await agentRateLimit(req);
  if (!rl.ok) return tooManyMarkdown(rl.retryAfter);

  const q = parsed.data;
  const db = getDb();
  const now = Date.now();
  const [writeups, events, teams] = await Promise.all([
    listPublicWriteups(db, { now, q, limit: 15, tab: "top" }),
    searchPublicEvents(db, q, now),
    searchPublicTeams(db, q),
  ]);
  const md = formatSearchResults(q, {
    writeups: writeups.map((w) => ({ title: w.title, url: w.url, summary: [`by ${w.author}`, w.category, w.difficulty, w.tags.join(", ")].filter(Boolean).join(" · ") })),
    events: events.map((e) => ({ title: e.title, url: e.url, summary: `${e.phase} ${e.kind === "ctf" ? "CTF" : "community event"}, ${e.startsAt.slice(0, 10)}` })),
    teams: teams.map((t) => ({ title: `${t.name} [${t.tag}]`, url: t.url, summary: "" })),
    pages: searchPages(q),
  });
  return markdownResponse(md, { headers: { "Cache-Control": "public, max-age=60" } });
}
