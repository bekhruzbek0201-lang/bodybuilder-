import { createFileRoute } from "@tanstack/react-router";
import { clientIp, json, pipeline, rateLimit, sha256Hex } from "@/lib/server/redis";

/**
 * End-to-end encrypted cloud copy (zero-knowledge).
 * The browser encrypts the whole book with AES-GCM using a key derived from
 * the user's passphrase. This route sees only: an opaque vault id, an opaque
 * write token (stored as sha-256), and ciphertext. Stored in Upstash Redis in
 * ~900 KB chunks. v2 keeps the last 3 versions.
 *
 * v1 vaults (legacy, no write token) stay readable so old users can migrate.
 */

const CHUNK = 900_000;
const MAX_TOTAL = 40_000_000;
const PREFIX = "15y:vault:";
const KEEP = 3;

interface Version {
  iv: string;
  chunks: number;
  size: number;
  updatedAt: number;
  device: string;
  cipherHash?: string;
  stats?: Record<string, number>;
}

interface Meta extends Version {
  v: 1 | 2;
  authHash?: string;
  history?: Version[];
}

const validId = (id: unknown): id is string => typeof id === "string" && /^[a-f0-9]{64}$/.test(id);
const validAuth = (auth: unknown): auth is string => typeof auth === "string" && /^[a-f0-9]{64}$/.test(auth);

async function readMeta(id: string): Promise<Meta | null> {
  const [row] = await pipeline([["GET", `${PREFIX}${id}:meta`]]);
  if (!row?.result || typeof row.result !== "string") return null;
  return JSON.parse(row.result) as Meta;
}

function publicMeta(meta: Meta) {
  const { authHash: _authHash, ...rest } = meta;
  return { ...rest, protected: Boolean(meta.authHash) };
}

async function readChunks(id: string, version: Version): Promise<string> {
  const rows = await pipeline(Array.from({ length: version.chunks }, (_, index) => ["GET", `${PREFIX}${id}:${version.updatedAt}:${index}`]));
  return rows.map((row) => (typeof row.result === "string" ? row.result : "")).join("");
}

function chunkKeys(id: string, version: Version) {
  return Array.from({ length: version.chunks }, (_, index) => `${PREFIX}${id}:${version.updatedAt}:${index}`);
}

async function authorized(meta: Meta | null, auth: unknown): Promise<boolean> {
  if (!meta) return true;
  if (!meta.authHash) return meta.v === 1; // legacy vaults had no token
  return validAuth(auth) && (await sha256Hex(auth)) === meta.authHash;
}

export const Route = createFileRoute("/api/vault")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          if (!(await rateLimit("vault-r", clientIp(request), 120, 600))) return json({ error: "Juda ko'p so'rov, biroz kuting" }, 429);
          const params = new URL(request.url).searchParams;
          const id = params.get("id");
          if (!validId(id)) return json({ error: "id noto'g'ri" }, 400);
          const meta = await readMeta(id);
          if (!meta) return json({ exists: false });
          if (params.get("meta") === "1") return json({ exists: true, meta: publicMeta(meta) });
          const at = Number(params.get("version") || 0);
          const version = !at || at === meta.updatedAt ? meta : meta.history?.find((row) => row.updatedAt === at);
          if (!version) return json({ error: "Bu versiya topilmadi" }, 404);
          const data = await readChunks(id, version);
          if (data.length !== version.size) return json({ error: "Nusxa to'liq emas" }, 500);
          const { authHash: _versionAuth, history: _versionHistory, ...versionFields } = version as Meta;
          return json({ exists: true, meta: { ...publicMeta(meta), ...versionFields }, data });
        } catch (error) {
          return json({ error: error instanceof Error ? error.message : "Xato" }, 500);
        }
      },
      PUT: async ({ request }) => {
        try {
          if (!(await rateLimit("vault-w", clientIp(request), 30, 600))) return json({ error: "Juda ko'p saqlash, biroz kuting" }, 429);
          const body = (await request.json()) as {
            id?: unknown;
            auth?: unknown;
            iv?: unknown;
            data?: unknown;
            device?: unknown;
            stats?: unknown;
            cipherHash?: unknown;
          };
          if (!validId(body.id)) return json({ error: "id noto'g'ri" }, 400);
          if (!validAuth(body.auth)) return json({ error: "Kalit noto'g'ri" }, 400);
          if (typeof body.iv !== "string" || typeof body.data !== "string" || !body.data) return json({ error: "Ma'lumot yo'q" }, 400);
          if (body.data.length > MAX_TOTAL) return json({ error: "Nusxa juda katta" }, 413);
          const id = body.id;
          const previous = await readMeta(id);
          if (previous && !(await authorized(previous, body.auth))) return json({ error: "Bu nusxaga yozish huquqi yo'q" }, 403);
          const cipherHash = await sha256Hex(body.data);
          if (typeof body.cipherHash === "string" && body.cipherHash !== cipherHash) return json({ error: "Nusxa yo'lda buzildi, qayta urinib ko'ring" }, 422);
          const updatedAt = Math.max(Date.now(), (previous?.updatedAt ?? 0) + 1);
          const chunks: string[] = [];
          for (let index = 0; index < body.data.length; index += CHUNK) chunks.push(body.data.slice(index, index + CHUNK));
          // Write new chunks first (small batches), then flip the meta pointer.
          for (let index = 0; index < chunks.length; index += 3) {
            await pipeline(chunks.slice(index, index + 3).map((chunk, offset) => ["SET", `${PREFIX}${id}:${updatedAt}:${index + offset}`, chunk]));
          }
          const version: Version = {
            iv: body.iv,
            chunks: chunks.length,
            size: body.data.length,
            updatedAt,
            device: typeof body.device === "string" ? body.device.slice(0, 64) : "",
            cipherHash,
            stats:
              body.stats && typeof body.stats === "object"
                ? (Object.fromEntries(
                    Object.entries(body.stats as Record<string, unknown>)
                      .filter(([, value]) => typeof value === "number")
                      .slice(0, 30),
                  ) as Record<string, number>)
                : undefined,
          };
          const older: Version[] = previous
            ? [
                {
                  iv: previous.iv,
                  chunks: previous.chunks,
                  size: previous.size,
                  updatedAt: previous.updatedAt,
                  device: previous.device,
                  cipherHash: previous.cipherHash,
                  stats: previous.stats,
                },
                ...(previous.history ?? []),
              ]
            : [];
          const history = older.slice(0, KEEP - 1);
          const dropped = older.slice(KEEP - 1);
          const meta: Meta = {
            v: 2,
            ...version,
            authHash: previous?.authHash ?? (await sha256Hex(body.auth)),
            history,
          };
          await pipeline([["SET", `${PREFIX}${id}:meta`, JSON.stringify(meta)]]);
          const stale = dropped.flatMap((row) => chunkKeys(id, row));
          for (let index = 0; index < stale.length; index += 20) await pipeline(stale.slice(index, index + 20).map((key) => ["DEL", key]));
          return json({ ok: true, meta: publicMeta(meta) });
        } catch (error) {
          return json({ error: error instanceof Error ? error.message : "Xato" }, 500);
        }
      },
      DELETE: async ({ request }) => {
        try {
          if (!(await rateLimit("vault-w", clientIp(request), 30, 600))) return json({ error: "Juda ko'p so'rov" }, 429);
          const body = (await request.json()) as { id?: unknown; auth?: unknown };
          if (!validId(body.id)) return json({ error: "id noto'g'ri" }, 400);
          const meta = await readMeta(body.id);
          if (!meta) return json({ ok: true, deleted: false });
          if (!(await authorized(meta, body.auth))) return json({ error: "O'chirish huquqi yo'q" }, 403);
          const keys = [meta, ...(meta.history ?? [])].flatMap((row) => chunkKeys(body.id as string, row));
          for (let index = 0; index < keys.length; index += 20) await pipeline(keys.slice(index, index + 20).map((key) => ["DEL", key]));
          await pipeline([["DEL", `${PREFIX}${body.id}:meta`]]);
          return json({ ok: true, deleted: true });
        } catch (error) {
          return json({ error: error instanceof Error ? error.message : "Xato" }, 500);
        }
      },
    },
  },
});
