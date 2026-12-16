import { protectedResourceResponse } from "@/lib/agents/oauth-server";

/** Root variant of the member endpoint's metadata, for clients and scanners that look here. */
export function GET(req: Request) {
  return protectedResourceResponse(req);
}
