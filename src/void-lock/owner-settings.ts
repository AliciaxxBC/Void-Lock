import type { VoidLockPutRole } from "./types";

export const VOID_LOCK_OWNER_SETTINGS = [
  "padlocksEnabled", "putMinimumRole", "allowStrictLock", "remoteUndo",
  "antiGarble", "antiGarbleRole", "antiDeafRole", "bcxRole", "notifyOthers"
] as const;
export type VoidLockOwnerSetting = typeof VOID_LOCK_OWNER_SETTINGS[number];

export interface VoidLockSettingsLockState {
  settingsLockedBy?: number;
  settingsLockedByName?: string;
}
export interface VoidLockOwnerSettingsContext {
  isOwner(member: number): boolean;
  strictLockedBy?: number;
  padlocksRequired: boolean;
}

export function voidLockIsOwnerSetting(value: unknown): value is VoidLockOwnerSetting {
  return typeof value === "string" && (VOID_LOCK_OWNER_SETTINGS as readonly string[]).includes(value);
}

export function voidLockSettingsLockBinds(
  state: VoidLockSettingsLockState,
  isOwner: (member: number) => boolean
): boolean {
  return state.settingsLockedBy !== undefined && isOwner(state.settingsLockedBy);
}

export function voidLockIsOwnerSettingValue(key: VoidLockOwnerSetting, value: unknown): boolean {
  return key === "putMinimumRole" || key === "antiGarbleRole" || key === "antiDeafRole" || key === "bcxRole"
    ? ["public", "friend", "whitelist", "lover", "owner"].includes(String(value))
    : typeof value === "boolean";
}

export function voidLockCanSetOwnerSetting(
  key: VoidLockOwnerSetting,
  value: unknown,
  member: number,
  context: VoidLockOwnerSettingsContext
): boolean {
  if (!voidLockIsOwnerSettingValue(key, value)) return false;
  if (key === "remoteUndo" && member === context.strictLockedBy) return true;
  if (!context.isOwner(member)) return false;
  return !(key === "padlocksEnabled" && value === false && context.padlocksRequired);
}

export function voidLockSanitizeSettingsLock(raw: Record<string, unknown>): VoidLockSettingsLockState {
  if (typeof raw.settingsLockedBy !== "number" || !Number.isSafeInteger(raw.settingsLockedBy) || raw.settingsLockedBy < 0) return {};
  return typeof raw.settingsLockedByName === "string" &&
    raw.settingsLockedByName.trim() !== "" && raw.settingsLockedByName.length <= 50
      ? { settingsLockedBy: raw.settingsLockedBy, settingsLockedByName: raw.settingsLockedByName }
      : { settingsLockedBy: raw.settingsLockedBy };
}

export function voidLockIsPutRole(value: unknown): value is VoidLockPutRole {
  return value === "public" || value === "friend" || value === "whitelist" || value === "lover" || value === "owner";
}
