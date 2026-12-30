import { describe, expect, it } from "vitest";
import { resolveSitemap } from "next/dist/build/webpack/loaders/metadata/resolve-route-data";
import { buildSitemap, MAX_URLS } from "./sitemap";

const day = new Date("2026-12-01T00:00:00Z");

describe("buildSitemap", () => {
  const map = buildSitemap({
    writeups: [{ handle: "neo", slug: "sqli-101", updatedAt: day }],
    events: [{ slug: "dfir-cup" }],
    teams: [{ tag: "NULL" }],
  });
  const urls = map.map((u) => u.url);

  it("lists apex pages with their Arabic twins, app pages and every item", () => {
    expect(urls).toEqual(expect.arrayContaining([
      "https://securityexile.com", "https://securityexile.com/ar", "https://securityexile.com/ar/privacy", "https://securityexile.com/security",
      "https://app.securityexile.com/writeups", "https://app.securityexile.com/leaderboard/seasons",
      "https://app.securityexile.com/w/neo/sqli-101", "https://app.securityexile.com/events/dfir-cup", "https://app.securityexile.com/teams/NULL",
      "https://app.securityexile.com/threatintel", "https://app.securityexile.com/threatintel/lazarus-group",
      "https://app.securityexile.com/threatintel/hunts", "https://app.securityexile.com/threatintel/hunts/th-001-encoded-or-obfuscated-powershell",
    ]));
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("never lists member-only or internal pages", () => {
    for (const u of urls) expect(u).not.toMatch(/\/(me|stats|onboarding|u|api|agent-md)\b|\/new$|\/edit$|war-room|manage/);
  });

  it("serializes as a sitemap with hreflang alternates", () => {
    const xml = resolveSitemap(map);
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain("<loc>https://app.securityexile.com/w/neo/sqli-101</loc>");
    expect(xml).toContain('hreflang="ar"');
    expect(xml).toContain("<lastmod>2026-12-01T00:00:00.000Z</lastmod>");
  });

  it("caps at the protocol limit", () => {
    const many = Array.from({ length: MAX_URLS + 10 }, (_, i) => ({ tag: `T${i}` }));
    expect(buildSitemap({ writeups: [], events: [], teams: many })).toHaveLength(MAX_URLS);
  });
});
