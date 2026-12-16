import "server-only";
import { and, asc, desc, eq, isNull, or, sql } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { events, teams, users, writeups } from "@/lib/db/schema";
import { eventPhase } from "@/lib/events/timing";
import { findEventBySlug, listBoard, listRegisteredTeams } from "@/lib/events/queries";
import { topMembers } from "@/lib/profile/queries";
import { APP_ORIGIN } from "@/lib/site/hosts";
import { findTeamByTag, listTeams, topTeams } from "@/lib/teams/queries";
import { findWriteupByHandleSlug, listWriteups, tagsOf } from "@/lib/writeups/queries";
import { readMinutesFromChars } from "@/lib/writeups/render";
import { canRead, isLocked, listWhere, type Viewer } from "@/lib/writeups/visibility";

/**
 * Everything agents can read (API, MCP, Markdown pages, search, sitemap) comes through here.
 * Reads run as a signed-out visitor through the same visibility rules as the pages, and results
 * are mapped field by field: a DB row is never spread, so new columns can't leak by default.
 */
const ANONYMOUS: Viewer = { userId: null, teamId: null, platformRole: "member" };

const iso = (d: Date | null) => (d ? d.toISOString() : null);
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export const writeupUrl = (handle: string, slug: string) => `${APP_ORIGIN}/w/${handle}/${slug}`;
export const eventUrl = (slug: string) => `${APP_ORIGIN}/events/${slug}`;
export const teamUrl = (tag: string) => `${APP_ORIGIN}/teams/${tag}`;

export type PublicWriteup = {
  title: string; url: string; author: string; team: string | null; category: string | null; difficulty: string | null;
  tags: string[]; votes: number; comments: number; readMinutes: number; publishedAt: string | null;
};
export type PublicWriteupDetail = PublicWriteup & { updatedAt: string; bodyMarkdown: string };

export async function listPublicWriteups(
  db: Db,
  o: { now: number; q?: string; tag?: string; category?: string; difficulty?: string; limit?: number; tab?: "newest" | "top" | "trending" },
): Promise<PublicWriteup[]> {
  const rows = await listWriteups(db, { viewer: ANONYMOUS, now: new Date(o.now), tab: o.tab ?? "newest", q: o.q, tag: o.tag, category: o.category, difficulty: o.difficulty, limit: o.limit ?? 20 });
  return rows.map((r) => ({
    title: r.title, url: writeupUrl(r.authorHandle, r.slug), author: r.authorHandle, team: r.teamTag, category: r.category, difficulty: r.difficulty,
    tags: r.tags, votes: r.voteCount, comments: r.commentCount, readMinutes: readMinutesFromChars(r.bodyChars), publishedAt: iso(r.publishedAt),
  }));
}

/** A writeup a signed-out visitor may read, or null (missing, draft, hidden or spoiler-locked). */
export async function getPublicWriteup(db: Db, handle: string, slug: string, now: number): Promise<PublicWriteupDetail | null> {
  const found = await findWriteupByHandleSlug(db, handle, slug);
  if (!found || !canRead(found.w, ANONYMOUS, now) || isLocked(found.w, now)) return null;
  const { w } = found;
  const team = w.teamId ? await db.select({ tag: teams.tag }).from(teams).where(eq(teams.id, w.teamId)).get() : undefined;
  return {
    title: w.title, url: writeupUrl(found.authorHandle, w.slug), author: found.authorHandle, team: team?.tag ?? null, category: w.category, difficulty: w.difficulty,
    tags: await tagsOf(db, w.id), votes: w.voteCount, comments: w.commentCount, readMinutes: readMinutesFromChars(w.bodyMd.length),
    publishedAt: iso(w.publishedAt), updatedAt: w.updatedAt.toISOString(), bodyMarkdown: w.bodyMd,
  };
}

export type PublicEvent = {
  title: string; url: string; kind: "ctf" | "community"; format: string | null; phase: "upcoming" | "live" | "past";
  startsAt: string; endsAt: string; externalUrl: string | null; host: string | null; teamsRegistered: number;
};
export type PublicEventDetail = PublicEvent & { description: string | null; teams: { tag: string; name: string; url: string }[] };

type EventFields = Pick<typeof events.$inferSelect, "slug" | "title" | "kind" | "format" | "startsAt" | "endsAt" | "url">;
function eventDto(e: EventFields, now: number, host: string | null, teamsRegistered: number): PublicEvent {
  return {
    title: e.title, url: eventUrl(e.slug), kind: e.kind, format: e.format, phase: eventPhase(e, now),
    startsAt: e.startsAt.toISOString(), endsAt: e.endsAt.toISOString(), externalUrl: e.url, host, teamsRegistered,
  };
}

/** Not-yet-over events soonest first, then recent past ones. Hidden events are never listed. */
export async function listPublicEvents(db: Db, now: number): Promise<PublicEvent[]> {
  const rows = await listBoard(db, { includeHidden: false, now });
  return rows.map((r) => eventDto(r.event, now, r.ownerTag ?? r.hostHandle ?? null, r.teams));
}

export async function getPublicEvent(db: Db, slug: string, now: number): Promise<PublicEventDetail | null> {
  const e = await findEventBySlug(db, slug);
  if (!e || e.hiddenAt) return null;
  const registered = e.kind === "ctf" ? await listRegisteredTeams(db, e.id) : [];
  const owner = e.ownerTeamId ? await db.select({ tag: teams.tag }).from(teams).where(eq(teams.id, e.ownerTeamId)).get() : undefined;
  return {
    ...eventDto(e, now, owner?.tag ?? null, registered.length),
    description: e.description,
    teams: registered.map((t) => ({ tag: t.tag, name: t.name, url: teamUrl(t.tag) })),
  };
}

export type PublicTeam = { tag: string; name: string; url: string; joinMode: string; focus: string[]; members: number };
export type PublicTeamDetail = PublicTeam & { bio: string | null };

export async function listPublicTeams(db: Db): Promise<PublicTeam[]> {
  const rows = await listTeams(db);
  return rows.map((t) => ({ tag: t.tag, name: t.name, url: teamUrl(t.tag), joinMode: t.joinMode, focus: t.focus, members: t.members }));
}

export async function getPublicTeam(db: Db, tag: string): Promise<PublicTeamDetail | null> {
  const t = await findTeamByTag(db, tag);
  if (!t) return null;
  const listed = (await listTeams(db)).find((r) => r.tag === t.tag);
  return { tag: t.tag, name: t.name, url: teamUrl(t.tag), joinMode: t.joinMode, focus: t.focusCategories, members: listed?.members ?? 0, bio: t.bio };
}

export type PublicLeaderboard = {
  members: { rank: number; handle: string; displayName: string | null; xp: number; rankTier: string }[];
  teams: { rank: number; tag: string; name: string; url: string; members: number; xp: number }[];
};

export async function publicLeaderboard(db: Db, limit = 25): Promise<PublicLeaderboard> {
  const [members, ranked] = await Promise.all([topMembers(db, limit), topTeams(db, limit)]);
  return {
    members: members.map((m, i) => ({ rank: i + 1, handle: m.handle, displayName: m.displayName, xp: m.xp, rankTier: m.rankTier })),
    teams: ranked.map((t, i) => ({ rank: i + 1, tag: t.tag, name: t.name, url: teamUrl(t.tag), members: t.members, xp: t.xp })),
  };
}

/** Visible events whose title matches, newest first. */
export async function searchPublicEvents(db: Db, q: string, now: number, limit = 10): Promise<PublicEvent[]> {
  const rows = await db
    .select({ slug: events.slug, title: events.title, kind: events.kind, format: events.format, startsAt: events.startsAt, endsAt: events.endsAt, url: events.url })
    .from(events)
    .where(and(isNull(events.hiddenAt), sql`${events.title} like ${`%${escapeLike(q)}%`} escape '\\'`))
    .orderBy(desc(events.startsAt))
    .limit(limit);
  return rows.map((e) => eventDto(e, now, null, 0));
}

/** Teams whose name or tag matches. */
export async function searchPublicTeams(db: Db, q: string, limit = 10): Promise<{ tag: string; name: string; url: string }[]> {
  const pattern = `%${escapeLike(q)}%`;
  const rows = await db
    .select({ tag: teams.tag, name: teams.name })
    .from(teams)
    .where(or(sql`${teams.name} like ${pattern} escape '\\'`, eq(teams.tag, q.trim().toUpperCase())))
    .orderBy(asc(teams.name))
    .limit(limit);
  return rows.map((t) => ({ ...t, url: teamUrl(t.tag) }));
}

/** Every URL the sitemap lists: public unlocked writeups, visible events, all teams. */
export async function sitemapItems(db: Db, now: number) {
  const [w, e, t] = await Promise.all([
    db
      .select({ handle: users.handle, slug: writeups.slug, updatedAt: writeups.updatedAt })
      .from(writeups)
      .innerJoin(users, eq(users.id, writeups.authorId))
      .where(listWhere(ANONYMOUS, new Date(now)))
      .orderBy(desc(writeups.publishedAt))
      .limit(45_000),
    db.select({ slug: events.slug }).from(events).where(isNull(events.hiddenAt)).orderBy(desc(events.startsAt)).limit(4_000),
    db.select({ tag: teams.tag }).from(teams).orderBy(asc(teams.tag)).limit(1_000),
  ]);
  return { writeups: w.filter((r): r is typeof r & { handle: string } => !!r.handle), events: e, teams: t };
}
