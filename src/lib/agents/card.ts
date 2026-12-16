import "server-only";
import { MCP_INSTRUCTIONS, SERVER_INFO, SUPPORTED_PROTOCOL_VERSIONS } from "./mcp";
import { AGENT_API_VERSION, AGENT_DOCS_URL, MCP_ENDPOINT } from "./site";
import { TOOLS } from "./tools";

/**
 * MCP Server Card (SEP-1649 draft fields, plus the SEP-2127 name/version/description and
 * supportedProtocolVersions), served at /.well-known/mcp/server-card.json and /mcp/server-card.
 */
export function serverCard() {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
    version: "1.0",
    protocolVersion: SUPPORTED_PROTOCOL_VERSIONS[0],
    supportedProtocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
    name: SERVER_INFO.name,
    title: SERVER_INFO.title,
    description: MCP_INSTRUCTIONS,
    serverInfo: { ...SERVER_INFO, version: AGENT_API_VERSION },
    documentationUrl: AGENT_DOCS_URL,
    websiteUrl: AGENT_DOCS_URL,
    transport: { type: "streamable-http", endpoint: MCP_ENDPOINT },
    remotes: [{ type: "streamable-http", url: MCP_ENDPOINT }],
    capabilities: { tools: { listChanged: false } },
    authentication: { required: false, schemes: [] },
    instructions: MCP_INSTRUCTIONS,
    tools: Object.entries(TOOLS).map(([name, t]) => ({ name, description: t.description })),
  };
}

export function cardResponse(): Response {
  return new Response(JSON.stringify(serverCard(), null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
