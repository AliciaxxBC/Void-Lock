import type { VoidLockEntry } from "./types";

export const VOID_LOCK_PENALTY_CHOICES: readonly number[] = [0, 15, 30, 60, 180, 1440];
export const VOID_LOCK_PENALTY_MAX_MINUTES = 30 * 1440;
export const VOID_LOCK_OFFLINE_GRACE_MS = 2 * 60_000;
const MINUTE = 60_000;
const PENALTY_INPUT = /^\s*(\d+(?:[.,]\d+)?)\s*(min|mn|m|h|hr|hrs|hours?|heures?|d|days?|j|jours?|分钟|分|小时|时|天|日)?\s*$/i;

export function voidLockIsPenaltyMinutes(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 &&
    value <= VOID_LOCK_PENALTY_MAX_MINUTES;
}

export function voidLockParsePenaltyInput(input: string): number | null {
  const match = PENALTY_INPUT.exec(input);
  if (!match) return null;
  const amount = Number(match[1]!.replace(",", "."));
  const unit = (match[2] ?? "m").toLowerCase();
  const factor = /^(h|heure|小时|时)/.test(unit) ? 60 : /^(d|j|天|日)/.test(unit) ? 1440 : 1;
  const minutes = Math.round(amount * factor);
  return minutes >= 1 && voidLockIsPenaltyMinutes(minutes) ? minutes : null;
}

export function voidLockPenalizedTime(unlockTime: number | undefined, minutes: number | undefined, now: number): number | undefined {
  if (!minutes || minutes <= 0 || !Number.isFinite(now)) return unlockTime;
  const from = typeof unlockTime === "number" && Number.isFinite(unlockTime)
    ? Math.max(now, unlockTime)
    : now;
  return from + minutes * MINUTE;
}

export function voidLockExpireAt(
  entry: { unlockTime?: number; onlineTimer?: boolean },
  now: number,
  online: boolean
): boolean {
  if (typeof entry.unlockTime !== "number" || entry.unlockTime > now) return false;
  return entry.onlineTimer !== true || online;
}

export function voidLockPauseOfflineTimers(configs: Iterable<VoidLockEntry>, lastSeen: number | undefined, now: number): number {
  if (lastSeen === undefined || now - lastSeen <= VOID_LOCK_OFFLINE_GRACE_MS) return 0;
  const gap = now - lastSeen;
  let shifted = false;
  for (const config of configs) {
    if (!config.onlineTimer || !config.unlockTime || config.unlockTime <= lastSeen) continue;
    config.unlockTime += gap;
    shifted = true;
  }
  return shifted ? gap : 0;
}

export function voidLockShiftUnlockTime(unlockTime: number | undefined, deltaMs: number, now: number): number | undefined {
  if (!Number.isFinite(deltaMs) || !Number.isFinite(now)) return unlockTime;
  if (unlockTime === undefined || !Number.isFinite(unlockTime)) return deltaMs > 0 ? now + deltaMs : undefined;
  return Math.max(now, unlockTime) + deltaMs;
}
