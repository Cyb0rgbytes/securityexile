import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CursorHeading } from "@/components/fx/CursorHeading";
import { AGENTS_DOC } from "@/lib/agents/docs";
import { AGENT_DOCS_URL } from "@/lib/agents/site";

export const metadata: Metadata = {
  title: "For AI agents",
  description: AGENTS_DOC.description,
  alternates: { canonical: AGENT_DOCS_URL },
};

/** Our own doc text: URLs become links, everything else stays text. */
function linkify(text: string): ReactNode[] {
  return text.split(/(https:\/\/[^\s,]+[^\s,.:;)])/g).map((part, i) =>
    part.startsWith("https://") ? (
      <a key={i} href={part.replace("{query}", "xss")} className="break-all text-green underline">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

export default function AgentsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 pt-16 sm:px-6">
      <CursorHeading level={1} prompt="#">
        {AGENTS_DOC.title.toLowerCase()}
      </CursorHeading>
      <p className="mt-6 text-fg-muted">{AGENTS_DOC.description}</p>
      <div className="prose-se mt-8">
        {AGENTS_DOC.sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            {s.paragraphs.map((p, i) => (
              <p key={i}>{linkify(p)}</p>
            ))}
            {s.items && (
              <ul>
                {s.items.map((li, i) => (
                  <li key={i}>{linkify(li)}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}
