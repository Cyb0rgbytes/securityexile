import { cardResponse, memberServerCard } from "@/lib/agents/card";

export function GET() {
  return cardResponse(memberServerCard());
}
