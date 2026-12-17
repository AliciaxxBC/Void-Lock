import { VOID_LOCK_LIMITS, VOID_LOCK_BASE_LOCKS, VOID_LOCK_IDENTITY } from "./config";
import { VOID_LOCK_ASSET_IMAGE } from "./asset";
import { voidLockHookOptional, VoidLockHookPriority } from "./mod";
import { voidLockLogger } from "./logging";
import { voidLockGetSettings, voidLockHasKey, voidLockIsMarked, voidLockMark, voidLockUnmark } from "./registry";
import { voidLockState, voidLockSaveStorage, voidLockStorageFor } from "./storage";
import { voidLockAppendLog } from "./log";
import { voidLockCanPutOn, voidLockSaveItem } from "./registry";
import { voidLockSendPacket } from "./messaging";
import { voidLockNow } from "./clock";
import { voidLockGuardAccountUpdate } from "./account-guard";
import { voidLockFilterSpeechOriginal } from "./anti-deaf";
import { voidLockOpenLockInfo } from "./keyholder";
import { voidLockDeserializeMarker, voidLockSerializeMarker } from "./marker";
import { voidLockBlockedCommand, VOID_LOCK_STRICT_BLOCKED_COMMANDS } from "./command-rules";
import type { VoidLockEntry, VoidLockSavedItem } from "./types";

type Group = AssetGroupItemName;
let started = false;
let lastAccountGuardLog = 0;
let internalDepth = 0;
let lastRestoreNotice = 0;
let watchdog: ReturnType<typeof setInterval> | null = null;

function internally<T>(operation: () => T): T {
  internalDepth++;
  try {
    return operation();
  } finally {
    internalDepth--;
  }
}

function groupFrom(value: unknown): Group | null {
  if (typeof value === "string") return value as Group;
  if (typeof value === "object" && value !== null) {
    const group = (value as Item).Asset?.Group?.Name;
    return typeof group === "string" ? group as Group : null;
  }
  return null;
}

function isOurGroup(group: unknown): group is Group {
  return typeof group === "string" && Object.hasOwn(voidLockState.locks, group);
}

function baseLock(entry: VoidLockEntry): AssetLockType {
  const name = entry.baseLock;
  return (name && (VOID_LOCK_BASE_LOCKS as readonly string[]).includes(name) ? name : "ExclusivePadlock") as AssetLockType;
}

function buildOriginal(group: Group, saved: VoidLockSavedItem): Item | null {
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
  item.Property.LockedBy = baseLock(entry);
  item.Property.LockMemberNumber = entry.owner;
  item.Property.Effect = [...new Set([...(item.Property.Effect ?? []), "Lock" as EffectName])];
  (item.Property as NonNullable<Item["Property"]> & { VoidLock?: boolean }).VoidLock = true;
  try {
    ValidationSanitizeLock(Player, item);
  } catch (error) {
    voidLockLogger.warn("The game refused to validate the Void Lock seal.", error);
    return false;
  }
  return item.Property?.LockedBy === baseLock(entry);
}

function removeSlot(group: Group): void {
  for (let index = Player.Appearance.length - 1; index >= 0; index--) {
    if (Player.Appearance[index]?.Asset?.Group?.Name === group) Player.Appearance.splice(index, 1);
  }
}

function restoreSlot(group: Group, entry: VoidLockEntry): boolean {
  const template = buildOriginal(group, entry.item);
  if (!template || !stampLock(template, entry)) return false;
  try {
    ValidationSanitizeProperties(Player, template);
  } catch (error) {
    voidLockLogger.warn("Item property sanitation failed during restore.", error);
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
  return entry.onlineTimer !== true || (typeof ServerPlayerIsInChatRoom === "function" && ServerPlayerIsInChatRoom());
}

function releaseExpired(group: Group, entry: VoidLockEntry): void {
  const item = InventoryGet(Player, group);
  if (item) {
    voidLockUnmark(item);
    internally(() => InventoryUnlock(Player, group));
    if (entry.removeOnTimer) internally(() => InventoryRemove(Player, group));
  }
  delete voidLockState.locks[group];
  voidLockState.log = voidLockAppendLog(voidLockState.log, { kind: "unlocked_timer", group });
  voidLockSaveStorage();
}

export function voidLockEnforcePlayer(force = false): boolean {
  if (!voidLockState.enabled || internalDepth > 0) return false;
  let changed = false;
  for (const [rawGroup, entry] of Object.entries(voidLockState.locks)) {
    const group = rawGroup as Group;
    if (timerExpired(entry)) {
      releaseExpired(group, entry);
      changed = true;
      continue;
    }
    const current = InventoryGet(Player, group);
    const intact = current?.Asset?.Name === entry.item.name &&
      current.Property?.LockedBy === baseLock(entry);
    if (intact) {
      if (!voidLockIsMarked(current)) {
        voidLockMark(current!);
        changed = true;
      }
      continue;
    }
    if (!force && Date.now() - entry.placedAt < VOID_LOCK_LIMITS.restoreGraceMs) continue;
    if (restoreSlot(group, entry)) {
      changed = true;
      voidLockState.log = voidLockAppendLog(voidLockState.log, { kind: "restored", group });
    } else {
      voidLockLogger.warn("Unable to restore the sealed slot " + group + "; its asset may be unavailable.");
    }
  }
  if (changed) {
    voidLockSaveStorage();
    try {
      CharacterRefresh(Player);
      if (typeof ServerPlayerIsInChatRoom === "function" && ServerPlayerIsInChatRoom()) ChatRoomCharacterUpdate(Player);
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
      const group = rawGroup as Group;
      const lock = voidLockState.locks[rawGroup];
      const template = buildOriginal(group, saved);
      if (!template) continue;
      if (lock && !stampLock(template, lock)) continue;
      removeSlot(group);
      Player.Appearance.push(template);
    }
    CharacterRefresh(Player);
    if (typeof ServerPlayerIsInChatRoom === "function" && ServerPlayerIsInChatRoom()) ChatRoomCharacterUpdate(Player);
    else ServerPlayerAppearanceSync();
  });
}

function installChatCommandGuards(): void {
  voidLockHookOptional("ChatRoomSendChat", VoidLockHookPriority.TOP, (args, next) => {
    const raw = typeof args[0] === "string" ? args[0] :
      typeof args[0] === "object" && args[0] !== null && typeof (args[0] as Record<string, unknown>).Content === "string"
        ? (args[0] as Record<string, string>).Content : "";
    if (!raw.startsWith("/")) return next(args);
    const entries = Object.values(voidLockState.locks);
    const hasLock = entries.length > 0;
    const configured = entries.some(entry => entry.preventCheatCommands)
      ? VOID_LOCK_STRICT_BLOCKED_COMMANDS : [];
    const blocked = voidLockBlockedCommand(raw, configured, {
      hasVoidLock: hasLock,
      hasVoidLockItem: hasLock,
      outfitLocked: entries.some(entry => entry.lockOutfit),
      strict: voidLockState.strict === true,
      canLeave: () => !voidLockState.strict
    });
    if (!blocked) return next(args);
    voidLockLogger.warn("Blocked command " + blocked + " by Void Lock.");
    voidLockState.log = voidLockAppendLog(voidLockState.log, {
      kind: "blocked_command",
      detail: blocked
    });
    voidLockSaveStorage();
    const local = (globalThis as typeof globalThis & { ChatRoomSendLocal?: (text: string) => void }).ChatRoomSendLocal;
    if (typeof local === "function") local("[Void Lock] This command is blocked by the active seal.");
    return;
  });
}

function installSpeechFilter(): void {
  voidLockHookOptional("ChatRoomMessage", VoidLockHookPriority.TOP, (args, next) => {
    const raw = args[0];
    if (typeof raw !== "object" || raw === null) return next(args);
    const getDeafLevel = (Player as Character & { GetDeafLevel?: () => number }).GetDeafLevel;
    const deafLevel = typeof getDeafLevel === "function" ? getDeafLevel.call(Player) : 0;
    const filtered = voidLockFilterSpeechOriginal(raw as Record<string, unknown>, {
      antiGarbleOff: voidLockState.antiGarbleOff === true,
      antiDeafOff: voidLockState.antiDeafOff === true,
      deafLevel
    });
    if (filtered.removed.length > 0) {
      args[0] = filtered.message;
      voidLockLogger.info("Removed hidden original speech fields: " + filtered.removed.join(", "));
    }
    return next(args);
  });
}

function installAccountUpdateGuard(): void {
  voidLockHookOptional("ServerAccountUpdate", VoidLockHookPriority.ADD, (args, next) => {
    const extension = Player.ExtensionSettings as unknown as Record<string, unknown> | undefined;
    const shared = (Player as unknown as Character & { OnlineSharedSettings?: Record<string, unknown> }).OnlineSharedSettings;
    const saved = extension?.[VOID_LOCK_IDENTITY.storageKey];
    const permanent = voidLockState.strictPermanent === true;
    const result = voidLockGuardAccountUpdate(args[0], {
      key: VOID_LOCK_IDENTITY.storageKey,
      saved,
      markKey: VOID_LOCK_IDENTITY.strictMarker,
      permanent,
      markValue: true
    });
    if (result.saveEdited || result.markDropped) {
      if (Date.now() - lastAccountGuardLog > 60_000) {
        voidLockLogger.warn("Preserved Void Lock settings during an account update.");
        lastAccountGuardLog = Date.now();
      }
      voidLockSaveStorage();
    }
    if (permanent && shared && shared[VOID_LOCK_IDENTITY.strictMarker] !== true) {
      shared[VOID_LOCK_IDENTITY.strictMarker] = true;
    }
    return next(args);
  });
}

function installSafewordProtection(): void {
  for (const functionName of ["ChatRoomSafewordRevert", "ChatRoomSafewordRelease"]) {
    voidLockHookOptional(functionName, VoidLockHookPriority.OBSERVE, (args, next) => {
      if (!voidLockState.strict) return next(args);
      const snapshot = captureWornState();
      try {
        return next(args);
      } finally {
        setTimeout(() => {
          restoreWornState(snapshot);
          voidLockState.log = voidLockAppendLog(voidLockState.log, { kind: "safeword_restored" });
          voidLockSaveStorage();
        }, 500);
      }
    });
  }
}

function releaseAuthorised(group: Group, target: Character): boolean {
  if (!voidLockHasKey(group, Player, target)) {
    voidLockLogger.warn("Blocked an unauthorised removal attempt for " + group + ".");
    return false;
  }
  if (target.IsPlayer()) {
    delete voidLockState.locks[group];
    voidLockSaveStorage();
  }
  return true;
}

function installMarkerSerialization(): void {
  voidLockHookOptional("ItemPropertiesCompress", VoidLockHookPriority.ADD, (args, next) => {
    const item = args[0] as Item | undefined;
    const compressed = next(args);
    return voidLockSerializeMarker(compressed, !!item && voidLockIsMarked(item));
  });
  voidLockHookOptional("ItemPropertiesDecompress", VoidLockHookPriority.ADD, (args, next) => {
    const decompressed = next(args);
    return voidLockDeserializeMarker(args[0], decompressed);
  });
}

function installPostSyncRelock(): void {
  for (const hookName of ["ChatRoomSync", "ChatRoomCharacterItemUpdate", "ServerAppearanceLoadFromBundle"]) {
    voidLockHookOptional(hookName, VoidLockHookPriority.OBSERVE, (args, next) => {
      const result = next(args);
      if (Player && Player.IsPlayer() && Object.keys(voidLockState.locks).length > 0) {
        voidLockEnforcePlayer();
      }
      return result;
    });
  }
}

function installVoidLockAssetHook(): void {
  voidLockHookOptional("InventoryLock", VoidLockHookPriority.ADD, (args, next) => {
    const rawLock = args[2] as string | { Asset?: { Name?: string } } | undefined;
    const lockName = typeof rawLock === "string" ? rawLock : rawLock?.Asset?.Name;
    if (lockName !== VOID_LOCK_IDENTITY.assetName) return next(args);
    const target = args[0] as Character | undefined;
    const itemOrGroup = args[1];
    const item = typeof itemOrGroup === "string" && target ? InventoryGet(target, itemOrGroup as Group) : itemOrGroup as Item | undefined;
    const actor = (args[3] as Character | undefined) ?? Player;
    const group = item?.Asset?.Group?.Name as Group | undefined;
    if (!target || !item || !group || !voidLockCanPutOn(actor, target)) return;
    if (item.Property?.LockedBy || typeof target.MemberNumber !== "number" || typeof actor.MemberNumber !== "number") return;
    if (!target.IsPlayer()) {
      voidLockSendPacket("request-lock", { group, target: target.MemberNumber }, target.MemberNumber);
      return;
    }
    const saved = voidLockSaveItem(item);
    voidLockMark(item);
    const argsNext = [...args];
    argsNext[2] = "ExclusivePadlock";
    const result = next(argsNext);
    const locked = InventoryGet(target, group);
    if (!locked?.Property?.LockedBy) {
      voidLockUnmark(item);
      return result;
    }
    (locked.Property as NonNullable<Item["Property"]> & { VoidLock?: boolean }).VoidLock = true;
    const storage = voidLockStorageFor(target);
    if (storage) {
      storage.enabled = true;
      storage.locks[group] = {
        item: saved,
        owner: actor.MemberNumber,
        placedAt: voidLockNow(),
        baseLock: "ExclusivePadlock"
      };
      voidLockSaveStorage();
    }
    return result;
  });
}


function isVoidLockItem(item: Item | null | undefined, target: Character | null | undefined): boolean {
  if (!item || !target || item.Asset?.Name === undefined) return false;
  if (voidLockIsMarked(item)) return true;
  const group = item.Asset.Group?.Name as Group | undefined;
  if (!group) return false;
  return voidLockGetSettings(target, group)?.item.name === item.Asset.Name;
}

function installLockDialogHooks(): void {
  voidLockHookOptional("DialogCanUnlock", VoidLockHookPriority.OVERRIDE, (args, next) => {
    const target = args[0] as Character | undefined;
    const item = args[1] as Item | undefined;
    if (!isVoidLockItem(item, target)) return next(args);
    const group = groupFrom(item);
    return group ? voidLockHasKey(group, Player, target!) : next(args);
  });


  voidLockHookOptional("DialogInventoryAdd", VoidLockHookPriority.ADD, (args, next) => {
    const target = args[0] as Character | undefined;
    const item = args[1] as Item | undefined;
    const remoteState = target as (Character & { VoidLock?: unknown }) | undefined;
    if (item?.Asset?.Name === VOID_LOCK_IDENTITY.assetName &&
        target && !target.IsPlayer() && !remoteState?.VoidLock) return;
    return next(args);
  });

  voidLockHookOptional("DialogCanInspectLock", VoidLockHookPriority.ADD, (args, next) => {
    const item = args[0] as Item | undefined;
    const target = (globalThis as typeof globalThis & { CharacterGetCurrent?: () => Character | null }).CharacterGetCurrent?.() ?? Player;
    return isVoidLockItem(item, target) ? true : next(args);
  });

  // Use the built-in item inspection action as Void Lock's Lock Info entry point.
  voidLockHookOptional("DialogExtendItem", VoidLockHookPriority.ADD, (args, next) => {
    const item = args[1] as Item | undefined;
    const target = (globalThis as typeof globalThis & { CharacterGetCurrent?: () => Character | null }).CharacterGetCurrent?.() ?? Player;
    if (!isVoidLockItem(item, target)) return next(args);
    const group = groupFrom(item);
    if (!group) return next(args);
    voidLockOpenLockInfo(target, group);
    return;
  });

  voidLockHookOptional("DialogGetLockIcon", VoidLockHookPriority.ADD, (args, next) => {
    const item = args[0] as Item | undefined;
    const target = (globalThis as typeof globalThis & { CharacterGetCurrent?: () => Character | null }).CharacterGetCurrent?.() ?? Player;
    if (!isVoidLockItem(item, target)) return next(args);
    return [VOID_LOCK_IDENTITY.assetName as InventoryIcon];
  });

  voidLockHookOptional("ElementButton.CreateForAsset", VoidLockHookPriority.OBSERVE, (args, next) => {
    const candidate = args[1] as { Name?: string; Asset?: { Name?: string } } | undefined;
    const name = candidate?.Asset?.Name ?? candidate?.Name;
    if (name === VOID_LOCK_IDENTITY.assetName) {
      const options = (typeof args[4] === "object" && args[4] !== null ? args[4] : {}) as Record<string, unknown>;
      options.image = VOID_LOCK_ASSET_IMAGE;
      args[4] = options;
    }
    return next(args);
  });

  voidLockHookOptional("ElementButton._ParseIcons", VoidLockHookPriority.ADD, (args, next) => {
    const result = next(args) as { iconGrid?: HTMLElement; tooltip?: [HTMLElement, HTMLElement] } | null;
    if (!result) return result;
    for (const image of result.iconGrid?.querySelectorAll('img[data-name="' + VOID_LOCK_IDENTITY.assetName + '"]') ?? []) {
      if (image instanceof HTMLImageElement && image.src !== VOID_LOCK_ASSET_IMAGE) image.src = VOID_LOCK_ASSET_IMAGE;
    }
    const label = result.tooltip?.[1]?.querySelector('[id$="-icon-li-' + VOID_LOCK_IDENTITY.assetName + '"]');
    if (label instanceof HTMLElement) {
      label.style.backgroundImage = 'url("' + VOID_LOCK_ASSET_IMAGE + '")';
      label.textContent = VOID_LOCK_IDENTITY.name;
    }
    return result;
  });

  voidLockHookOptional("DrawImageResize", VoidLockHookPriority.ADD, (args, next) => {
    const previewPath = "Assets/Female3DCG/ItemMisc/Preview/" + VOID_LOCK_IDENTITY.assetName + ".png";
    if (args[0] === previewPath) args[0] = VOID_LOCK_ASSET_IMAGE;
    return next(args);
  });

  voidLockHookOptional("DrawPreviewIcons", VoidLockHookPriority.ADD, (args, next) => {
    const icons = args[0];
    if (Array.isArray(icons)) {
      args[0] = icons.map((icon: string | { name?: string }) => typeof icon === "string" ? icon : icon.name ?? "");
    }
    return next(args);
  });

  voidLockHookOptional("InventoryIsPermissionBlocked", VoidLockHookPriority.ADD, (args, next) => {
    const target = args[0] as Character | undefined;
    const assetName = args[1];
    if (assetName !== VOID_LOCK_IDENTITY.assetName || !target) return next(args);
    return !voidLockCanPutOn(Player, target);
  });

  voidLockHookOptional("InventoryTogglePermission", VoidLockHookPriority.ADD, (args, next) => {
    const item = args[0] as Item | undefined;
    if (item?.Asset?.Name === VOID_LOCK_IDENTITY.assetName) return undefined;
    return next(args);
  });

  voidLockHookOptional("DialogMenuButtonBuild", VoidLockHookPriority.ADD, (args, next) => {
    const result = next(args);
    const target = args[0] as Character | undefined;
    const focus = target?.FocusGroup?.Name as Group | undefined;
    const state = globalThis as unknown as { DialogMenuMode?: string; DialogMenuButton?: unknown[] };
    if (state.DialogMenuMode === "locked" && focus &&
        isVoidLockItem(InventoryGet(target!, focus), target)) {
      if (Array.isArray(state.DialogMenuButton)) {
        state.DialogMenuButton = state.DialogMenuButton.map((button) => button === "InspectLockDisabled" ? "InspectLock" : button);
      }
    }
    return result;
  });

  voidLockHookOptional("DialogSetStatus", VoidLockHookPriority.ADD, (args, next) => {
    const target = (globalThis as typeof globalThis & { CharacterGetCurrent?: () => Character | null }).CharacterGetCurrent?.() ?? Player;
    const group = target?.FocusGroup?.Name as Group | undefined;
    const status = args[0];
    if (typeof status === "string" && status.startsWith("This looks like its locked by a") &&
        group && isVoidLockItem(InventoryGet(target!, group), target)) {
      args[0] = "This looks like its locked by Void Lock";
    }
    return next(args);
  });

  voidLockHookOptional("ServerSend", VoidLockHookPriority.ADD, (args, next) => {
    const command = args[0];
    const data = args[1] as { Dictionary?: unknown[] } | undefined;
    if (command === "ChatRoomChat" && Array.isArray(data?.Dictionary)) {
      let changed = false;
      const dictionary = data.Dictionary.map((entry) => {
        if (typeof entry !== "object" || entry === null) return entry;
        const record = entry as Record<string, unknown>;
        if (record.AssetName !== VOID_LOCK_IDENTITY.assetName || typeof record.Tag !== "string") return entry;
        changed = true;
        return { Tag: record.Tag, Text: VOID_LOCK_IDENTITY.name };
      });
      if (changed) args[1] = { ...data, Dictionary: dictionary };
    }
    return next(args);
  });
}

function installItemGuards(): void {
  voidLockHookOptional("InventoryUnlock", VoidLockHookPriority.TOP, (args, next) => {
    const target = args[0] as Character | undefined;
    const group = groupFrom(args[1]);
    if (internalDepth > 0 || !target || !group || !isOurGroup(group) || !target.IsPlayer()) return next(args);
    const entry = voidLockGetSettings(target, group);
    if (!entry || !releaseAuthorised(group, target)) return;
    return next(args);
  });

  const removeItems = (args: unknown[], next: (args?: unknown[]) => unknown) => {
    const target = args[0] as Character | undefined;
    if (internalDepth > 0 || !target?.IsPlayer()) return next(args);
    const raw = Array.isArray(args[1]) ? args[1] : [args[1]];
    const groups = raw.map(groupFrom).filter((group): group is Group => !!group && isOurGroup(group));
    for (const group of groups) {
      if (!releaseAuthorised(group, target)) return [];
    }
    return next(args);
  };
  if (!voidLockHookOptional("InventoryRemoveItems", VoidLockHookPriority.TOP, removeItems)) {
    voidLockHookOptional("InventoryRemove", VoidLockHookPriority.TOP, removeItems);
  }

  voidLockHookOptional("InventoryWear", VoidLockHookPriority.TOP, (args, next) => {
    const target = args[0] as Character | undefined;
    const group = groupFrom(args[2]);
    if (internalDepth > 0 || !target || !group || !isOurGroup(group) || !target.IsPlayer()) return next(args);
    const incoming = typeof args[1] === "object" && args[1] !== null ? args[1] as Item : null;
    const entry = voidLockGetSettings(target, group);
    if (!entry) return next(args);
    if (incoming?.Asset?.Name === entry.item.name) return next(args);
    if (!releaseAuthorised(group, target)) return InventoryGet(target, group);
    return next(args);
  });
}

export function voidLockStartEnforcement(): void {
  const firstStart = !started;
  started = true;
  installMarkerSerialization();
  installPostSyncRelock();
  installVoidLockAssetHook();
  installLockDialogHooks();
  installItemGuards();
  installAccountUpdateGuard();
  installSpeechFilter();
  installChatCommandGuards();
  installSafewordProtection();
  if (!watchdog) {
    watchdog = setInterval(() => {
      if (typeof Player?.MemberNumber === "number") voidLockEnforcePlayer();
    }, VOID_LOCK_LIMITS.watchdogMs);
  }
  if (firstStart) voidLockEnforcePlayer(true);
}

export function voidLockStopEnforcement(): void {
  if (watchdog) clearInterval(watchdog);
  watchdog = null;
  started = false;
}


export function voidLockSetBaseLockInternal(
  target: Character,
  group: Group,
  lock: NonNullable<VoidLockEntry["baseLock"]>,
  actor: Character
): boolean {
  if (!target.IsPlayer() || !(VOID_LOCK_BASE_LOCKS as readonly string[]).includes(lock)) return false;
  const item = InventoryGet(target, group);
  if (!item) return false;
  const old = item.Property?.LockedBy;
  return internally(() => {
    try {
      voidLockUnmark(item);
      InventoryUnlock(target, group);
      InventoryLock(target, item, lock as AssetLockType, actor);
      const current = InventoryGet(target, group);
      if (!current || current.Property?.LockedBy !== lock) {
        if (old && (VOID_LOCK_BASE_LOCKS as readonly string[]).includes(old)) {
          InventoryLock(target, current ?? item, old as AssetLockType, actor);
          const restored = InventoryGet(target, group);
          if (restored) voidLockMark(restored);
        }
        return false;
      }
      voidLockMark(current);
      return true;
    } catch (error) {
      voidLockLogger.error("Base lock swap failed for " + group + ".", error);
      const current = InventoryGet(target, group);
      if (current && old && (VOID_LOCK_BASE_LOCKS as readonly string[]).includes(old)) {
        try {
          InventoryLock(target, current, old as AssetLockType, actor);
          voidLockMark(InventoryGet(target, group) ?? current);
        } catch (restoreError) {
          voidLockLogger.error("Failed to restore the prior base lock.", restoreError);
        }
      }
      return false;
    }
  });
}
