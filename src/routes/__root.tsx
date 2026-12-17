import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { App } from "@/App";
import { Splash } from "@/features/onboarding/PinLock";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  ssr: false,
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      { title: "15 Yil — Hayot Kitobi" },
      { name: "description", content: "15 yillik shaxsiy hayot kitobi. Hammasi shu qurilmada." },
      { name: "theme-color", content: "#0A0A0B" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Inter:wght@400;500;600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  pendingComponent: Splash,
  notFoundComponent: NotFound,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <>
      <PreviewHostBridge />
      <AuthProvider>
        <App />
      </AuthProvider>
    </>
  );
}

function NotFound() {
  return (
    <main className="shell grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="font-serif text-4xl text-gold">Bu sahifa yo'q</p>
        <a href="/" className="mt-4 inline-flex min-h-11 items-center text-dim">
          Bugunga qaytish
        </a>
      </div>
    </main>
  );
}
