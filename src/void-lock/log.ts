import { VOID_LOCK_LIMITS } from "./config";
import type { VoidLockEvent, VoidLockEventKind } from "./types";

const VALID: readonly VoidLockEventKind[] = [
  "locked", "unlocked_key", "unlocked_combination", "unlocked_timer", "restored",
  "relocked_remote", "bypass_blocked", "wrong_combination", "combination_lockout",
  "penalty", "strict_enabled", "strict_disabled", "strict_permanent", "strict_locked",
  "strict_unlocked", "strict_permanent", "config_changed", "remote_changed", "remote_undone",
  "safeword_restored", "lock_swapped", "clock_changed", "keyholder_requested", "keyholder_accepted",
  "keyholder_declined", "keyholder_released", "keyholder_revoked", "keyholder_strict_on",
  "keyholder_strict_locked", "keyholder_strict_permanent"
];

export function voidLockSanitizeLog(raw: unknown): VoidLockEvent[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-VOID_LOCK_LIMITS.logMax).flatMap((value): VoidLockEvent[] => {
    if (typeof value !== "object" || value === null) return [];
    const e = value as Record<string, unknown>;
    if (typeof e.id !== "string" || typeof e.at !== "number" || !VALID.includes(e.kind as VoidLockEventKind) || !Number.isFinite(e.at)) return [];
    return [{
      id: e.id.slice(0, 64),
      at: e.at,
      kind: e.kind as VoidLockEventKind,
      ...(typeof e.group === "string" ? { group: e.group.slice(0, 64) } : {}),
      ...(typeof e.by === "number" && Number.isSafeInteger(e.by) && e.by >= 0 ? { by: e.by } : {}),
      ...(typeof e.detail === "string" ? { detail: e.detail.slice(0, 160) } : {})
    }];
  });
}

export function voidLockAppendLog(
  log: VoidLockEvent[],
  event: Omit<VoidLockEvent, "id" | "at">,
  now = Date.now(),
  randomId = () => now.toString(36) + "-" + Math.random().toString(36).slice(2, 10)
): VoidLockEvent[] {
  const safe = voidLockSanitizeLog(log);
  safe.push({ ...event, id: randomId(), at: now });
  return safe.slice(-VOID_LOCK_LIMITS.logMax);
}

export function voidLockCanReadLog(member: number, context: {
  self: number; owner?: number; loverMembers?: number[]; keyholders: number[]; loggedActors: number[]
}): boolean {
  return member === context.self || member === context.owner ||
    context.loverMembers?.includes(member) === true ||
    context.keyholders.includes(member) || context.loggedActors.includes(member);
}
