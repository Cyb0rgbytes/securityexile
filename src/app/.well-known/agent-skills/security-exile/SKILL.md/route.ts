import { SKILL_MD } from "@/lib/agents/skill";

export function GET() {
  return new Response(SKILL_MD, {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=3600" },
  });
}
