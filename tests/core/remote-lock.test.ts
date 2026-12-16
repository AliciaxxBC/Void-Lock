import { describe, expect, it } from "vitest";
import { voidLockCanApplyRemoteLock, voidLockRemoteLockBinds, voidLockSanitizeRemoteLock } from "../../src/void-lock/remote-lock";

describe("Void Lock remote lock permissions", () => {
  const owner = (member: number) => member === 7;
  it("only lets the owner manage the remote role lock", () => {
    expect(voidLockCanApplyRemoteLock("enable", {}, 7, owner)).toBe(true);
    expect(voidLockCanApplyRemoteLock("enable", {}, 8, owner)).toBe(false);
  });
  it("keeps an owner-bound remote lock from being silently replaced", () => {
    const state = { lockedBy: 7 };
    expect(voidLockRemoteLockBinds(state, owner)).toBe(true);
    expect(voidLockCanApplyRemoteLock("lock", state, 7, owner)).toBe(false);
  });
  it("validates remote lock identity and strips invalid names", () => {
    expect(voidLockSanitizeRemoteLock({ lockedBy: 7, lockedByName: "Owner" })).toEqual({ lockedBy: 7, lockedByName: "Owner" });
    expect(voidLockSanitizeRemoteLock({ lockedBy: -1, lockedByName: "Owner" })).toEqual({});
    expect(voidLockSanitizeRemoteLock({ lockedBy: 7, lockedByName: " ".repeat(2) })).toEqual({ lockedBy: 7 });
  });
});
