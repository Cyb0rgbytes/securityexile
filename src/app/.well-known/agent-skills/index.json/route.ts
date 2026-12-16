import { skillsIndex } from "@/lib/agents/skill";

export async function GET() {
  return new Response(JSON.stringify(await skillsIndex(), null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=3600" },
  });
}
