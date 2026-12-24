import Link from "next/link";
import type { Actor } from "@/lib/threatintel/types";
import { ActorImage } from "./ActorImage";

/** Artwork card. `lead` is the large one that opens the featured grid. */
export function ActorCard({ actor, lead = false }: { actor: Actor; lead?: boolean }) {
  return (
    <li className={lead ? "col-span-2 row-span-2" : ""}>
      <Link href={`/threatintel/${actor.slug}`} className="notch group relative block aspect-square overflow-hidden bg-bg-raised">
        <ActorImage
          actor={actor}
          variant="card"
          eager={lead}
          sizes={lead ? "(min-width: 1152px) 545px, 100vw" : "(min-width: 1152px) 265px, 50vw"}
          className="actor-art absolute inset-0 h-full w-full object-cover"
        />
        <span aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-transparent from-50% via-bg-deep/75 via-75% to-bg-deep" />
        <span className={`absolute inset-x-0 bottom-0 block ${lead ? "p-5 sm:p-7" : "p-3 sm:p-4"}`}>
          <span className={`block font-display font-semibold leading-tight text-fg group-hover:text-green-bright ${lead ? "text-3xl sm:text-5xl" : "text-base sm:text-xl"}`}>{actor.name}</span>
          <span className={`mt-1 block leading-snug text-fg/80 ${lead ? "max-w-md text-sm sm:text-base" : "text-xs sm:text-sm"}`}>{lead ? actor.summary : actor.tagline}</span>
        </span>
      </Link>
    </li>
  );
}
