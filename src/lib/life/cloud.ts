import { exportBackup, restoreBackup, validateBackup } from "@/lib/life/backup";
import { sha256 } from "@/lib/life/crypto";
import type { BackupFile } from "@/lib/life/types";

/**
 * End-to-end encrypted cloud copy.
 * passphrase → id (sha-256, public) + AES-GCM key (PBKDF2, never leaves the device).
 * Settings live in localStorage on purpose: the passphrase must not travel
 * inside the backup itself.
 */

const STORE = "15yil.cloud";
const DEVICE = "15yil.device";
const AUTO_EVERY_MS = 6 * 60 * 60 * 1000;

export interface CloudState {
  phrase: string;
  lastSync: number;
  auto: boolean;
}

export interface RemoteMeta {
  updatedAt: number;
  size: number;
  device: string;
  stats?: Record<string, number>;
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

function toB64(bytes: Uint8Array): string {
  let out = "";
  const step = 0x8000;
  for (let index = 0; index < bytes.length; index += step) {
    out += String.fromCharCode(...bytes.subarray(index, index + step));
  }
  return btoa(out);
}

function fromB64(text: string): Uint8Array {
  const bin = atob(text);
  const out = new Uint8Array(bin.length);
  for (let index = 0; index < bin.length; index += 1) out[index] = bin.charCodeAt(index);
  return out;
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

export async function vaultId(phrase: string): Promise<string> {
  return sha256(`15yil-vault-id:${phrase.normalize("NFKC")}`);
}

async function deriveKey(phrase: string, id: string): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(phrase.normalize("NFKC")),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: new TextEncoder().encode(`15yil-salt:${id}`), iterations: 210_000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

function backupStats(data: BackupFile): Record<string, number> {
  return {
    days: data.tables.days?.length ?? 0,
    tasks: data.tables.tasks?.length ?? 0,
    goals: data.tables.goals?.length ?? 0,
    periods: data.tables.periods?.length ?? 0,
  };
}

export async function fetchRemoteMeta(phrase: string): Promise<RemoteMeta | null> {
  const id = await vaultId(phrase);
  const res = await fetch(`/api/vault?id=${id}&meta=1`, { cache: "no-store" });
  const body = (await res.json()) as { exists?: boolean; meta?: RemoteMeta; error?: string };
  if (!res.ok) throw new Error(body.error || "Bulutga ulanib bo'lmadi");
  return body.exists && body.meta ? body.meta : null;
}

export async function uploadNow(phrase: string): Promise<RemoteMeta> {
  const id = await vaultId(phrase);
  const key = await deriveKey(phrase, id);
  const backup = await exportBackup();
  const plain = await gzip(new TextEncoder().encode(JSON.stringify(backup)));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain as BufferSource));
  const res = await fetch("/api/vault", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id, iv: toB64(iv), data: toB64(cipher), device: deviceId(), stats: backupStats(backup) }),
  });
  const body = (await res.json()) as { ok?: boolean; meta?: RemoteMeta; error?: string };
  if (!res.ok || !body.meta) throw new Error(body.error || "Saqlab bo'lmadi");
  return body.meta;
}

export async function downloadAndRestore(phrase: string): Promise<RemoteMeta> {
  const id = await vaultId(phrase);
  const res = await fetch(`/api/vault?id=${id}`, { cache: "no-store" });
  const body = (await res.json()) as {
    exists?: boolean;
    meta?: RemoteMeta & { iv: string };
    data?: string;
    error?: string;
  };
  if (!res.ok) throw new Error(body.error || "Bulutga ulanib bo'lmadi");
  if (!body.exists || !body.meta || !body.data) throw new Error("Bu kalit so'z bilan nusxa topilmadi");
  const key = await deriveKey(phrase, id);
  let plain: Uint8Array;
  try {
    plain = new Uint8Array(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: fromB64(body.meta.iv) as BufferSource },
        key,
        fromB64(body.data) as BufferSource,
      ),
    );
  } catch {
    throw new Error("Kalit so'z noto'g'ri");
  }
  const parsed: unknown = JSON.parse(new TextDecoder().decode(await gunzip(plain)));
  await restoreBackup(validateBackup(parsed));
  return body.meta;
}

/** Quiet background save. Skips if the cloud has a newer copy from another device. */
export async function autoSync(force = false): Promise<"saved" | "skipped" | "conflict"> {
  const state = readCloud();
  if (!state || !state.auto) return "skipped";
  if (!force && Date.now() - state.lastSync < AUTO_EVERY_MS) return "skipped";
  const remote = await fetchRemoteMeta(state.phrase);
  if (remote && remote.device !== deviceId() && remote.updatedAt > state.lastSync + 1000) return "conflict";
  const meta = await uploadNow(state.phrase);
  writeCloud({ ...state, lastSync: meta.updatedAt });
  return "saved";
}
