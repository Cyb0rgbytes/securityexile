import { apiGet } from "@/lib/agents/rest";

export function GET(req: Request) {
  return apiGet(req, "list_events", {});
}
