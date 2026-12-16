# Agent readiness

How Security Exile exposes itself to AI agents, and the steps that need the owner's hands. Checked against the isitagentready.com scanner (`POST https://isitagentready.com/api/scan` with `{"url":"https://securityexile.com"}`).

## Policy

- **Crawling:** search engines, AI search crawlers (OAI-SearchBot, Claude-SearchBot, PerplexityBot) and user-triggered fetchers (ChatGPT-User, Claude-User, Perplexity-User) may crawl public pages. AI training crawlers (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, Bytespider, Amazonbot) are disallowed.
- **Content-Signal:** `search=yes, ai-input=yes, ai-train=no` in every robots.txt group.
- **Agent access:** anonymous and read-only, limited to what a signed-out visitor sees. No agent sign-in exists.
- **Rate limit:** 600 requests per hour per IP (`LIMITS.agentRead`), shared by the API, MCP, search and Markdown pages, plus the 10-per-10-seconds burst guard.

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
| auth.md | `/auth.md` | `src/app/auth.md/` |
| Agent skills | `/.well-known/agent-skills/index.json` | `src/lib/agents/skill.ts` |
| WebMCP | `search_site` and `open_page` tools; declarative attributes on the writeups filter form | `src/components/agents/WebMcpTools.tsx` |
| AI catalog (ARD) | `/.well-known/ai-catalog.json` | `src/app/.well-known/ai-catalog.json/` |
| Personal Agent Protocol | `/.well-known/poppy.json` (website-only) | `src/lib/agents/poppy.ts` |

All agent reads go through `src/lib/agents/public.ts`. It reads as a signed-out viewer through the pages' own visibility rules and maps each field explicitly. To expose something new to agents, add it there and to `TOOLS`. The API, MCP, OpenAPI and docs all follow from those two places.

## Deliberately not published

- **`/.well-known/openid-configuration`, `/.well-known/oauth-authorization-server` and `/.well-known/oauth-protected-resource`.** No agent interface needs a token, so publishing these would advertise authentication that protects nothing. Clerk's own OIDC metadata lives on `clerk.securityexile.com`, whose issuer can't be republished on our domain. The scanner's two OAuth checks stay failing on purpose.
  - To add member-scoped agent tools later, use Clerk's MCP OAuth pattern: Clerk as the authorization server, `oauth-protected-resource` metadata on our domain, and an `agent_auth` block in `auth.md`. That would need its own security review.

## Owner action: DNS-AID and DNSSEC

DNS isn't managed from this repo. In the Cloudflare dashboard for `securityexile.com`:

1. **Enable DNSSEC**: DNS → Settings → DNSSEC → Enable. Then add the DS record that Cloudflare shows at the domain registrar. Wait until Cloudflare reports it as active.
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
```
