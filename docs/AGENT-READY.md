# Agent readiness

How Security Exile exposes itself to AI agents, and the steps that need the owner's hands. Checked against the isitagentready.com scanner (`POST https://isitagentready.com/api/scan` with `{"url":"https://securityexile.com"}`).

## Policy

- **Crawling:** search engines, AI search crawlers (OAI-SearchBot, Claude-SearchBot, PerplexityBot) and user-triggered fetchers (ChatGPT-User, Claude-User, Perplexity-User) may crawl public pages. AI training crawlers (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, Bytespider, Amazonbot) are disallowed.
- **Content-Signal:** `search=yes, ai-input=yes, ai-train=no` in every robots.txt group.
- **Agent access:** read-only. Anonymous agents see what a signed-out visitor sees. With a member's OAuth approval, an agent also reads that member's own profile, writeups (drafts included) and team. No agent can write anything.
- **Rate limit:** 600 requests per hour (`LIMITS.agentRead`), per IP across the API, public MCP, search and Markdown pages, and per member on the member MCP server, plus the 10-per-10-seconds burst guard.

## What is served

| Check | Where | Code |
|---|---|---|
| robots.txt | `/robots.txt` on every host (previews: `Disallow: /`) | `src/app/robots.ts`, `src/lib/agents/robots.ts` |
| Sitemap | `https://securityexile.com/sitemap.xml`, covering both hosts | `src/app/sitemap.ts`, `src/lib/agents/sitemap.ts` |
| Link headers | `Link:` on `/` (api-catalog, service-desc, service-doc, describedby) | `src/proxy.ts`, `HOME_LINK_HEADER` |
| Markdown for Agents | Public pages with `Accept: text/markdown` | `src/lib/agents/negotiate.ts`, `src/app/agent-md/` |
| Search for Agents | `/.well-known/search?q=`, plus `agent:*` meta tags | `src/app/.well-known/search/` |
| API catalog | `/.well-known/api-catalog` | `src/app/.well-known/api-catalog/` |
| Public API | `https://app.securityexile.com/api/v1` (OpenAPI at `/api/v1/openapi.json`) | `src/app/api/v1/`, `src/lib/agents/tools.ts` |
| MCP server and card | `https://app.securityexile.com/mcp`, card at `/.well-known/mcp/server-card.json` and `/mcp/server-card` | `src/app/mcp/`, `src/lib/agents/mcp.ts` |
| Member MCP server and card | `https://app.securityexile.com/mcp/member` (OAuth), card at `/mcp/member/server-card` | `src/app/mcp/member/`, `src/lib/agents/member-tools.ts` |
| OAuth Protected Resource | `/.well-known/oauth-protected-resource` and `/.well-known/oauth-protected-resource/mcp/member` | `src/lib/agents/oauth.ts`, `oauth-server.ts` |
| OAuth/OIDC discovery | `/.well-known/oauth-authorization-server` and `/.well-known/openid-configuration`, mirrored from Clerk | `src/lib/agents/oauth-server.ts` |
| auth.md | `/auth.md` | `src/app/auth.md/` |
| Agent skills | `/.well-known/agent-skills/index.json` | `src/lib/agents/skill.ts` |
| WebMCP | `search_site` and `open_page` tools; declarative attributes on the writeups filter form | `src/components/agents/WebMcpTools.tsx` |
| AI catalog (ARD) | `/.well-known/ai-catalog.json` | `src/app/.well-known/ai-catalog.json/` |
| Personal Agent Protocol | `/.well-known/poppy.json` (website-only) | `src/lib/agents/poppy.ts` |

Anonymous agent reads go through `src/lib/agents/public.ts`. It reads as a signed-out viewer through the pages' own visibility rules and maps each field explicitly. To expose something new to agents, add it there and to `TOOLS`. The API, MCP, OpenAPI and docs all follow from those two places.

## Member access (OAuth)

Clerk is the authorization server; this site is only the protected resource.

- **Clerk setup.** In the Clerk instance, `https://app.securityexile.com/mcp/member` is registered as an MCP server resource (Clerk Dashboard, or `configure_mcp_server` in the Clerk connector). That turns on:
  - Client ID Metadata Documents, so MCP clients register themselves
  - the `aud` claim, so tokens name their resource
  - a refresh-token grace period

  Dynamic client registration stays off.
- **Token check.** `/mcp/member` verifies every request with `authenticateRequest(req, { acceptsToken: "oauth_token", audience })`. Tokens for another resource or client are refused. A missing or invalid token gets 401 with `WWW-Authenticate: Bearer resource_metadata=…`.
- **Scope.** The member is found by Clerk user id, read-only; no row is created. Every query in `member-tools.ts` is filtered by that member's own id. Members without a handle get a tool error.
- **Discovery.** Protected resource metadata (RFC 9728) is served on our domain. Clerk's authorization-server and OIDC documents are mirrored at our `.well-known` paths with Clerk's issuer unchanged. The mirror is validated, edge-cached for an hour, and returns 502 if Clerk is unreachable.
- **Local development.** The development instance (`pk_test_…`) has `http://localhost:8787/mcp/member` registered. With a test key, the resource follows the request origin (`memberResource`).
- **Known limit: revocation.** Clerk issues JWT access tokens that last 24 hours. Revoking the refresh token stops new access tokens, but an access token already issued stays valid until it expires. Switching the instance to opaque access tokens would make revocation immediate, at the cost of a Clerk API call per request.

## Deliberately not supported

- **auth.md agent registration (`agent_auth`).** The scanner wants an `agent_auth` block in the issuer's own authorization-server metadata, with anonymous, ID-JAG or verified-email agent identities. Clerk is the issuer and offers none of these; the metadata on `clerk.securityexile.com` isn't ours to extend. Building our own agent-identity server was ruled out (2026-12-16). `auth.md` documents the real OAuth flow instead, so this one check stays failing on purpose.

## Owner action: DNS-AID

DNS isn't managed from this repo. DNSSEC is already active on `securityexile.com` (DS at the registrar, validated answers carry `AD: true`). In the Cloudflare dashboard for `securityexile.com`:

1. If DNSSEC is ever turned off, turn it back on: DNS → Settings → DNSSEC → Enable, then add the DS record at the registrar.
2. **Add the DNS-AID index record**: DNS → Records → Add → type `SVCB`:
   - Name: `_index._agents`
   - Priority: `1`
   - Target: `app.securityexile.com`
   - Value: `alpn="h2,h3" port=443`
3. **Add the TXT fallback** at the same name (`_index._agents`), with content `"proto=mcp" "path=/mcp" "well-known=mcp/server-card.json"`.
4. **Optional: add a catalog pointer** as a TXT record at `_catalog._agents` with content `"url=https://securityexile.com/.well-known/ai-catalog.json"`.

About the record format: draft-mozleywilliams-dawn-dnsaid-00 (it replaces the dnsop draft) puts the agent protocol and path in the SVCB record as `proto=mcp path=/mcp`. Those parameter keys have no IANA numbers yet ("deferred to IANA assignment"), and Cloudflare accepts only registered keys or `keyNNNNN`. That's why the SVCB record carries only `alpn` and `port`, and the TXT fallback carries `proto` and `path`, as the draft's section 4 describes. Once IANA assigns the keys, add `proto` and `path` to the SVCB value.

Verify, expecting `"AD": true` and the record in `Answer`:

```bash
curl -s -H 'accept: application/dns-json' 'https://cloudflare-dns.com/dns-query?name=_index._agents.securityexile.com&type=SVCB'
```

## Verifying after a deploy

```bash
H=https://securityexile.com
curl -sI $H/robots.txt                                  # 200 text/plain
curl -s  $H/robots.txt | grep -c Content-Signal         # one per group
curl -sI $H/ | grep -i '^link:'                         # api-catalog, service-desc, …
curl -s  -H 'Accept: text/markdown' -D- $H/ -o /dev/null | grep -i 'content-type\|x-markdown-tokens'
curl -s  "$H/.well-known/search?q=web" | head -1        # # Search results for: "web"
curl -sI $H/.well-known/api-catalog                     # application/linkset+json
curl -s  -X POST https://app.securityexile.com/mcp -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
curl -s  $H/.well-known/oauth-protected-resource        # resource + authorization_servers
curl -s  $H/.well-known/oauth-authorization-server      # Clerk's metadata, issuer https://clerk.securityexile.com
curl -si -X POST https://app.securityexile.com/mcp/member | grep -i '^www-authenticate'   # 401 challenge
```
