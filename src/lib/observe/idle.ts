/** The only part of lib/observe in a page's first load. */

declare global {
  interface Window {
    /** Errors from before client.ts loaded; afterwards, its inbox. */
    earlyErrors?: { push(event: ErrorEvent | PromiseRejectionEvent): unknown };
  }
}

/** Starts page counts and error reports once the page has nothing better to do. */
export function startWhenIdle(): void {
  if (window.earlyErrors) return;
  window.earlyErrors = [] as (ErrorEvent | PromiseRejectionEvent)[];
  window.addEventListener("error", (event) => window.earlyErrors?.push(event));
  window.addEventListener("unhandledrejection", (event) => window.earlyErrors?.push(event));
  const go = () => void import("./client").then(({ start }) => start()).catch(() => {});
  if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 5000 });
  else setTimeout(go, 3000);
}

/** Report an error a boundary caught. Does nothing unless startWhenIdle ran. */
export function reportError(error: unknown): void {
  window.earlyErrors?.push(new ErrorEvent("error", { error }));
}
