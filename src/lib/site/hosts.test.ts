import { describe, expect, it } from "vitest";
import { hostRedirect, hostRewrite, isApexPath, leavesHost } from "./hosts";
import { NAV } from "./nav";

describe("isApexPath", () => {
  it("is true for the landing and policy pages in both languages", () => {
    for (const p of ["/", "/ar", "/terms", "/ar/rules", "/security", "/agents"]) expect(isApexPath(p)).toBe(true);
  });
  it("is false for everything in the navigation", () => {
    for (const { href } of NAV) expect(isApexPath(href)).toBe(false);
  });
});

describe("hostRewrite", () => {
  const rw = (u: string) => hostRewrite(new URL(u));
  it("ctf. and labs. show their holding pages on every path", () => {
    expect(rw("https://ctf.securityexile.com/")).toBe("/soon/ctf");
    expect(rw("https://ctf.securityexile.com/challenges?x=1")).toBe("/soon/ctf");
    expect(rw("https://labs.securityexile.com/anything")).toBe("/soon/labs");
  });
  it("lets assets and Next internals through", () => {
    expect(rw("https://ctf.securityexile.com/_next/static/chunks/a.js")).toBeNull();
    expect(rw("https://labs.securityexile.com/assets/brand/falcon-480.webp")).toBeNull();
    expect(rw("https://ctf.securityexile.com/icon.png")).toBeNull();
  });
  it("leaves other hosts alone", () => {
    expect(rw("https://app.securityexile.com/")).toBeNull();
    expect(rw("http://localhost:3000/soon/ctf")).toBeNull();
  });
});

const go = (u: string, signedIn = false, enabled = true) => hostRedirect(new URL(u), { enabled, signedIn });

describe("hostRedirect", () => {
  it("does nothing while the split is off", () => {
    expect(go("https://securityexile.com/writeups", false, false)).toBeNull();
    expect(go("https://app.securityexile.com/", false, false)).toBeNull();
  });
  it("apex keeps the landing and policy pages", () => {
    expect(go("https://securityexile.com/")).toBeNull();
    expect(go("https://securityexile.com/security")).toBeNull();
    expect(go("https://securityexile.com/robots.txt")).toBeNull();
  });
  it("apex keeps the agent docs, auth.md and sitemap", () => {
    for (const p of ["/agents", "/auth.md", "/sitemap.xml"]) expect(go(`https://securityexile.com${p}`)).toBeNull();
    expect(go("https://securityexile.com/mcp")).toBe("https://app.securityexile.com/mcp");
    expect(go("https://securityexile.com/mcp/member")).toBe("https://app.securityexile.com/mcp/member");
    expect(go("https://securityexile.com/api/v1/events")).toBe("https://app.securityexile.com/api/v1/events");
  });
  it("apex sends app routes to the app, keeping path and query", () => {
    expect(go("https://securityexile.com/writeups?tag=web")).toBe("https://app.securityexile.com/writeups?tag=web");
    expect(go("https://securityexile.com/events/x")).toBe("https://app.securityexile.com/events/x");
    expect(go("https://securityexile.com/sign-in")).toBe("https://app.securityexile.com/sign-in");
  });
  it("www folds into the apex", () => expect(go("https://www.securityexile.com/security")).toBe("https://securityexile.com/security"));
  it("app root: members land on the feed, visitors on the landing", () => {
    expect(go("https://app.securityexile.com/", true)).toBe("https://app.securityexile.com/writeups");
    expect(go("https://app.securityexile.com/", false)).toBe("https://securityexile.com/");
  });
  it("apex keeps the bilingual landing and policy pages", () => {
    for (const p of ["/terms", "/privacy", "/rules", "/ar", "/ar/terms", "/ar/privacy", "/ar/rules"]) expect(go(`https://securityexile.com${p}`)).toBeNull();
    expect(go("https://securityexile.com/ar/writeups")).toBe("https://app.securityexile.com/ar/writeups");
  });
  it("app pages and other hosts are served as-is", () => {
    expect(go("https://app.securityexile.com/writeups")).toBeNull();
    expect(go("http://localhost:3000/")).toBeNull();
    expect(go("https://securityexile.example.workers.dev/")).toBeNull();
  });
});

describe("leavesHost", () => {
  const APEX = "https://securityexile.com/ar";
  const APP = "https://app.securityexile.com/threatintel?x=1";
  it("apex to the app leaves, for everything in the navigation", () => {
    for (const { href } of NAV) expect(leavesHost(href, APEX)).toBe(true);
  });
  it("apex to its own pages stays", () => {
    for (const p of ["/", "/ar", "/terms"]) expect(leavesHost(p, APEX)).toBe(false);
  });
  it("the logo in the app leaves for visitors and stays for members", () => {
    expect(leavesHost("/", APP)).toBe(true);
    expect(leavesHost("/", APP, { signedIn: true })).toBe(false);
  });
  it("app pages stay within the app, policy pages included", () => {
    for (const p of ["/writeups", "/terms", "/ar"]) expect(leavesHost(p, APP)).toBe(false);
  });
  it("dev and previews have one host", () => {
    for (const p of ["/", "/writeups"]) expect(leavesHost(p, "http://localhost:8787/")).toBe(false);
  });
});
