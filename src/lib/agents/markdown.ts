import { AGENT_META } from "./site";

/** YAML scalar: always double-quoted, so titles with colons, # or quotes stay one string. */
export function yamlString(s: string): string {
  return JSON.stringify(s);
}

/**
 * Front matter for every Markdown response: what the page is, plus the agent: block that
 * advertises site search (the same entries as the HTML agent:* meta tags).
 */
export function frontMatter(o: { title: string; url: string; extra?: Record<string, string> }): string {
  const lines = [
    "---",
    `title: ${yamlString(o.title)}`,
    `url: ${yamlString(o.url)}`,
    ...Object.entries(o.extra ?? {}).map(([k, v]) => `${k}: ${yamlString(v)}`),
    "agent:",
    ...Object.entries(AGENT_META).map(([k, v]) => `  ${k}: ${yamlString(v)}`),
    "---",
    "",
  ];
  return lines.join("\n");
}

/**
 * Inline text from the database (titles, names) inside our own Markdown. Escapes the characters
 * that would turn it into links, emphasis, headings or HTML, so a crafted title stays plain text.
 */
export function mdInline(s: string): string {
  return s.replace(/[\r\n]+/g, " ").replace(/([\\`*_{}[\]()#|<>])/g, "\\$1");
}

/** Rough token count for x-markdown-tokens (≈4 characters per token, as Cloudflare estimates). */
export function estimateTokens(md: string): number {
  return Math.ceil(md.length / 4);
}

export function markdownHeaders(md: string, extra: Record<string, string> = {}): Record<string, string> {
  return {
    "Content-Type": "text/markdown; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "x-markdown-tokens": String(estimateTokens(md)),
    Vary: "Accept",
    ...extra,
  };
}

export function markdownResponse(md: string, init: { status?: number; headers?: Record<string, string> } = {}): Response {
  return new Response(md, { status: init.status ?? 200, headers: markdownHeaders(md, init.headers) });
}
