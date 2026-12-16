import { describe, expect, it } from "vitest";
// Next's own serializer, so the test checks the bytes robots.ts actually serves.
import { resolveRobots } from "next/dist/build/webpack/loaders/metadata/resolve-route-data";
import { AI_ALLOWED, AI_TRAINING, buildRobots, DISALLOW } from "./robots";

/** RFC 9309 groups: user-agent lines followed by rule lines. */
function groups(txt: string) {
  const out: { agents: string[]; lines: string[] }[] = [];
  for (const line of txt.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [k, ...rest] = line.split(":");
    const v = rest.join(":").trim();
    if (k.toLowerCase() === "user-agent") {
      const last = out.at(-1);
      if (last && last.lines.length === 0) last.agents.push(v);
      else out.push({ agents: [v], lines: [] });
    } else if (k.toLowerCase() !== "sitemap") out.at(-1)!.lines.push(`${k}: ${v}`);
  }
  return out;
}

describe("buildRobots", () => {
  const prod = resolveRobots(buildRobots("securityexile.com"));

  it("has a wildcard group and a group per named AI crawler", () => {
    const agents = groups(prod).flatMap((g) => g.agents);
    expect(agents).toEqual(["*", ...AI_ALLOWED, ...AI_TRAINING]);
  });

  it("puts a Content-Signal in every group", () => {
    for (const g of groups(prod)) expect(g.lines).toContain("Content-Signal: search=yes, ai-input=yes, ai-train=no");
  });

  it("lets AI search bots in with the member paths still closed, and keeps trainers out", () => {
    for (const g of groups(prod)) {
      if (AI_TRAINING.includes(g.agents[0])) expect(g.lines.filter((l) => l.startsWith("Disallow"))).toEqual(["Disallow: /"]);
      else {
        expect(g.lines).toContain("Allow: /");
        for (const p of DISALLOW) expect(g.lines).toContain(`Disallow: ${p}`);
      }
    }
  });

  it("references the sitemap on every production host", () => {
    for (const h of ["securityexile.com", "app.securityexile.com", "ctf.securityexile.com", "APP.securityexile.com:443"]) {
      expect(resolveRobots(buildRobots(h))).toContain("Sitemap: https://securityexile.com/sitemap.xml");
    }
  });

  it("closes previews and unknown hosts", () => {
    for (const h of ["securityexile.workers.dev", "localhost:3000", null]) {
      expect(resolveRobots(buildRobots(h)).trim()).toBe("User-Agent: *\nDisallow: /");
    }
  });
});
