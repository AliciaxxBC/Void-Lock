import { VOID_LOCK_LIMITS } from "./config";
import { voidLockCanChangeBaseLock, voidLockMinimumRoleForBaseLock, voidLockAllowsMemberNumbers } from "./roles";
import { voidLockIsCombinationType, voidLockIsStrictCombination, voidLockIsValidCombination } from "./combination";
import { voidLockIsPenaltyMinutes } from "./timers";
import type { VoidLockBaseLock } from "./config";
import type { VoidLockCombinationType, VoidLockEntry, VoidLockRole } from "./types";

export interface VoidLockUpdate {
  baseLock?: VoidLockBaseLock;
  minimumRole?: VoidLockRole;
  memberNumbers?: number[];
  note?: string;
  preventCheatCommands?: boolean;
  preventCheatButtons?: boolean;
  opaque?: boolean;
  soleKey?: boolean;
  strict?: boolean;
  unlockTime?: number | null;
  hideTimer?: boolean;
  lockOutfit?: boolean;
  onlineTimer?: boolean;
  removeOnTimer?: boolean;
  penaltyMinutes?: number;
  combinationToLock?: { type: VoidLockCombinationType; value: string };
  combinationToUnlock?: string;
}

export interface VoidLockUpdateContext {
  authorised: boolean;
  strict: boolean;
  current: Pick<VoidLockEntry, "baseLock" | "minimumRole" | "soleKey" | "strict" | "strictLockedBy" | "strictPermanent">;
  self: boolean;
  placer: boolean;
  owner: boolean;
  loverPair: boolean;
  hasLovers: boolean;
  owned: boolean;
  canSetRole: (role: VoidLockRole) => boolean;
  soleKeyPermission: "allowed" | "consent" | "denied";
  strictPermission: "allowed" | "consent" | "denied";
}

export type VoidLockSanitizedUpdate = Omit<VoidLockUpdate, "combinationToUnlock">;
export type VoidLockUpdateResult =
  | { valid: false }
  | { valid: true; data: VoidLockSanitizedUpdate; soleKeyConsent?: boolean; strictConsent?: boolean };

export function voidLockSanitizeMembers(values: unknown): number[] {
  if (!Array.isArray(values)) return [];
  const result: number[] = [];
  const seen = new Set<number>();
  for (const value of values) {
    const n = typeof value === "number" ? value : /^\d+$/.test(String(value)) ? Number(value) : NaN;
    if (Number.isSafeInteger(n) && n >= 0 && !seen.has(n)) { seen.add(n); result.push(n); }
    if (result.length >= VOID_LOCK_LIMITS.membersMax) break;
  }
  return result;
}

export function voidLockSanitizeUpdate(update: VoidLockUpdate, ctx: VoidLockUpdateContext): VoidLockUpdateResult {
  if (!ctx.authorised || typeof update !== "object" || update === null) return { valid: false };
  const clean: VoidLockSanitizedUpdate = {};
  const combo = update.combinationToLock;
  if (combo && voidLockIsCombinationType(combo.type) && typeof combo.value === "string") {
    if (combo.value === "") clean.combinationToLock = { type: combo.type, value: "" };
    else if (voidLockIsValidCombination(combo.type, combo.value) &&
      (!ctx.strict || voidLockIsStrictCombination(combo.type, combo.value))) clean.combinationToLock = { type: combo.type, value: combo.value };
  }
  if (update.minimumRole !== undefined && ctx.canSetRole(update.minimumRole)) clean.minimumRole = update.minimumRole;
  if (update.memberNumbers !== undefined) clean.memberNumbers = voidLockSanitizeMembers(update.memberNumbers);
  if (update.unlockTime === null || (typeof update.unlockTime === "number" && Number.isFinite(update.unlockTime) && update.unlockTime > 0)) {
    clean.unlockTime = update.unlockTime;
  }
  if (update.baseLock && voidLockCanChangeBaseLock(update.baseLock, ctx)) clean.baseLock = update.baseLock;
  if (typeof update.note === "string") clean.note = update.note.slice(0, VOID_LOCK_LIMITS.noteMax);
  for (const key of ["preventCheatCommands", "preventCheatButtons", "opaque", "hideTimer", "lockOutfit", "onlineTimer", "removeOnTimer"] as const) {
    if (typeof update[key] === "boolean") clean[key] = (key.startsWith("preventCheat") && ctx.strict) ? true : update[key];
  }
  let soleKeyConsent = false;
  if (typeof update.soleKey === "boolean") {
    if (!update.soleKey || ctx.current.soleKey || ctx.soleKeyPermission === "allowed") clean.soleKey = update.soleKey;
    else if (ctx.soleKeyPermission === "consent") soleKeyConsent = true;
  }
  let strictConsent = false;
  if (typeof update.strict === "boolean") {
    if (ctx.self) {
      if (update.strict === true || (!ctx.current.strictLockedBy && !ctx.current.strictPermanent)) clean.strict = update.strict;
      else return { valid: false };
    } else if ((ctx.current.strict === true && update.strict === true) ||
        (update.strict === true && ctx.strictPermission === "allowed")) clean.strict = update.strict;
    else if (update.strict && ctx.strictPermission === "consent") strictConsent = true;
    else return { valid: false };
  }
  if (voidLockIsPenaltyMinutes(update.penaltyMinutes)) clean.penaltyMinutes = update.penaltyMinutes;
  const resultingLock = clean.baseLock ?? ctx.current.baseLock ?? "ExclusivePadlock";
  if (clean.baseLock !== undefined || clean.minimumRole !== undefined) {
    clean.minimumRole = voidLockMinimumRoleForBaseLock(resultingLock, clean.minimumRole ?? ctx.current.minimumRole);
  }
  if (!voidLockAllowsMemberNumbers(resultingLock) && (clean.baseLock !== undefined || update.memberNumbers !== undefined)) clean.memberNumbers = [];
  return {
    valid: true,
    data: clean,
    ...(soleKeyConsent ? { soleKeyConsent: true } : {}),
    ...(strictConsent ? { strictConsent: true } : {})
  };
}
