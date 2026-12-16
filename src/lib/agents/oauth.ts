import { APP_ORIGIN } from "@/lib/site/hosts";

/**
 * OAuth for the member MCP endpoint (docs/AGENT-READY.md). Clerk is the authorization server;
 * this site is only the protected resource. Pure helpers, so the metadata shapes are unit-tested.
 */
export const MEMBER_MCP_PATH = "/mcp/member";
export const MEMBER_MCP_ENDPOINT = `${APP_ORIGIN}${MEMBER_MCP_PATH}`;

/** What a client should ask for. The endpoint checks the token's audience, not its scopes. */
export const MEMBER_SCOPES = ["openid", "profile", "offline_access"];

/**
 * The Clerk issuer the publishable key belongs to: the key's suffix is the base64 of the
 * Frontend API host plus "$". Live keys give https://clerk.securityexile.com, test keys the
 * development instance on *.clerk.accounts.dev.
 */
export function issuerFromPublishableKey(key: string | undefined): string | null {
  const m = /^pk_(test|live)_([A-Za-z0-9+/=_-]+)$/.exec(key ?? "");
  if (!m) return null;
  let host: string;
  try {
    host = atob(m[2].replace(/-/g, "+").replace(/_/g, "/"));
  } catch {
    return null;
  }
  if (!host.endsWith("$")) return null;
  host = host.slice(0, -1);
  return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) ? `https://${host}` : null;
}

export const isTestKey = (key: string | undefined) => (key ?? "").startsWith("pk_test_");

/**
 * The resource identifier tokens must be issued for (their `aud`). Production is fixed to the
 * app host. A development instance (test key) is only ever used on a local preview, where the
 * resource is that preview's own origin, matching the URL registered in the Clerk dev instance.
 */
export function memberResource(publishableKey: string | undefined, requestUrl: string): string {
  return isTestKey(publishableKey) ? `${new URL(requestUrl).origin}${MEMBER_MCP_PATH}` : MEMBER_MCP_ENDPOINT;
}

/** RFC 9728 section 3.1: the metadata URL inserts the well-known segment before the resource path. */
export function resourceMetadataUrl(resource: string): string {
  const u = new URL(resource);
  return `${u.origin}/.well-known/oauth-protected-resource${u.pathname === "/" ? "" : u.pathname}`;
}

/** RFC 9728 protected resource metadata. */
export function protectedResourceMetadata(resource: string, issuer: string, documentation: string) {
  return {
    resource,
    authorization_servers: [issuer],
    scopes_supported: MEMBER_SCOPES,
    bearer_methods_supported: ["header"],
    resource_name: "Security Exile (member data)",
    resource_documentation: documentation,
  };
}

/** RFC 6750 / RFC 9728 section 5.1 challenge for a missing or rejected token. */
export function wwwAuthenticate(resource: string, tokenSent: boolean): string {
  const parts = [`resource_metadata="${resourceMetadataUrl(resource)}"`];
  if (tokenSent) parts.push('error="invalid_token"', 'error_description="The access token is missing, expired, revoked or not issued for this resource"');
  return `Bearer ${parts.join(", ")}`;
}

/** Authorization-server metadata documents this site mirrors from Clerk. */
export const AS_METADATA_DOCS = ["oauth-authorization-server", "openid-configuration"] as const;
export type AsMetadataDoc = (typeof AS_METADATA_DOCS)[number];

/** RFC 8414 / OIDC Discovery fields every client needs; a document missing one is not served. */
const REQUIRED_FIELDS = ["issuer", "authorization_endpoint", "token_endpoint", "jwks_uri", "response_types_supported", "grant_types_supported"];

/** Validates Clerk's document: it must be for the expected issuer and carry the discovery fields. */
export function checkAsMetadata(doc: unknown, issuer: string): Record<string, unknown> | null {
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) return null;
  const d = doc as Record<string, unknown>;
  if (d.issuer !== issuer) return null;
  return REQUIRED_FIELDS.every((f) => d[f] !== undefined) ? d : null;
}
