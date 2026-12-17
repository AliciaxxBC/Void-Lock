import { VOID_LOCK_LIMITS, VOID_LOCK_BASE_LOCKS } from "./config";
import type { VoidLockEntry, VoidLockStorage } from "./types";
import { voidLockCanHoldKey, voidLockCanPut, voidLockRelationshipRank } from "./roles";
import { voidLockRelationship, voidLockIsOwner } from "./relations";
import { voidLockMaterializeSync, voidLockPruneSync } from "./sync";
import { voidLockState, voidLockStorageFor } from "./storage";
import { voidLockHolderMember, voidLockHolderOnlyAllowsUnlock } from "./sole-key";

type Group = AssetGroupItemName;
type CharacterLike = Character & { VoidLock?: unknown };

export function voidLockLocks(target: CharacterLike): Record<string, VoidLockEntry> {
  const storage = voidLockStorageFor(target) as VoidLockStorage | null;
  return storage?.locks ?? {};
}

export function voidLockLockGroups(target: CharacterLike): Group[] {
  return Object.keys(voidLockLocks(target)) as Group[];
}

export function voidLockGetSettings(target: CharacterLike, group: Group): VoidLockEntry | null {
  const storage = voidLockStorageFor(target) as VoidLockStorage | null;
  const entry = storage?.locks[group];
  if (!entry) return null;
  const materialized = voidLockMaterializeSync(storage?.synced ?? [], group, entry);
  return storage?.strict || materialized.strict === true
    ? { ...materialized, preventCheatButtons: true, preventCheatCommands: true }
    : materialized;
}

export function voidLockIsMarked(item: Item | null | undefined): boolean {
  return (item?.Property as (NonNullable<Item["Property"]> & { VoidLock?: boolean }) | undefined)?.VoidLock === true;
}

export function voidLockMark(item: Item): void {
  item.Property ??= {};
  (item.Property as NonNullable<Item["Property"]> & { VoidLock?: boolean }).VoidLock = true;
}

export function voidLockUnmark(item: Item | null | undefined): void {
  if (item?.Property) delete (item.Property as NonNullable<Item["Property"]> & { VoidLock?: boolean }).VoidLock;
}

export function voidLockIsLockedItem(item: Item | null | undefined, target?: CharacterLike): boolean {
  if (!item) return false;
  if (voidLockIsMarked(item)) return true;
  if (!target || !item.Property?.LockedBy) return false;
  const entry = voidLockGetSettings(target, item.Asset.Group.Name as Group);
  return entry?.item.name === item.Asset.Name;
}

export function voidLockSaveItem(item: Item): VoidLockEntry["item"] {
  const raw = ItemPropertiesCompress(item) as Record<string, unknown>;
  return structuredClone({
    name: item.Asset.Name,
    color: item.Color,
    craft: item.Craft,
    property: raw
  }) as VoidLockEntry["item"];
}

export function voidLockRegisterItem(target: CharacterLike, group: Group, owner: number): void {
  const item = InventoryGet(target, group);
  if (!item) return;
  const storage = voidLockStorageFor(target) as VoidLockStorage | null;
  if (!storage) return;
  const entry: VoidLockEntry = { item: voidLockSaveItem(item), owner, placedAt: Date.now() };
  const existingLock = item.Property?.LockedBy;
  if (typeof existingLock === "string" && (VOID_LOCK_BASE_LOCKS as readonly string[]).includes(existingLock)) {
    entry.baseLock = existingLock as VoidLockEntry["baseLock"];
  }
  storage.locks[group] = entry;
  voidLockMark(item);
  if (target.IsPlayer()) voidLockPruneSync(storage.synced, storage.locks);
}

export function voidLockCanPutOn(actor: CharacterLike, wearer: CharacterLike): boolean {
  const storage = voidLockStorageFor(wearer) as VoidLockStorage | null;
  if (!storage?.enabled || storage.strictPermanent) return false;
  return voidLockCanPut(storage.putMinimumRole, voidLockRelationship(wearer, actor));
}

export function voidLockSelfSetupEndsAt(wearer: CharacterLike, group: Group): number | null {
  const entry = voidLockGetSettings(wearer, group);
  if (!entry || entry.owner !== wearer.MemberNumber) return null;
  const until = entry.placedAt + VOID_LOCK_LIMITS.selfSetupMs;
  return until > Date.now() ? until : null;
}

export function voidLockHasKey(group: Group, actor: CharacterLike, wearer: CharacterLike): boolean {
  if (typeof actor.MemberNumber !== "number" || actor.CanInteract?.() === false) return false;
  const entry = voidLockGetSettings(wearer, group);
  if (!entry) return false;
  // Sole-key and per-lock Strict Mode both pin unlock authority to the recorded holder.
  if (entry.soleKey === true || entry.strict === true) {
    return voidLockHolderOnlyAllowsUnlock(entry, actor.MemberNumber);
  }
  if (actor.MemberNumber === wearer.MemberNumber && entry.owner === actor.MemberNumber) return voidLockSelfSetupEndsAt(wearer, group) !== null;
  const relation = voidLockRelationship(wearer, actor);
  if (actor.MemberNumber === voidLockHolderMember(entry) || entry.memberNumbers?.includes(actor.MemberNumber)) return true;
  return voidLockCanHoldKey(entry.minimumRole, relation);
}

export function voidLockMemberHasKey(group: Group, member: number): boolean {
  const actor = ChatRoomCharacter?.find((character) => character.MemberNumber === member);
  return !!actor && voidLockHasKey(group, actor, Player);
}

export function voidLockCanSetRole(actor: CharacterLike, wearer: CharacterLike, role: NonNullable<VoidLockEntry["minimumRole"]>): boolean {
  return voidLockRelationshipRank(voidLockRelationship(wearer, actor)) >= voidLockRelationshipRank({
    self: false, friend: role === "friend", whitelist: role === "whitelist",
    family: role === "family", lover: role === "lover", owner: role === "owner"
  }) || actor.MemberNumber === wearer.MemberNumber;
}

export function voidLockCanUseBaseLock(actor: CharacterLike, wearer: CharacterLike, entry: VoidLockEntry, lock: NonNullable<VoidLockEntry["baseLock"]>): boolean {
  if (!(VOID_LOCK_BASE_LOCKS as readonly string[]).includes(lock)) return false;
  if (actor.MemberNumber !== wearer.MemberNumber && actor.MemberNumber !== entry.owner && !voidLockIsOwner(wearer, actor)) return false;
  if (lock === "LoversPadlock") return (Array.isArray(wearer.Lovership) && wearer.Lovership.length > 0) || voidLockRelationship(wearer, actor).lover || voidLockIsOwner(wearer, actor);
  if (lock === "OwnerPadlock") return !!wearer.Ownership?.MemberNumber || voidLockIsOwner(wearer, actor);
  return true;
}
