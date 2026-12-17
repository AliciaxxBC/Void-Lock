import { describe, expect, it } from "vitest";
import { createVoidLockStorage } from "../../src/void-lock/types";
import {
  VOID_LOCK_SAFEWORD_HOOKS,
  voidLockClearForSafeword,
  voidLockRunSafewordRelease
} from "../../src/void-lock/safeword";

function lockedState() {
  const state = createVoidLockStorage("test");
  state.enabled = true;
  state.locks.ItemArms = {
    item: { name: "TestSeal" },
    owner: 25,
    placedAt: 1_700_000_000_000,
    soleKey: true,
    strict: true,
    strictLockedBy: 25,
    strictLockedByName: "Holder",
    strictPermanent: true
  };
  state.synced = [{ groups: ["ItemArms"], minimumRole: "public" }];
  state.attempts["25"] = { failures: 2, windowAt: 1, blockedUntil: 2 };
  state.strict = true;
  state.strictSince = 1;
  state.strictBy = 25;
  state.strictByName = "Holder";
  state.strictPermanent = true;
  state.strictLockedBy = 25;
  state.strictLockedByName = "Holder";
  state.allowStrictLock = true;
  return state;
}

describe("Void Lock safeword release", () => {
  it("keeps the existing Bondage Club release hook names registered", () => {
    expect(VOID_LOCK_SAFEWORD_HOOKS).toEqual([
      "ChatRoomSafewordRevert",
      "ChatRoomSafewordRelease"
    ]);
  });

  it.each([...VOID_LOCK_SAFEWORD_HOOKS])(
    "%s clears Void Lock state before allowing the game's release hook to run",
    (hookName) => {
      const state = lockedState();
      const order: string[] = [];
      const result = voidLockRunSafewordRelease(
        state,
        () => {
          order.push("clear-marker");
          expect(state.locks).toEqual({});
          expect(state.strict).toBeUndefined();
          expect(state.strictPermanent).toBeUndefined();
          expect(state.strictLockedBy).toBeUndefined();
        },
        () => {
          order.push("game-release");
          expect(state.synced).toEqual([]);
          expect(state.attempts).toEqual({});
          return hookName;
        }
      );
      expect(result).toBe(hookName);
      expect(order).toEqual(["clear-marker", "game-release"]);
      expect(state.log[state.log.length - 1]?.kind).toBe("safeword_cleared");
    }
  );

  it("clears every holder and strict restriction and is idempotent across both hooks", () => {
    const state = lockedState();
    expect(voidLockClearForSafeword(state)).toBe(true);
    expect(voidLockClearForSafeword(state)).toBe(false);
    expect(state.locks).toEqual({});
    expect(state.synced).toEqual([]);
    expect(state.attempts).toEqual({});
    expect(state.strict).toBeUndefined();
    expect(state.strictSince).toBeUndefined();
    expect(state.strictBy).toBeUndefined();
    expect(state.strictByName).toBeUndefined();
    expect(state.strictPermanent).toBeUndefined();
    expect(state.strictLockedBy).toBeUndefined();
    expect(state.strictLockedByName).toBeUndefined();
    expect(state.allowStrictLock).toBeUndefined();
  });

  it("still lets the original game hook return normally when there is no Void Lock state", () => {
    const state = createVoidLockStorage("test");
    expect(voidLockRunSafewordRelease(state, () => undefined, () => "released")).toBe("released");
  });
});
