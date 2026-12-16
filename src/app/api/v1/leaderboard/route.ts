import { apiGet, queryOf } from "@/lib/agents/rest";

export function GET(req: Request) {
  return apiGet(req, "leaderboard", queryOf(req));
}
