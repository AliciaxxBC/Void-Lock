import { VOID_LOCK_LIMITS, VOID_LOCK_BASE_LOCKS } from "./config";
import { voidLockHook, VoidLockHookPriority } from "./mod";
import { voidLockLogger } from "./logging";
import { voidLockGetSettings, voidLockIsMarked, voidLockMark, voidLockUnmark, voidLockHasKey, voidLockLocks } from "./registry";
import { voidLockState, voidLockSaveStorage } from "./storage";
import type { VoidLockEntry, VoidLockSavedItem } from "./types";

let started = false;
let internalDepth = 0;
let lastRestoreNotice = 0;
let watchdog: ReturnType<typeof setInterval> | null = null;
const strictSnapshots = new Map<string, Record<string, VoidLockSavedItem>>();

function internally<T>(operation: () => T): T {
  internalDepth++;
  try {
    return operation();
  } finally {
    internalDepth--;
  }
}

function isOurGroup(group: unknown): group is AssetGroupItemName {
  return typeof group === "string" && Object.hasOwn(voidLockState.locks, group);
}

function getBaseLock(entry: VoidLockEntry): AssetLockType {
  const name = entry.baseLock;
  return (name && (VOID_LOCK_BASE_LOCKS as readonly string[]).includes(name) ? name : "ExclusivePadlock") as AssetLockType;
}

function buildOriginal(group: AssetGroupItemName, saved: VoidLockSavedItem): Item | null {
  const item = ServerBundledItemToAppearanceItem(Player.AssetFamily, {
    Name: saved.name,
    Group: group,
    Color: structuredClone(saved.color),
    Craft: structuredClone(saved.craft),
    Property: saved.property ? structuredClone(saved.property) : undefined
  } as ItemBundle);
  if (!item || item.Asset?.Name !== saved.name) return null;
  item.Property ??= {};
  return item;
}

function stampLock(item: Item, entry: VoidLockEntry): boolean {
  item.Property ??= {};
  item.Property.LockedBy = getBaseLock(entry);
  item.Property.LockMemberNumber = entry.owner;
  item.Property.Effect = [...new Set([...(item.Property.Effect ?? []), "Lock" as EffectName])];
  item.Property.VoidLock = true;
  try {
    ValidationSanitizeLock(Player, item);
  } catch (error) {
    voidLockLogger.warn("The game refused to validate the Void Lock seal.", error);
    return false;
  }
  return item.Property?.LockedBy === getBaseLock(entry);
}

function appearanceIndex(group: AssetGroupItemName): number {
  return Player.Appearance.findIndex((item) => item.Asset?.Group?.Name === group);
}

function removeSlot(group: AssetGroupItemName): void {
  for (let index = Player.Appearance.length - 1; index >= 0; index--) {
    if (Player.Appearance[index]?.Asset?.Group?.Name === group) Player.Appearance.splice(index, 1);
  }
}

function restoreSlot(group: AssetGroupItemName, entry: VoidLockEntry): boolean {
  const template = buildOriginal(group, entry.item);
  if (!template) return false;
  if (!stampLock(template, entry)) return false;
  try {
    ValidationSanitizeProperties(Player, template);
  } catch {
    // Sanitation is best-effort; the lock validation above remains mandatory.
  }
  if (!stampLock(template, entry)) return false;

  removeSlot(group);
  Player.Appearance.push(template);
  const current = InventoryGet(Player, group);
  if (!current || current.Asset?.Name !== entry.item.name || !current.Property?.LockedBy) return false;
  voidLockMark(current);
  return true;
}

function timerExpired(entry: VoidLockEntry): boolean {
  if (typeof entry.unlockTime !== "number" || entry.unlockTime > Date.now()) return false;
  return entry.onlineTimer !== true || ServerPlayerIsInChatRoom();
}

function releaseExpired(group: AssetGroupItemName, entry: VoidLockEntry): void {
  const item = InventoryGet(Player, group);
  if (item) {
    voidLockUnmark(item);
    internally(() => InventoryUnlock(Player, group));
  }
  delete voidLockState.locks[group];
  voidLockSaveStorage();
  if (entry.removeOnTimer) {
    internally(() => InventoryRemove(Player, group));
  }
}

export function voidLockEnforcePlayer(force = false): boolean {
  if (!voidLockState.enabled || internalDepth > 0) return false;
  let changed = false;
  for (const [rawGroup, entry] of Object.entries(voidLockState.locks)) {
    const group = rawGroup as AssetGroupItemName;
    if (timerExpired(entry)) {
      releaseExpired(group, entry);
      changed = true;
      continue;
    }
    const current = InventoryGet(Player, group);
    const matching = current?.Asset?.Name === entry.item.name;
    const locked = matching && current?.Property?.LockedBy === getBaseLock(entry);
    if (matching && locked) {
      if (!voidLockIsMarked(current)) {
        voidLockMark(current!);
        changed = true;
      }
      continue;
    }
    if (!force && Date.now() - entry.placedAt < VOID_LOCK_LIMITS.restoreGraceMs) continue;
    if (restoreSlot(group, entry)) changed = true;
    else voidLockLogger.warn("Unable to restore the sealed slot " + group + "; its asset may be unavailable.");
  }
  if (changed) {
    voidLockSaveStorage();
    try {
      CharacterRefresh(Player);
      if (ServerPlayerIsInChatRoom()) ChatRoomCharacterUpdate(Player);
      else ServerPlayerAppearanceSync();
    } catch (error) {
      voidLockLogger.warn("Appearance update after restore did not complete.", error);
    }
    if (Date.now() - lastRestoreNotice > 10_000) {
      lastRestoreNotice = Date.now();
      voidLockLogger.info("A sealed item was restored.");
    }
  }
  return changed;
}

function captureWornState(): Record<string, VoidLockSavedItem> {
  const snapshot: Record<string, VoidLockSavedItem> = {};
  for (const [group, entry] of Object.entries(voidLockState.locks)) snapshot[group] = structuredClone(entry.item);
  return snapshot;
}

function restoreWornState(snapshot: Record<string, VoidLockSavedItem>): void {
  internally(() => {
    for (const [rawGroup, saved] of Object.entries(snapshot)) {
      const group = rawGroup as AssetGroupItemName;
      const lock = voidLockState.locks[rawGroup];
      const template = buildOriginal(group, saved);
      if (!template) continue;
      if (lock) {
        if (!stampLock(template, lock)) continue;
      }
      removeSlot(group);
      Player.Appearance.push(template);
    }
    CharacterRefresh(Player);
    if (ServerPlayerIsInChatRoom()) ChatRoomCharacterUpdate(Player);
    else ServerPlayerAppearanceSync();
  });
}

function installSafewordProtection(): void {
  for (const functionName of ["ChatRoomSafewordRevert", "ChatRoomSafewordRelease"]) {
    voidLockHook(functionName, VoidLockHookPriority.OBSERVE, (args, next) => {
      if (!voidLockState.strict) return next(args);
      const snapshot = captureWornState();
      const result = next(args);
      setTimeout(() => {
        restoreWornState(snapshot);
        voidLockState.log = voidLockState.log.slice(-VOID_LOCK_LIMITS.logMax);
        voidLockSaveStorage();
      }, 500);
      return result;
    });
  }
}

function installRemovalGuards(): void {
  voidLockHook("InventoryUnlock", VoidLockHookPriority.TOP, (args, next) => {
    const target = args[0] as Character | undefined;
    const group = args[1] as AssetGroupItemName | undefined;
    if (internalDepth > 0 || !target || !isOurGroup(group) || !target.IsPlayer()) return next(args);
    const entry = voidLockGetSettings(target, group);
    if (!entry) return next(args);
    if (voidLockState.strict || !voidLockHasKey(group, Player, target)) {
      voidLockLogger.warn("Blocked an unauthorised unlock attempt for " + group + ".");
      return;
    }
    delete voidLockState.locks[group];
    voidLockSaveStorage();
    return next(args);
  });

  voidLockHook("InventoryRemove", VoidLockHookPriority.TOP, (args, next) => {
    const target = args[0] as Character | undefined;
    const group = args[1] as AssetGroupItemName | undefined;
    if (internalDepth > 0 || !target || !isOurGroup(group) || !target.IsPlayer()) return next(args);
    if (voidLockState.strict || !voidLockHasKey(group, Player, target)) return;
    return next(args);
  });

  voidLockHook("InventoryWear", VoidLockHookPriority.TOP, (args, next) => {
    const target = args[0] as Character | undefined;
    const group = args[2] as AssetGroupItemName | undefined;
    if (internalDepth > 0 || !target || !isOurGroup(group) || !target.IsPlayer()) return next(args);
    const entry = voidLockGetSettings(target, group);
    if (!entry) return next(args);
    if (voidLockState.strict || !voidLockHasKey(group, Player, target)) return;
    return next(args);
  });
}

function installCommandGuards(): void {
  for (const name of ["ChatRoomSendChat", "ChatRoomSendChatMessage"]) {
    voidLockHook(name, VoidLockHookPriority.TOP, (args, next) => {
      const content = typeof args[0] === "string" ? args[0] :
        typeof args[0] === "object" && args[0] !== null && typeof (args[0] as Record<string, unknown>).Content === "string"
          ? (args[0] as Record<string, string>).Content : "";
      if (!content.startsWith("/")) return next(args);
      const blocked = voidLockState.strict || Object.values(voidLockState.locks).some((entry) => entry.preventCheatCommands);
      if (!blocked) return next(args);
      const command = content.slice(1).trim().split(/\\s+/, 1)[0]?.toLowerCase();
      const guarded = new Set(["release", "releasetotal", "unlock", "unlockall", "wardrobe", "wardrobeall", "outfit", "outfitload", "outfitsave", "difficulty", "difficultyset", "level", "tighten", "loosen", "advanced", "hints", "leash", "leave", "quit", "free", "escape"]);
      if (command && guarded.has(command)) {
        voidLockLogger.warn("Blocked chat command: /" + command);
        return;
      }
      return next(args);
    });
  }
}

export function voidLockStartEnforcement(): void {
  if (started) return;
  started = true;
  installRemovalGuards();
  installCommandGuards();
  installSafewordProtection();
  watchdog = setInterval(() => {
    if (typeof Player?.MemberNumber === "number") voidLockEnforcePlayer();
  }, VOID_LOCK_LIMITS.watchdogMs);
  voidLockEnforcePlayer(true);
}

export function voidLockStopEnforcement(): void {
  if (watchdog) clearInterval(watchdog);
  watchdog = null;
  started = false;
}
