import { createFileRoute } from "@tanstack/react-router";

/**
 * Encrypted cloud copy. The browser encrypts the whole book with AES-GCM using
 * a key derived from the user's passphrase; this route only ever sees an
 * opaque id (sha-256) and ciphertext. Stored in Upstash Redis in ~900 KB chunks.
 */

const CHUNK = 900_000;
const MAX_TOTAL = 40_000_000;
const PREFIX = "15y:vault:";

interface Meta {
  v: 1;
  iv: string;
  chunks: number;
  size: number;
  updatedAt: number;
  device: string;
  stats?: Record<string, number>;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

function env() {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error("Bulut sozlanmagan");
  return { url: url.replace(/\/$/, ""), token };
}

async function pipeline(commands: (string | number)[][]): Promise<{ result?: unknown; error?: string }[]> {
  const { url, token } = env();
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error(`Bulut xatosi ${res.status}`);
  return (await res.json()) as { result?: unknown; error?: string }[];
}

const validId = (id: unknown): id is string => typeof id === "string" && /^[a-f0-9]{64}$/.test(id);

async function readMeta(id: string): Promise<Meta | null> {
  const [row] = await pipeline([["GET", `${PREFIX}${id}:meta`]]);
  if (!row?.result || typeof row.result !== "string") return null;
  return JSON.parse(row.result) as Meta;
}

export const Route = createFileRoute("/api/vault")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const params = new URL(request.url).searchParams;
          const id = params.get("id");
          if (!validId(id)) return json({ error: "id noto'g'ri" }, 400);
          const meta = await readMeta(id);
          if (!meta) return json({ exists: false });
          if (params.get("meta") === "1") return json({ exists: true, meta });
          const rows = await pipeline(
            Array.from({ length: meta.chunks }, (_, index) => ["GET", `${PREFIX}${id}:${meta.updatedAt}:${index}`]),
          );
          const data = rows.map((row) => (typeof row.result === "string" ? row.result : "")).join("");
          if (data.length !== meta.size) return json({ error: "Nusxa to'liq emas" }, 500);
          return json({ exists: true, meta, data });
        } catch (error) {
          return json({ error: error instanceof Error ? error.message : "Xato" }, 500);
        }
      },
      PUT: async ({ request }) => {
        try {
          const body = (await request.json()) as {
            id?: unknown;
            iv?: unknown;
            data?: unknown;
            device?: unknown;
            stats?: unknown;
          };
          if (!validId(body.id)) return json({ error: "id noto'g'ri" }, 400);
          if (typeof body.iv !== "string" || typeof body.data !== "string" || !body.data) {
            return json({ error: "Ma'lumot yo'q" }, 400);
          }
          if (body.data.length > MAX_TOTAL) return json({ error: "Nusxa juda katta" }, 413);
          const id = body.id;
          const previous = await readMeta(id);
          const updatedAt = Date.now();
          const chunks: string[] = [];
          for (let index = 0; index < body.data.length; index += CHUNK) {
            chunks.push(body.data.slice(index, index + CHUNK));
          }
          // Write new chunks first (in small batches), then flip the meta pointer.
          for (let index = 0; index < chunks.length; index += 3) {
            await pipeline(
              chunks
                .slice(index, index + 3)
                .map((chunk, offset) => ["SET", `${PREFIX}${id}:${updatedAt}:${index + offset}`, chunk]),
            );
          }
          const meta: Meta = {
            v: 1,
            iv: body.iv,
            chunks: chunks.length,
            size: body.data.length,
            updatedAt,
            device: typeof body.device === "string" ? body.device.slice(0, 64) : "",
            stats:
              body.stats && typeof body.stats === "object"
                ? Object.fromEntries(
                    Object.entries(body.stats as Record<string, unknown>)
                      .filter(([, value]) => typeof value === "number")
                      .slice(0, 20),
                  ) as Record<string, number>
                : undefined,
          };
          await pipeline([["SET", `${PREFIX}${id}:meta`, JSON.stringify(meta)]]);
          if (previous) {
            await pipeline(
              Array.from({ length: previous.chunks }, (_, index) => [
                "DEL",
                `${PREFIX}${id}:${previous.updatedAt}:${index}`,
              ]),
            );
          }
          return json({ ok: true, meta });
        } catch (error) {
          return json({ error: error instanceof Error ? error.message : "Xato" }, 500);
        }
      },
    },
  },
});
