import { APEX_HOST } from "@/lib/site/hosts";
import { AGENT_API_VERSION, AGENT_DOCS_URL, API_CATALOG_URL, MCP_CARD_URL, MEMBER_MCP_CARD_URL, OPENAPI_URL, SEARCH_ENDPOINT, SKILL_URL } from "@/lib/agents/site";

const urn = (ns: string, name: string) => `urn:air:${APEX_HOST}:${ns}:${name}`;

/** AI Catalog / ARD manifest: what agents can use here, with example queries for registries. */
const CATALOG = {
  specVersion: "1.0",
  host: { displayName: "Security Exile", identifier: `did:web:${APEX_HOST}`, documentationUrl: AGENT_DOCS_URL, logoUrl: `https://${APEX_HOST}/icon.png` },
  entries: [
    {
      identifier: urn("mcp", "public"),
      displayName: "Security Exile MCP server",
      description: "Read-only MCP tools: search, writeups, events, teams and the leaderboard of a cybersecurity learning community.",
      type: "application/mcp-server-card+json",
      url: MCP_CARD_URL,
      version: AGENT_API_VERSION,
      tags: ["cybersecurity", "ctf", "writeups", "mcp"],
      representativeQueries: ["Find CTF writeups about SQL injection", "What CTF events are coming up?", "Show the top teams on the Security Exile leaderboard"],
    },
    {
      identifier: urn("mcp", "member"),
      displayName: "Security Exile MCP server (your account)",
      description: "Read-only MCP tools for a signed-in member's own profile, writeups (drafts included) and team. Requires an OAuth access token from Security Exile's Clerk sign-in.",
      type: "application/mcp-server-card+json",
      url: MEMBER_MCP_CARD_URL,
      version: AGENT_API_VERSION,
      tags: ["cybersecurity", "ctf", "writeups", "mcp", "oauth"],
      representativeQueries: ["List my draft writeups on Security Exile", "Show the full text of my latest writeup", "Which Security Exile team am I in?"],
    },
    {
      identifier: urn("api", "public-v1"),
      displayName: "Security Exile public API",
      description: "Anonymous JSON API for public writeups, events, teams and standings (OpenAPI 3.1).",
      type: "application/vnd.oai.openapi+json",
      url: OPENAPI_URL,
      version: AGENT_API_VERSION,
      tags: ["cybersecurity", "ctf", "openapi"],
      representativeQueries: ["List the newest beginner web exploitation writeups", "Get the details of a CTF event", "Which teams focus on forensics?"],
    },
    {
      identifier: urn("api", "catalog"),
      displayName: "Security Exile API catalog",
      description: "RFC 9727 API catalog linking the API description, documentation and status.",
      type: "application/linkset+json",
      url: API_CATALOG_URL,
      representativeQueries: ["Where is the Security Exile API documented?", "Is the Security Exile API up?"],
    },
    {
      identifier: urn("search", "site"),
      displayName: "Security Exile site search",
      description: "GET search over writeups, events, teams and pages, returning Markdown. Replace {query}.",
      type: "text/markdown",
      url: SEARCH_ENDPOINT,
      representativeQueries: ["Search Security Exile for buffer overflow walkthroughs", "Find writeups tagged pwn", "Search for OSINT challenges"],
    },
    {
      identifier: urn("skill", "security-exile"),
      displayName: "Using Security Exile (agent skill)",
      description: "How an agent should search and read Security Exile through its API, MCP server and Markdown pages.",
      type: "application/agent-skills+md",
      url: SKILL_URL,
      representativeQueries: ["How do I query Security Exile as an agent?", "How do I read a Security Exile writeup as Markdown?"],
    },
  ],
};
const body = JSON.stringify(CATALOG, null, 2);

export function GET() {
  return new Response(body, {
    headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=3600" },
  });
}
