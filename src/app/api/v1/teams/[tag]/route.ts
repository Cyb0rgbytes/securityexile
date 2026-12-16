import { apiGet } from "@/lib/agents/rest";

export async function GET(req: Request, { params }: { params: Promise<{ tag: string }> }) {
  return apiGet(req, "get_team", await params);
}
