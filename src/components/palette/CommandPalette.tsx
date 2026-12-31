"use client";

import { useCallback, useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { redeemSecret } from "@/app/me/actions";
import type { Dict } from "@/lib/i18n";
import { filterCommands, type Command } from "@/lib/palette/commands";
import { leavesHost } from "@/lib/site/hosts";

/** Dispatch on window to open the palette from anywhere (the header button does). */
export const PALETTE_EVENT = "se:palette";

/**
 * Ctrl/Cmd+K navigation. Built on <dialog>.showModal(), so the browser supplies the focus
 * trap, the inert background and Escape; we only add the list keys. Destinations only —
 * nothing here mutates data.
 */
export function CommandPalette({ commands, t }: { commands: Command[]; t: Dict["chrome"]["palette"] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const listId = useId();
  const results = filterCommands(query, commands);

  const open = useCallback(() => {
    setQuery("");
    setActive(0);
    setMessage("");
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (ref.current?.open) ref.current.close();
        else open();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(PALETTE_EVENT, open);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(PALETTE_EVENT, open);
    };
  }, [open]);

  function run(command: Command) {
    ref.current?.close();
    if (command.external) window.open(command.href, "_blank", "noopener,noreferrer");
    // From the apex, app pages are on another host, which router.push can't fetch (CSP).
    else if (leavesHost(command.href, window.location.href)) window.location.assign(command.href);
    else router.push(command.href);
  }

  function onListKeyDown(e: React.KeyboardEvent) {
    // Nothing matched: Enter offers it to the server as an easter-egg phrase. A wrong guess
    // and an ordinary mistyped search look identical, here and in the response.
    if (results.length === 0) {
      if (e.key !== "Enter") return;
      e.preventDefault();
      const phrase = query;
      startTransition(async () => {
        const res = await redeemSecret(phrase);
        if (res.ok) {
          setMessage(res.ok);
          setQuery("");
        } else if (res.error) {
          setMessage(res.error);
        }
      });
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(results[active]);
    }
  }

  return (
    <dialog
      ref={ref}
      aria-label={t.dialog}
      className="palette m-0 mx-auto mt-[12vh] w-[min(34rem,calc(100vw-2rem))] rounded-lg border border-line-strong bg-bg-deep p-0 text-fg backdrop:bg-bg-deep/70 backdrop:backdrop-blur-sm"
      onClose={() => setQuery("")}
      // A click landing on the dialog itself is a click on the backdrop; the panel fills it.
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
    >
      <div className="border-b border-line p-3">
        <label htmlFor="palette-input" className="sr-only">
          {t.search}
        </label>
        <input
          id="palette-input"
          autoFocus
          autoComplete="off"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={results.length ? `${listId}-${active}` : undefined}
          placeholder={t.placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onListKeyDown}
          className="w-full bg-transparent font-mono text-sm text-fg outline-none placeholder:text-fg-muted"
        />
      </div>

      {message && (
        <p role="status" className="border-b border-line px-4 py-2 text-sm text-green-bright">
          {message}
        </p>
      )}

      {results.length === 0 ? (
        <p className="p-4 text-sm text-fg-muted">{pending ? t.checking : t.none}</p>
      ) : (
        <ul id={listId} role="listbox" aria-label={t.results} className="max-h-[50vh] overflow-y-auto p-1">
          {results.map((c, i) => (
            <li
              key={c.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => run(c)}
              className={`flex cursor-pointer items-center gap-3 rounded px-3 py-2 text-sm ${
                i === active ? "bg-bg-raised text-green-bright" : "text-fg"
              }`}
            >
              <span className="flex-1">{c.label}</span>
              <span className="font-mono text-[0.7rem] uppercase tracking-[0.15em] text-fg-muted">{c.group}</span>
            </li>
          ))}
        </ul>
      )}

      <p className="border-t border-line px-3 py-2 font-mono text-[0.7rem] text-fg-muted">{t.hint}</p>
    </dialog>
  );
}
