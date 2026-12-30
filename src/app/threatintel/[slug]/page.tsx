import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActorCard } from "@/components/threatintel/ActorCard";
import { ActorImage } from "@/components/threatintel/ActorImage";
import { HuntRow } from "@/components/threatintel/HuntRow";
import { ACTORS, ATTACK_VERSION } from "@/lib/threatintel/actors";
import { findActor, techniqueUrl } from "@/lib/threatintel/filter";
import { huntsFor, uncoveredTechniques } from "@/lib/threatintel/hunts";
import { MOTIVATIONS, ORIGINS, SECTORS } from "@/lib/threatintel/types";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const actor = findActor((await params).slug);
  if (!actor) return { title: "Threat actor" };
  return { title: actor.name, description: actor.summary };
}

const h2 = "font-display text-2xl font-semibold text-fg sm:text-3xl";

function DetailList({ items }: { items: { title: string; detail: string }[] }) {
  return (
    <ul className="mt-4">
      {items.map((i) => (
        <li key={i.title} className="border-t border-line py-3 text-sm sm:text-base">
          <strong className="block font-semibold text-fg">{i.title}</strong>
          <span className="text-fg/75">{i.detail}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function ActorPage({ params }: Props) {
  const actor = findActor((await params).slug);
  if (!actor) notFound();

  const facts: [string, string][] = [
    ["Also known as", actor.aliases.join(", ")],
    ["Active since", actor.activeSince],
    ["Attributed origin", ORIGINS[actor.origin]],
    ["Motivation", actor.motivations.map((m) => MOTIVATIONS[m]).join(", ")],
    ["Target sectors", actor.sectors.map((s) => SECTORS[s]).join(", ")],
    ["Target regions", actor.regions ?? "Not specified in our sources"],
  ];
  const uncovered = uncoveredTechniques(actor);
  // The next four in display order, wrapping around.
  const at = ACTORS.indexOf(actor);
  const others = [1, 2, 3, 4].map((n) => ACTORS[(at + n) % ACTORS.length]);

  return (
    <article className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      <nav aria-label="Breadcrumb" className="relative z-10 text-sm text-fg-muted">
        <ol className="flex gap-2">
          <li><Link href="/threatintel" className="hover:text-green-bright">Threat intel</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-fg">{actor.name}</li>
        </ol>
      </nav>

      <header className="relative flex flex-col md:min-h-[34rem] md:justify-center md:pb-10">
        <ActorImage actor={actor} variant="wide" eager className="actor-hero actor-art mx-auto w-full max-w-md md:absolute md:-end-14 md:-top-8 md:w-[43rem] md:max-w-none" />
        <div className="relative -mt-16 max-w-xl pb-10 md:mt-0 md:pb-0">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-fg sm:text-6xl">{actor.name}</h1>
          <p className="mt-4 text-fg/80 sm:text-lg">{actor.summary}</p>
          <a
            href={`https://attack.mitre.org/groups/${actor.mitreId}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-block rounded border border-line-strong bg-bg-deep/60 px-3.5 py-2 font-mono text-sm text-green-bright hover:border-green-bright"
          >
            MITRE ATT&amp;CK {actor.mitreId} <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>

      <dl className="relative grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {facts.map(([term, value]) => (
          <div key={term} className="bg-bg-deep/90 px-5 py-4">
            <dt className="text-sm text-fg-muted">{term}</dt>
            <dd className="mt-0.5 text-fg">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-16 grid gap-12 md:grid-cols-2 md:gap-14">
        <section aria-labelledby="overview">
          <h2 id="overview" className={h2}>Overview</h2>
          {actor.overview.map((p) => <p key={p} className="mt-4 leading-relaxed text-fg/80">{p}</p>)}
        </section>
        <section aria-labelledby="activity">
          <h2 id="activity" className={h2}>Activity</h2>
          <ol className="mt-4">
            {actor.timeline.map((e) => (
              <li key={e.title} className="grid grid-cols-[5rem_1fr] gap-4">
                <span className="pt-0.5 font-mono text-sm text-green">{e.date}</span>
                <div className="relative border-s-2 border-line pb-6 ps-5">
                  <span aria-hidden="true" className="absolute -start-1.5 top-2 h-2.5 w-2.5 rotate-45 bg-red" />
                  <strong className="block font-semibold text-fg">{e.title}</strong>
                  <span className="text-sm text-fg/75 sm:text-base">{e.detail}</span>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section aria-labelledby="techniques" className="mt-16">
        <h2 id="techniques" className={h2}>Techniques</h2>
        <p className="mt-2 text-sm text-fg-muted">A selection. MITRE ATT&amp;CK lists all of them.</p>
        <table className="mt-4 w-full border-collapse text-start text-sm sm:text-base">
          <thead>
            <tr className="border-b border-line-strong text-sm text-fg-muted">
              <th scope="col" className="py-2 pe-3 text-start font-medium">ID</th>
              <th scope="col" className="py-2 pe-3 text-start font-medium">Technique</th>
              <th scope="col" className="hidden py-2 pe-3 text-start font-medium md:table-cell">Tactic</th>
              <th scope="col" className="py-2 text-start font-medium">How they use it</th>
            </tr>
          </thead>
          <tbody>
            {actor.techniques.map((t) => (
              <tr key={t.id} className="border-b border-line align-top">
                <td className="py-3 pe-3 font-mono text-xs sm:text-sm">
                  <a href={techniqueUrl(t.id)} target="_blank" rel="noopener noreferrer" className="inline-block py-0.5 text-green-bright hover:underline">{t.id}</a>
                </td>
                <td className="py-3 pe-3 text-fg">
                  {t.name}
                  <span className="block text-xs text-fg-muted md:hidden">{t.tactic}</span>
                </td>
                <td className="hidden py-3 pe-3 text-fg/75 md:table-cell">{t.tactic}</td>
                <td className="py-3 text-fg/75">{t.use}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="mt-16 grid gap-12 md:grid-cols-2 md:gap-14">
        <section aria-labelledby="tools">
          <h2 id="tools" className={h2}>Malware and tools</h2>
          <DetailList items={actor.tools.map((t) => ({ title: t.name, detail: t.detail }))} />
        </section>
        <section aria-labelledby="defend">
          <h2 id="defend" className={h2}>How to defend</h2>
          <DetailList items={actor.defenses} />
        </section>
      </div>

      <section aria-labelledby="hunts" className="mt-16">
        <h2 id="hunts" className={h2}>How to hunt this</h2>
        <p className="mt-2 max-w-3xl text-sm text-fg-muted">
          Each hunt looks for a technique this group is documented using. A hit is a lead to investigate, not proof that it was them.
        </p>
        <ul className="mt-4">{huntsFor(actor).map((m) => <HuntRow key={m.id} hunt={m.hunt} note={m.why} />)}</ul>
        {uncovered.length > 0 && (
          <p className="mt-4 max-w-3xl text-sm text-fg-muted">
            Not covered by these hunts: {uncovered.map((t) => `${t.name} (${t.id})`).join(", ")}.
          </p>
        )}
        <Link href="/threatintel/hunts" className="mt-4 inline-block py-1 text-green hover:text-green-bright">See all hunts <span aria-hidden="true">→</span></Link>
      </section>

      <section aria-labelledby="sources" className="mt-16 max-w-3xl">
        <h2 id="sources" className={h2}>Sources</h2>
        <ul className="mt-4 space-y-2">
          {actor.sources.map((s) => (
            <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-green underline hover:text-green-bright">{s.title}</a></li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-fg-muted">
          Written from ATT&amp;CK v{ATTACK_VERSION}. Attribution is the sources&apos; assessment, not a finding by Security Exile. Defense advice is ours. The character is fictional artwork.
        </p>
        <p className="mt-2 text-sm text-fg-muted">© 2026 The MITRE Corporation. This work is reproduced and distributed with the permission of The MITRE Corporation.</p>
      </section>

      <section aria-labelledby="others" className="mt-16">
        <h2 id="others" className={h2}>Other threat actors</h2>
        <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">{others.map((a) => <ActorCard key={a.slug} actor={a} />)}</ul>
      </section>
    </article>
  );
}
