import { backupCounts, exportBackup, restoreBackup, validateBackup } from "@/lib/life/backup";
import { fromB64, sha256, toB64, vaultKeysV2, type VaultKeys } from "@/lib/life/crypto";
import type { BackupFile } from "@/lib/life/types";

/**
 * End-to-end encrypted cloud copy.
 * v2: passphrase → PBKDF2(310k) → { public id, write token, AES-GCM key }.
 *     The server keeps only sha-256(write token), so knowing the id is not enough to overwrite or delete.
 * v1 (legacy): id = sha256("15yil-vault-id:"+phrase); no write token. Still readable; migrated to v2 on next save.
 * Settings live in localStorage on purpose: the passphrase must not travel inside the backup itself.
 */

const STORE = "15yil.cloud";
const DEVICE = "15yil.device";
const AUTO_EVERY_MS = 6 * 60 * 60 * 1000;

export interface CloudState {
  phrase: string;
  lastSync: number;
  auto: boolean;
}

export interface RemoteVersion {
  updatedAt: number;
  size: number;
  device: string;
  cipherHash?: string;
  stats?: Record<string, number>;
}

export interface RemoteMeta extends RemoteVersion {
  v?: 1 | 2;
  legacy?: boolean;
  history?: RemoteVersion[];
}

export function readCloud(): CloudState | null {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CloudState;
    return typeof parsed.phrase === "string" && parsed.phrase ? parsed : null;
  } catch {
    return null;
  }
}

export function writeCloud(state: CloudState | null): void {
  if (!state) localStorage.removeItem(STORE);
  else localStorage.setItem(STORE, JSON.stringify(state));
  window.dispatchEvent(new Event("15yil-cloud"));
}

export function deviceId(): string {
  let id = localStorage.getItem(DEVICE);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE, id);
  }
  return id;
}

async function gzip(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof CompressionStream === "undefined") return bytes;
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function gunzip(bytes: Uint8Array): Promise<Uint8Array> {
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const keyCache = new Map<string, Promise<VaultKeys>>();
export function keysFor(phrase: string): Promise<VaultKeys> {
  const norm = phrase.normalize("NFKC");
  let hit = keyCache.get(norm);
  if (!hit) {
    hit = vaultKeysV2(norm);
    keyCache.set(norm, hit);
    hit.catch(() => keyCache.delete(norm));
  }
  return hit;
}

/** Legacy v1 id — only for reading and migrating old vaults. */
export async function legacyVaultId(phrase: string): Promise<string> {
  return sha256(`15yil-vault-id:${phrase.normalize("NFKC")}`);
}

async function legacyKey(phrase: string, id: string): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(phrase.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: new TextEncoder().encode(`15yil-salt:${id}`), iterations: 210_000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

function stats(data: BackupFile): Record<string, number> {
  return backupCounts(data);
}

async function getMeta(id: string): Promise<RemoteMeta | null> {
  const res = await fetch(`/api/vault?id=${id}&meta=1`, { cache: "no-store" });
  const body = (await res.json()) as { exists?: boolean; meta?: RemoteMeta; error?: string };
  if (!res.ok) throw new Error(body.error || "Bulutga ulanib bo'lmadi");
  return body.exists && body.meta ? body.meta : null;
}

export async function fetchRemoteMeta(phrase: string): Promise<RemoteMeta | null> {
  const { id } = await keysFor(phrase);
  const meta = await getMeta(id);
  if (meta) return meta;
  const legacy = await getMeta(await legacyVaultId(phrase));
  return legacy ? { ...legacy, legacy: true } : null;
}

export async function uploadNow(phrase: string): Promise<RemoteMeta> {
  const { id, auth, key } = await keysFor(phrase);
  const backup = await exportBackup();
  const plain = await gzip(new TextEncoder().encode(JSON.stringify(backup)));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain as BufferSource));
  const data = toB64(cipher);
  const res = await fetch("/api/vault", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id, auth, iv: toB64(iv), data, cipherHash: await sha256(data), device: deviceId(), stats: stats(backup) }),
  });
  const body = (await res.json()) as { ok?: boolean; meta?: RemoteMeta; error?: string };
  if (!res.ok || !body.meta) throw new Error(body.error || "Saqlab bo'lmadi");
  // Migration: once a v2 copy exists, remove the unauthenticated legacy copy.
  try {
    const legacyId = await legacyVaultId(phrase);
    if (await getMeta(legacyId)) {
      await fetch("/api/vault", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: legacyId }) });
    }
  } catch {
    /* legacy cleanup is best effort */
  }
  return body.meta;
}

interface Downloaded {
  meta: RemoteMeta & { iv: string };
  data: BackupFile;
  hashOk: boolean | null;
}

async function download(phrase: string, version?: number): Promise<Downloaded> {
  const keys = await keysFor(phrase);
  const tries: { id: string; legacy: boolean }[] = [
    { id: keys.id, legacy: false },
    { id: await legacyVaultId(phrase), legacy: true },
  ];
  for (const attempt of tries) {
    const res = await fetch(`/api/vault?id=${attempt.id}${version && !attempt.legacy ? `&version=${version}` : ""}`, { cache: "no-store" });
    const body = (await res.json()) as { exists?: boolean; meta?: RemoteMeta & { iv: string }; data?: string; error?: string };
    if (!res.ok) throw new Error(body.error || "Bulutga ulanib bo'lmadi");
    if (!body.exists || !body.meta || !body.data) continue;
    const hashOk = body.meta.cipherHash ? (await sha256(body.data)) === body.meta.cipherHash : null;
    if (hashOk === false) throw new Error("Bulutdagi nusxa buzilgan (xesh mos emas)");
    const key = attempt.legacy ? await legacyKey(phrase, attempt.id) : keys.key;
    let plain: Uint8Array;
    try {
      plain = new Uint8Array(
        await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(body.meta.iv) as BufferSource }, key, fromB64(body.data) as BufferSource),
      );
    } catch {
      throw new Error("Kalit so'z noto'g'ri");
    }
    const parsed: unknown = JSON.parse(new TextDecoder().decode(await gunzip(plain)));
    return { meta: { ...body.meta, legacy: attempt.legacy }, data: validateBackup(parsed), hashOk };
  }
  throw new Error("Bu kalit so'z bilan nusxa topilmadi");
}

export async function downloadAndRestore(phrase: string, version?: number): Promise<RemoteMeta> {
  const { meta, data } = await download(phrase, version);
  await restoreBackup(data, { snapshot: true });
  return meta;
}

export interface VerifyResult {
  ok: boolean;
  updatedAt: number;
  hashOk: boolean | null;
  counts: Record<string, number>;
  mismatches: string[];
  legacy: boolean;
}

/** Download → integrity hash → decrypt → validate → compare counts with what was uploaded. Does not change local data. */
export async function verifyCloud(phrase: string): Promise<VerifyResult> {
  const { meta, data, hashOk } = await download(phrase);
  const counts = backupCounts(data);
  const mismatches = meta.stats
    ? Object.entries(meta.stats)
        .filter(([name, value]) => name in counts && counts[name] !== value)
        .map(([name]) => name)
    : [];
  return { ok: mismatches.length === 0 && hashOk !== false, updatedAt: meta.updatedAt, hashOk, counts, mismatches, legacy: Boolean(meta.legacy) };
}

export async function deleteCloud(phrase: string): Promise<void> {
  const { id, auth } = await keysFor(phrase);
  for (const body of [{ id, auth }, { id: await legacyVaultId(phrase) }]) {
    const res = await fetch("/api/vault", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error || "Bulutdan o'chirib bo'lmadi");
    }
  }
}

/** Quiet background save. Skips if the cloud has a newer copy from another device. */
export async function autoSync(force = false): Promise<"saved" | "skipped" | "conflict"> {
  const state = readCloud();
  if (!state || !state.auto) return "skipped";
  if (!force && Date.now() - state.lastSync < AUTO_EVERY_MS) return "skipped";
  const remote = await fetchRemoteMeta(state.phrase);
  if (remote && !remote.legacy && remote.device !== deviceId() && remote.updatedAt > state.lastSync + 1000) return "conflict";
  const meta = await uploadNow(state.phrase);
  writeCloud({ ...state, lastSync: meta.updatedAt });
  return "saved";
}
