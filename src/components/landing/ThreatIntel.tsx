import Link from "next/link";
import { CursorHeading } from "@/components/fx/CursorHeading";
import { ActorImage } from "@/components/threatintel/ActorImage";
import { NeonButton } from "@/components/ui/NeonButton";
import type { Dict } from "@/lib/i18n";
import { ACTORS } from "@/lib/threatintel/actors";

/** Points visitors to /threatintel: what it is, the way in, and four of the profiles. */
export function ThreatIntel({ t }: { t: Dict }) {
  return (
    <section aria-labelledby="threatintel-heading" className="mx-auto mt-16 grid max-w-6xl items-center gap-x-12 gap-y-8 px-4 sm:px-6 lg:grid-cols-[2fr_3fr]">
      <div>
        <div id="threatintel-heading">
          <CursorHeading prompt="~/">{t.threatIntel.heading}</CursorHeading>
        </div>
        <p className="mt-5 font-display text-xl font-semibold text-balance text-fg sm:text-2xl">{t.threatIntel.lead}</p>
        <p className="mt-3 max-w-md leading-relaxed text-fg-muted">{t.threatIntel.body}</p>
        <div className="mt-7">
          <NeonButton href="/threatintel">{t.threatIntel.open}</NeonButton>
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {ACTORS.slice(0, 4).map((actor) => (
          <li key={actor.slug}>
            {/* No prefetch: from the apex these redirect to the app host, which the CSP blocks for fetches. */}
            <Link href={`/threatintel/${actor.slug}`} prefetch={false} className="notch group relative block aspect-square overflow-hidden bg-bg-raised sm:aspect-[1/2]">
              <ActorImage
                actor={actor}
                variant="card"
                sizes="(min-width: 640px) 400px, 50vw"
                className="actor-art absolute inset-0 h-full w-full object-cover"
              />
              <span aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-transparent from-50% to-bg-deep to-95%" />
              <span dir="ltr" className="absolute inset-x-0 bottom-0 p-3 text-center font-display font-semibold leading-tight text-fg group-hover:text-green-bright sm:p-4">
                {actor.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
