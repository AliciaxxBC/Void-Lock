export const VOID_LOCK_IDENTITY = Object.freeze({
  name: "Void Lock",
  sdkName: "Void Lock",
  storageKey: "VOID_LOCK",
  assetName: "VoidLock",
  strictMarker: "VoidLockStrict",
  protocolKey: "VOID_LOCK",
  settingsScreen: "VoidLockSettings",
  inspectScreen: "VoidLockInspect",
  repository: "https://github.com/AliciaxxBC/Void-Lock"
});

export const VOID_LOCK_VERSION = "0.1.0";
export const VOID_LOCK_LIMITS = Object.freeze({
  pinLength: 6,
  passwordMin: 1,
  passwordMax: 25,
  strictPasswordMin: 8,
  noteMax: 120,
  membersMax: 80,
  groupsMax: 40,
  profileMax: 30,
  logMax: 100,
  penaltyMaxMinutes: 43_200,
  selfSetupMs: 5 * 60_000,
  strictMinimumMs: 7 * 24 * 60 * 60_000,
  restoreGraceMs: 1_500,
  watchdogMs: 2_500,
  remoteTimeoutMs: 8_000,
  keyholderHeartbeatMs: 60_000
});

export const VOID_LOCK_BLOCKED_COMMANDS = [
  "release", "releasetotal", "unlock", "unlockall", "wardrobe", "wardrobeall",
  "outfit", "outfitload", "outfitsave", "difficulty", "difficultyset", "level",
  "tighten", "loosen", "advanced", "hints", "leash", "leave"
] as const;

export const VOID_LOCK_ITEM_LOCK_FIELDS = [
  "LockedBy", "LockMemberNumber", "LockPickSeed", "CombinationNumber", "Password",
  "Hint", "LockSet", "RemoveTimer", "RemoveItem", "ShowTimer", "MemberNumberList",
  "MemberNumberListKeys", "VoidLock"
] as const;

export const VOID_LOCK_BASE_LOCKS = [
  "ExclusivePadlock", "LoversPadlock", "OwnerPadlock", "MistressPadlock"
] as const;

export type VoidLockBaseLock = typeof VOID_LOCK_BASE_LOCKS[number];
export type VoidLockLanguage = "en" | "fr" | "de" | "es" | "pt" | "it" | "pl" | "ru" | "ua" | "cn" | "tw" | "ja" | "ko" | "vi";
