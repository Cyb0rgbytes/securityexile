import { connection } from "next/server";
import { asMetadataResponse } from "@/lib/agents/oauth-server";

/** Clerk's metadata, mirrored (see asMetadataResponse). */
export async function GET() {
  await connection();
  return asMetadataResponse("oauth-authorization-server");
}
