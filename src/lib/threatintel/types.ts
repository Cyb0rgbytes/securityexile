export const MOTIVATIONS = { espionage: "Espionage", financial: "Financial gain", disruption: "Disruption and destruction" } as const;
export const ORIGINS = { china: "China", iran: "Iran", "north-korea": "North Korea", russia: "Russia", unattributed: "Not attributed to a state" } as const;
export const SECTORS = {
  defense: "Defense and aerospace",
  education: "Education",
  energy: "Energy and utilities",
  finance: "Finance",
  government: "Government",
  healthcare: "Healthcare",
  manufacturing: "Manufacturing",
  media: "Media and entertainment",
  retail: "Retail and hospitality",
  technology: "Technology",
  telecom: "Telecommunications",
  transport: "Transport and logistics",
} as const;

export type Motivation = keyof typeof MOTIVATIONS;
export type Origin = keyof typeof ORIGINS;
export type Sector = keyof typeof SECTORS;

export type Technique = { id: string; name: string; tactic: string; use: string };

/** A hunt for something the group is documented doing. How to choose them: docs/THREATINTEL.md. */
export type ActorHunt = {
  /** Hunt id, e.g. TH-002. */
  id: string;
  /** The technique behind the match: ATT&CK lists it for the group, and the hunt covers it. */
  technique: string;
  why: string;
};

export type Hunt = {
  id: string;
  slug: string;
  /** File name in the hunts repo, without the extension. */
  file: string;
  title: string;
  tactic: string;
  severity: "low" | "medium" | "high" | "critical";
  techniques: { id: string; name: string }[];
  hypothesis: string;
  dataSources: { qradar: string[]; elastic: string[] };
  queries: { qradar_aql: string; elastic_kql: string; elastic_eql?: string; elastic_esql?: string };
  triage: string[];
  falsePositives: string[];
};

export type Actor = {
  slug: string;
  name: string;
  /** MITRE ATT&CK group id, e.g. G0032. */
  mitreId: string;
  /** Short line on cards and in the page description. */
  tagline: string;
  summary: string;
  aliases: string[];
  activeSince: string;
  origin: Origin;
  motivations: Motivation[];
  sectors: Sector[];
  /** Left out when the sources don't name any. */
  regions?: string;
  overview: string[];
  timeline: { date: string; title: string; detail: string }[];
  techniques: Technique[];
  tools: { name: string; detail: string }[];
  defenses: { title: string; detail: string }[];
  hunts: ActorHunt[];
  sources: { title: string; url: string }[];
};
