import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { sitemapItems } from "@/lib/agents/public";
import { buildSitemap } from "@/lib/agents/sitemap";
import { getDb } from "@/lib/db/client";

/** Built per request so a newly published writeup or event is listed straight away. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  return buildSitemap(await sitemapItems(getDb(), Date.now()));
}
