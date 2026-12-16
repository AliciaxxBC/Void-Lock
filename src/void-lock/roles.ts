import type { VoidLockBaseLock } from "./config";
import type { VoidLockPutRole, VoidLockRemoteRole, VoidLockRole } from "./types";

export interface VoidLockRelationship {
  self: boolean;
  friend: boolean;
  whitelist: boolean;
  family: boolean;
  lover: boolean;
  owner: boolean;
}

export function voidLockRelationshipRank(r: VoidLockRelationship): number {
  if (r.owner) return 5;
  if (r.lover) return 4;
  if (r.family) return 3;
  if (r.whitelist) return 2;
  if (r.friend) return 1;
  return 0;
}

const ROLE_RANK: Readonly<Record<VoidLockRole, number>> = {
  public: 0, friend: 1, whitelist: 2, family: 3, lover: 4, owner: 5
};

export function voidLockMeetsRole(required: VoidLockRole, relation: VoidLockRelationship): boolean {
  return !relation.self && voidLockRelationshipRank(relation) >= ROLE_RANK[required];
}

export function voidLockCanPut(role: VoidLockPutRole, relation: VoidLockRelationship): boolean {
  return relation.self || voidLockMeetsRole(role, relation);
}

export function voidLockCanHoldKey(role: VoidLockRole | undefined, relation: VoidLockRelationship): boolean {
  return !relation.self && voidLockMeetsRole(role ?? "public", relation);
}

export function voidLockCanRemote(role: VoidLockRemoteRole, relation: VoidLockRelationship): boolean {
  return voidLockCanHoldKey(role, relation);
}

export function voidLockSoleKeyPermission(relation: VoidLockRelationship, isPlacer: boolean): "allowed" | "consent" | "denied" {
  if (relation.self || !isPlacer) return "denied";
  return voidLockRelationshipRank(relation) >= 2 ? "allowed" : "consent";
}

export function voidLockAllowsMemberNumbers(lock: VoidLockBaseLock): boolean {
  return lock !== "LoversPadlock" && lock !== "OwnerPadlock";
}

export function voidLockMinimumRoleForBaseLock(lock: VoidLockBaseLock, current?: VoidLockRole): VoidLockRole {
  if (lock === "LoversPadlock") return current === "owner" ? "owner" : "lover";
  if (lock === "OwnerPadlock") return "owner";
  return current ?? "public";
}

export function voidLockBaseLockApplicable(lock: VoidLockBaseLock, state: { hasLovers: boolean; owned: boolean }): boolean {
  if (lock === "LoversPadlock") return state.hasLovers;
  if (lock === "OwnerPadlock") return state.owned;
  return true;
}

export function voidLockSafeBaseLock(lock: VoidLockBaseLock | undefined, state: { hasLovers: boolean; owned: boolean }): VoidLockBaseLock {
  const candidate = lock ?? "ExclusivePadlock";
  return voidLockBaseLockApplicable(candidate, state) ? candidate : "ExclusivePadlock";
}

export interface VoidLockBaseLockContext {
  self: boolean;
  placer: boolean;
  owner: boolean;
  loverPair: boolean;
  hasLovers: boolean;
  owned: boolean;
}

export function voidLockCanChangeBaseLock(lock: VoidLockBaseLock, ctx: VoidLockBaseLockContext): boolean {
  if (!ctx.placer && !ctx.owner && !ctx.self) return false;
  if (lock === "LoversPadlock") return ctx.owner || (ctx.self && ctx.hasLovers) || ctx.loverPair;
  if (lock === "OwnerPadlock") return ctx.owner || (ctx.self && ctx.owned);
  return true;
}
