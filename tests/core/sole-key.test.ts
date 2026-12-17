import { describe, expect, it } from "vitest";
import {
  voidLockCanGrantSingleKey,
  voidLockGrantSingleKey,
  voidLockHolderMember,
  voidLockHolderOnlyAllowsUnlock,
  voidLockAllowsCombinationUnlock,
  voidLockSingleKeyAccepted
} from "../../src/void-lock/sole-key";

describe("Void Lock single-key request validation", () => {
  const entry = () => ({ owner: 11, soleKey: false, memberNumbers: [12, 13] });
  const context = (overrides: Record<string, unknown> = {}) => ({
    wearerMember: 10,
    targetMember: 10,
    senderMember: 11,
    senderCharacterMember: 11,
    senderIsPlayer: false,
    senderHasKey: true,
    ...overrides
  });

  it("accepts only a request from a verified remote character who currently holds a key", () => {
    expect(voidLockCanGrantSingleKey(entry(), context())).toBe(true);
    expect(voidLockCanGrantSingleKey(entry(), context({ senderHasKey: false }))).toBe(false);
  });

  it("rejects a mismatched target or sender identity", () => {
    expect(voidLockCanGrantSingleKey(entry(), context({ targetMember: 99 }))).toBe(false);
    expect(voidLockCanGrantSingleKey(entry(), context({ senderCharacterMember: 12 }))).toBe(false);
    expect(voidLockCanGrantSingleKey(entry(), context({ senderMember: 10 }))).toBe(false);
    expect(voidLockCanGrantSingleKey(entry(), context({ senderIsPlayer: true }))).toBe(false);
  });

  it("does not grant a second request after single-key mode is already active", () => {
    expect(voidLockCanGrantSingleKey({ soleKey: true }, context())).toBe(false);
  });

  it("assigns the accepted requester as the one keyholder and clears explicit extra members", () => {
    const value = entry();
    expect(voidLockGrantSingleKey(value, 12)).toBe(true);
    expect(value).toEqual({ owner: 12, soleKey: true, memberNumbers: [] });
  });

  it("uses the same recorded holder identity for the lock and every unlock check", () => {
    const value = { owner: 12, soleKey: true };
    expect(voidLockHolderMember(value)).toBe(12);
    expect(voidLockHolderOnlyAllowsUnlock(value, 12)).toBe(true);
    expect(voidLockHolderOnlyAllowsUnlock(value, 10)).toBe(false);
    expect(voidLockHolderOnlyAllowsUnlock(value, 20)).toBe(false);
  });

  it("does not allow combination codes to bypass the sole-key holder", () => {
    expect(voidLockAllowsCombinationUnlock({ soleKey: true })).toBe(false);
    expect(voidLockAllowsCombinationUnlock({ soleKey: false })).toBe(true);
    expect(voidLockAllowsCombinationUnlock({})).toBe(true);
    expect(voidLockHolderOnlyAllowsUnlock({ owner: 12, strict: true }, 12)).toBe(true);
    expect(voidLockHolderOnlyAllowsUnlock({ owner: 12, strict: true }, 10)).toBe(false);
    expect(voidLockAllowsCombinationUnlock({ strict: true })).toBe(false);
  });

  it("requires an explicit acceptance; timeout, decline, and absent replies are not consent", () => {
    expect(voidLockSingleKeyAccepted({ accepted: true })).toBe(true);
    expect(voidLockSingleKeyAccepted({ accepted: false })).toBe(false);
    expect(voidLockSingleKeyAccepted({})).toBe(false);
    expect(voidLockSingleKeyAccepted(undefined)).toBe(false);
  });
});
