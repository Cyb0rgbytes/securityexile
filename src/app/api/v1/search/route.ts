import { apiGet } from "@/lib/agents/rest";

export function GET(req: Request) {
  return apiGet(req, "search_site", { query: new URL(req.url).searchParams.get("q") ?? "" });
}
