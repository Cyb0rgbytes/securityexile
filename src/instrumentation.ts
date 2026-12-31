import type { Instrumentation } from "next";

/** Failed renders, route handlers and actions, handed to Sentry by the Worker entry (custom-worker.ts). */
export const onRequestError: Instrumentation.onRequestError = (error) => {
  globalThis.reportRequestError?.(error);
};
