import { PIN_PREFIX } from "@/lib/life/constants";

export async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function toB64(bytes: Uint8Array): string {
  let out = "";
  const step = 0x8000;
  for (let index = 0; index < bytes.length; index += step) out += String.fromCharCode(...bytes.subarray(index, index + step));
  return btoa(out);
}

export function fromB64(text: string): Uint8Array {
  const bin = atob(text);
  const out = new Uint8Array(bin.length);
  for (let index = 0; index < bin.length; index += 1) out[index] = bin.charCodeAt(index);
  return out;
}

export const PIN_ITERATIONS = 150_000;

async function pbkdf2(secret: string, salt: Uint8Array, iterations: number, bits = 256): Promise<Uint8Array> {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), "PBKDF2", false, ["deriveBits"]);
  const out = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt as BufferSource, iterations, hash: "SHA-256" }, material, bits);
  return new Uint8Array(out);
}

function equal(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return diff === 0;
}

/** Salted PBKDF2 PIN hash: "pbkdf2$<iter>$<salt>$<hash>$<len>". */
export async function hashPin(pin: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(`${PIN_PREFIX}${pin}`, salt, PIN_ITERATIONS);
  return `pbkdf2$${PIN_ITERATIONS}$${toB64(salt)}$${toB64(hash)}$${pin.length}`;
}

/** Legacy v1 hash (unsalted SHA-256) — only used to verify and upgrade old PINs. */
export async function legacyPinHash(pin: string): Promise<string> {
  return sha256(`${PIN_PREFIX}${pin}`);
}

export function isLegacyPin(stored: string): boolean {
  return !stored.startsWith("pbkdf2$");
}

/** Known PIN length (new hashes only) — lets the keypad auto-submit without counting partial input as a failure. */
export function pinLength(stored: string | null): number | null {
  if (!stored || isLegacyPin(stored)) return null;
  const len = Number(stored.split("$")[4]);
  return Number.isInteger(len) && len >= 4 && len <= 6 ? len : null;
}

export async function verifyPin(pin: string, stored: string): Promise<boolean> {
  if (isLegacyPin(stored)) return equal(await legacyPinHash(pin), stored);
  const [, iter, salt, hash] = stored.split("$");
  const iterations = Number(iter);
  if (!iterations || !salt || !hash) return false;
  const derived = await pbkdf2(`${PIN_PREFIX}${pin}`, fromB64(salt), iterations);
  return equal(toB64(derived), hash);
}

/* ---- Attempt throttling (per device) ---- */

const FAILS = "15y:pin-fails";

interface Fails {
  count: number;
  until: number;
}

function readFails(): Fails {
  try {
    const parsed = JSON.parse(localStorage.getItem(FAILS) ?? "") as Fails;
    return { count: Number(parsed.count) || 0, until: Number(parsed.until) || 0 };
  } catch {
    return { count: 0, until: 0 };
  }
}

/** Milliseconds until the next attempt is allowed (0 = now). */
export function pinWaitMs(now = Date.now()): number {
  return Math.max(0, readFails().until - now);
}

export function pinFailCount(): number {
  return readFails().count;
}

/** After 5 failures: 30 s, then doubling, capped at 15 minutes. */
export function recordPinFailure(now = Date.now()): number {
  const fails = readFails();
  const count = fails.count + 1;
  const wait = count >= 5 ? Math.min(15 * 60_000, 30_000 * 2 ** (count - 5)) : 0;
  localStorage.setItem(FAILS, JSON.stringify({ count, until: wait ? now + wait : 0 }));
  return wait;
}

export function resetPinFailures() {
  localStorage.removeItem(FAILS);
}

/* ---- Cloud vault v2 keys ---- */

export interface VaultKeys {
  id: string;
  auth: string;
  key: CryptoKey;
}

/**
 * v2: one PBKDF2 run (310k) over the passphrase yields 768 bits, split into
 * a public vault id, a write-auth token (server stores only its sha-256) and an AES-GCM key.
 */
export async function vaultKeysV2(phrase: string): Promise<VaultKeys> {
  const normalized = phrase.normalize("NFKC");
  const salt = new TextEncoder().encode("15yil-vault-v2");
  const bits = await pbkdf2(normalized, salt, 310_000, 768);
  const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  const key = await crypto.subtle.importKey("raw", bits.slice(64, 96) as BufferSource, "AES-GCM", false, ["encrypt", "decrypt"]);
  return { id: hex(bits.slice(0, 32)), auth: hex(bits.slice(32, 64)), key };
}
