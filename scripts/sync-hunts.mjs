// Copies the hunts from a checkout of github.com/Cyb0rgbytes/threat-hunting-queries into
// src/lib/threatintel/hunts.json, so the pages never depend on GitHub.
// Usage: node scripts/sync-hunts.mjs <path to the checkout>
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { load } from "js-yaml";

const repo = process.argv[2];
if (!repo) {
  console.error("Usage: node scripts/sync-hunts.mjs <path to a threat-hunting-queries checkout>");
  process.exit(1);
}

const git = (...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim();
if (git("status", "--porcelain")) throw new Error("The checkout has uncommitted changes: commit them first, so the copy can be traced.");

const text = (path) => readFileSync(join(repo, path), "utf8").replace(/\r\n/g, "\n");
const oneLine = (s) => s.replace(/\s+/g, " ").trim();

const hunts = readdirSync(join(repo, "hunts"), { recursive: true })
  .filter((f) => f.endsWith(".yml"))
  .map((f) => {
    const h = load(text(join("hunts", f)));
    const file = basename(f, ".yml");
    // The generated doc page is where each technique is named: [T1218.005 Mshta](...)
    const names = new Map([...text(`docs/hunts/${file}.md`).matchAll(/\[(T\d{4}(?:\.\d{3})?) ([^\]]+)\]/g)].map((m) => [m[1], m[2]]));
    return {
      id: h.id,
      slug: file.toLowerCase(),
      file,
      title: h.title,
      tactic: h.tactic,
      severity: h.severity,
      techniques: h.techniques.map((id) => {
        if (!names.has(id)) throw new Error(`${h.id}: no name for ${id} in docs/hunts`);
        return { id, name: names.get(id) };
      }),
      hypothesis: oneLine(h.hypothesis),
      dataSources: h.data_sources,
      queries: Object.fromEntries(Object.entries(h.queries).map(([k, q]) => [k, q.trimEnd()])),
      triage: h.triage.map(oneLine),
      falsePositives: h.false_positives.map(oneLine),
    };
  })
  .sort((a, b) => a.id.localeCompare(b.id));

writeFileSync("src/lib/threatintel/hunts.json", JSON.stringify({ commit: git("rev-parse", "HEAD"), hunts }, null, 2) + "\n");
console.log(`Wrote ${hunts.length} hunts`);
