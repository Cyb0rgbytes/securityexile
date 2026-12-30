import type { MetadataRoute } from "next";
import { apexUrl, APP_ORIGIN } from "@/lib/site/hosts";
import { ACTORS } from "@/lib/threatintel/actors";
import { HUNTS } from "@/lib/threatintel/hunts";

/** sitemaps.org caps one file at 50,000 URLs. */
export const MAX_URLS = 50_000;

/** Bilingual apex pages: each lists its Arabic twin as an alternate. */
const APEX_PAGES = ["/", "/security", "/terms", "/privacy", "/rules"];
const BILINGUAL = new Set(["/", "/terms", "/privacy", "/rules"]);
const APP_PAGES = ["/writeups", "/events", "/teams", "/leaderboard", "/leaderboard/seasons", "/threatintel", "/threatintel/hunts"];

export type SitemapInput = {
  writeups: { handle: string; slug: string; updatedAt: Date }[];
  events: { slug: string }[];
  teams: { tag: string }[];
};

export function buildSitemap(d: SitemapInput): MetadataRoute.Sitemap {
  const apex: MetadataRoute.Sitemap = APEX_PAGES.flatMap((p) => {
    if (!BILINGUAL.has(p)) return [{ url: apexUrl(p), changeFrequency: "monthly" as const }];
    const ar = p === "/" ? "/ar" : `/ar${p}`;
    const languages = { en: apexUrl(p), ar: apexUrl(ar) };
    return [
      { url: apexUrl(p), changeFrequency: "monthly" as const, alternates: { languages } },
      { url: apexUrl(ar), changeFrequency: "monthly" as const, alternates: { languages } },
    ];
  });
  const app: MetadataRoute.Sitemap = APP_PAGES.map((p) => ({ url: `${APP_ORIGIN}${p}`, changeFrequency: "daily" as const }));
  const items: MetadataRoute.Sitemap = [
    ...ACTORS.map((a) => ({ url: `${APP_ORIGIN}/threatintel/${a.slug}`, changeFrequency: "monthly" as const })),
    ...HUNTS.map((h) => ({ url: `${APP_ORIGIN}/threatintel/hunts/${h.slug}`, changeFrequency: "monthly" as const })),
    ...d.writeups.map((w) => ({ url: `${APP_ORIGIN}/w/${w.handle}/${w.slug}`, lastModified: w.updatedAt, changeFrequency: "weekly" as const })),
    ...d.events.map((e) => ({ url: `${APP_ORIGIN}/events/${e.slug}`, changeFrequency: "weekly" as const })),
    ...d.teams.map((t) => ({ url: `${APP_ORIGIN}/teams/${t.tag}`, changeFrequency: "weekly" as const })),
  ];
  return [...apex, ...app, ...items].slice(0, MAX_URLS);
}
