import { describe, expect, it } from "vitest";
import { VOID_LOCK_IDENTITY } from "../../src/void-lock/config";
import { voidLockDecodeBeep, voidLockEncodeBeep } from "../../src/void-lock/protocol";

describe("sibling mod collision isolation", () => {
  it("keeps all public identifiers distinct", () => {
    expect(VOID_LOCK_IDENTITY.sdkName).toBe("Void Lock");
    expect(VOID_LOCK_IDENTITY.storageKey).toBe("VOID_LOCK");
    expect(VOID_LOCK_IDENTITY.assetName).toBe("VoidLock");
    expect(VOID_LOCK_IDENTITY.strictMarker).toBe("VoidLockStrict");
    expect(VOID_LOCK_IDENTITY.protocolKey).toBe("VOID_LOCK");
    expect(VOID_LOCK_IDENTITY.settingsScreen).toBe("VoidLockSettings");
    expect(VOID_LOCK_IDENTITY.inspectScreen).toBe("VoidLockInspect");
  });
  it("does not consume another addon's hidden beep payload", () => {
    const payload = JSON.stringify({ mod: "Divine Padlock", kind: "request", id: "x", name: "ping" });
    expect(voidLockDecodeBeep(payload)).toBeNull();
    expect(voidLockDecodeBeep(voidLockEncodeBeep({ name: "ping" }))).not.toBeNull();
  });
  it("does not export unqualified compatibility globals", () => {
    expect(Object.keys(VOID_LOCK_IDENTITY).filter((key) => /divine|ultimate|lucy/i.test(key))).toEqual([]);
  });
});
