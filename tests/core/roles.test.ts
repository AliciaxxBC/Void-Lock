import { describe, expect, it } from "vitest";
import {
  voidLockCanHoldKey, voidLockCanPut, voidLockSoleKeyPermission,
  voidLockMinimumRoleForBaseLock, voidLockAllowsMemberNumbers
} from "../../src/void-lock/roles";

const rel = { self: false, friend: false, whitelist: false, family: false, lover: false, owner: false };

describe("Void Lock permissions", () => {
  it("uses the ordered relationship ladder", () => {
    expect(voidLockCanHoldKey("friend", { ...rel, friend: true })).toBe(true);
    expect(voidLockCanHoldKey("whitelist", { ...rel, friend: true })).toBe(false);
    expect(voidLockCanHoldKey("owner", { ...rel, owner: true })).toBe(true);
  });
  it("never grants a key to the wearer by relationship role", () => {
    expect(voidLockCanHoldKey("public", { ...rel, self: true })).toBe(false);
  });
  it("allows opt-in self placement but does not make self a keyholder", () => {
    expect(voidLockCanPut("public", { ...rel, self: true })).toBe(true);
    expect(voidLockCanHoldKey("owner", { ...rel, self: true, owner: true })).toBe(false);
  });
  it("requires wearer consent for a sole key outside trusted ranks", () => {
    expect(voidLockSoleKeyPermission({ ...rel, friend: true }, true)).toBe("consent");
    expect(voidLockSoleKeyPermission({ ...rel, whitelist: true }, true)).toBe("allowed");
    expect(voidLockSoleKeyPermission({ ...rel, owner: true }, false)).toBe("denied");
  });
  it("maps base lock types to minimum roles and member-number support", () => {
    expect(voidLockMinimumRoleForBaseLock("OwnerPadlock")).toBe("owner");
    expect(voidLockMinimumRoleForBaseLock("LoversPadlock")).toBe("lover");
    expect(voidLockAllowsMemberNumbers("ExclusivePadlock")).toBe(true);
    expect(voidLockAllowsMemberNumbers("OwnerPadlock")).toBe(false);
  });
});
