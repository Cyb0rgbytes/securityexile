import Link from "next/link";
import { ORIGINS, type Actor } from "@/lib/threatintel/types";
import { ActorImage } from "./ActorImage";

export function ActorRow({ actor }: { actor: Actor }) {
  return (
    <li className="border-t border-line">
      <Link href={`/threatintel/${actor.slug}`} className="group grid grid-cols-[4.75rem_1fr_auto] items-center gap-4 py-3">
        <ActorImage actor={actor} variant="thumb" className="h-19 w-19" />
        <span>
          <span className="block font-display text-lg font-semibold text-fg group-hover:text-green-bright">{actor.name}</span>
          <span className="block text-sm text-fg-muted">{actor.tagline}</span>
          <span className="block text-sm text-fg-muted">{ORIGINS[actor.origin]}</span>
        </span>
        <span aria-hidden="true" className="text-green transition-transform group-hover:translate-x-1">→</span>
      </Link>
    </li>
  );
}
