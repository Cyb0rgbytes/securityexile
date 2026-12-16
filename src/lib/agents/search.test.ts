import { describe, expect, it } from "vitest";
import { frontMatter, mdInline } from "./markdown";
import { formatSearchResults, searchPages } from "./search";

const empty = { pages: [], writeups: [], events: [], teams: [] };

describe("formatSearchResults", () => {
  it("starts with the heading agents detect", () => {
    expect(formatSearchResults("xss", empty).startsWith('# Search results for: "xss"\n')).toBe(true);
  });

  it("groups hits and escapes database text", () => {
    const md = formatSearchResults("sqli", {
      ...empty,
      writeups: [{ title: "[click](https://evil.example) <b>", url: "https://app.securityexile.com/w/neo/sqli", summary: "by neo" }],
    });
    expect(md).toContain("## Writeups");
    expect(md).toContain("- [\\[click\\]\\(https://evil.example\\) \\<b\\>](https://app.securityexile.com/w/neo/sqli): by neo");
    expect(md).not.toContain("## Events");
  });

  it("quotes the query safely in the heading", () => {
    expect(formatSearchResults('a"\nb', empty).split("\n")[0]).toBe('# Search results for: "a\\"\\nb"');
  });
});

describe("searchPages", () => {
  it("matches titles and keywords", () => {
    expect(searchPages("privacy").map((p) => p.title)).toContain("Privacy Policy");
    expect(searchPages("MCP").map((p) => p.title)).toEqual(["For AI agents"]);
    expect(searchPages("zzzz")).toEqual([]);
  });
});

describe("markdown helpers", () => {
  it("keeps titles on one line and inert", () => {
    expect(mdInline("# hi\n[x](y)")).toBe("\\# hi \\[x\\]\\(y\\)");
  });

  it("writes the agent front-matter block", () => {
    const fm = frontMatter({ title: 'A: "b"', url: "https://securityexile.com" });
    expect(fm).toContain('title: "A: \\"b\\""');
    expect(fm).toContain("agent:\n  instructions: ");
    expect(fm).toContain('  endpoint: "https://securityexile.com/.well-known/search?q={query}"');
    expect(fm).toContain('  method: "GET"');
    expect(fm).toContain('  documentation: "https://securityexile.com/agents"');
    expect(fm.startsWith("---\n")).toBe(true);
  });
});
