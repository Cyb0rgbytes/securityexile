import { apiGet, queryOf } from "@/lib/agents/rest";

export function GET(req: Request) {
  return apiGet(req, "list_writeups", queryOf(req));
}
