import { describe, expect, it } from "vitest";
import { voidLockCanMakePermanent, voidLockCanSetPermanent, voidLockCanUnlockStrict, voidLockStrictBlock, voidLockStrictMinimumEndsAt } from "../../src/void-lock/strict";

const day = 24 * 60 * 60_000;
const ctx = { self: 10, now: 10 * day, wearsLocks: false, isOwner: (id: number) => id === 20, isFullOwner: (id: number) => id === 20 };

describe("Void Lock strict mode", () => {
  it("enforces the seven day minimum and unlock order", () => {
    const state = { strict: true, strictSince: 5 * day };
    expect(voidLockStrictMinimumEndsAt(state)).toBe(12 * day);
    expect(voidLockStrictBlock(state, ctx)).toBe("minimum");
    expect(voidLockStrictBlock(state, { ...ctx, now: 13 * day })).toBeNull();
  });
  it("does not allow wearer release while a permanent marker is active", () => {
    expect(voidLockStrictBlock({ strict: true, strictPermanent: true }, ctx)).toBe("permanent");
    expect(voidLockCanMakePermanent({ strict: true })).toBe(true);
  });
  it("preserves owner-forced and keyholder-locked states", () => {
    expect(voidLockStrictBlock({ strict: true, strictBy: 20 }, ctx)).toBe("forced");
    expect(voidLockStrictBlock({ strict: true, strictLockedBy: 30 }, ctx)).toBe("locked");
    expect(voidLockCanUnlockStrict({ strict: true, strictLockedBy: 30 }, 30, ctx)).toBe(true);
  });
  it("only lets the full owner change permanent strict", () => {
    expect(voidLockCanSetPermanent({ strict: true }, true, 20, ctx)).toBe(true);
    expect(voidLockCanSetPermanent({ strict: true }, true, 10, ctx)).toBe(false);
  });
});
