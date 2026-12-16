import { describe, expect, it } from "vitest";
import { voidLockBlockedCommand } from "../../src/void-lock/command-rules";

describe("Void Lock command restrictions", () => {
  const base = { hasVoidLock: true, hasVoidLockItem: true, strict: false, canLeave: () => false };
  it("blocks configured lock removal commands only when the lock setting is active", () => {
    expect(voidLockBlockedCommand("/unlock ItemArms", ["/unlock"], base)).toBe("/unlock");
    expect(voidLockBlockedCommand("/unlock ItemArms", [], base)).toBeNull();
  });
  it("blocks outfit changes for outfit seals", () => {
    expect(voidLockBlockedCommand("/outfit 1", [], { ...base, outfitLocked: true })).toBe("/outfit");
  });
  it("applies strict commands and room-exit restrictions", () => {
    expect(voidLockBlockedCommand("/escape", [], { ...base, strict: true })).toBe("/escape");
    expect(voidLockBlockedCommand("/leave", [], { ...base, strict: true })).toBe("/leave");
    expect(voidLockBlockedCommand("/leave", [], { ...base, strict: true, canLeave: () => true })).toBeNull();
  });
  it("allows commands directed at other characters", () => {
    expect(voidLockBlockedCommand("/unlock 1234", [], {
      ...base, strict: true, targetsOther: (target) => target === "1234"
    })).toBeNull();
  });
});
