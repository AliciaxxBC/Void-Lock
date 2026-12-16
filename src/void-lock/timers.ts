import { VOID_LOCK_LIMITS } from "./config";

export function voidLockIsPenaltyMinutes(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= VOID_LOCK_LIMITS.penaltyMaxMinutes;
}

export function voidLockPenalizedTime(current: number | undefined, penaltyMinutes: number | undefined, now: number): number | undefined {
  if (!voidLockIsPenaltyMinutes(penaltyMinutes) || penaltyMinutes === 0 || !Number.isFinite(now)) return current;
  const from = Math.max(now, Number.isFinite(current) ? current! : now);
  return from + penaltyMinutes * 60_000;
}

export function voidLockParseDuration(raw: string): number | null {
  const match = raw.trim().toLowerCase().match(/^(\d+)\s*(m|min|minutes?|h|hours?|d|days?)?$/);
  if (!match) return null;
  const count = Number(match[1]);
  const unit = match[2] ?? "m";
  const factor = unit.startsWith("h") ? 60 : unit.startsWith("d") ? 1440 : 1;
  const minutes = count * factor;
  return Number.isSafeInteger(minutes) && minutes > 0 && minutes <= VOID_LOCK_LIMITS.penaltyMaxMinutes ? minutes : null;
}

export function voidLockExpireAt(entry: { unlockTime?: number; onlineTimer?: boolean }, now: number, online: boolean): boolean {
  if (typeof entry.unlockTime !== "number" || entry.unlockTime > now) return false;
  return !entry.onlineTimer || online;
}

export function voidLockShiftOnlineTimer(entry: { unlockTime?: number; onlineTimer?: boolean; lastOnlineAt?: number }, started: number, ended: number): number | undefined {
  if (!entry.onlineTimer || typeof entry.unlockTime !== "number") return entry.unlockTime;
  const from = Math.max(started, entry.lastOnlineAt ?? started);
  return entry.unlockTime + Math.max(0, ended - from);
}
