import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACTORS } from "./actors";
import { filterActors, findActor, parseActorFilter, techniqueUrl } from "./filter";

const slugs = (f: Parameters<typeof filterActors>[0]) => filterActors(f).map((a) => a.slug);

describe("actor data", () => {
  it("has unique slugs and MITRE ids", () => {
    expect(new Set(ACTORS.map((a) => a.slug)).size).toBe(ACTORS.length);
    expect(new Set(ACTORS.map((a) => a.mitreId)).size).toBe(ACTORS.length);
  });

  it.each(ACTORS)("$name is complete, sourced and has artwork", (a) => {
    expect(a.slug).toMatch(/^[a-z0-9-]+$/);
    expect(a.mitreId).toMatch(/^G\d{4}$/);
    expect(a.sources[0].url).toBe(`https://attack.mitre.org/groups/${a.mitreId}/`);
    for (const s of a.sources) expect(s.url).toMatch(/^https:\/\//);
    for (const t of a.techniques) expect(t.id).toMatch(/^T\d{4}(\.\d{3})?$/);
    expect(new Set(a.techniques.map((t) => t.id)).size).toBe(a.techniques.length);
    for (const list of [a.motivations, a.sectors, a.overview, a.timeline, a.techniques, a.tools, a.defenses]) expect(list.length).toBeGreaterThan(0);
    for (const size of ["thumb", "560", "1100", "wide"]) expect(existsSync(`public/assets/actors/${a.slug}-${size}.webp`)).toBe(true);
  });
});

describe("filterActors", () => {
  it("returns everyone without filters", () => expect(filterActors({})).toHaveLength(ACTORS.length));

  it("searches names, aliases and MITRE ids, ignoring case", () => {
    expect(slugs({ q: "hidden cobra" })).toEqual(["lazarus-group"]);
    expect(slugs({ q: "g0046" })).toEqual(["fin7"]);
    expect(slugs({ q: "nobody" })).toEqual([]);
  });

  it("combines filters", () => {
    expect(slugs({ origin: "north-korea", sector: "education" })).toEqual(["kimsuky"]);
    expect(slugs({ motivation: "financial", origin: "china" })).toEqual(["apt41"]);
  });
});

describe("parseActorFilter", () => {
  it("drops unknown and inherited keys", () => {
    expect(parseActorFilter({ origin: "atlantis", motivation: "constructor", sector: "__proto__", q: "  " })).toEqual({});
  });

  it("trims and caps the query", () => expect(parseActorFilter({ q: ` ${"a".repeat(200)}` }).q).toHaveLength(60));
});

it("finds actors by slug and builds technique links", () => {
  expect(findActor("fin7")?.name).toBe("FIN7");
  expect(findActor("nope")).toBeUndefined();
  expect(techniqueUrl("T1566.001")).toBe("https://attack.mitre.org/techniques/T1566/001/");
  expect(techniqueUrl("T1485")).toBe("https://attack.mitre.org/techniques/T1485/");
});
