/** Minimal Upstash REST client shared by API routes (server only). */
export function redisEnv() {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error("Bulut sozlanmagan");
  return { url: url.replace(/\/$/, ""), token };
}

export async function pipeline(commands: (string | number)[][]): Promise<{ result?: unknown; error?: string }[]> {
  const { url, token } = redisEnv();
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error(`Bulut xatosi ${res.status}`);
  return (await res.json()) as { result?: unknown; error?: string }[];
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  return (forwarded.split(",")[0] || request.headers.get("x-real-ip") || "unknown").trim().slice(0, 64);
}

/**
 * Fixed-window rate limit. Returns true when the request is allowed.
 * Fails open (allows) if Redis is unreachable so the user is never locked out of their own data.
 */
export async function rateLimit(bucket: string, id: string, limit: number, windowSec: number): Promise<boolean> {
  try {
    const slot = Math.floor(Date.now() / 1000 / windowSec);
    const key = `15y:rl:${bucket}:${id}:${slot}`;
    const [incr] = await pipeline([
      ["INCR", key],
      ["EXPIRE", key, windowSec + 5],
    ]);
    return Number(incr?.result ?? 0) <= limit;
  } catch {
    return true;
  }
}

export function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...extra },
  });
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
