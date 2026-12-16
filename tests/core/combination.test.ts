import { describe, expect, it } from "vitest";
import { VoidLockAttemptLimiter, voidLockIsStrictCombination, voidLockIsValidCombination, voidLockSanitizeAttempts } from "../../src/void-lock/combination";

describe("Void Lock combinations", () => {
  it("validates six digit PINs and bounded passwords", () => {
    expect(voidLockIsValidCombination("pin", "123456")).toBe(true);
    expect(voidLockIsValidCombination("pin", "12345")).toBe(false);
    expect(voidLockIsValidCombination("pin", "12a456")).toBe(false);
    expect(voidLockIsValidCombination("password", "key!")).toBe(true);
    expect(voidLockIsValidCombination("password", "no spaces")).toBe(false);
    expect(voidLockIsValidCombination("password", "a".repeat(26))).toBe(false);
  });
  it("requires a long password in strict mode", () => {
    expect(voidLockIsStrictCombination("password", "longpass")).toBe(true);
    expect(voidLockIsStrictCombination("pin", "12345678")).toBe(false);
    expect(voidLockIsStrictCombination("password", "short")).toBe(false);
  });
  it("locks after five failures and clears attempts on success", () => {
    let now = 1000;
    const state = {};
    const limiter = new VoidLockAttemptLimiter(state, () => now);
    for (let i = 0; i < 5; i++) limiter.recordFailure(42);
    expect(limiter.isBlocked(42)).toBe(true);
    now += 60_001;
    expect(limiter.isBlocked(42)).toBe(false);
    limiter.recordSuccess(42);
    expect(state).toEqual({});
  });
  it("sanitizes untrusted attempt state", () => {
    expect(voidLockSanitizeAttempts({ "9": { failures: 99, windowAt: 10, blockedUntil: 20 }, nope: {} })["9"]?.failures).toBe(5);
    expect(Object.keys(voidLockSanitizeAttempts({ nope: {} }))).toHaveLength(0);
  });
});
