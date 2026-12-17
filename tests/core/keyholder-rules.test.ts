import { describe, expect, it } from "vitest";
import {
  voidLockKeyholderRequesterAllowed,
  voidLockKeyholderRequestCanBeShown,
  voidLockKeyholderRequestExpired,
  voidLockKeyholderRequestTargetIsValid,
  voidLockSoleKeyMatches
} from "../../src/void-lock/keyholder-rules";
import type { VoidLockEntry, VoidLockKeyholderRequest } from "../../src/void-lock/types";

const baseRequest: VoidLockKeyholderRequest = {
  id: "request-12345678",
  action: "single-key",
  status: "pending",
  requester: 101,
  requesterName: "Locker",
  requestedAt: 1_000,
  expiresAt: 21_000
};

describe("Void Lock keyholder consent rules", () => {
  it("only lets the original lock placer request the key for that wearer", () => {
    expect(voidLockKeyholderRequestTargetIsValid(202, 202, 101, 101)).toBe(true);
    expect(voidLockKeyholderRequestTargetIsValid(202, 202, 303, 101)).toBe(false);
    expect(voidLockKeyholderRequestTargetIsValid(999, 202, 101, 101)).toBe(false);
    expect(voidLockKeyholderRequestTargetIsValid(202, 202, 202, 101)).toBe(false);
  });

  it("denies key grants to the wearer, other room members and protected relationship roles", () => {
    expect(voidLockKeyholderRequesterAllowed(101, 202, 101, {})).toBe(true);
    expect(voidLockKeyholderRequesterAllowed(202, 202, 202, {})).toBe(false);
    expect(voidLockKeyholderRequesterAllowed(303, 202, 101, {})).toBe(false);
    for (const role of ["owner", "lover", "whitelist", "mistress", "blacklisted"] as const) {
      expect(voidLockKeyholderRequesterAllowed(101, 202, 101, { [role]: true })).toBe(false);
    }
  });

  it("marks unanswered requests expired and never treats them as accepted", () => {
    expect(voidLockKeyholderRequestExpired(baseRequest, 20_999)).toBe(false);
    expect(voidLockKeyholderRequestExpired(baseRequest, 21_000)).toBe(true);
    expect(voidLockKeyholderRequestCanBeShown(baseRequest, "single-key", 21_000)).toBe(false);
    expect(voidLockKeyholderRequestExpired({ ...baseRequest, status: "declined" }, 99_000)).toBe(false);
  });

  it("requires the recorded sole-key identity to match both holder and original locker", () => {
    const entry = { owner: 101, soleKey: true, soleKeyHolder: 101 } as Pick<VoidLockEntry, "soleKey" | "soleKeyHolder" | "owner">;
    expect(voidLockSoleKeyMatches(entry, 101, 202)).toBe(true);
    expect(voidLockSoleKeyMatches(entry, 202, 202)).toBe(false);
    expect(voidLockSoleKeyMatches(entry, 303, 202)).toBe(false);
    expect(voidLockSoleKeyMatches({ ...entry, soleKeyHolder: 303 }, 101, 202)).toBe(false);
  });
});
