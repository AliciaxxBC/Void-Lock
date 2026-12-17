import type { VoidLockBaseLock, VoidLockLanguage } from "./config";

export type VoidLockRole = "public" | "friend" | "whitelist" | "family" | "lover" | "owner";
export type VoidLockPutRole = Exclude<VoidLockRole, "family">;
export type VoidLockRemoteRole = Exclude<VoidLockRole, "family" | "public">;
export type VoidLockCombinationType = "pin" | "password";

export interface VoidLockCombination {
  type: VoidLockCombinationType;
  salt: string;
  hash: string;
  iterations: number;
}

export interface VoidLockSavedItem {
  name: string;
  color?: unknown;
  craft?: unknown;
  property?: Record<string, unknown>;
}

export interface VoidLockEntry {
  item: VoidLockSavedItem;
  owner: number;
  placedAt: number;
  baseLock?: VoidLockBaseLock;
  minimumRole?: VoidLockRole;
  memberNumbers?: number[];
  note?: string;
  combination?: VoidLockCombination;
  unlockTime?: number;
  onlineTimer?: boolean;
  removeOnTimer?: boolean;
  hideTimer?: boolean;
  lockOutfit?: boolean;
  opaque?: boolean;
  preventCheatButtons?: boolean;
  preventCheatCommands?: boolean;
  penaltyMinutes?: number;
  soleKey?: boolean;
  strict?: boolean;
  strictLockedBy?: number;
  strictLockedByName?: string;
  strictPermanent?: boolean;
}

export interface VoidLockSyncConfig extends Omit<VoidLockEntry, "item" | "owner" | "placedAt" | "strict" | "strictLockedBy" | "strictLockedByName" | "strictPermanent"> {
  groups: string[];
}

export interface VoidLockProfile extends Omit<VoidLockSyncConfig, "groups"> {
  name: string;
  combinationDraft?: { type: VoidLockCombinationType; value: string };
}

export type VoidLockEventKind = | "locked" | "unlocked_key" | "unlocked_combination" | "unlocked_timer" | "restored"
  | "relocked_remote" | "bypass_blocked" | "wrong_combination" | "combination_lockout"
  | "penalty" | "strict_enabled" | "strict_disabled" | "strict_permanent"
  | "strict_locked" | "strict_unlocked" | "strict_permanent" | "lock_strict_locked" | "lock_strict_permanent" | "config_changed" | "remote_changed"
  | "remote_undone" | "safeword_restored" | "safeword_cleared" | "lock_swapped" | "clock_changed" | "blocked_command" | "timer_paused";

export interface VoidLockEvent {
  id: string;
  at: number;
  kind: VoidLockEventKind;
  group?: string;
  by?: number;
  detail?: string;
}

export interface VoidLockStrictState {
  strict?: boolean;
  strictSince?: number;
  strictBy?: number;
  strictByName?: string;
  strictPermanent?: boolean;
  strictLockedBy?: number;
  strictLockedByName?: string;
  allowStrictLock?: boolean;
}

export interface VoidLockLedgerItem {
  group: string;
  item: string;
  baseLock?: VoidLockBaseLock;
  look?: VoidLockSavedItem;
  placedBy: number;
  seenAt: number;
  config?: Omit<VoidLockEntry, "item" | "owner" | "placedAt" | "combination">;
}

export interface VoidLockLedgerWearer {
  member: number;
  name: string;
  seenAt: number;
  padlocks: Record<string, VoidLockLedgerItem>;
  strictPermanent?: boolean;
  silent?: boolean;
}

export interface VoidLockStorage extends VoidLockStrictState {
  version: string;
  enabled: boolean;
  putMinimumRole: VoidLockPutRole;
  locks: Record<string, VoidLockEntry>;
  synced: VoidLockSyncConfig[];
  profiles: VoidLockProfile[];
  log: VoidLockEvent[];
  attempts: Record<string, { failures: number; windowAt: number; blockedUntil: number }>;
  ledger: Record<string, VoidLockLedgerWearer>;
  antiGarbleOff?: boolean;
  antiDeafOff?: boolean;
  bcxOff?: boolean;
  antiGarbleRole?: VoidLockPutRole;
  antiDeafRole?: VoidLockPutRole;
  bcxRole?: VoidLockPutRole;
  blockedBy?: Partial<Record<"garble" | "deaf" | "bcx", { member: number; name: string }>>;
  language?: VoidLockLanguage;
  showRoomIndicator: boolean;
  remoteEnabled: boolean;
  remoteMinimumRole: VoidLockRemoteRole;
  remoteMembers: number[];
  remoteUndoOff?: boolean;
  lastSeen?: number;
  settingsLockedBy?: number;
  settingsLockedByName?: string;
  padlocksEnabled?: boolean;
  antiGarble?: boolean;
  notifyOthers?: boolean;
  remoteUndo?: boolean;
}

export function createVoidLockStorage(version: string): VoidLockStorage {
  return {
    version,
    enabled: false,
    putMinimumRole: "public",
    locks: {},
    synced: [],
    profiles: [],
    log: [],
    attempts: {},
    ledger: {},
    showRoomIndicator: true,
    remoteEnabled: false,
    remoteMinimumRole: "friend",
    remoteMembers: []
  };
}
