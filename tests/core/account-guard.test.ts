import { describe, expect, it } from "vitest";
import { voidLockGuardAccountUpdate } from "../../src/void-lock/account-guard";

describe("Void Lock account update guard", () => {
  it("preserves only the Void Lock storage entry in an extension settings update", () => {
    const data = { ExtensionSettings: { other: "keep" }, OnlineSharedSettings: {} };
    const result = voidLockGuardAccountUpdate(data, {
      key: "VOID_LOCK", saved: { enabled: true }, markKey: "VoidLockStrict", permanent: false
    });
    expect(result.saveEdited).toBe(true);
    expect(data.ExtensionSettings).toEqual({ other: "keep", VOID_LOCK: { enabled: true } });
  });
  it("preserves the independent permanent marker", () => {
    const data = { ExtensionSettings: {}, OnlineSharedSettings: {} };
    const result = voidLockGuardAccountUpdate(data, {
      key: "VOID_LOCK", saved: null, markKey: "VoidLockStrict", permanent: true, markValue: true
    });
    expect(result.markDropped).toBe(true);
    expect(data.OnlineSharedSettings).toEqual({ VoidLockStrict: true });
  });
});
