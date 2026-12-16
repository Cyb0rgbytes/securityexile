import type { MetadataRoute } from "next";
import { APEX_HOST, APP_HOST, CTF_HOST, LABS_HOST, SITE_ORIGIN } from "@/lib/site/hosts";
import { CONTENT_SIGNAL } from "./site";

/** Member-only, write and internal paths. RFC 9309 `*` wildcards; each matches a prefix. */
export const DISALLOW = [
  "/api/",
  "/__clerk/",
  "/agent-md/",
  "/dev-files/",
  "/soon/",
  "/onboarding",
  "/settings",
  "/me/",
  "/stats",
  "/join",
  "/sign-in",
  "/sign-up",
  "/writeups/new",
  "/writeups/*/edit",
  "/events/new",
  "/events/*/edit",
  "/events/*/war-room",
  "/teams/new",
  "/teams/*/manage",
];

/** Fetch pages that AI assistants quote (search) or open on a user's behalf. */
export const AI_ALLOWED = ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "ChatGPT-User", "Claude-User", "Perplexity-User"];
/** Collect model training data; blocking them doesn't affect AI search results. */
export const AI_TRAINING = ["GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "CCBot", "Bytespider", "Amazonbot"];

const PRODUCTION_HOSTS = new Set([APEX_HOST, `www.${APEX_HOST}`, APP_HOST, CTF_HOST, LABS_HOST]);

/**
 * robots.txt for a host. Production hosts get the policy; anything else (workers.dev previews,
 * localhost) is closed so previews never get indexed. A crawler obeys only the most specific group
 * that names it (RFC 9309 §2.2.1), so every named group repeats the full rules.
 */
export function buildRobots(host: string | null): MetadataRoute.Robots {
  const h = (host ?? "").toLowerCase().replace(/:\d+$/, "");
  if (!PRODUCTION_HOSTS.has(h)) return { rules: { userAgent: "*", disallow: "/" } };
  const other = { "Content-Signal": CONTENT_SIGNAL };
  const open = { allow: "/", disallow: DISALLOW, other };
  return {
    rules: [
      { userAgent: "*", ...open },
      ...AI_ALLOWED.map((userAgent) => ({ userAgent, ...open })),
      ...AI_TRAINING.map((userAgent) => ({ userAgent, disallow: "/", other })),
    ],
    // One sitemap for both hosts; listing it here is the cross-host permission (sitemaps.org).
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
