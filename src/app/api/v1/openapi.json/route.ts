import { json } from "@/lib/agents/http";
import { OPENAPI } from "@/lib/agents/openapi";

export function GET() {
  return json(OPENAPI, { headers: { "Content-Type": "application/vnd.oai.openapi+json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" } });
}
