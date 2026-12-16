import type { VoidLockRole } from "./types";
export type VoidLockRemoteRole = Exclude<VoidLockRole, "family">;

export interface VoidLockRemoteLockState {
  enabled?: boolean;
  lockedBy?: number;
  lockedByName?: string;
}

export type VoidLockRemoteLockAction = "enable" | "lock" | "unlock" | "role";
const ACTIONS: readonly VoidLockRemoteLockAction[] = ["enable", "lock", "unlock", "role"];

export function voidLockRemoteLockBinds(
  state: VoidLockRemoteLockState,
  isOwner: (member: number) => boolean
): boolean {
  return state.lockedBy !== undefined && isOwner(state.lockedBy);
}

export function voidLockCanApplyRemoteLock(
  action: VoidLockRemoteLockAction,
  state: VoidLockRemoteLockState,
  member: number,
  isOwner: (member: number) => boolean
): boolean {
  if (!ACTIONS.includes(action) || !isOwner(member)) return false;
  switch (action) {
    case "enable": return state.enabled !== true;
    case "lock": return !voidLockRemoteLockBinds(state, isOwner);
    case "unlock": return state.lockedBy !== undefined;
    case "role": return true;
  }
}

export function voidLockSanitizeRemoteLock(raw: Record<string, unknown>): Pick<VoidLockRemoteLockState, "lockedBy" | "lockedByName"> {
  if (typeof raw.lockedBy !== "number" || !Number.isSafeInteger(raw.lockedBy) || raw.lockedBy < 0) return {};
  const name = raw.lockedByName;
  return typeof name === "string" && name.trim() !== "" && name.length <= 50
    ? { lockedBy: raw.lockedBy, lockedByName: name }
    : { lockedBy: raw.lockedBy };
}

export function voidLockRemoteRoleAllows(
  required: VoidLockRemoteRole,
  member: number,
  explicitMembers: readonly number[],
  relationship: (member: number) => boolean
): boolean {
  return explicitMembers.includes(member) || relationship(member);
}
