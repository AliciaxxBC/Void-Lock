import { describe, expect, it } from "vitest";
import { voidLockCopyProfileName, voidLockSanitizeProfile, voidLockWithProfile } from "../../src/void-lock/profiles";

describe("Void Lock profiles", () => {
  it("copies without overwriting names", () => {
    expect(voidLockCopyProfileName("Travel", ["Travel", "Travel (2)"])).toBe("Travel (3)");
  });
  it("updates an existing profile immutably", () => {
    const first = { name: "Main", minimumRole: "friend" as const };
    const next = voidLockWithProfile([first], { name: "Main", minimumRole: "owner" }, "Main");
    expect(next?.[0]?.minimumRole).toBe("owner");
    expect(first.minimumRole).toBe("friend");
  });
  it("rejects malformed profiles", () => {
    expect(voidLockSanitizeProfile({ name: "", minimumRole: "root" })).toBeNull();
  });
});
