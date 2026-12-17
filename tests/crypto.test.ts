import { beforeEach, describe, expect, it } from "vitest";
import { fromB64, hashPin, isLegacyPin, legacyPinHash, pinLength, pinWaitMs, recordPinFailure, resetPinFailures, toB64, vaultKeysV2, verifyPin } from "@/lib/life/crypto";

describe("PIN hashing", () => {
  beforeEach(() => resetPinFailures());

  it("is salted, verifiable and records length", async () => {
    const a = await hashPin("4821");
    const b = await hashPin("4821");
    expect(a).not.toBe(b);
    expect(a.startsWith("pbkdf2$")).toBe(true);
    expect(await verifyPin("4821", a)).toBe(true);
    expect(await verifyPin("4822", a)).toBe(false);
    expect(pinLength(a)).toBe(4);
  });

  it("still accepts legacy unsalted hashes", async () => {
    const legacy = await legacyPinHash("1234");
    expect(isLegacyPin(legacy)).toBe(true);
    expect(await verifyPin("1234", legacy)).toBe(true);
    expect(await verifyPin("0000", legacy)).toBe(false);
  });

  it("throttles after 5 failures", () => {
    const now = 1_000_000;
    for (let i = 0; i < 4; i += 1) recordPinFailure(now);
    expect(pinWaitMs(now)).toBe(0);
    recordPinFailure(now);
    expect(pinWaitMs(now)).toBeGreaterThanOrEqual(30_000);
  });
});

describe("vault keys v2", () => {
  it("are deterministic per passphrase and separate id/auth/key", async () => {
    const a = await vaultKeysV2("tog'dagi uy 2026 bahor");
    const b = await vaultKeysV2("tog'dagi uy 2026 bahor");
    const c = await vaultKeysV2("boshqa ibora 2026 kuz");
    expect(a.id).toBe(b.id);
    expect(a.auth).toBe(b.auth);
    expect(a.id).not.toBe(a.auth);
    expect(a.id).not.toBe(c.id);
    expect(a.id).toMatch(/^[0-9a-f]{64}$/);

    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode("Bugun yaxshi kun edi");
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, a.key, plain));
    const back = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, b.key, cipher);
    expect(new TextDecoder().decode(back)).toBe("Bugun yaxshi kun edi");
    await expect(crypto.subtle.decrypt({ name: "AES-GCM", iv }, c.key, cipher)).rejects.toBeTruthy();
  });

  it("base64 round trip", () => {
    const bytes = crypto.getRandomValues(new Uint8Array(1000));
    expect([...fromB64(toB64(bytes))]).toEqual([...bytes]);
  });
});
