import "server-only";
import { getEnv } from "@/lib/db/client";
import { hit, LIMITS } from "@/lib/security/rate-limit";
import { markdownResponse } from "./markdown";

/**
 * One shared budget per client IP for every anonymous agent endpoint. cf-connecting-ip is set by
 * Cloudflare's edge and can't be spoofed; it is absent only in local dev.
 */
export async function agentRateLimit(req: Request): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  const ip = req.headers.get("cf-connecting-ip") ?? "local";
  const rl = await hit(getEnv(), `agent:${ip}`, LIMITS.agentRead);
  return rl.ok ? { ok: true } : { ok: false, retryAfter: rl.retryAfter };
}

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "X-Content-Type-Options": "nosniff" };

export function json(body: unknown, init: { status?: number; headers?: Record<string, string> } = {}): Response {
  return new Response(JSON.stringify(body), { status: init.status ?? 200, headers: { ...JSON_HEADERS, ...init.headers } });
}

export function jsonError(status: number, message: string, headers: Record<string, string> = {}): Response {
  return json({ error: message }, { status, headers });
}

export function tooManyJson(retryAfter: number): Response {
  return jsonError(429, "Rate limit exceeded. Slow down.", { "Retry-After": String(retryAfter) });
}

export function tooManyMarkdown(retryAfter: number): Response {
  return markdownResponse("# Too many requests\n\nSlow down and retry after the number of seconds in `Retry-After`.\n", {
    status: 429,
    headers: { "Retry-After": String(retryAfter) },
  });
}
