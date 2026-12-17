import { describe, expect, it } from "vitest";
import { voidLockSanitizeEntry, voidLockSanitizeSynced } from "../../src/void-lock/sanitize";
import { voidLockMaterializeSync } from "../../src/void-lock/sync";
import {
  voidLockApplyPerLockStrictAction,
  voidLockCanLockPerLockStrict,
  voidLockCanMakePerLockStrictPermanent
} from "../../src/void-lock/strict-lock";
import type { VoidLockEntry } from "../../src/void-lock/types";

const entry = (): VoidLockEntry => ({
  item: { name: "TestSeal" },
  owner: 25,
  placedAt: 1_700_000_000_000,
  soleKey: true,
  strict: true
});

describe("holder-locked per-lock Strict Mode", () => {
  it("only lets the sole holder lock an enabled per-lock Strict Mode", () => {
    const value = entry();
    expect(voidLockCanLockPerLockStrict(value, 25)).toBe(true);
    expect(voidLockCanLockPerLockStrict(value, 10)).toBe(false);
    expect(voidLockCanLockPerLockStrict({ ...value, soleKey: false }, 25)).toBe(false);
    expect(voidLockCanLockPerLockStrict({ ...value, strict: false }, 25)).toBe(false);
  });

  it("locks Strict Mode to the holder and refuses a second lock request", () => {
    const value = entry();
    expect(voidLockApplyPerLockStrictAction(value, 25, "Holder", "lock")).toBe(true);
    expect(value.strictLockedBy).toBe(25);
    expect(value.strictLockedByName).toBe("Holder");
    expect(voidLockCanLockPerLockStrict(value, 25)).toBe(false);
    expect(voidLockApplyPerLockStrictAction(value, 25, "Holder", "lock")).toBe(false);
  });

  it("requires the lock step to happen before permanent Strict Mode", () => {
    const value = entry();
    expect(voidLockCanMakePerLockStrictPermanent(value, 25)).toBe(false);
    expect(voidLockApplyPerLockStrictAction(value, 25, "Holder", "permanent")).toBe(false);
    expect(voidLockApplyPerLockStrictAction(value, 25, "Holder", "lock")).toBe(true);
    expect(voidLockCanMakePerLockStrictPermanent(value, 25)).toBe(true);
  });

  it("requires the same holder for the second confirmation and records permanence", () => {
    const value = entry();
    expect(voidLockApplyPerLockStrictAction(value, 25, "Holder", "lock")).toBe(true);
    expect(voidLockCanMakePerLockStrictPermanent(value, 10)).toBe(false);
    expect(voidLockApplyPerLockStrictAction(value, 10, "Other", "permanent")).toBe(false);
    expect(voidLockApplyPerLockStrictAction(value, 25, "Holder", "permanent")).toBe(true);
    expect(value.strictPermanent).toBe(true);
    expect(voidLockApplyPerLockStrictAction(value, 25, "Holder", "permanent")).toBe(false);
  });

  it("persists lock-holder and permanent flags only on the owning lock", () => {
    const value = entry();
    voidLockApplyPerLockStrictAction(value, 25, "Holder", "lock");
    voidLockApplyPerLockStrictAction(value, 25, "Holder", "permanent");
    const safe = voidLockSanitizeEntry(value);
    expect(safe?.strictLockedBy).toBe(25);
    expect(safe?.strictLockedByName).toBe("Holder");
    expect(safe?.strictPermanent).toBe(true);
  });

  it("does not copy per-lock strict lock or permanent flags through settings sync", () => {
    const value = entry();
    voidLockApplyPerLockStrictAction(value, 25, "Holder", "lock");
    voidLockApplyPerLockStrictAction(value, 25, "Holder", "permanent");
    const synced = voidLockSanitizeSynced([{
      groups: ["ItemArms"],
      strict: true,
      strictLockedBy: 25,
      strictLockedByName: "Holder",
      strictPermanent: true
    }]);
    const syncedRecord = synced[0] as unknown as Record<string, unknown>;
    expect(syncedRecord.strictLockedBy).toBeUndefined();
    expect(syncedRecord.strictPermanent).toBeUndefined();
    const materialized = voidLockMaterializeSync(synced, "ItemArms", value);
    expect(materialized.strictLockedBy).toBe(25);
    expect(materialized.strictPermanent).toBe(true);
  });

  it("rejects a locked-by identity that is not the recorded holder", () => {
    const safe = voidLockSanitizeEntry({
      ...entry(),
      strictLockedBy: 99,
      strictLockedByName: "Unrelated",
      strictPermanent: true
    });
    expect(safe?.strictLockedBy).toBeUndefined();
    expect(safe?.strictPermanent).toBeUndefined();
  });
});
