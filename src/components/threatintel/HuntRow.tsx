import Link from "next/link";
import type { Hunt } from "@/lib/threatintel/types";

/** One hunt in a list. `note` replaces the tactic line, e.g. with why the hunt fits an actor. */
export function HuntRow({ hunt, note }: { hunt: Hunt; note?: string }) {
  return (
    <li className="border-t border-line">
      <Link href={`/threatintel/hunts/${hunt.slug}`} className="group grid grid-cols-[1fr_auto] items-center gap-x-4 py-3.5 sm:grid-cols-[4.5rem_1fr_auto]">
        <span className="col-span-2 font-mono text-sm text-green sm:col-span-1">{hunt.id}</span>
        <span>
          <span className="block font-semibold text-fg group-hover:text-green-bright">{hunt.title}</span>
          <span className="block text-sm text-fg/75">{note ?? hunt.techniques.map((t) => t.name).join(", ")}</span>
        </span>
        <span className="text-sm capitalize text-fg-muted">
          <span className="sr-only">Severity: </span>
          {hunt.severity}
        </span>
      </Link>
    </li>
  );
}
