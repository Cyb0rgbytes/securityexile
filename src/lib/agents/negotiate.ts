/**
 * Markdown for Agents. A request gets Markdown only when it asks for text/markdown more strongly
 * than text/html; browsers send text/html (and never text/markdown), so they keep getting HTML.
 */
export function acceptsMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  let md = 0;
  let html = 0;
  for (const part of accept.split(",")) {
    const [type, ...params] = part.trim().toLowerCase().split(";").map((s) => s.trim());
    const qParam = params.find((p) => p.startsWith("q="));
    const q = qParam ? Number(qParam.slice(2)) : 1;
    if (!Number.isFinite(q)) continue;
    if (type === "text/markdown") md = Math.max(md, q);
    else if (type === "text/html") html = Math.max(html, q);
  }
  return md > 0 && md > html;
}

/** Public pages with a Markdown rendering. Everything else (member pages, forms) stays HTML-only. */
const MARKDOWN_ROUTES = [
  /^\/$/,
  /^\/ar$/,
  /^\/(ar\/)?(terms|privacy|rules)$/,
  /^\/security$/,
  /^\/agents$/,
  /^\/writeups$/,
  /^\/w\/[a-z0-9_-]{2,32}\/[a-z0-9-]{1,80}$/i,
  /^\/events$/,
  /^\/events\/[a-z0-9-]{1,70}$/,
  /^\/teams$/,
  /^\/teams\/[a-z0-9]{2,5}$/i,
  /^\/leaderboard$/,
];

/** Internal path of the Markdown renderer for a public page, or null to serve HTML. */
export function markdownRouteFor(pathname: string): string | null {
  const p = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  if (p === "/events/new" || p === "/teams/new") return null;
  return MARKDOWN_ROUTES.some((re) => re.test(p)) ? `/agent-md${p === "/" ? "" : p}` : null;
}
