import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { LIMITS } from "@/lib/security/rate-limit";
import { poppyManifest } from "./poppy";
import { SKILL_MD, skillsIndex } from "./skill";

describe("agent skills index", () => {
  it("digests exactly the served SKILL.md bytes", async () => {
    const idx = await skillsIndex();
    expect(idx.$schema).toBe("https://schemas.agentskills.io/discovery/0.2.0/schema.json");
    expect(idx.skills[0].digest).toBe(`sha256:${createHash("sha256").update(SKILL_MD, "utf8").digest("hex")}`);
    expect(idx.skills[0].name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(idx.skills[0].type).toBe("skill-md");
  });

  it("starts with front matter naming the skill and states the real rate limit", () => {
    expect(SKILL_MD.startsWith("---\nname: security-exile\ndescription: ")).toBe(true);
    expect(SKILL_MD).toContain(`${LIMITS.agentRead.max} requests per hour`);
  });
});

describe("poppyManifest", () => {
  it("uses the requested host without www or port", () => {
    expect(poppyManifest("www.securityexile.com").organization.domain).toBe("securityexile.com");
    expect(poppyManifest("app.securityexile.com:443").organization.domain).toBe("app.securityexile.com");
    expect(poppyManifest(null)).toEqual({ protocol_version: "0.1", organization: { name: "Security Exile", domain: "securityexile.com" }, web: {} });
  });
});
