import { afterEach, describe, expect, it, vi } from "vitest";
import { VOID_LOCK_IDENTITY } from "../../src/void-lock/config";
import { voidLockLoadStorage, voidLockSaveStorage, voidLockState } from "../../src/void-lock/storage";

describe("co-load storage isolation", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it("loads and saves only the VOID_LOCK extension key", () => {
    const divine = { sentinel: "leave untouched" };
    const lucy = { sentinel: "also untouched" };
    const settings = {
      DIVINE_PADLOCK: divine,
      LucyLock: lucy,
      [VOID_LOCK_IDENTITY.storageKey]: { enabled: true, locks: {} }
    };
    vi.stubGlobal("Player", { ExtensionSettings: settings, MemberNumber: 1 });
    voidLockLoadStorage();
    voidLockState.enabled = false;
    voidLockSaveStorage();
    expect(settings.DIVINE_PADLOCK).toBe(divine);
    expect(settings.LucyLock).toBe(lucy);
    expect(settings[VOID_LOCK_IDENTITY.storageKey]).toBeDefined();
    expect(VOID_LOCK_IDENTITY.storageKey).toBe("VOID_LOCK");
  });
});
