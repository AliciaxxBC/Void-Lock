import { voidLockHookOptional, VoidLockHookPriority } from "./mod";
import { voidLockState, voidLockSaveStorage } from "./storage";
import { VoidLockTrustedClock } from "./trusted-clock";
import { voidLockPauseOfflineTimers } from "./timer-rules";
import { voidLockAppendLog } from "./log";
import { voidLockLogger } from "./logging";

const monotonic = () => typeof performance !== "undefined" ? performance.now() : Date.now();
export const voidLockClock = new VoidLockTrustedClock(monotonic);
let sampleInterval: ReturnType<typeof setInterval> | null = null;

function readServerTime(): number | null {
  const values = globalThis as typeof globalThis & { ServerTime?: number | (() => number); CurrentTime?: number };
  if (typeof values.ServerTime === "number" && Number.isFinite(values.ServerTime)) return values.ServerTime;
  if (typeof values.ServerTime === "function") {
    const value = values.ServerTime();
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  if (typeof values.CurrentTime === "number" && Number.isFinite(values.CurrentTime)) return values.CurrentTime;
  return null;
}

export function voidLockTrustedNow(): number | null {
  return voidLockClock.now();
}

export function voidLockNow(): number {
  return voidLockTrustedNow() ?? Date.now();
}

function sample(data?: unknown): void {
  if (typeof data === "object" && data !== null) {
    const value = (data as Record<string, unknown>).Time ??
      (data as Record<string, unknown>).ServerTime ??
      (data as Record<string, unknown>).CurrentTime;
    if (voidLockClock.sample(value)) return;
  }
  const time = readServerTime();
  if (time !== null) voidLockClock.sample(time);
}

export function voidLockTrackOnlineTime(): number {
  const now = voidLockTrustedNow();
  if (now === null) return 0;
  if (voidLockState.lastSeen === undefined) {
    voidLockState.lastSeen = now;
    voidLockSaveStorage();
    return 0;
  }
  const gap = voidLockPauseOfflineTimers(Object.values(voidLockState.locks), voidLockState.lastSeen, now);
  voidLockState.lastSeen = now;
  if (gap > 0) {
    voidLockState.log = voidLockAppendLog(voidLockState.log, {
      kind: "timer_paused",
      detail: Math.round(gap / 60_000) + "m offline"
    }, now);
    voidLockLogger.info("Online-only lock timers paused while the client was offline.");
  }
  voidLockSaveStorage();
  return gap;
}

export function voidLockStartTrustedClock(): boolean {
  sample();
  const serverInfoHook = voidLockHookOptional("ServerInfo", VoidLockHookPriority.OBSERVE, (args, next) => {
    const result = next(args);
    sample(args[0]);
    voidLockTrackOnlineTime();
    return result;
  });
  const roomSyncHook = voidLockHookOptional("ChatRoomSync", VoidLockHookPriority.OBSERVE, (args, next) => {
    const result = next(args);
    sample();
    voidLockTrackOnlineTime();
    return result;
  });
  if (!sampleInterval) {
    sampleInterval = setInterval(() => {
      sample();
      voidLockTrackOnlineTime();
    }, 60_000);
  }
  return serverInfoHook && roomSyncHook;
}
