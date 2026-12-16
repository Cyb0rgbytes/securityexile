import { apiGet } from "@/lib/agents/rest";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  return apiGet(req, "get_event", await params);
}
