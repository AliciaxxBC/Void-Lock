import { describe, expect, it } from "vitest";
import { VOID_LOCK_IDENTITY } from "../../src/void-lock/config";

describe("Void Lock identity isolation", () => {
  const unrelatedIdentities = [
    { name: "Divine Padlock", storageKey: "DIVINE_PADLOCK", assetName: "DivinePadlock", strictMarker: "DivinePadlockStrict", cssPrefix: "dp-" },
    { name: "Lucy Lock", storageKey: "LUCY_LOCK", assetName: "LucyLock", strictMarker: "LucyLockStrict", cssPrefix: "lucy-" }
  ];
  it("uses only the separately requested Void Lock identifiers", () => {
    expect(VOID_LOCK_IDENTITY.name).toBe("Void Lock");
    expect(VOID_LOCK_IDENTITY.storageKey).toBe("VOID_LOCK");
    expect(VOID_LOCK_IDENTITY.assetName).toBe("VoidLock");
    expect(VOID_LOCK_IDENTITY.strictMarker).toBe("VoidLockStrict");
  });
  it("does not share identity with the sibling addons", () => {
    for (const other of unrelatedIdentities) {
      expect(VOID_LOCK_IDENTITY.name).not.toBe(other.name);
      expect(VOID_LOCK_IDENTITY.storageKey).not.toBe(other.storageKey);
      expect(VOID_LOCK_IDENTITY.assetName).not.toBe(other.assetName);
      expect(VOID_LOCK_IDENTITY.strictMarker).not.toBe(other.strictMarker);
    }
  });
  it("keeps all Void Lock namespace values unique", () => {
    const values = [
      VOID_LOCK_IDENTITY.name,
      VOID_LOCK_IDENTITY.storageKey,
      VOID_LOCK_IDENTITY.assetName,
      VOID_LOCK_IDENTITY.strictMarker
    ];
    expect(new Set(values).size).toBe(values.length);
  });
});
