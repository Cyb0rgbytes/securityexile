"use client";

import { useAuth } from "@clerk/nextjs";
import Link from "next/link";
import type { ReactNode } from "react";
import { leavesHost } from "@/lib/site/hosts";

/**
 * A link home: the header logo, and any NeonButton to "/". From the app, home is the landing on
 * the apex for visitors but the feed on this host for members, so whether it leaves the host is
 * only known at click time.
 */
export function HomeLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const { isSignedIn } = useAuth();
  return (
    <Link
      href={href}
      // A prefetch would hit the same cross-host redirect, which the CSP blocks for fetches.
      prefetch={false}
      onNavigate={(e) => {
        if (!leavesHost(href, window.location.href, { signedIn: !!isSignedIn })) return;
        e.preventDefault();
        window.location.assign(href);
      }}
      className={className}
    >
      {children}
    </Link>
  );
}
