import type { Actor } from "@/lib/threatintel/types";

type Props = { actor: Pick<Actor, "slug">; variant: "thumb" | "card" | "wide"; sizes?: string; eager?: boolean; className?: string };

/** Decorative artwork: the actor's name is always next to it, so alt stays empty. */
export function ActorImage({ actor, variant, sizes, eager = false, className = "" }: Props) {
  const base = `/assets/actors/${actor.slug}`;
  const px = { thumb: 176, card: 560, wide: 1200 }[variant];
  return (
    // Pre-sized WebP from public/, so there is nothing for next/image to optimize.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${base}-${variant === "card" ? "560" : variant}.webp`}
      srcSet={variant === "card" ? `${base}-560.webp 560w, ${base}-1100.webp 1100w` : undefined}
      sizes={variant === "card" ? sizes : undefined}
      alt=""
      width={px}
      height={px}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      className={className}
    />
  );
}
