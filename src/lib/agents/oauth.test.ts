import { describe, expect, it } from "vitest";
import {
  checkAsMetadata, issuerFromPublishableKey, MEMBER_MCP_ENDPOINT, memberResource, protectedResourceMetadata, resourceMetadataUrl, wwwAuthenticate,
} from "./oauth";

const LIVE = "pk_live_Y2xlcmsuc2VjdXJpdHlleGlsZS5jb20k"; // clerk.securityexile.com$
const TEST = "pk_test_ZG9taW5hbnQtbW9sbHVzay0xMDk3LmNsZXJrLmFjY291bnRzLmRldiQ"; // dominant-mollusk-1097.clerk.accounts.dev$

describe("issuerFromPublishableKey", () => {
  it("decodes the Frontend API host", () => {
    expect(issuerFromPublishableKey(LIVE)).toBe("https://clerk.securityexile.com");
    expect(issuerFromPublishableKey(TEST)).toBe("https://dominant-mollusk-1097.clerk.accounts.dev");
  });
  it("rejects anything else", () => {
    expect(issuerFromPublishableKey(undefined)).toBeNull();
    expect(issuerFromPublishableKey(LIVE.replace("pk_", "sk_"))).toBeNull(); // a secret-key prefix is never accepted
    expect(issuerFromPublishableKey(`pk_live_${btoa("evil.com/path$")}`)).toBeNull();
    expect(issuerFromPublishableKey(`pk_live_${btoa("clerk.securityexile.com")}`)).toBeNull();
    expect(issuerFromPublishableKey("pk_live_!!!")).toBeNull();
  });
});

describe("memberResource", () => {
  it("is fixed to the app host for the live instance, whatever host was asked", () => {
    expect(memberResource(LIVE, "https://securityexile.com/.well-known/oauth-protected-resource")).toBe(MEMBER_MCP_ENDPOINT);
    expect(MEMBER_MCP_ENDPOINT).toBe("https://app.securityexile.com/mcp/member");
  });
  it("follows the local preview origin for the development instance", () => {
    expect(memberResource(TEST, "http://127.0.0.1:8787/mcp/member")).toBe("http://127.0.0.1:8787/mcp/member");
  });
});

describe("protected resource metadata", () => {
  it("inserts the well-known segment before the path (RFC 9728)", () => {
    expect(resourceMetadataUrl(MEMBER_MCP_ENDPOINT)).toBe("https://app.securityexile.com/.well-known/oauth-protected-resource/mcp/member");
  });
  it("names the resource, issuer and header bearer method", () => {
    const m = protectedResourceMetadata(MEMBER_MCP_ENDPOINT, "https://clerk.securityexile.com", "https://securityexile.com/agents");
    expect(m.resource).toBe(MEMBER_MCP_ENDPOINT);
    expect(m.authorization_servers).toEqual(["https://clerk.securityexile.com"]);
    expect(m.bearer_methods_supported).toEqual(["header"]);
    expect(m.scopes_supported.length).toBeGreaterThan(0);
  });
  it("challenges with the metadata URL, and invalid_token only when a token was sent", () => {
    expect(wwwAuthenticate(MEMBER_MCP_ENDPOINT, false)).toBe(
      'Bearer resource_metadata="https://app.securityexile.com/.well-known/oauth-protected-resource/mcp/member"',
    );
    expect(wwwAuthenticate(MEMBER_MCP_ENDPOINT, true)).toContain('error="invalid_token"');
  });
});

describe("checkAsMetadata", () => {
  const issuer = "https://clerk.securityexile.com";
  const doc = {
    issuer, authorization_endpoint: `${issuer}/oauth/authorize`, token_endpoint: `${issuer}/oauth/token`, jwks_uri: `${issuer}/.well-known/jwks.json`,
    response_types_supported: ["code"], grant_types_supported: ["authorization_code"],
  };
  it("accepts a complete document for the expected issuer", () => expect(checkAsMetadata(doc, issuer)).toEqual(doc));
  it("rejects another issuer or a missing field", () => {
    expect(checkAsMetadata({ ...doc, issuer: "https://evil.example" }, issuer)).toBeNull();
    expect(checkAsMetadata({ ...doc, jwks_uri: undefined }, issuer)).toBeNull();
    expect(checkAsMetadata([doc], issuer)).toBeNull();
  });
});
