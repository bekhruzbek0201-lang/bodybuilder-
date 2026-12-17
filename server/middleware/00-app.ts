/**
 * Runs before the platform PWA middleware (alphabetical order).
 * - Serves the app's own manifest at the platform manifest path, so the injected
 *   <link rel="manifest"> points to the real app manifest.
 * - Adds security headers to every function response (HTML documents and /api).
 */
import manifest from "../../public/manifest.webmanifest?raw";

interface AppEvent {
  url: URL;
  req: { method: string; headers: Headers };
}

export const SECURITY_HEADERS: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "SAMEORIGIN",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "cross-origin-opener-policy": "same-origin",
};

export default async function appMiddleware(event: AppEvent, next: () => unknown | Promise<unknown>): Promise<unknown> {
  const path = event.url.pathname;
  if ((event.req.method ?? "GET").toUpperCase() === "GET" && (path === "/__grok/manifest.webmanifest" || path === "/__grok/manifest.json")) {
    return new Response(manifest, {
      headers: { "content-type": "application/manifest+json; charset=utf-8", "cache-control": "no-cache", ...SECURITY_HEADERS },
    });
  }
  const result = await next();
  if (result instanceof Response) {
    try {
      for (const [key, value] of Object.entries(SECURITY_HEADERS)) if (!result.headers.has(key)) result.headers.set(key, value);
      if (path.startsWith("/api/")) result.headers.set("cache-control", "no-store");
    } catch {
      // Immutable headers (rare) — return as is.
    }
  }
  return result;
}
