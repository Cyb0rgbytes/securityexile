"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { createContext, useContext, useState, type ComponentProps } from "react";

const ClerkUi = createContext(false);

let chosen: boolean | undefined;

/**
 * Clerk reads prefetchUI once per page load, so the first answer is kept even if the layout
 * renders again with another one (say, after signing in from a second tab).
 */
function chooseOnce(ui: boolean): boolean {
  if (typeof window === "undefined") return ui;
  return (chosen ??= ui);
}

/**
 * <ClerkProvider> that downloads Clerk's UI only when `ui` is set. Clerk throws if one of its
 * components mounts without it, so check useClerkUi() before rendering one.
 */
export function ClerkShell({ ui, children, ...props }: ComponentProps<typeof ClerkProvider> & { ui: boolean }) {
  const [loaded] = useState(() => chooseOnce(ui));
  return (
    <ClerkProvider {...props} prefetchUI={loaded ? undefined : false}>
      <ClerkUi value={loaded}>{children}</ClerkUi>
    </ClerkProvider>
  );
}

/** Whether Clerk's own components can render in this page load. */
export const useClerkUi = () => useContext(ClerkUi);
