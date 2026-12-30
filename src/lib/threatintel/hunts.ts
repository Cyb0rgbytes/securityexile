import { ACTORS } from "./actors";
import data from "./hunts.json";
import type { Actor, ActorHunt, Hunt } from "./types";

const REPO = "https://github.com/Cyb0rgbytes/threat-hunting-queries";

/** Copied from the hunts repo by scripts/sync-hunts.mjs. Edit them there, not in the JSON. */
export const HUNTS = data.hunts as Hunt[];

export const QUERY_LANGUAGES = {
  qradar_aql: "QRadar AQL",
  elastic_kql: "Elastic KQL",
  elastic_eql: "Elastic EQL",
  elastic_esql: "Elastic ES|QL",
} as const satisfies Record<keyof Hunt["queries"], string>;

export const huntSourceUrl = (h: Hunt) => `${REPO}/blob/main/docs/hunts/${h.file}.md`;
export const QRADAR_PROPERTIES_URL = `${REPO}/blob/main/docs/qradar-custom-properties.md`;

export function findHunt(slug: string): Hunt | undefined {
  return HUNTS.find((h) => h.slug === slug);
}

/** The actor's reviewed hunts, in the order the profile lists them. */
export function huntsFor(actor: Actor): (ActorHunt & { hunt: Hunt })[] {
  return actor.hunts.flatMap((m) => {
    const hunt = HUNTS.find((h) => h.id === m.id);
    return hunt ? [{ ...m, hunt }] : [];
  });
}

/** Techniques on the profile that none of its hunts look for. */
export function uncoveredTechniques(actor: Actor): Actor["techniques"] {
  const covered = new Set(huntsFor(actor).flatMap((m) => m.hunt.techniques.map((t) => t.id)));
  return actor.techniques.filter((t) => !covered.has(t.id));
}

export function actorsFor(hunt: Hunt): { actor: Actor; why: string }[] {
  return ACTORS.flatMap((actor) => {
    const match = actor.hunts.find((m) => m.id === hunt.id);
    return match ? [{ actor, why: match.why }] : [];
  });
}
