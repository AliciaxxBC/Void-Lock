import { describe, expect, it } from "vitest";
import { voidLockExpireAt, voidLockParseDuration, voidLockPenalizedTime, voidLockShiftOnlineTimer } from "../../src/void-lock/timers";

describe("Void Lock timers", () => {
  it("parses minute, hour and day durations", () => {
    expect(voidLockParseDuration("30m")).toBe(30);
    expect(voidLockParseDuration("2h")).toBe(120);
    expect(voidLockParseDuration("1d")).toBe(1440);
    expect(voidLockParseDuration("0")).toBeNull();
    expect(voidLockParseDuration("2 elephants")).toBeNull();
  });
  it("adds penalties after the later of now and existing expiry", () => {
    expect(voidLockPenalizedTime(100_000, 10, 50_000)).toBe(700_000);
    expect(voidLockPenalizedTime(undefined, 10, 50_000)).toBeUndefined();
  });
  it("honours online-only timers", () => {
    expect(voidLockExpireAt({ unlockTime: 50 }, 50, false)).toBe(true);
    expect(voidLockExpireAt({ unlockTime: 50, onlineTimer: true }, 50, false)).toBe(false);
    expect(voidLockShiftOnlineTimer({ unlockTime: 500, onlineTimer: true }, 100, 300)).toBe(700);
  });
});
