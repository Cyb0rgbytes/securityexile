import { markdownResponse } from "@/lib/agents/markdown";
import { AGENT_DOCS_URL, API_BASE, MCP_ENDPOINT, SEARCH_ENDPOINT } from "@/lib/agents/site";
import { LIMITS } from "@/lib/security/rate-limit";
import { APP_ORIGIN, SITE_ORIGIN } from "@/lib/site/hosts";

/**
 * auth.md, self-contained variant: there is no OAuth server for agents, so this file is the whole
 * answer. If agent sign-in is ever added, publish oauth-protected-resource metadata and an
 * agent_auth block (docs/AGENT-READY.md).
 */
const AUTH_MD = `# auth.md

Agent authentication for Security Exile (${SITE_ORIGIN}).

## Audience

AI agents and automated clients that read Security Exile's public content.

## Registration

None. There is no agent registration endpoint, no API keys and no OAuth flow. Every agent interface is anonymous and read-only:

- Site search: \`GET ${SEARCH_ENDPOINT}\`
- JSON API: \`${API_BASE}\`
- MCP server (Streamable HTTP): \`${MCP_ENDPOINT}\`
- Any public page with \`Accept: text/markdown\`

Send no credentials. Requests that carry cookies or bearer tokens are treated exactly like anonymous ones.

## Supported identity types

- \`anonymous\`: the only one. No credential is issued and nothing needs to be claimed or revoked.

## Acting on behalf of a member

Not supported. Agents can't sign in as a member, post, vote, register teams or read member-only pages. A person who wants an account signs up at ${APP_ORIGIN}/sign-up and uses the site themselves.

## Limits

${LIMITS.agentRead.max} requests per hour per IP address, shared across all agent endpoints, plus a short burst limit. Over the limit you get HTTP 429 with \`Retry-After\`.

## More

- Documentation: ${AGENT_DOCS_URL}
- Security contact: ${SITE_ORIGIN}/.well-known/security.txt
`;

export function GET() {
  return markdownResponse(AUTH_MD, { headers: { "Cache-Control": "public, max-age=3600" } });
}
