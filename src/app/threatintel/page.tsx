import type { Metadata } from "next";
import Link from "next/link";
import { CursorHeading } from "@/components/fx/CursorHeading";
import { inputCls } from "@/components/teams/FormBits";
import { ActorCard } from "@/components/threatintel/ActorCard";
import { ActorRow } from "@/components/threatintel/ActorRow";
import { firstParam, type SearchParam } from "@/lib/params";
import { ACTORS } from "@/lib/threatintel/actors";
import { filterActors, parseActorFilter } from "@/lib/threatintel/filter";
import { MOTIVATIONS, ORIGINS, SECTORS } from "@/lib/threatintel/types";

const description = "Profiles of the groups behind real attacks: who they target, what they use and how to stop them.";
export const metadata: Metadata = { title: "Threat intel", description };

const SELECTS = [
  { name: "motivation", label: "Motivation", any: "Any motivation", options: MOTIVATIONS },
  { name: "origin", label: "Attributed origin", any: "Any origin", options: ORIGINS },
  { name: "sector", label: "Target sector", any: "Any target sector", options: SECTORS },
] as const;

type Props = { searchParams: Promise<Partial<Record<"q" | "motivation" | "origin" | "sector", SearchParam>>> };

export default async function ThreatIntelPage({ searchParams }: Props) {
  const raw = await searchParams;
  const filter = parseActorFilter({ q: firstParam(raw.q), motivation: firstParam(raw.motivation), origin: firstParam(raw.origin), sector: firstParam(raw.sector) });
  const filtered = Object.values(filter).some(Boolean);
  const list = filterActors(filter);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
      <CursorHeading level={1} prompt="#">threat intel</CursorHeading>
      <p className="mt-4 max-w-xl text-fg/80 sm:text-lg">Know who you&apos;re up against. {description}</p>
      <Link href="/threatintel/hunts" className="mt-3 inline-block py-1 text-green hover:text-green-bright">Browse the threat hunts <span aria-hidden="true">→</span></Link>

      {/* A filtered view goes straight to its results. */}
      {!filtered && (
        <section aria-labelledby="featured" className="mt-12">
          <h2 id="featured" className="font-display text-2xl font-semibold text-fg sm:text-3xl">Most wanted</h2>
          <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
            {ACTORS.slice(0, 5).map((a, i) => <ActorCard key={a.slug} actor={a} lead={i === 0} />)}
          </ul>
        </section>
      )}

      <section aria-labelledby="all" className="mt-16">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="all" className="font-display text-2xl font-semibold text-fg sm:text-3xl">All threat actors</h2>
          <p className="text-sm text-fg-muted">
            {filtered ? `${list.length} of ${ACTORS.length} profiles` : `${ACTORS.length} profiles`}
            {filtered && <> · <Link href="/threatintel" className="text-green hover:text-green-bright">Clear filters</Link></>}
          </p>
        </div>
        <form
          role="search"
          toolname="filter_threat_actors"
          tooldescription="Search and filter the Security Exile threat actor profiles by name or alias, motivation, attributed origin and target sector."
          className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-[1fr_11.5rem_11.5rem_12.5rem_auto]"
        >
          {/* inputCls comes from a client module: pass it as is, it can't be joined into a string here. */}
          <div className="col-span-2 lg:col-span-1">
            <label htmlFor="q" className="sr-only">Search names and aliases</label>
            <input id="q" name="q" maxLength={60} toolparamdescription="Part of a group's name, alias or MITRE ATT&CK id" defaultValue={filter.q} placeholder="Search names and aliases" className={inputCls} />
          </div>
          {SELECTS.map((s) => (
            <div key={s.name} className={s.name === "sector" ? "col-span-2 lg:col-span-1" : ""}>
              <label htmlFor={s.name} className="sr-only">{s.label}</label>
              <select id={s.name} name={s.name} toolparamdescription={`${s.label}, or empty for any`} defaultValue={filter[s.name] ?? ""} className={inputCls}>
                <option value="">{s.any}</option>
                {Object.entries(s.options).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          ))}
          <button type="submit" className="col-span-2 rounded border border-line-strong px-4 py-2 font-mono text-sm text-fg hover:border-green-bright lg:col-span-1">Filter</button>
        </form>
        {list.length === 0 ? (
          <p className="mt-10 text-fg-muted">No threat actors match. Try another alias or clear a filter.</p>
        ) : (
          <ul className="mt-6 grid gap-x-8 md:grid-cols-2">{list.map((a) => <ActorRow key={a.slug} actor={a} />)}</ul>
        )}
      </section>

      <p className="mt-16 max-w-3xl border-t border-line pt-5 text-sm text-fg-muted">
        Profiles are compiled from public sources, including MITRE ATT&amp;CK®. Origins are attributions made by those sources, not findings by Security Exile. Every profile lists its references. The characters are fictional artwork.
      </p>
    </div>
  );
}
