import { VOID_LOCK_LIMITS } from "./config";
import type { VoidLockStrictState } from "./types";

export type VoidLockStrictBlock = "permanent" | "forced" | "locked" | "minimum" | "worn";

export interface VoidLockStrictContext {
  self: number;
  now: number | null;
  wearsLocks: boolean;
  isOwner(member: number): boolean;
  isFullOwner(member: number): boolean;
}

export function voidLockStrictMinimumEndsAt(state: VoidLockStrictState): number | null {
  return state.strict && typeof state.strictSince === "number" ?
    state.strictSince + VOID_LOCK_LIMITS.strictMinimumMs : null;
}

export function voidLockStrictBlock(state: VoidLockStrictState, context: VoidLockStrictContext): VoidLockStrictBlock | null {
  if (!state.strict) return null;
  if (state.strictPermanent) return "permanent";
  if (state.strictBy !== undefined && state.strictBy !== context.self && context.isOwner(state.strictBy)) return "forced";
  if (state.strictLockedBy !== undefined) return "locked";
  const minimum = voidLockStrictMinimumEndsAt(state);
  if (minimum !== null && (context.now === null || context.now < minimum)) return "minimum";
  return context.wearsLocks ? "worn" : null;
}

export function voidLockCanMakePermanent(state: VoidLockStrictState): boolean {
  return state.strict === true && state.strictPermanent !== true;
}

export function voidLockCanSetPermanent(state: VoidLockStrictState, enabled: boolean, member: number, context: VoidLockStrictContext): boolean {
  return context.isFullOwner(member) && state.strict === true && (enabled ? !state.strictPermanent : state.strictPermanent === true);
}

export function voidLockCanUnlockStrict(state: VoidLockStrictState, member: number, context: VoidLockStrictContext): boolean {
  return state.strictLockedBy !== undefined && !state.strictPermanent &&
    (member === state.strictLockedBy || context.isOwner(member));
}

export function voidLockSanitizeStrict(raw: Record<string, unknown>): VoidLockStrictState {
  const output: VoidLockStrictState = {};
  if (raw.strict === true) {
    output.strict = true;
    if (typeof raw.strictSince === "number" && Number.isFinite(raw.strictSince) && raw.strictSince > 0) output.strictSince = raw.strictSince;
    if (Number.isSafeInteger(raw.strictBy) && (raw.strictBy as number) >= 0) output.strictBy = raw.strictBy as number;
    if (typeof raw.strictByName === "string" && raw.strictByName.length <= 50) output.strictByName = raw.strictByName;
    if (raw.strictPermanent === true) output.strictPermanent = true;
    if (Number.isSafeInteger(raw.strictLockedBy) && (raw.strictLockedBy as number) >= 0) output.strictLockedBy = raw.strictLockedBy as number;
    if (typeof raw.strictLockedByName === "string" && raw.strictLockedByName.length <= 50) output.strictLockedByName = raw.strictLockedByName;
  }
  if (raw.allowStrictLock === true) output.allowStrictLock = true;
  if (raw.remoteUndoOff === true) output.remoteUndoOff = true;
  return output;
}
