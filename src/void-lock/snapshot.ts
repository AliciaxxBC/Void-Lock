import { voidLockSanitizeStrict } from "./strict";
import { voidLockSanitizeLog } from "./log";
import type { VoidLockEntry, VoidLockStorage } from "./types";

export function voidLockPublicSnapshot(storage: VoidLockStorage): Record<string, unknown> {
  const locks: Record<string, unknown> = {};
  for (const [group, entry] of Object.entries(storage.locks)) {
    const { combination: _combination, ...visible } = entry;
    locks[group] = structuredClone(visible);
  }
  const { attempts: _attempts, ledger: _ledger, profiles: _profiles, ...settings } = storage;
  return {
    version: storage.version,
    enabled: storage.enabled,
    putMinimumRole: storage.putMinimumRole,
    locks,
    synced: structuredClone(storage.synced),
    remoteEnabled: storage.remoteEnabled,
    remoteMinimumRole: storage.remoteMinimumRole,
    remoteMembers: [...storage.remoteMembers],
    log: voidLockSanitizeLog(storage.log),
    ...voidLockSanitizeStrict(settings)
  };
}

export function voidLockSanitizePublicSnapshot(raw: unknown): Partial<VoidLockStorage> | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const input = raw as Record<string, unknown>;
  const locks: Record<string, VoidLockEntry> = {};
  if (typeof input.locks === "object" && input.locks !== null) {
    for (const [group, rawEntry] of Object.entries(input.locks as Record<string, unknown>).slice(0, 40)) {
      if (!/^[a-zA-Z][a-zA-Z0-9]{0,40}$/.test(group) || typeof rawEntry !== "object" || rawEntry === null) continue;
      const entry = rawEntry as Record<string, unknown>;
      if (typeof entry.owner !== "number" || typeof entry.placedAt !== "number" ||
          typeof entry.item !== "object" || entry.item === null) continue;
      const item = entry.item as Record<string, unknown>;
      if (typeof item.name !== "string") continue;
      locks[group] = {
        item: {
          name: item.name,
          color: item.color,
          craft: item.craft,
          property: typeof item.property === "object" && item.property !== null ? item.property as Record<string, unknown> : undefined
        },
        owner: entry.owner,
        placedAt: entry.placedAt,
        ...(typeof entry.minimumRole === "string" ? { minimumRole: entry.minimumRole as VoidLockEntry["minimumRole"] } : {}),
        ...(entry.baseLock === "ExclusivePadlock" || entry.baseLock === "LoversPadlock" || entry.baseLock === "OwnerPadlock" || entry.baseLock === "MistressPadlock" ? { baseLock: entry.baseLock } : {}),
        ...(typeof entry.note === "string" ? { note: entry.note.slice(0, 120) } : {}),
        ...(typeof entry.unlockTime === "number" ? { unlockTime: entry.unlockTime } : {}),
        ...(entry.preventCheatButtons === true ? { preventCheatButtons: true } : {}),
        ...(entry.preventCheatCommands === true ? { preventCheatCommands: true } : {})
      };
    }
  }
  const strict = voidLockSanitizeStrict(input);
  return {
    enabled: input.enabled === true,
    putMinimumRole: ["public", "friend", "whitelist", "lover", "owner"].includes(String(input.putMinimumRole))
      ? input.putMinimumRole as VoidLockStorage["putMinimumRole"] : "public",
    locks,
    remoteEnabled: input.remoteEnabled === true,
    remoteMinimumRole: ["friend", "whitelist", "lover", "owner"].includes(String(input.remoteMinimumRole)) ? input.remoteMinimumRole as VoidLockStorage["remoteMinimumRole"] : "friend",
    remoteMembers: Array.isArray(input.remoteMembers) ? input.remoteMembers.filter((value): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0).slice(0, 80) : [],
    log: voidLockSanitizeLog(input.log),
    ...strict
  };
}
