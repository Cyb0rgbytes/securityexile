import { ACTORS } from "./actors";
import { MOTIVATIONS, ORIGINS, SECTORS, type Actor, type Motivation, type Origin, type Sector } from "./types";

export type ActorFilter = { q?: string; motivation?: Motivation; origin?: Origin; sector?: Sector };

const pick = <T extends object>(options: T, v: string | undefined): keyof T | undefined => (v && Object.hasOwn(options, v) ? (v as keyof T) : undefined);

/** Reads untrusted search params. Unknown values are dropped, never echoed. */
export function parseActorFilter(raw: { q?: string; motivation?: string; origin?: string; sector?: string }): ActorFilter {
  return {
    q: raw.q?.trim().slice(0, 60) || undefined,
    motivation: pick(MOTIVATIONS, raw.motivation),
    origin: pick(ORIGINS, raw.origin),
    sector: pick(SECTORS, raw.sector),
  };
}

export function filterActors(f: ActorFilter, actors: Actor[] = ACTORS): Actor[] {
  const q = f.q?.toLowerCase();
  return actors.filter(
    (a) =>
      (!q || [a.name, a.mitreId, ...a.aliases].some((s) => s.toLowerCase().includes(q))) &&
      (!f.motivation || a.motivations.includes(f.motivation)) &&
      (!f.origin || a.origin === f.origin) &&
      (!f.sector || a.sectors.includes(f.sector)),
  );
}

export function findActor(slug: string): Actor | undefined {
  return ACTORS.find((a) => a.slug === slug);
}

/** T1566.001 → https://attack.mitre.org/techniques/T1566/001/ */
export function techniqueUrl(id: string): string {
  return `https://attack.mitre.org/techniques/${id.replace(".", "/")}/`;
}
