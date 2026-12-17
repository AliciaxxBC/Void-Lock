import { VOID_LOCK_IDENTITY, VOID_LOCK_VERSION } from "./config";
import { voidLockSanitizeAttempts } from "./combination";
import { voidLockSanitizeLog } from "./log";
import { voidLockSanitizeStrict } from "./strict";
import { voidLockSanitizeBlockControls, voidLockSanitizeLocks, voidLockSanitizeProfiles, voidLockSanitizeSynced } from "./sanitize";
import { voidLockSanitizeSettingsLock } from "./owner-settings";
import { createVoidLockStorage, type VoidLockStorage } from "./types";
import { voidLockSanitizePublicSnapshot } from "./snapshot";

type VoidLockPlayer = { ExtensionSettings?: Record<string, unknown>; MemberNumber?: number; OnlineSharedSettings?: Record<string, unknown> };
const game = globalThis as typeof globalThis & {
  Player?: VoidLockPlayer;
  LZString?: { compressToBase64(value: string): string; decompressFromBase64(value: string): string | null };
  ServerPlayerExtensionSettingsSync?: (key: string) => void;
};
export let voidLockState: VoidLockStorage = createVoidLockStorage(VOID_LOCK_VERSION);
let saveQueued = false;
let lastSaved: string | null = null;

function compress(value: string): string {
  return game.LZString?.compressToBase64(value) ?? value;
}
function decompress(value: unknown): unknown {
  if (typeof value !== "string" || value.length > 2_000_000) return null;
  try {
    const decoded = game.LZString?.decompressFromBase64(value) ?? value;
    return decoded ? JSON.parse(decoded) : null;
  } catch {
    return null;
  }
}

export function voidLockLoadStorage(): VoidLockStorage {
  const settings = game.Player?.ExtensionSettings;
  const raw = settings?.[VOID_LOCK_IDENTITY.storageKey];
  const parsed = decompress(raw);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    voidLockState = createVoidLockStorage(VOID_LOCK_VERSION);
    if (typeof raw === "string") {
      try {
        localStorage.setItem("VOID_LOCK_unreadable_" + String(game.Player?.MemberNumber ?? "unknown"), raw);
      } catch {
        // Preserve the fresh state when localStorage is unavailable.
      }
    }
  } else {
    const source = parsed as Record<string, unknown>;
    const next = createVoidLockStorage(VOID_LOCK_VERSION);
    Object.assign(next, source);
    next.version = VOID_LOCK_VERSION;
    next.enabled = source.enabled === true;
    next.putMinimumRole = ["public", "friend", "whitelist", "lover", "owner"].includes(String(source.putMinimumRole))
      ? source.putMinimumRole as VoidLockStorage["putMinimumRole"] : "public";
    next.locks = voidLockSanitizeLocks(source.locks, { allowCombination: true });
    next.synced = voidLockSanitizeSynced(source.synced);
    next.profiles = voidLockSanitizeProfiles(source.profiles);
    next.log = voidLockSanitizeLog(source.log);
    next.attempts = voidLockSanitizeAttempts(source.attempts);
    next.ledger = isRecord(source.ledger) ? source.ledger as VoidLockStorage["ledger"] : {};
    next.remoteMembers = Array.isArray(source.remoteMembers)
      ? source.remoteMembers.filter((v): v is number => Number.isSafeInteger(v) && v >= 0).slice(0, 80) : [];
    Object.assign(next, voidLockSanitizeStrict(source), voidLockSanitizeSettingsLock(source), voidLockSanitizeBlockControls(source));
    next.lastSeen = typeof source.lastSeen === "number" && Number.isFinite(source.lastSeen) ? source.lastSeen : undefined;
    voidLockState = next;
  }
  if (Object.keys(voidLockState.locks).length > 0 || voidLockState.strict) voidLockState.enabled = true;
  lastSaved = typeof raw === "string" ? raw : null;
  voidLockRestoreStrictMarker();
  return voidLockState;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function writeStorage(): void {
  const settings = game.Player?.ExtensionSettings;
  if (!settings) return;
  const encoded = compress(JSON.stringify(voidLockState));
  if (encoded === lastSaved) return;
  lastSaved = encoded;
  settings[VOID_LOCK_IDENTITY.storageKey] = encoded;
  game.ServerPlayerExtensionSettingsSync?.(VOID_LOCK_IDENTITY.storageKey);
}

export function voidLockSaveStorage(): void {
  if (saveQueued) return;
  saveQueued = true;
  queueMicrotask(() => {
    saveQueued = false;
    writeStorage();
  });
}

export function voidLockStorageFor(character: Character | null | undefined): VoidLockStorage | null {
  if (!character) return null;
  if (character.IsPlayer()) return voidLockState;
  const remote = (character as Character & { VoidLock?: unknown }).VoidLock;
  if (!isRecord(remote)) return null;
  return remote as unknown as VoidLockStorage;
}

export function voidLockApplyPublicStorage(character: Character, raw: unknown): boolean {
  const safe = voidLockSanitizePublicSnapshot(raw);
  if (!safe) return false;
  (character as Character & { VoidLock?: unknown }).VoidLock = safe;
  return true;
}

export function voidLockPublicStorage(): Record<string, unknown> {
  const locks: Record<string, unknown> = {};
  for (const [group, entry] of Object.entries(voidLockState.locks)) {
    const { combination: _combination, ...publicEntry } = entry;
    locks[group] = structuredClone(publicEntry);
  }
  return {
    version: voidLockState.version,
    enabled: voidLockState.enabled,
    putMinimumRole: voidLockState.putMinimumRole,
    locks,
    synced: voidLockState.synced.map((config) => { const { combination: _secret, ...publicConfig } = config; return structuredClone(publicConfig); }),
    remoteEnabled: voidLockState.remoteEnabled,
    remoteMinimumRole: voidLockState.remoteMinimumRole,
    remoteMembers: [...voidLockState.remoteMembers],
    ...voidLockSanitizeBlockControls(voidLockState),
    log: voidLockSanitizeLog(voidLockState.log),
    ...voidLockSanitizeStrict(voidLockState as unknown as Record<string, unknown>)
  };
}

export function voidLockRestoreStrictMarker(): void {
  const shared = game.Player?.OnlineSharedSettings;
  if (shared?.[VOID_LOCK_IDENTITY.strictMarker] !== "permanent" || voidLockState.strictPermanent) return;
  voidLockState.strict = true;
  voidLockState.strictPermanent = true;
  voidLockState.strictSince ??= Date.now();
  voidLockState.enabled = true;
  delete voidLockState.strictLockedBy;
}

export function voidLockWriteStrictMarker(): void {
  const shared = game.Player?.OnlineSharedSettings;
  if (!shared || !voidLockState.strictPermanent) return;
  if (shared[VOID_LOCK_IDENTITY.strictMarker] === "permanent") return;
  shared[VOID_LOCK_IDENTITY.strictMarker] = "permanent";
  const update = (globalThis as typeof globalThis & {
    ServerAccountUpdate?: { QueueData(data: Record<string, unknown>): void }
  }).ServerAccountUpdate;
  update?.QueueData({ OnlineSharedSettings: shared });
}

export function voidLockClearStrictMarker(): void {
  const shared = game.Player?.OnlineSharedSettings;
  if (!shared || !Object.hasOwn(shared, VOID_LOCK_IDENTITY.strictMarker)) return;
  delete shared[VOID_LOCK_IDENTITY.strictMarker];
  const update = (globalThis as typeof globalThis & {
    ServerAccountUpdate?: { QueueData(data: Record<string, unknown>): void }
  }).ServerAccountUpdate;
  update?.QueueData({ OnlineSharedSettings: shared });
}

