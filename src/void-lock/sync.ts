import type { VoidLockEntry, VoidLockSyncConfig } from "./types";
import type { VoidLockUpdate } from "./updates";

export function voidLockAssignSync(
  locks: Record<string, VoidLockEntry>,
  configs: readonly VoidLockSyncConfig[],
  groups: readonly string[],
  settings: Omit<VoidLockSyncConfig, "groups">
): VoidLockSyncConfig[] {
  const valid = [...new Set(groups)].filter((group) => Object.hasOwn(locks, group));
  if (valid.length === 0) return [...configs];
  const next = configs.map((config) => ({ ...config, groups: config.groups.filter((group) => !valid.includes(group)) }))
    .filter((config) => config.groups.length > 0);
  return [...next, { ...settings, groups: valid }];
}

export function voidLockDetachSync(configs: readonly VoidLockSyncConfig[], group: string): VoidLockSyncConfig[] {
  return configs.map((config) => ({ ...config, groups: config.groups.filter((item) => item !== group) }))
    .filter((config) => config.groups.length > 0);
}

export function voidLockPruneSync(configs: readonly VoidLockSyncConfig[], locks: Record<string, unknown>): VoidLockSyncConfig[] {
  return configs.map((config) => ({ ...config, groups: config.groups.filter((group) => Object.hasOwn(locks, group)) }))
    .filter((config) => config.groups.length > 0);
}

export function voidLockMaterializeSync(configs: readonly VoidLockSyncConfig[], group: string, entry: VoidLockEntry): VoidLockEntry {
  const config = configs.find((candidate) => candidate.groups.includes(group));
  if (!config) return entry;
  const { groups: _groups, ...settings } = config;
  return {
    ...settings,
    ...(entry.strict !== undefined ? { strict: entry.strict } : {}),
    ...(entry.strictLockedBy !== undefined ? { strictLockedBy: entry.strictLockedBy } : {}),
    ...(entry.strictLockedByName !== undefined ? { strictLockedByName: entry.strictLockedByName } : {}),
    ...(entry.strictPermanent === true ? { strictPermanent: true } : {}),
    item: entry.item,
    owner: entry.owner,
    placedAt: entry.placedAt
  };
}


export type VoidLockSyncPatch = Omit<Partial<VoidLockEntry>, "unlockTime" | "strict"> & { unlockTime?: number | null };

export function voidLockSyncPatchFromUpdate(update: Partial<VoidLockUpdate>): VoidLockSyncPatch {
  const keys = [
    "baseLock", "minimumRole", "memberNumbers", "unlockTime", "onlineTimer",
    "hideTimer", "removeOnTimer", "soleKey", "lockOutfit", "preventCheatCommands",
    "penaltyMinutes"
  ] as const;
  const patch: VoidLockSyncPatch = {};
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(update, key)) {
      const value = update[key];
      if (key === "memberNumbers" && Array.isArray(value)) {
        patch.memberNumbers = [...value];
      } else {
        (patch as unknown as Record<string, unknown>)[key] = value;
      }
    }
  }
  return patch;
}
