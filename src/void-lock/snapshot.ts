import { voidLockSanitizeStrict } from "./strict";
import { voidLockSanitizeLog } from "./log";
import type { VoidLockStorage } from "./types";
import { voidLockSanitizeBlockControls, voidLockSanitizePublicLocks, voidLockSanitizeSynced } from "./sanitize";

export function voidLockPublicSnapshot(storage: VoidLockStorage): Record<string, unknown> {
  const locks = voidLockSanitizePublicLocks(storage.locks);
  const { attempts: _attempts, ledger: _ledger, profiles: _profiles, ...settings } = storage;
  return {
    version: storage.version,
    enabled: storage.enabled,
    putMinimumRole: storage.putMinimumRole,
    locks,
    synced: voidLockSanitizeSynced(storage.synced).map((config) => { const { combination: _secret, ...publicConfig } = config; return publicConfig; }),
    remoteEnabled: storage.remoteEnabled,
    remoteMinimumRole: storage.remoteMinimumRole,
    remoteMembers: [...storage.remoteMembers],
    log: voidLockSanitizeLog(storage.log),
    ...voidLockSanitizeStrict(settings as unknown as Record<string, unknown>)
  };
}

export function voidLockSanitizePublicSnapshot(raw: unknown): Partial<VoidLockStorage> | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const input = raw as Record<string, unknown>;
  const locks = voidLockSanitizePublicLocks(input.locks);
  const strict = voidLockSanitizeStrict(input);
  return {
    enabled: input.enabled === true,
    putMinimumRole: ["public", "friend", "whitelist", "lover", "owner"].includes(String(input.putMinimumRole))
      ? input.putMinimumRole as VoidLockStorage["putMinimumRole"] : "public",
    locks,
    synced: voidLockSanitizeSynced(input.synced).map((config) => { const { combination: _secret, ...publicConfig } = config; return publicConfig; }) as VoidLockStorage["synced"],
    remoteEnabled: input.remoteEnabled === true,
    remoteMinimumRole: ["friend", "whitelist", "lover", "owner"].includes(String(input.remoteMinimumRole)) ? input.remoteMinimumRole as VoidLockStorage["remoteMinimumRole"] : "friend",
    remoteMembers: Array.isArray(input.remoteMembers) ? input.remoteMembers.filter((value): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0).slice(0, 80) : [],
    ...voidLockSanitizeBlockControls(input),
    log: voidLockSanitizeLog(input.log),
    ...strict
  };
}
