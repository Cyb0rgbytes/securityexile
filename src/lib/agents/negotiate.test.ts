import { describe, expect, it } from "vitest";
import { acceptsMarkdown, markdownRouteFor } from "./negotiate";

describe("acceptsMarkdown", () => {
  it("is true when Markdown is asked for", () => {
    expect(acceptsMarkdown("text/markdown")).toBe(true);
    expect(acceptsMarkdown("text/markdown, text/html;q=0.8")).toBe(true);
    expect(acceptsMarkdown("text/html;q=0.5, text/markdown;q=0.9")).toBe(true);
    expect(acceptsMarkdown("TEXT/MARKDOWN; charset=utf-8")).toBe(true);
  });

  it("is false for browsers and ties", () => {
    expect(acceptsMarkdown("text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8")).toBe(false);
    expect(acceptsMarkdown("*/*")).toBe(false);
    expect(acceptsMarkdown("text/html, text/markdown")).toBe(false);
    expect(acceptsMarkdown("text/markdown;q=0")).toBe(false);
    expect(acceptsMarkdown(null)).toBe(false);
    expect(acceptsMarkdown("")).toBe(false);
  });
});

describe("markdownRouteFor", () => {
  it("maps public pages to the renderer", () => {
    expect(markdownRouteFor("/")).toBe("/agent-md");
    expect(markdownRouteFor("/ar")).toBe("/agent-md/ar");
    expect(markdownRouteFor("/ar/privacy")).toBe("/agent-md/ar/privacy");
    expect(markdownRouteFor("/writeups/")).toBe("/agent-md/writeups");
    expect(markdownRouteFor("/w/neo/sqli-101")).toBe("/agent-md/w/neo/sqli-101");
    expect(markdownRouteFor("/events/dfir-cup")).toBe("/agent-md/events/dfir-cup");
    expect(markdownRouteFor("/teams/NULL")).toBe("/agent-md/teams/NULL");
  });

  it("leaves member, form and internal pages as HTML", () => {
    for (const p of ["/events/new", "/teams/new", "/writeups/new", "/events/x/war-room", "/teams/abc/manage", "/me/writeups", "/stats", "/onboarding", "/u/neo", "/agent-md", "/api/v1/events", "/w/neo"]) {
      expect(markdownRouteFor(p)).toBeNull();
    }
  });
});
