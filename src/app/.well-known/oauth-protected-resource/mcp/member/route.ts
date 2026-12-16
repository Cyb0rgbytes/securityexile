import { protectedResourceResponse } from "@/lib/agents/oauth-server";

/** RFC 9728 metadata URL for https://app.securityexile.com/mcp/member (named in its 401 challenge). */
export function GET(req: Request) {
  return protectedResourceResponse(req);
}
