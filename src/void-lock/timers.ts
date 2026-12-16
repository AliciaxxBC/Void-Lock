import { voidLockExpireAt, voidLockPauseOfflineTimers, voidLockShiftUnlockTime } from "./timer-rules";
export { voidLockIsPenaltyMinutes, voidLockParsePenaltyInput as voidLockParseDuration, voidLockPenalizedTime } from "./timer-rules";
export { voidLockExpireAt, voidLockPauseOfflineTimers } from "./timer-rules";

export function voidLockShiftOnlineTimer(
  entry: { unlockTime?: number; onlineTimer?: boolean; lastOnlineAt?: number },
  started: number,
  ended: number
): number | undefined {
  if (!entry.onlineTimer || typeof entry.unlockTime !== "number") return entry.unlockTime;
  const from = Math.max(started, entry.lastOnlineAt ?? started);
  return voidLockShiftUnlockTime(entry.unlockTime, Math.max(0, ended - from), ended);
}
