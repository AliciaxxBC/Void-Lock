import type { VoidLockCombination, VoidLockCombinationType } from "./types";
import { VOID_LOCK_LIMITS } from "./config";

const PBKDF2_ITERATIONS = 600_000;
const encoder = new TextEncoder();
const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

function fromHex(value: string): Uint8Array {
  if (!/^(?:[0-9a-f]{2})+$/i.test(value)) throw new Error("Invalid digest encoding");
  const out = new Uint8Array(value.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(value.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function voidLockIsCombinationType(value: unknown): value is VoidLockCombinationType {
  return value === "pin" || value === "password";
}

export function voidLockIsValidCombination(type: VoidLockCombinationType, value: string): boolean {
  if (type === "pin") return /^\d{6}$/.test(value);
  return value.length >= VOID_LOCK_LIMITS.passwordMin && value.length <= VOID_LOCK_LIMITS.passwordMax &&
    /^[a-zA-Z0-9!@#$%^&*]+$/.test(value);
}

export function voidLockIsStrictCombination(type: VoidLockCombinationType, value: string): boolean {
  return type === "password" && value.length >= VOID_LOCK_LIMITS.strictPasswordMin;
}

export async function voidLockCreateCombination(type: VoidLockCombinationType, value: string, cryptoApi: Crypto = globalThis.crypto): Promise<VoidLockCombination> {
  if (!voidLockIsValidCombination(type, value)) throw new Error("Combination does not meet the selected format");
  const salt = cryptoApi.getRandomValues(new Uint8Array(16));
  const key = await cryptoApi.subtle.importKey("raw", encoder.encode(value), "PBKDF2", false, ["deriveBits"]);
  const bits = await cryptoApi.subtle.deriveBits(
    { name: "PBKDF2", salt: toArrayBuffer(salt), iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    key,
    256
  );
  return { type, salt: toHex(salt), hash: toHex(new Uint8Array(bits)), iterations: PBKDF2_ITERATIONS };
}

export async function voidLockVerifyCombination(stored: VoidLockCombination, value: string, cryptoApi: Crypto = globalThis.crypto): Promise<boolean> {
  if (!value || typeof stored?.salt !== "string" || typeof stored.hash !== "string" ||
      !Number.isInteger(stored.iterations) || stored.iterations < 100_000 || stored.iterations > 1_000_000) return false;
  let salt: Uint8Array, expected: Uint8Array;
  try { salt = fromHex(stored.salt); expected = fromHex(stored.hash); } catch { return false; }
  const key = await cryptoApi.subtle.importKey("raw", encoder.encode(value), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await cryptoApi.subtle.deriveBits(
    { name: "PBKDF2", salt: toArrayBuffer(salt), iterations: stored.iterations, hash: "SHA-256" }, key, expected.length * 8
  ));
  if (bits.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < bits.length; i++) difference |= bits[i]! ^ expected[i]!;
  return difference === 0;
}

export interface VoidLockAttemptRecord { failures: number; windowAt: number; blockedUntil: number }

export class VoidLockAttemptLimiter {
  constructor(
    private readonly state: Record<string, VoidLockAttemptRecord>,
    private readonly now: () => number,
    private readonly changed: () => void = () => undefined
  ) {}

  isBlocked(member: number): boolean {
    const item = this.state[String(member)];
    return !!item && item.blockedUntil > this.now();
  }

  blockedFor(member: number): number {
    return Math.max(0, (this.state[String(member)]?.blockedUntil ?? 0) - this.now());
  }

  recordSuccess(member: number): void {
    delete this.state[String(member)];
    this.changed();
  }

  recordFailure(member: number): void {
    const key = String(member), now = this.now();
    const previous = this.state[key];
    const record = previous && now - previous.windowAt < 60_000
      ? previous
      : { failures: 0, windowAt: now, blockedUntil: 0 };
    record.failures++;
    if (record.failures >= 5) {
      const previousLock = previous && previous.blockedUntil > previous.windowAt
        ? Math.max(60_000, previous.blockedUntil - previous.windowAt)
        : 0;
      const duration = previousLock === 0
        ? 60_000
        : Math.min(24 * 60 * 60_000, previousLock * 2);
      record.blockedUntil = now + duration;
      record.windowAt = now;
      record.failures = 0;
    }
    this.state[key] = record;
    this.changed();
  }
}

export function voidLockSanitizeAttempts(raw: unknown): Record<string, VoidLockAttemptRecord> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
  const out: Record<string, VoidLockAttemptRecord> = {};
  for (const [member, value] of Object.entries(raw as Record<string, unknown>).slice(0, 500)) {
    if (!/^\d+$/.test(member) || typeof value !== "object" || value === null) continue;
    const v = value as Record<string, unknown>;
    if (Number.isInteger(v.failures) && typeof v.windowAt === "number" && Number.isFinite(v.windowAt) &&
        typeof v.blockedUntil === "number" && Number.isFinite(v.blockedUntil)) {
      out[member] = {
        failures: Math.max(0, Math.min(5, v.failures as number)),
        windowAt: v.windowAt,
        blockedUntil: Math.max(0, v.blockedUntil)
      };
    }
  }
  return out;
}
