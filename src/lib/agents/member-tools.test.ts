import { drizzle } from "drizzle-orm/sqlite-proxy";
import { describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import { MEMBER_TOOLS, memberByClerkId, type TokenMember } from "./member-tools";
import { SKILL_MD } from "./skill";

/** Records every statement and answers with the given rows (D1 behaviour isn't needed here). */
function recordingDb(rows: unknown[][] = []) {
  const calls: { sql: string; params: unknown[] }[] = [];
  const db = drizzle(
    async (sql, params, method) => {
      calls.push({ sql, params });
      // "get" (findFirst) expects a single row, or undefined when there is none.
      return { rows: method === "get" ? (rows[0] as unknown[]) : rows };
    },
    { schema },
  ) as unknown as Db;
  return { db, calls };
}

const me: TokenMember = { id: "MEMBER1", handle: "neo", displayName: "Neo", xp: 10, rankTier: "initiate", platformRole: "member", isOrganizer: false };
const NOW = Date.UTC(2026, 11, 16);

describe("member tools only read the token owner's rows", () => {
  it("my_writeups filters by the member's id and never fetches bodies", async () => {
    const { db, calls } = recordingDb();
    await MEMBER_TOOLS.my_writeups.run(db, me, { status: "draft", limit: 50 }, NOW);
    expect(calls[0].sql).toMatch(/"author_id" = \?/);
    expect(calls[0].params).toContain("MEMBER1");
    expect(calls[0].sql).not.toMatch(/"body_md"/);
  });

  it("my_writeup filters by the member's id and the slug", async () => {
    const { db, calls } = recordingDb();
    expect(await MEMBER_TOOLS.my_writeup.run(db, me, { slug: "someone-elses" }, NOW)).toBeNull();
    expect(calls[0].sql).toMatch(/"author_id" = \?/);
    expect(calls[0].params).toEqual(expect.arrayContaining(["MEMBER1", "someone-elses"]));
  });

  it("maps rows to DTOs: drafts get no public URL, published ones do", async () => {
    // Column order of the select in member-tools.ts (listColumns).
    const row = (slug: string, publishedAt: number | null) => [slug, "T", "web", "easy", publishedAt, null, null, NOW, 0, 0, 0];
    const { db } = recordingDb([row("draft-one", null), row("live-one", NOW - 1000)]);
    const { writeups } = (await MEMBER_TOOLS.my_writeups.run(db, me, { status: "all", limit: 50 }, NOW)) as { writeups: Record<string, unknown>[] };
    expect(writeups[0]).toMatchObject({ slug: "draft-one", status: "draft", url: null });
    expect(writeups[1]).toMatchObject({ slug: "live-one", status: "published", url: "https://app.securityexile.com/w/neo/live-one" });
    for (const w of writeups) expect(Object.keys(w)).not.toEqual(expect.arrayContaining(["id", "authorId", "bodyMd"]));
  });
});

describe("memberByClerkId", () => {
  it("looks up by Clerk id without selecting it back", async () => {
    const { db, calls } = recordingDb();
    expect(await memberByClerkId(db, "user_abc")).toBeNull();
    expect(calls[0].params).toContain("user_abc");
    expect(calls[0].sql.split(" from ")[0]).not.toMatch(/clerk_id/);
  });
});

describe("agent skill", () => {
  it("names the member tools that exist", () => {
    expect(SKILL_MD).toContain(`Tools: ${Object.keys(MEMBER_TOOLS).join(", ")}.`);
  });
});
