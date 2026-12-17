import { VOID_LOCK_BASE_LOCKS, VOID_LOCK_LIMITS } from "./config";
import type {
  VoidLockCombinationType,
  VoidLockEntry,
  VoidLockProfile,
  VoidLockRole,
  VoidLockSavedItem,
  VoidLockStorage,
  VoidLockSyncConfig,
  VoidLockKeyholderAction,
  VoidLockKeyholderRequest
} from "./types";
import { voidLockSanitizeProfile } from "./profiles";

const ROLES = ["public", "friend", "whitelist", "family", "lover", "owner"] as const;
const COMBINATION_TYPES = ["pin", "password"] as const;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function finitePositive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function safeClone(value: unknown, maximum = 100_000): unknown {
  try {
    const json = JSON.stringify(value);
    if (!json || json.length > maximum) return undefined;
    return JSON.parse(json) as unknown;
  } catch {
    return undefined;
  }
}

function sanitizeSavedItem(raw: unknown): VoidLockSavedItem | null {
  if (!record(raw) || typeof raw.name !== "string" || !raw.name.trim() || raw.name.length > 128) return null;
  const item: VoidLockSavedItem = { name: raw.name };
  const color = safeClone(raw.color, 16_000);
  const craft = safeClone(raw.craft, 32_000);
  const property = safeClone(raw.property, 64_000);
  if (color !== undefined) item.color = color;
  if (craft !== undefined) item.craft = craft;
  if (record(property)) item.property = property;
  return item;
}

export function voidLockSanitizeEntry(
  raw: unknown,
  options: { allowCombination?: boolean } = {}
): VoidLockEntry | null {
  if (!record(raw) || !record(raw.item) || !safeInteger(raw.owner) || !finitePositive(raw.placedAt)) return null;
  const item = sanitizeSavedItem(raw.item);
  if (!item) return null;

  const entry: VoidLockEntry = { item, owner: raw.owner, placedAt: raw.placedAt };
  if (typeof raw.baseLock === "string" && (VOID_LOCK_BASE_LOCKS as readonly string[]).includes(raw.baseLock)) {
    entry.baseLock = raw.baseLock as VoidLockEntry["baseLock"];
  }
  if (typeof raw.minimumRole === "string" && (ROLES as readonly string[]).includes(raw.minimumRole)) {
    entry.minimumRole = raw.minimumRole as VoidLockRole;
  }
  if (Array.isArray(raw.memberNumbers)) {
    entry.memberNumbers = [...new Set(raw.memberNumbers.filter(safeInteger))].slice(0, VOID_LOCK_LIMITS.membersMax);
  }
  if (typeof raw.note === "string") entry.note = raw.note.slice(0, VOID_LOCK_LIMITS.noteMax);
  if (finitePositive(raw.unlockTime)) entry.unlockTime = raw.unlockTime;

  for (const key of [
    "onlineTimer", "removeOnTimer", "hideTimer", "lockOutfit", "opaque",
    "preventCheatButtons", "preventCheatCommands"
  ] as const) {
    if (typeof raw[key] === "boolean") entry[key] = raw[key];
  }

  // A legacy soleKey flag without an explicit matching holder is not a valid grant.
  if (raw.soleKey === true && safeInteger(raw.soleKeyHolder) && raw.soleKeyHolder === entry.owner) {
    entry.soleKey = true;
    entry.soleKeyHolder = raw.soleKeyHolder;
    if (typeof raw.soleKeyHolderName === "string" && raw.soleKeyHolderName.trim()) {
      entry.soleKeyHolderName = raw.soleKeyHolderName.slice(0, 50);
    }
    if (finitePositive(raw.soleKeyGrantedAt)) entry.soleKeyGrantedAt = raw.soleKeyGrantedAt;
    if (typeof raw.soleKeyPreviousBaseLock === "string" &&
        (VOID_LOCK_BASE_LOCKS as readonly string[]).includes(raw.soleKeyPreviousBaseLock)) {
      entry.soleKeyPreviousBaseLock = raw.soleKeyPreviousBaseLock as VoidLockEntry["baseLock"];
    }
  }
  if (finitePositive(raw.keyholderReleasedAt)) entry.keyholderReleasedAt = raw.keyholderReleasedAt;

  if (record(raw.keyholderRequests)) {
    const actions: readonly VoidLockKeyholderAction[] = ["single-key", "strict-on", "strict-lock", "strict-permanent"];
    const requests: Partial<Record<VoidLockKeyholderAction, VoidLockKeyholderRequest>> = {};
    for (const action of actions) {
      const value = raw.keyholderRequests[action];
      if (!record(value) || value.action !== action ||
          typeof value.id !== "string" || !/^[a-z0-9-]{8,80}$/i.test(value.id) ||
          !["pending", "accepted", "declined"].includes(String(value.status)) ||
          !safeInteger(value.requester) ||
          typeof value.requesterName !== "string" || !value.requesterName.trim() ||
          !finitePositive(value.requestedAt) || !finitePositive(value.expiresAt) ||
          value.expiresAt < value.requestedAt) continue;
      const expectedRequester = action === "single-key" ? entry.owner : entry.soleKeyHolder;
      if (expectedRequester === undefined || value.requester !== expectedRequester) continue;
      const request: VoidLockKeyholderRequest = {
        id: value.id,
        action,
        status: value.status as VoidLockKeyholderRequest["status"],
        requester: value.requester,
        requesterName: value.requesterName.slice(0, 50),
        requestedAt: value.requestedAt,
        expiresAt: value.expiresAt
      };
      if (["declined", "timeout", "relogin", "invalidated", "busy"].includes(String(value.reason))) {
        request.reason = value.reason as VoidLockKeyholderRequest["reason"];
      }
      if (request.status === "pending" && request.expiresAt <= Date.now()) {
        request.status = "declined";
        request.reason = "timeout";
      }
      requests[action] = request;
    }
    if (Object.keys(requests).length > 0) entry.keyholderRequests = requests;
  }

  if (typeof raw.penaltyMinutes === "number" && Number.isInteger(raw.penaltyMinutes) &&
      raw.penaltyMinutes >= 0 && raw.penaltyMinutes <= VOID_LOCK_LIMITS.penaltyMaxMinutes) {
    entry.penaltyMinutes = raw.penaltyMinutes;
  }

  if (options.allowCombination && record(raw.combination) &&
      (COMBINATION_TYPES as readonly unknown[]).includes(raw.combination.type) &&
      typeof raw.combination.salt === "string" && /^[0-9a-f]{32}$/i.test(raw.combination.salt) &&
      typeof raw.combination.hash === "string" && /^[0-9a-f]{64}$/i.test(raw.combination.hash) &&
      Number.isInteger(raw.combination.iterations) && (raw.combination.iterations as number) >= 100_000 &&
      (raw.combination.iterations as number) <= 1_000_000) {
    entry.combination = {
      type: raw.combination.type as VoidLockCombinationType,
      salt: raw.combination.salt,
      hash: raw.combination.hash,
      iterations: raw.combination.iterations as number
    };
  }
  return entry;
}

export function voidLockSanitizeLocks(
  raw: unknown,
  options: { allowCombination?: boolean } = {}
): Record<string, VoidLockEntry> {
  if (!record(raw)) return {};
  const result: Record<string, VoidLockEntry> = {};
  for (const [group, value] of Object.entries(raw).slice(0, VOID_LOCK_LIMITS.groupsMax)) {
    if (!/^[A-Z][A-Za-z0-9]{0,40}$/.test(group)) continue;
    const entry = voidLockSanitizeEntry(value, options);
    if (entry) result[group] = entry;
  }
  return result;
}

export function voidLockSanitizeSynced(raw: unknown): VoidLockSyncConfig[] {
  if (!Array.isArray(raw)) return [];
  const output: VoidLockSyncConfig[] = [];
  for (const config of raw.slice(0, VOID_LOCK_LIMITS.groupsMax)) {
    if (!record(config) || !Array.isArray(config.groups)) continue;
    const groups = [...new Set(config.groups.filter((group): group is string =>
      typeof group === "string" && /^[A-Z][A-Za-z0-9]{0,40}$/.test(group)
    ))].slice(0, VOID_LOCK_LIMITS.groupsMax);
    if (groups.length === 0) continue;

    const safeConfig = { ...config } as Record<string, unknown>;
    for (const key of [
      "soleKey", "soleKeyHolder", "soleKeyHolderName", "soleKeyGrantedAt",
      "soleKeyPreviousBaseLock", "keyholderReleasedAt", "keyholderRequests"
    ]) delete safeConfig[key];
    const pseudoEntry = voidLockSanitizeEntry({
      item: { name: "VoidLockSyncRecord" },
      owner: 0,
      placedAt: 1,
      ...safeConfig
    }, { allowCombination: false });
    if (!pseudoEntry) continue;
    const { item: _item, owner: _owner, placedAt: _placedAt, ...settings } = pseudoEntry;
    output.push({ ...settings, groups });
  }
  return output;
}

export function voidLockSanitizeProfiles(raw: unknown): VoidLockProfile[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, VOID_LOCK_LIMITS.profileMax).flatMap((value) => {
    const profile = voidLockSanitizeProfile(value);
    return profile ? [profile] : [];
  });
}

export function voidLockSanitizeBlockControls(raw: unknown): Partial<Pick<
  VoidLockStorage,
  "antiGarbleOff" | "antiDeafOff" | "bcxOff" | "antiGarbleRole" | "antiDeafRole" | "bcxRole" | "blockedBy"
>> {
  if (!record(raw)) return {};
  const output: Record<string, unknown> = {};
  for (const key of ["antiGarbleOff", "antiDeafOff", "bcxOff"] as const) {
    if (typeof raw[key] === "boolean") output[key] = raw[key];
  }
  const allowedRoles = ["public", "friend", "whitelist", "family", "lover", "owner"] as const;
  for (const key of ["antiGarbleRole", "antiDeafRole", "bcxRole"] as const) {
    if (typeof raw[key] === "string" && allowedRoles.includes(raw[key] as typeof allowedRoles[number])) {
      output[key] = raw[key];
    }
  }
  if (record(raw.blockedBy)) {
    const blockedBy: Record<string, { member: number; name?: string }> = {};
    for (const key of ["garble", "deaf", "bcx"] as const) {
      const item = raw.blockedBy[key];
      if (!record(item) || !safeInteger(item.member)) continue;
      blockedBy[key] = { member: item.member };
      if (typeof item.name === "string") blockedBy[key]!.name = item.name.slice(0, 50);
    }
    output.blockedBy = blockedBy;
  }
  return output as Partial<Pick<
    VoidLockStorage,
    "antiGarbleOff" | "antiDeafOff" | "bcxOff" | "antiGarbleRole" | "antiDeafRole" | "bcxRole" | "blockedBy"
  >>;
}

export function voidLockSanitizePublicLocks(raw: unknown): Record<string, VoidLockEntry> {
  const clean = voidLockSanitizeLocks(raw);
  for (const entry of Object.values(clean)) delete entry.combination;
  return clean;
}
