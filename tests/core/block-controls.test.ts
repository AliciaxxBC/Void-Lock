import { describe, expect, it } from "vitest";
import { voidLockBlockDecision, voidLockBlockIsDisabled, voidLockSetBlockControl } from "../../src/void-lock/block-controls";
import { createVoidLockStorage } from "../../src/void-lock/types";

describe("Void Lock block control permissions", () => {
  const empty = { self: false, friend: false, whitelist: false, family: false, lover: false, owner: false };
  it("allows the wearer, requires consent for lower-trust relationships and denies strangers", () => {
    expect(voidLockBlockDecision("bcx", { ...empty, self: true }, true)).toBe("allow");
    expect(voidLockBlockDecision("deaf", { ...empty, friend: true }, false)).toBe("consent");
    expect(voidLockBlockDecision("bcx", empty, false)).toBe("deny");
    expect(voidLockBlockDecision("garble", { ...empty, lover: true }, false)).toBe("allow");
  });
  it("keeps the active setting and attribution separate", () => {
    const storage = createVoidLockStorage("test");
    voidLockSetBlockControl(storage, "deaf", true, 12, "Keyholder");
    expect(voidLockBlockIsDisabled(storage, "deaf")).toBe(true);
    expect(storage.blockedBy?.deaf?.member).toBe(12);
    voidLockSetBlockControl(storage, "deaf", false, 12, "Keyholder");
    expect(voidLockBlockIsDisabled(storage, "deaf")).toBe(false);
    expect(storage.blockedBy?.deaf).toBeUndefined();
  });
});
