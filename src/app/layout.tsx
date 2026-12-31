import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { Chakra_Petch, IBM_Plex_Sans, IBM_Plex_Sans_Arabic, JetBrains_Mono, Shippori_Mincho } from "next/font/google";
import { clerkAppearance } from "@/lib/auth/appearance";
import { hasSessionCookie } from "@/lib/auth/clerk-ui";
import { getDict, type Lang } from "@/lib/i18n";
import { SIGN_IN_URL, SIGN_UP_URL, usesAccountPortal } from "@/lib/auth/urls";
import { APP_ORIGIN, SITE_ORIGIN } from "@/lib/site/hosts";
import { AGENT_META } from "@/lib/agents/site";
import { WebMcpTools } from "@/components/agents/WebMcpTools";
import { Observe } from "@/components/observe/Observe";
import { FxProvider } from "@/lib/fx/FxProvider";
import { fxInitScript } from "@/lib/fx/init-script";
import { ShinobiBackdrop } from "@/components/fx/ShinobiBackdrop";
import { CommandPalette } from "@/components/palette/CommandPalette";
import { commandsFor } from "@/lib/palette/catalog";
import { ClerkShell } from "@/components/layout/ClerkShell";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SkipLink } from "@/components/layout/SkipLink";
import { LangSync } from "@/components/i18n/LangSync";
import "./globals.css";

const mono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

const plex = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

// Display face: squared, cut-corner letterforms that echo the blade notches.
const chakra = Chakra_Petch({
  variable: "--font-chakra",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

// Kanji seals and marks only. Not preloaded: the browser fetches just the
// unicode-range slices for the few glyphs on the page.
const shippori = Shippori_Mincho({
  variable: "--font-shippori",
  subsets: ["latin"],
  weight: ["800"],
  display: "swap",
  preload: false,
});

// Arabic pages only (landing, policies). Not preloaded so English pages never fetch it.
const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  // Absolute OG/canonical URLs resolve against the app host, where the shared pages live.
  metadataBase: new URL(APP_ORIGIN),
  // Fallback share card; pages with their own opengraph-image (events, writeups) override it.
  openGraph: { siteName: "Security Exile", images: [{ url: "/assets/brand/social/og-default.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
  title: {
    default: "Security Exile — learn security by doing",
    template: "%s · Security Exile",
  },
  description:
    "A cybersecurity learning community: writeups, walkthroughs and research by members, skill tracking, study teams and practice events.",
  // Search for Agents: <meta name="agent:…"> tags advertising site search (docs/AGENT-READY.md).
  other: Object.fromEntries(Object.entries(AGENT_META).map(([k, v]) => [`agent:${k}`, v])),
};

export const viewport: Viewport = {
  themeColor: "#070a12",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const requestHeaders = await headers();
  // Per-request CSP nonce from src/proxy.ts; the inline script below only runs with it.
  const nonce = requestHeaders.get("x-nonce") ?? undefined;
  // Also from src/proxy.ts. On Arabic pages lang/dir belong on <html>, so the shared header,
  // footer and the [lang="ar"] font rule cover the whole document, not just the page body.
  const lang: Lang = requestHeaders.get("x-lang") === "ar" ? "ar" : "en";
  const dict = getDict(lang);
  // Without the Account Portal (dev, previews) the sign-in forms render on this site and need it too.
  const clerkUi = !usesAccountPortal || hasSessionCookie((await cookies()).getAll());
  return (
    <html
      lang={lang}
      dir={dict.dir}
      data-fx="full"
      suppressHydrationWarning
      className={`${mono.variable} ${plex.variable} ${chakra.variable} ${shippori.variable} ${plexArabic.variable} h-full antialiased`}
    >
      <head>
        {/* Sets data-fx before first paint; see lib/fx/init-script.ts */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: fxInitScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        {/* telemetry off: members' browsers shouldn't report to a third party, and CSP blocks it anyway */}
        {/* Account Portal in production: only our own hosts may be redirect targets after auth. */}
        <ClerkShell
          ui={clerkUi}
          nonce={nonce}
          appearance={clerkAppearance}
          signInUrl={SIGN_IN_URL}
          signUpUrl={SIGN_UP_URL}
          allowedRedirectOrigins={usesAccountPortal ? [APP_ORIGIN, SITE_ORIGIN] : undefined}
          telemetry={false}
        >
          <FxProvider>
            <LangSync lang={lang} />
            <SkipLink label={dict.chrome.skip} />
            <ShinobiBackdrop />
            <CommandPalette commands={commandsFor(lang)} t={dict.chrome.palette} />
            <WebMcpTools />
            <Observe />
            <Header lang={lang} />
            <main id="main" className="flex-1">
              {children}
            </main>
            <Footer lang={lang} />
            <div aria-hidden="true" className="grain" />
          </FxProvider>
        </ClerkShell>
      </body>
    </html>
  );
}
