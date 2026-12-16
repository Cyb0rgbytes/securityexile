import { markdownResponse } from "@/lib/agents/markdown";
import { MEMBER_TOOLS } from "@/lib/agents/member-tools";
import { MEMBER_MCP_ENDPOINT, MEMBER_SCOPES, resourceMetadataUrl } from "@/lib/agents/oauth";
import { clerkIssuer } from "@/lib/agents/oauth-server";
import { AGENT_DOCS_URL, API_BASE, MCP_ENDPOINT, SEARCH_ENDPOINT } from "@/lib/agents/site";
import { LIMITS } from "@/lib/security/rate-limit";
import { APP_ORIGIN, SITE_ORIGIN } from "@/lib/site/hosts";

/**
 * auth.md: how an agent authenticates (docs/AGENT-READY.md). Public data is anonymous; one
 * member's own data is behind OAuth, with Clerk as the authorization server. There is no
 * agent-identity registration of our own (no agent_auth block), so this file is self-contained.
 */
function authMd(issuer: string): string {
  const prm = resourceMetadataUrl(MEMBER_MCP_ENDPOINT);
  return `# auth.md

Agent authentication for Security Exile (${SITE_ORIGIN}).

## Audience

AI agents and automated clients. Two kinds of access exist:

1. **Public data**: anonymous, no credentials.
2. **A member's own data**: an OAuth access token the member approves.

Both are read-only. No agent can post, vote, edit, join or delete anything.

## Public data: no registration

These need no credentials. Requests that carry cookies or bearer tokens are treated exactly like anonymous ones.

- Site search: \`GET ${SEARCH_ENDPOINT}\`
- JSON API: \`${API_BASE}\`
- MCP server (Streamable HTTP): \`${MCP_ENDPOINT}\`
- Any public page with \`Accept: text/markdown\`

## A member's own data: OAuth

The member MCP server at \`${MEMBER_MCP_ENDPOINT}\` reads the approving member's profile, writeups (drafts included) and team. Its tools are ${Object.keys(MEMBER_TOOLS).map((t) => `\`${t}\``).join(", ")}.

The authorization server is Security Exile's Clerk instance, issuer \`${issuer}\`.

### 1. Discover

A request without a valid token gets HTTP 401, with:

\`\`\`
WWW-Authenticate: Bearer resource_metadata="${prm}"
\`\`\`

That protected resource metadata (RFC 9728) names the resource (\`${MEMBER_MCP_ENDPOINT}\`) and the authorization server. The authorization server metadata is at \`${issuer}/.well-known/oauth-authorization-server\`, mirrored at \`${SITE_ORIGIN}/.well-known/oauth-authorization-server\`.

### 2. Register your client

Use a Client ID Metadata Document: your \`client_id\` is an https URL serving your client's metadata (name, redirect URIs). Clerk fetches it when you first authorize. There is no pre-registration step and no client secret for public clients.

### 3. Get a token

Use the authorization code flow with PKCE (S256 is required):

- Send the member to the \`authorization_endpoint\` with \`resource=${MEMBER_MCP_ENDPOINT}\` and the scopes you need (${MEMBER_SCOPES.map((s) => `\`${s}\``).join(", ")}).
- The member signs in to Security Exile and approves your client on Clerk's consent screen.
- Exchange the code at the \`token_endpoint\`. Request \`offline_access\` for a refresh token.

The access token's audience is \`${MEMBER_MCP_ENDPOINT}\`. Tokens issued for any other resource or client are refused.

### 4. Call the server

Send \`Authorization: Bearer <access token>\` on every POST to \`${MEMBER_MCP_ENDPOINT}\` (JSON-RPC 2.0, stateless, one request per POST). Only the header is accepted; tokens in the query or body are ignored.

If the member has no Security Exile account yet, or hasn't chosen a handle, tools return an error asking them to finish signing up at ${APP_ORIGIN}.

### 5. Refresh and revoke

Refresh with the \`refresh_token\` grant at the \`token_endpoint\`. When you no longer need access, revoke the refresh token at the \`revocation_endpoint\` (RFC 7009) and discard the access token. Access tokens are signed JWTs: revoking stops new ones being issued, but one already issued stays valid until its \`exp\`.

## Supported identity types

- \`anonymous\`: public data, no credential issued.
- \`user\`: a member, through the OAuth flow above.

Not supported: agent identities of their own, ID-JAG assertions, verified-email registration, API keys and client-credentials (machine) access.

## Limits

${LIMITS.agentRead.max} requests per hour per IP address across the anonymous endpoints, and the same per member on the member server, plus a short burst limit. Over the limit you get HTTP 429 with \`Retry-After\`.

## More

- Documentation: ${AGENT_DOCS_URL}
- Security contact: ${SITE_ORIGIN}/.well-known/security.txt
`;
}

export function GET() {
  return markdownResponse(authMd(clerkIssuer() ?? "https://clerk.securityexile.com"), { headers: { "Cache-Control": "public, max-age=3600" } });
}
