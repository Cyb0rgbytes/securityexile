import { poppyManifest } from "@/lib/agents/poppy";

export function GET(req: Request) {
  return new Response(JSON.stringify(poppyManifest(req.headers.get("host")), null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=3600", Vary: "Host" },
  });
}
