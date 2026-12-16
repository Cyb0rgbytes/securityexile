import { apiGet } from "@/lib/agents/rest";

export async function GET(req: Request, { params }: { params: Promise<{ handle: string; slug: string }> }) {
  return apiGet(req, "get_writeup", await params);
}
