import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { buildRobots } from "@/lib/agents/robots";

/** Per host: production gets the crawl and AI policy, previews are closed (src/lib/agents/robots.ts). */
export default async function robots(): Promise<MetadataRoute.Robots> {
  return buildRobots((await headers()).get("host"));
}
