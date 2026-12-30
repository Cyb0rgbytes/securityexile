"use client";

import { useState } from "react";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    setTimeout(() => setStatus("idle"), 2500);
  };
  return (
    <>
      <button type="button" onClick={copy} aria-label={`Copy the ${label} query`} className="rounded border border-line-strong px-3 py-1.5 font-mono text-sm text-fg hover:border-green-bright">
        {{ idle: "Copy", copied: "Copied", failed: "Select and copy" }[status]}
      </button>
      <span role="status" className="sr-only">
        {{ idle: "", copied: "Query copied", failed: "Copying was blocked. Select the query and copy it." }[status]}
      </span>
    </>
  );
}
