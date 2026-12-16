import "server-only";
import { json } from "./http";
import { checkAsMetadata, issuerFromPublishableKey, memberResource, protectedResourceMetadata, type AsMetadataDoc } from "./oauth";
import { AGENT_DOCS_URL } from "./site";

/** Inlined at build time; selects the Clerk instance (live in production, development locally). */
const publishableKey = () => process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

export const clerkIssuer = () => issuerFromPublishableKey(publishableKey());
export const memberResourceFor = (req: Request) => memberResource(publishableKey(), req.url);

/** Discovery documents are public and read by agents from any origin. */
const DISCOVERY_HEADERS = { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" };

/** RFC 9728 metadata for the member MCP endpoint, the same on every host and path variant. */
export function protectedResourceResponse(req: Request): Response {
  const issuer = clerkIssuer();
  if (!issuer) return json({ error: "Authorization server not configured" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return json(protectedResourceMetadata(memberResourceFor(req), issuer, AGENT_DOCS_URL), { headers: DISCOVERY_HEADERS });
}

/**
 * Mirrors Clerk's authorization-server metadata (RFC 8414 / OIDC Discovery) at this origin for
 * agents that look here first. The issuer stays Clerk's, so clients that validate `iss` against
 * the tokens keep working. Cached for an hour at Cloudflare's edge, so Clerk sees few requests.
 */
export async function asMetadataResponse(doc: AsMetadataDoc): Promise<Response> {
  const issuer = clerkIssuer();
  const unavailable = () => json({ error: "Authorization server metadata unavailable" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  if (!issuer) return unavailable();
  try {
    const res = await fetch(`${issuer}/.well-known/${doc}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
      cf: { cacheTtl: 3600, cacheEverything: true },
    } as RequestInit);
    if (!res.ok) return unavailable();
    const body = checkAsMetadata(await res.json(), issuer);
    return body ? json(body, { headers: DISCOVERY_HEADERS }) : unavailable();
  } catch {
    return unavailable();
  }
}
