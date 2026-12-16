import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("/auth.md", () => {
  it("is Markdown with the auth.md H1 and the real OAuth entry points", async () => {
    const res = GET();
    expect(res.headers.get("content-type")).toMatch(/^text\/markdown/);
    const md = await res.text();
    expect(md.startsWith("# auth.md\n")).toBe(true);
    expect(md).toContain("https://app.securityexile.com/mcp/member");
    expect(md).toContain('resource_metadata="https://app.securityexile.com/.well-known/oauth-protected-resource/mcp/member"');
    expect(md).toContain("/.well-known/oauth-authorization-server");
    expect(md).toMatch(/PKCE/);
  });
});
