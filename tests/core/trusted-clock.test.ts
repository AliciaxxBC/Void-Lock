import { describe, expect, it } from "vitest";
import { voidLockParsePenaltyInput, voidLockPauseOfflineTimers, voidLockPenalizedTime } from "../../src/void-lock/timer-rules";
import { VoidLockTrustedClock } from "../../src/void-lock/trusted-clock";

describe("Void Lock trusted clock and timer rules", () => {
  it("parses supported penalty durations", () => {
    expect(voidLockParsePenaltyInput("30m")).toBe(30);
    expect(voidLockParsePenaltyInput("2h")).toBe(120);
    expect(voidLockParsePenaltyInput("1d")).toBe(1440);
    expect(voidLockParsePenaltyInput("2 jours")).toBe(2880);
    expect(voidLockParsePenaltyInput("nonsense")).toBeNull();
  });
  it("adds penalties only to a currently running timer", () => {
    expect(voidLockPenalizedTime(100_000, 10, 50_000)).toBe(700_000);
    expect(voidLockPenalizedTime(undefined, 10, 50_000)).toBeUndefined();
    expect(voidLockPenalizedTime(40_000, 10, 50_000)).toBe(40_000);
  });
  it("pauses online timers for offline gaps but leaves wall-clock timers alone", () => {
    const online = { item: { name: "A" }, owner: 1, placedAt: 1, unlockTime: 500_000, onlineTimer: true };
    const normal = { item: { name: "B" }, owner: 1, placedAt: 1, unlockTime: 500_000, onlineTimer: false };
    expect(voidLockPauseOfflineTimers([online, normal], 100_000, 400_000)).toBe(300_000);
    expect(online.unlockTime).toBe(800_000);
    expect(normal.unlockTime).toBe(500_000);
  });
  it("uses a monotonic clock after a server-time sample", () => {
    let ticks = 100;
    const clock = new VoidLockTrustedClock(() => ticks);
    expect(clock.now()).toBeNull();
    expect(clock.sample(1_000)).toBe(true);
    ticks += 250;
    expect(clock.now()).toBe(1_250);
  });
});
