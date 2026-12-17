import { VOID_LOCK_BASE_LOCKS, VOID_LOCK_IDENTITY } from "./config";
import { voidLockAppendLog } from "./log";
import { voidLockRelationship } from "./relations";
import { voidLockCanPutOn, voidLockCanUseBaseLock, voidLockGetSettings, voidLockHasKey, voidLockIsMarked, voidLockMark, voidLockRegisterItem, voidLockSaveItem, voidLockUnmark } from "./registry";
import { voidLockSetBaseLockInternal } from "./enforcement";
import { voidLockSanitizeUpdate, type VoidLockUpdate, type VoidLockUpdateContext } from "./updates";
import { voidLockCreateCombination, voidLockVerifyCombination, VoidLockAttemptLimiter } from "./combination";
import { voidLockPenalizedTime } from "./timers";
import { voidLockState, voidLockSaveStorage, voidLockStorageFor } from "./storage";
import { voidLockNow } from "./clock";
import { voidLockSyncPatchFromUpdate } from "./sync";
import type { VoidLockEntry, VoidLockStorage } from "./types";
import { voidLockHolderMember, voidLockHolderOnlyAllowsUnlock, voidLockAllowsCombinationUnlock } from "./sole-key";

type Group = AssetGroupItemName;
type CharacterLike = Character;

let limiterState: typeof voidLockState.attempts | null = null;
let limiter: VoidLockAttemptLimiter | null = null;
function attemptLimiter(): VoidLockAttemptLimiter {
  if (limiterState !== voidLockState.attempts || !limiter) {
    limiterState = voidLockState.attempts;
    limiter = new VoidLockAttemptLimiter(limiterState, Date.now, voidLockSaveStorage);
  }
  return limiter;
}

function log(kind: Parameters<typeof voidLockAppendLog>[1]["kind"], group?: string, by?: number, detail?: string): void {
  voidLockState.log = voidLockAppendLog(voidLockState.log, { kind, group, by, detail });
  voidLockSaveStorage();
}

function notice(text: string): void {
  const local = (globalThis as typeof globalThis & { ChatRoomSendLocal?: (text: string) => void }).ChatRoomSendLocal;
  if (typeof local === "function") local(VOID_LOCK_IDENTITY.name + ": " + text);
  else console.info("[" + VOID_LOCK_IDENTITY.name + "] " + text);
}

export function voidLockPlace(wearer: CharacterLike, group: Group, actor: CharacterLike = Player): boolean {
  if (!voidLockCanPutOn(actor, wearer)) return false;
  const item = InventoryGet(wearer, group);
  if (!item || item.Property?.LockedBy || voidLockIsMarked(item)) return false;
  const member = actor.MemberNumber;
  if (typeof member !== "number") return false;

  // Preserve the original appearance before the game writes its padlock fields.
  const saved = voidLockSaveItem(item);
  const targetStorage = (wearer.IsPlayer() ? voidLockState : (wearer as Character & { VoidLock?: VoidLockStorage }).VoidLock) as VoidLockStorage | undefined;
  if (!targetStorage) return false;
  targetStorage.enabled = true;
  const baseLock = "ExclusivePadlock";
  try {
    InventoryLock(wearer, item, VOID_LOCK_IDENTITY.assetName as AssetLockType, actor);
    const locked = InventoryGet(wearer, group);
    if (!locked?.Property?.LockedBy) return false;
    (locked.Property as NonNullable<Item["Property"]> & { VoidLock?: boolean }).VoidLock = true;
    const entry: VoidLockEntry = {
      item: saved,
      owner: member,
      placedAt: voidLockNow(),
      baseLock
    };
    targetStorage.locks[group] = entry;
    if (wearer.IsPlayer()) voidLockSaveStorage();
    log("locked", group, member, saved.name);
    notice("A void seal settles over " + saved.name + ".");
    return true;
  } catch (error) {
    console.error("[" + VOID_LOCK_IDENTITY.name + "] Failed to place lock", error);
    return false;
  }
}

export function voidLockUnlock(wearer: CharacterLike, group: Group, actor: CharacterLike = Player, reason: "unlocked_key" | "unlocked_combination" | "unlocked_timer" = "unlocked_key", combinationVerified = false): boolean {
  const entry = voidLockGetSettings(wearer, group);
  if (!entry || !InventoryGet(wearer, group)) return false;
  const hasKey = voidLockHasKey(group, actor, wearer);
  if (entry.soleKey === true || entry.strict === true) {
    if (!voidLockHolderOnlyAllowsUnlock(entry, actor.MemberNumber) || !hasKey) return false;
  } else if (!combinationVerified && !hasKey) return false;
  voidLockUnmark(InventoryGet(wearer, group));
  InventoryUnlock(wearer, group);
  const storage = voidLockStorageFor(wearer) as VoidLockStorage | null;
  if (storage) delete storage.locks[group];
  if (wearer.IsPlayer()) voidLockSaveStorage();
  log(reason, group, actor.MemberNumber, entry.item.name);
  notice("The void seal releases " + entry.item.name + ".");
  return true;
}

export async function voidLockSetCombination(group: Group, type: "pin" | "password", value: string): Promise<boolean> {
  const entry = voidLockState.locks[group];
  if (!entry || !voidLockHasKey(group, Player, Player)) return false;
  const combination = await voidLockCreateCombination(type, value);
  entry.combination = combination;
  voidLockSaveStorage();
  return true;
}

export async function voidLockCheckCombination(group: Group, member: number, value: string): Promise<"ok" | "wrong" | "blocked" | "none"> {
  const entry = voidLockState.locks[group];
  if (!entry?.combination || !voidLockAllowsCombinationUnlock(entry)) return "none";
  const limit = attemptLimiter();
  if (limit.isBlocked(member)) return "blocked";
  const valid = await voidLockVerifyCombination(entry.combination, value);
  if (valid) {
    limit.recordSuccess(member);
    return "ok";
  }
  limit.recordFailure(member);
  if (entry.penaltyMinutes && entry.penaltyMinutes > 0) {
    entry.unlockTime = voidLockPenalizedTime(entry.unlockTime, entry.penaltyMinutes, voidLockNow());
    log("penalty", group, member, String(entry.penaltyMinutes) + "m");
  }
  log("wrong_combination", group, member);
  if (limit.isBlocked(member)) log("combination_lockout", group, member, String(Math.ceil(limit.blockedFor(member) / 60_000)) + "m");
  return "wrong";
}

export async function voidLockApplyUpdate(
  wearer: CharacterLike,
  group: Group,
  actor: CharacterLike,
  update: VoidLockUpdate
): Promise<boolean> {
  const entry = voidLockGetSettings(wearer, group);
  if (!entry || (actor.MemberNumber !== wearer.MemberNumber && !voidLockHasKey(group, actor, wearer))) return false;
  const relation = voidLockRelationship(wearer, actor);
  const storage = voidLockStorageFor(wearer) as VoidLockStorage | null;
  if (!storage) return false;
  const context: VoidLockUpdateContext = {
    authorised: true,
    strict: storage.strict === true || (update.strict ?? entry.strict) === true,
    current: {
      baseLock: entry.baseLock,
      minimumRole: entry.minimumRole,
      soleKey: entry.soleKey,
      strict: entry.strict,
      strictLockedBy: entry.strictLockedBy,
      strictPermanent: entry.strictPermanent
    },
    self: actor.MemberNumber === wearer.MemberNumber,
    placer: actor.MemberNumber === entry.owner || actor.MemberNumber === wearer.MemberNumber,
    owner: relation.owner,
    loverPair: relation.lover,
    hasLovers: Array.isArray((wearer as Character & { Lovership?: unknown[] }).Lovership) && ((wearer as Character & { Lovership?: unknown[] }).Lovership?.length ?? 0) > 0,
    owned: !!(wearer as Character & { Ownership?: { MemberNumber?: number } }).Ownership?.MemberNumber,
    canSetRole: (role) => voidLockRelationship(wearer, actor).self || voidLockCanSetVoidRole(wearer, actor, role),
    soleKeyPermission: actor.MemberNumber === wearer.MemberNumber || relation.owner || relation.lover ? "allowed" as const : "consent" as const,
    strictPermission: actor.MemberNumber === wearer.MemberNumber ? "allowed" :
      actor.MemberNumber === voidLockHolderMember(entry) ? "consent" : "denied"
  };
  let result = voidLockSanitizeUpdate(update, context);
  if (!result.valid) return false;
  if (result.soleKeyConsent) {
    const accepted = confirm(CharacterNickname(actor) + " is asking to become the sole keyholder for " + group + ". Allow this?");
    if (!accepted) return false;
    result = voidLockSanitizeUpdate(update, { ...context, soleKeyPermission: "allowed" });
  }
  if (result.valid && result.strictConsent) {
    const accepted = confirm(CharacterNickname(actor) + " requests Strict Mode for " + group +
      ". Only the recorded keyholder will be able to unlock or remove this lock. Allow this?");
    if (!accepted) return false;
    result = voidLockSanitizeUpdate(update, { ...context, strictPermission: "allowed" });
  }
  if (!result.valid) return false;
  const data = result.data;

  if (data.baseLock && data.baseLock !== (entry.baseLock ?? "ExclusivePadlock")) {
    if (!voidLockCanUseBaseLock(actor, wearer, entry, data.baseLock)) return false;
    if (!voidLockSetBaseLockInternal(wearer, group, data.baseLock, actor)) return false;
  }
  const updated = { ...entry, ...data } as VoidLockEntry;
  if (data.unlockTime === null) delete updated.unlockTime;
  if (data.combinationToLock) {
    if (data.combinationToLock.value === "") delete updated.combination;
    else updated.combination = await voidLockCreateCombination(data.combinationToLock.type, data.combinationToLock.value);
  }
  delete (updated as VoidLockEntry & { combinationToLock?: unknown }).combinationToLock;
  storage.locks[group] = updated;
  const syncPatch = voidLockSyncPatchFromUpdate(data);
  if (Object.keys(syncPatch).length > 0) {
    for (const config of storage.synced ?? []) {
      if (!config.groups.includes(group)) continue;
      for (const syncedGroup of config.groups) {
        if (syncedGroup === group || !storage.locks[syncedGroup]) continue;
        const prior = storage.locks[syncedGroup];
        if (syncPatch.baseLock && syncPatch.baseLock !== prior.baseLock) {
          if (!voidLockSetBaseLockInternal(wearer, syncedGroup as Group, syncPatch.baseLock, actor)) continue;
        }
        const nextEntry = { ...prior, ...syncPatch } as VoidLockEntry;
        if (syncPatch.unlockTime === null) delete nextEntry.unlockTime;
        storage.locks[syncedGroup] = nextEntry;
        const syncedItem = InventoryGet(wearer, syncedGroup as Group);
        if (syncedItem) voidLockMark(syncedItem);
      }
    }
  }
  if (wearer.IsPlayer()) voidLockSaveStorage();
  log("config_changed", group, actor.MemberNumber);
  return true;
}

function voidLockCanSetVoidRole(wearer: CharacterLike, actor: CharacterLike, role: NonNullable<VoidLockEntry["minimumRole"]>): boolean {
  const relation = voidLockRelationship(wearer, actor);
  if (actor.MemberNumber === wearer.MemberNumber) return true;
  const rank = relation.owner ? 5 : relation.lover ? 4 : relation.family ? 3 : relation.whitelist ? 2 : relation.friend ? 1 : 0;
  const needed = role === "owner" ? 5 : role === "lover" ? 4 : role === "family" ? 3 : role === "whitelist" ? 2 : role === "friend" ? 1 : 0;
  return rank >= needed;
}

export function voidLockCanUnlockByCombination(wearer: CharacterLike, group: Group, member: number): boolean {
  const entry = voidLockGetSettings(wearer, group);
  return !!entry?.combination && !!entry && voidLockAllowsCombinationUnlock(entry) && !attemptLimiter().isBlocked(member);
}

export function voidLockBaseLocks(): readonly string[] {
  return VOID_LOCK_BASE_LOCKS;
}

export function voidLockIsMarkedItem(item: Item): boolean {
  return voidLockIsMarked(item);
}

export function voidLockRegisterNewlyLocked(group: Group, owner: number): void {
  voidLockRegisterItem(Player, group, owner);
  voidLockSaveStorage();
}
