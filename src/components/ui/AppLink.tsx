import type { ComponentProps } from "react";

/**
 * A plain link, for pages on the apex that point into the app. next/link would try to fetch the
 * page first, but it redirects to the other host and connect-src blocks that. See isApexPath in
 * lib/site/hosts.ts.
 */
export function AppLink(props: ComponentProps<"a">) {
  return <a {...props} />;
}
