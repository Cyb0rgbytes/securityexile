import type { Metadata } from "next";
import Link from "next/link";
import { CursorHeading } from "@/components/fx/CursorHeading";
import { HuntRow } from "@/components/threatintel/HuntRow";
import { HUNTS } from "@/lib/threatintel/hunts";

const description = "Search your own logs for the techniques real attackers use. Every hunt comes with QRadar and Elastic queries, triage steps and known false positives.";
export const metadata: Metadata = { title: "Threat hunts", description };

export default function HuntsPage() {
  // Grouped by tactic, in the order the hunts first mention them.
  const tactics = [...new Set(HUNTS.map((h) => h.tactic))];

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
        <ol className="flex gap-2">
          <li><Link href="/threatintel" className="hover:text-green-bright">Threat intel</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-fg">Hunts</li>
        </ol>
      </nav>
      <div className="mt-10">
        <CursorHeading level={1} prompt="#">threat hunts</CursorHeading>
      </div>
      <p className="mt-4 max-w-2xl text-fg/80 sm:text-lg">{description}</p>
      <p className="mt-3 max-w-2xl text-sm text-fg-muted">
        They are starting points, not finished detections. Test them on your own data, and only on systems you&apos;re authorized to monitor.
      </p>

      {tactics.map((tactic) => {
        const id = tactic.toLowerCase().replaceAll(" ", "-");
        return (
          <section key={tactic} aria-labelledby={id} className="mt-12">
            <h2 id={id} className="font-display text-2xl font-semibold text-fg">{tactic}</h2>
            <ul className="mt-3">{HUNTS.filter((h) => h.tactic === tactic).map((h) => <HuntRow key={h.id} hunt={h} />)}</ul>
          </section>
        );
      })}
    </div>
  );
}
