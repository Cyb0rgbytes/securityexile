import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/threatintel/CopyButton";
import { techniqueUrl } from "@/lib/threatintel/filter";
import { actorsFor, findHunt, huntSourceUrl, QRADAR_PROPERTIES_URL, QUERY_LANGUAGES } from "@/lib/threatintel/hunts";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const hunt = findHunt((await params).slug);
  if (!hunt) return { title: "Threat hunt" };
  return { title: `${hunt.title} (${hunt.id})`, description: hunt.hypothesis };
}

const h2 = "font-display text-2xl font-semibold text-fg sm:text-3xl";
const external = { target: "_blank", rel: "noopener noreferrer" } as const;

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 list-disc space-y-2.5 ps-5 text-fg/80 marker:text-red">
      {items.map((i) => <li key={i}>{i}</li>)}
    </ul>
  );
}

export default async function HuntPage({ params }: Props) {
  const hunt = findHunt((await params).slug);
  if (!hunt) notFound();

  const actors = actorsFor(hunt);
  const queries = (Object.keys(QUERY_LANGUAGES) as (keyof typeof QUERY_LANGUAGES)[]).flatMap((key) => {
    const query = hunt.queries[key];
    return query ? [{ key, label: QUERY_LANGUAGES[key], query }] : [];
  });

  return (
    <article className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
        <ol className="flex flex-wrap gap-2">
          <li><Link href="/threatintel" className="hover:text-green-bright">Threat intel</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href="/threatintel/hunts" className="hover:text-green-bright">Hunts</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-fg">{hunt.id}</li>
        </ol>
      </nav>

      <header className="mt-10">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-balance text-fg sm:text-5xl">{hunt.title}</h1>
        <p className="mt-5 max-w-2xl text-fg/80 sm:text-lg">{hunt.hypothesis}</p>
      </header>

      <dl className="mt-8 grid gap-px border border-line bg-line sm:grid-cols-2">
        <div className="bg-bg-deep/90 px-5 py-4">
          <dt className="text-sm text-fg-muted">Tactic</dt>
          <dd className="mt-0.5 text-fg">{hunt.tactic}</dd>
        </div>
        <div className="bg-bg-deep/90 px-5 py-4">
          <dt className="text-sm text-fg-muted">Severity</dt>
          <dd className="mt-0.5 capitalize text-fg">{hunt.severity}</dd>
        </div>
        <div className="bg-bg-deep/90 px-5 py-4 sm:col-span-2">
          <dt className="text-sm text-fg-muted">MITRE ATT&amp;CK techniques</dt>
          <dd className="mt-0.5">
            <ul className="flex flex-wrap gap-x-6">
              {hunt.techniques.map((t) => (
                <li key={t.id}>
                  <a href={techniqueUrl(t.id)} {...external} className="inline-block py-0.5 text-fg hover:text-green-bright">
                    <span className="font-mono text-sm text-green-bright">{t.id}</span> {t.name}
                  </a>
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div className="bg-bg-deep/90 px-5 py-4">
          <dt className="text-sm text-fg-muted">Logs needed in QRadar</dt>
          <dd className="mt-0.5 text-fg">{hunt.dataSources.qradar.join("; ")}</dd>
        </div>
        <div className="bg-bg-deep/90 px-5 py-4">
          <dt className="text-sm text-fg-muted">Logs needed in Elastic</dt>
          <dd className="mt-0.5 text-fg">{hunt.dataSources.elastic.join("; ")}</dd>
        </div>
      </dl>

      <section aria-labelledby="queries" className="mt-14">
        <h2 id="queries" className={h2}>Queries</h2>
        <p className="mt-2 max-w-3xl text-sm text-fg-muted">
          Starting points, not finished detections: test them on your own data and tune them first. QRadar names in double quotes are{" "}
          <a href={QRADAR_PROPERTIES_URL} {...external} className="text-green underline hover:text-green-bright">custom properties</a> that can differ in your setup.
        </p>
        {queries.map((q) => (
          <div key={q.key} className="mt-7">
            <div className="flex items-center justify-between gap-4">
              <h3 id={q.key} className="font-semibold text-fg">{q.label}</h3>
              <CopyButton text={q.query} label={q.label} />
            </div>
            {/* Focusable, so the keyboard can scroll long lines. No ligatures: "==" must read as typed. */}
            <pre tabIndex={0} role="region" aria-labelledby={q.key} className="mt-2.5 overflow-x-auto rounded border border-line bg-bg-deep p-4 font-mono text-[0.8125rem] leading-relaxed text-fg/90 [font-variant-ligatures:none]">
              <code>{q.query}</code>
            </pre>
          </div>
        ))}
      </section>

      <div className="mt-14 grid gap-12 md:grid-cols-2 md:gap-14">
        <section aria-labelledby="triage">
          <h2 id="triage" className={h2}>Triage</h2>
          <Bullets items={hunt.triage} />
        </section>
        <section aria-labelledby="false-positives">
          <h2 id="false-positives" className={h2}>False positives</h2>
          <Bullets items={hunt.falsePositives} />
        </section>
      </div>

      {actors.length > 0 && (
        <section aria-labelledby="actors" className="mt-14">
          <h2 id="actors" className={h2}>Threat actors who do this</h2>
          <ul className="mt-4">
            {actors.map(({ actor, why }) => (
              <li key={actor.slug} className="border-t border-line">
                <Link href={`/threatintel/${actor.slug}`} className="group block py-3">
                  <span className="block font-semibold text-fg group-hover:text-green-bright">{actor.name}</span>
                  <span className="block text-sm text-fg/75">{why}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-14 border-t border-line pt-5 text-sm text-fg-muted">
        From <a href={huntSourceUrl(hunt)} {...external} className="text-green underline hover:text-green-bright">threat-hunting-queries</a>, MIT licensed. Use it only on systems and data you&apos;re authorized to monitor.
      </p>
    </article>
  );
}
