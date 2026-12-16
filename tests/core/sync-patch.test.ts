import { describe, expect, it } from "vitest";
import { voidLockSyncPatchFromUpdate } from "../../src/void-lock/sync";

describe("Void Lock sync group patch", () => {
  it("copies compatible settings but never copies combination material", () => {
    const patch = voidLockSyncPatchFromUpdate({
      minimumRole: "lover",
      memberNumbers: [4, 8],
      combinationToLock: { type: "pin", value: "111111" } as never,
      onlineTimer: true,
      unlockTime: null
    });
    expect(patch.minimumRole).toBe("lover");
    expect(patch.memberNumbers).toEqual([4, 8]);
    expect(patch.onlineTimer).toBe(true);
    expect(patch.unlockTime).toBeNull();
    expect(patch).not.toHaveProperty("combinationToLock");
    expect(patch).not.toHaveProperty("combination");
  });
});
