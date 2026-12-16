import { MEMBER_MCP_ENDPOINT, resourceMetadataUrl } from "@/lib/agents/oauth";
import { API_BASE, API_HEALTH_URL, AGENT_DOCS_URL, AUTH_MD_URL, MCP_CARD_URL, MCP_ENDPOINT, MEMBER_MCP_CARD_URL, OPENAPI_URL } from "@/lib/agents/site";

/** RFC 9727 API catalog as an RFC 9264 linkset. */
const CATALOG = {
  linkset: [
    {
      anchor: API_BASE,
      "service-desc": [{ href: OPENAPI_URL, type: "application/vnd.oai.openapi+json" }],
      "service-doc": [{ href: AGENT_DOCS_URL, type: "text/html" }],
      status: [{ href: API_HEALTH_URL, type: "application/json" }],
    },
    {
      anchor: MCP_ENDPOINT,
      "service-desc": [{ href: MCP_CARD_URL, type: "application/json" }],
      "service-doc": [{ href: AGENT_DOCS_URL, type: "text/html" }],
    },
    {
      // Needs an OAuth access token: service-meta is its RFC 9728 protected resource metadata.
      anchor: MEMBER_MCP_ENDPOINT,
      "service-desc": [{ href: MEMBER_MCP_CARD_URL, type: "application/json" }],
      "service-doc": [{ href: AUTH_MD_URL, type: "text/markdown" }],
      "service-meta": [{ href: resourceMetadataUrl(MEMBER_MCP_ENDPOINT), type: "application/json" }],
    },
  ],
};

const HEADERS = {
  "Content-Type": 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
  "Access-Control-Allow-Origin": "*",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "public, max-age=3600",
  Link: '<https://www.rfc-editor.org/info/rfc9727>; rel="profile"',
};
const body = JSON.stringify(CATALOG, null, 2);

export function GET() {
  return new Response(body, { headers: HEADERS });
}

export function HEAD() {
  return new Response(null, { headers: HEADERS });
}
