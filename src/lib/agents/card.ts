import "server-only";
import { MCP_INSTRUCTIONS, SERVER_INFO, SUPPORTED_PROTOCOL_VERSIONS } from "./mcp";
import { MEMBER_MCP_INSTRUCTIONS, MEMBER_SERVER_INFO, MEMBER_TOOLS } from "./member-tools";
import { MEMBER_MCP_ENDPOINT, MEMBER_SCOPES, resourceMetadataUrl } from "./oauth";
import { clerkIssuer } from "./oauth-server";
import { AGENT_API_VERSION, AGENT_DOCS_URL, AUTH_MD_URL, MCP_ENDPOINT } from "./site";
import { TOOLS } from "./tools";

type CardInput = {
  info: { name: string; title: string };
  instructions: string;
  endpoint: string;
  authentication: Record<string, unknown>;
  tools: Record<string, { description: string }>;
};

/**
 * MCP Server Card (SEP-1649 draft fields, plus the SEP-2127 name/version/description and
 * supportedProtocolVersions). The public server's card is at /.well-known/mcp/server-card.json
 * and /mcp/server-card; the member server's at /mcp/member/server-card.
 */
function card(c: CardInput) {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
    version: "1.0",
    protocolVersion: SUPPORTED_PROTOCOL_VERSIONS[0],
    supportedProtocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
    name: c.info.name,
    title: c.info.title,
    description: c.instructions,
    serverInfo: { ...c.info, version: AGENT_API_VERSION },
    documentationUrl: AGENT_DOCS_URL,
    websiteUrl: AGENT_DOCS_URL,
    transport: { type: "streamable-http", endpoint: c.endpoint },
    remotes: [{ type: "streamable-http", url: c.endpoint }],
    capabilities: { tools: { listChanged: false } },
    authentication: c.authentication,
    instructions: c.instructions,
    tools: Object.entries(c.tools).map(([name, t]) => ({ name, description: t.description })),
  };
}

export const serverCard = () =>
  card({ info: SERVER_INFO, instructions: MCP_INSTRUCTIONS, endpoint: MCP_ENDPOINT, authentication: { required: false, schemes: [] }, tools: TOOLS });

export const memberServerCard = () =>
  card({
    info: MEMBER_SERVER_INFO,
    instructions: MEMBER_MCP_INSTRUCTIONS,
    endpoint: MEMBER_MCP_ENDPOINT,
    authentication: {
      required: true,
      schemes: ["oauth2"],
      protectedResourceMetadata: resourceMetadataUrl(MEMBER_MCP_ENDPOINT),
      authorizationServers: [clerkIssuer()].filter(Boolean),
      scopes: MEMBER_SCOPES,
      documentation: AUTH_MD_URL,
    },
    tools: MEMBER_TOOLS,
  });

export function cardResponse(body: unknown = serverCard()): Response {
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
