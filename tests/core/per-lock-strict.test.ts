import { describe, expect, it } from "vitest";
import { voidLockSanitizeEntry, voidLockSanitizeLocks, voidLockSanitizeSynced } from "../../src/void-lock/sanitize";
import { voidLockSanitizePublicSnapshot } from "../../src/void-lock/snapshot";
import { voidLockSanitizeUpdate, type VoidLockUpdateContext } from "../../src/void-lock/updates";
import { voidLockMaterializeSync, voidLockSyncPatchFromUpdate } from "../../src/void-lock/sync";
import type { VoidLockEntry } from "../../src/void-lock/types";

const base: VoidLockEntry = {
  item: { name: "TestSeal" },
  owner: 42,
  placedAt: 1_700_000_000_000
};

const context = (overrides: Partial<VoidLockUpdateContext> = {}): VoidLockUpdateContext => ({
  authorised: true,
  strict: false,
  current: { baseLock: "ExclusivePadlock", minimumRole: "public", soleKey: false, strict: false },
  self: true,
  placer: true,
  owner: false,
  loverPair: false,
  hasLovers: false,
  owned: false,
  canSetRole: () => true,
  soleKeyPermission: "allowed",
  strictPermission: "allowed",
  ...overrides
});

describe("per-lock Strict Mode", () => {
  it("persists only a boolean strict flag in private and public lock snapshots", () => {
    expect(voidLockSanitizeEntry({ ...base, strict: true })?.strict).toBe(true);
    expect(voidLockSanitizeEntry({ ...base, strict: "true" })?.strict).toBeUndefined();
    expect(voidLockSanitizeLocks({ ItemArms: { ...base, strict: true } }).ItemArms?.strict).toBe(true);

    const snapshot = voidLockSanitizePublicSnapshot({
      locks: { ItemArms: { ...base, strict: true } },
      remoteMembers: [],
      log: []
    });
    expect(snapshot?.locks?.ItemArms?.strict).toBe(true);
  });

  it("allows the wearer to enable and disable per-lock Strict Mode", () => {
    const enabled = voidLockSanitizeUpdate({ strict: true }, context());
    expect(enabled.valid && enabled.data.strict).toBe(true);

    const disabled = voidLockSanitizeUpdate({ strict: false }, context({
      current: { ...context().current, strict: true }
    }));
    expect(disabled.valid && disabled.data.strict).toBe(false);
  });

  it("requires wearer-side consent for the recorded holder to enable Strict Mode remotely", () => {
    const requested = voidLockSanitizeUpdate({ strict: true }, context({
      self: false,
      strictPermission: "consent"
    }));
    expect(requested.valid).toBe(true);
    if (requested.valid) {
      expect(requested.strictConsent).toBe(true);
      expect(requested.data.strict).toBeUndefined();
    }

    const accepted = voidLockSanitizeUpdate({ strict: true }, context({
      self: false,
      strictPermission: "allowed"
    }));
    expect(accepted.valid && accepted.data.strict).toBe(true);
  });

  it("rejects strict changes from remote members who are not the recorded holder", () => {
    expect(voidLockSanitizeUpdate({ strict: true }, context({
      self: false,
      strictPermission: "denied"
    })).valid).toBe(false);
    expect(voidLockSanitizeUpdate({ strict: false }, context({
      self: false,
      strictPermission: "consent",
      current: { ...context().current, strict: true }
    })).valid).toBe(false);
  });

  it("keeps per-lock Strict Mode independent from multi-lock settings sync", () => {
    const sync = voidLockSanitizeSynced([{ groups: ["ItemArms", "ItemLegs"], strict: true }]);
    expect((sync[0] as unknown as Record<string, unknown>)?.strict).toBeUndefined();

    const materialized = voidLockMaterializeSync(sync, "ItemArms", { ...base, strict: true });
    expect(materialized.strict).toBe(true);
    expect(Object.hasOwn(voidLockSyncPatchFromUpdate({ strict: false }), "strict")).toBe(false);
  });
});
