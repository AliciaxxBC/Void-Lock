import { VOID_LOCK_LIMITS } from "./config";
import { voidLockCheckCombination, voidLockPlace, voidLockUnlock, voidLockApplyUpdate } from "./actions";
import { voidLockOnPacket, voidLockOnRequest, voidLockRequest, voidLockSendPacket, voidLockStartMessaging } from "./messaging";
import { voidLockCanPutOn, voidLockHasKey, voidLockLockGroups } from "./registry";
import { voidLockApplyPublicStorage, voidLockPublicStorage, voidLockSaveStorage, voidLockState, voidLockWriteStrictMarker } from "./storage";
import { voidLockLogger } from "./logging";
import { voidLockRelationship } from "./relations";
import { voidLockAppendLog } from "./log";
import { voidLockPromptSingleKey } from "./consent";
import { voidLockCanGrantSingleKey, voidLockGrantSingleKey, voidLockHolderMember, voidLockAllowsCombinationUnlock } from "./sole-key";
import { voidLockBlockDecision, voidLockGetBlockMinimumRole, voidLockSetBlockControl, type VoidLockBlockKind } from "./block-controls";
import { voidLockCanLockPerLockStrict, voidLockCanMakePerLockStrictPermanent, voidLockApplyPerLockStrictAction } from "./strict-lock";
import type { VoidLockUpdate } from "./updates";

type Group = AssetGroupItemName;
let started = false;

function isGroup(value: unknown): value is Group {
  return typeof value === "string" && /^[A-Z][A-Za-z0-9]{0,40}$/.test(value);
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function findRoomCharacter(member: number): Character | null {
  return ChatRoomCharacter?.find((character) => character.MemberNumber === member) ?? null;
}

export function voidLockBroadcastSnapshot(): void {
  if (!ServerPlayerIsInChatRoom()) return;
  voidLockSendPacket("snapshot", { snapshot: voidLockPublicStorage() });
}

export function voidLockSendPlaceRequest(wearer: Character, group: Group): void {
  if (typeof wearer.MemberNumber !== "number") return;
  voidLockSendPacket("request-lock", { group, target: wearer.MemberNumber }, wearer.MemberNumber);
}

export function voidLockSendUnlockRequest(wearer: Character, group: Group, combination?: string): void {
  if (typeof wearer.MemberNumber !== "number") return;
  voidLockSendPacket("request-unlock", { group, target: wearer.MemberNumber, combination }, wearer.MemberNumber);
}

export function voidLockSendUpdateRequest(wearer: Character, group: Group, update: VoidLockUpdate): void {
  if (typeof wearer.MemberNumber !== "number") return;
  voidLockSendPacket("request-update", { group, target: wearer.MemberNumber, update }, wearer.MemberNumber);
}
export function voidLockSendBlockRequest(wearer: Character, kind: VoidLockBlockKind, disabled: boolean): void {
  if (typeof wearer.MemberNumber !== "number") return;
  voidLockSendPacket("request-block", { target: wearer.MemberNumber, kind, disabled }, wearer.MemberNumber);
}
export function voidLockSendStrictRequest(wearer: Character, action: "enable" | "disable" | "lock" | "unlock" | "permanent"): void {
  if (typeof wearer.MemberNumber !== "number") return;
  voidLockSendPacket("request-strict", { target: wearer.MemberNumber, action }, wearer.MemberNumber);
}

export function voidLockSendPerLockStrictRequest(
  wearer: Character,
  group: Group,
  action: "lock" | "permanent"
): void {
  if (typeof wearer.MemberNumber !== "number") return;
  voidLockSendPacket("request-lock-strict", { target: wearer.MemberNumber, group, action }, wearer.MemberNumber);
}

function respond(member: number, name: string, data: Record<string, unknown>): void {
  voidLockSendPacket(name, data, member);
}


export type VoidLockSingleKeyRequestResult =
  | { ok: true; accepted: boolean; reason?: "declined" }
  | { ok: false; accepted: false; reason: "timeout" | "invalid" };

export async function voidLockRequestSingleKey(
  wearer: Character,
  group: Group
): Promise<VoidLockSingleKeyRequestResult> {
  const member = wearer.MemberNumber;
  if (typeof member !== "number" || wearer.IsPlayer() ||
      !ChatRoomCharacter?.some((character) => character.MemberNumber === member)) {
    return { ok: false, accepted: false, reason: "invalid" };
  }
  const response = await voidLockRequest<{ accepted?: unknown }>(
    "request-single-key",
    member,
    { target: member, group },
    { transport: "packet", timeoutMs: VOID_LOCK_LIMITS.remoteTimeoutMs }
  );
  if (!response.ok) return { ok: false, accepted: false, reason: response.reason };
  return {
    ok: true,
    accepted: response.data?.accepted === true,
    ...(response.data?.accepted === true ? {} : { reason: "declined" as const })
  };
}

export function voidLockRegisterPackets(): void {
  voidLockStartMessaging();
  if (started) return;
  started = true;

  voidLockOnRequest<{ target?: unknown; group?: unknown }>("request-single-key", async (data, sender) => {
    const group = isGroup(data.group) ? data.group : null;
    const character = sender.character;
    const entry = group ? voidLockState.locks[group] : undefined;
    const context = {
      wearerMember: Player.MemberNumber,
      targetMember: data.target,
      senderMember: sender.memberNumber,
      senderCharacterMember: character?.MemberNumber,
      senderIsPlayer: character?.IsPlayer() ?? false,
      senderHasKey: !!(group && character && voidLockHasKey(group, character, Player))
    };
    if (!group || !entry || !character || !voidLockCanGrantSingleKey(entry, context)) {
      return { accepted: false, reason: "invalid" };
    }

    const accepted = await voidLockPromptSingleKey(sender.name, sender.memberNumber, group, entry.item.name);
    if (!accepted) return { accepted: false, reason: "declined" };

    const latest = voidLockState.locks[group];
    const stillValid = latest && voidLockCanGrantSingleKey(latest, {
      ...context,
      senderHasKey: voidLockHasKey(group, character, Player)
    });
    if (!latest || !stillValid || !voidLockGrantSingleKey(latest, sender.memberNumber)) {
      return { accepted: false, reason: "stale" };
    }

    const item = InventoryGet(Player, group);
    if (item) {
      item.Property ??= {};
      item.Property.LockMemberNumber = voidLockHolderMember(latest);
    }
    voidLockState.log = voidLockAppendLog(voidLockState.log, {
      kind: "config_changed", group, by: sender.memberNumber, detail: "single key granted"
    });
    voidLockSaveStorage();
    try { ChatRoomCharacterUpdate(Player); } catch { /* The public state snapshot below remains authoritative. */ }
    voidLockBroadcastSnapshot();
    return { accepted: true };
  });

  voidLockOnPacket<{ snapshot?: unknown }>("vl-snapshot", (data, sender) => {
    if (isRecord(data?.snapshot)) voidLockApplyPublicStorage(sender, data.snapshot);
  });

  voidLockOnPacket<{ group?: unknown; target?: unknown }>("vl-request-lock", (data, sender) => {
    if (data.target !== Player.MemberNumber || !isGroup(data.group)) return;
    if (!voidLockCanPutOn(sender, Player)) {
      respond(sender.MemberNumber!, "vl-lock-result", { group: data.group, ok: false, reason: "permission" });
      return;
    }
    const ok = voidLockPlace(Player, data.group, sender);
    respond(sender.MemberNumber!, "vl-lock-result", { group: data.group, ok, reason: ok ? "placed" : "denied" });
    if (ok) voidLockBroadcastSnapshot();
  });

  voidLockOnPacket<{ group?: unknown; target?: unknown; combination?: unknown }>("vl-request-unlock", async (data, sender) => {
    if (data.target !== Player.MemberNumber || !isGroup(data.group)) return;
    let authorised = voidLockHasKey(data.group, sender, Player);
    let result: "unlocked_key" | "unlocked_combination" = "unlocked_key";
    const lockEntry = voidLockState.locks[data.group];
    if (!authorised && lockEntry && voidLockAllowsCombinationUnlock(lockEntry) &&
        typeof data.combination === "string" && data.combination.length > 0) {
      const check = await voidLockCheckCombination(data.group, sender.MemberNumber!, data.combination);
      authorised = check === "ok";
      result = "unlocked_combination";
    }
    if (!authorised) {
      respond(sender.MemberNumber!, "vl-unlock-result", { group: data.group, ok: false, reason: "permission" });
      return;
    }
    const ok = voidLockUnlock(Player, data.group, sender, result, result === "unlocked_combination");
    respond(sender.MemberNumber!, "vl-unlock-result", { group: data.group, ok, reason: ok ? "unlocked" : "blocked" });
    if (ok) voidLockBroadcastSnapshot();
  });

  voidLockOnPacket<{ group?: unknown; target?: unknown; update?: unknown }>("vl-request-update", async (data, sender) => {
    if (data.target !== Player.MemberNumber || !isGroup(data.group) || !isRecord(data.update)) return;
    const ok = await voidLockApplyUpdate(Player, data.group, sender, data.update as VoidLockUpdate);
    respond(sender.MemberNumber!, "vl-update-result", { group: data.group, ok });
    if (ok) voidLockBroadcastSnapshot();
  });

  voidLockOnPacket<{ target?: unknown; group?: unknown; action?: unknown }>("vl-request-lock-strict", (data, sender) => {
    const member = sender.MemberNumber;
    if (data.target !== Player.MemberNumber || !isGroup(data.group) ||
        (data.action !== "lock" && data.action !== "permanent") ||
        !Number.isSafeInteger(member) || (member as number) < 0 || sender.IsPlayer() ||
        !ChatRoomCharacter?.some((character) => character.MemberNumber === member && character === sender)) return;

    const group = data.group;
    const action = data.action;
    const entry = voidLockState.locks[group];
    if (!entry) {
      respond(member as number, "vl-lock-strict-result", { group, action, ok: false, reason: "missing" });
      return;
    }
    const allowed = action === "lock"
      ? voidLockCanLockPerLockStrict(entry, member)
      : voidLockCanMakePerLockStrictPermanent(entry, member);
    if (!allowed) {
      respond(member as number, "vl-lock-strict-result", { group, action, ok: false, reason: "permission" });
      return;
    }

    const prompt = action === "lock"
      ? CharacterNickname(sender) + " requests to lock Strict Mode for " + group +
        ". You will not be able to disable Strict Mode for this lock. Allow this?"
      : CharacterNickname(sender) + " requests permanent Strict Mode for " + group +
        ". This cannot be disabled through Void Lock. Allow this permanently?";
    if (!confirm(prompt)) {
      respond(member as number, "vl-lock-strict-result", { group, action, ok: false, reason: "refused" });
      return;
    }

    const current = voidLockState.locks[group];
    const stillAllowed = current && (action === "lock"
      ? voidLockCanLockPerLockStrict(current, member)
      : voidLockCanMakePerLockStrictPermanent(current, member));
    if (!current || !stillAllowed ||
        !voidLockApplyPerLockStrictAction(current, member, CharacterNickname(sender), action)) {
      respond(member as number, "vl-lock-strict-result", { group, action, ok: false, reason: "stale" });
      return;
    }
    voidLockState.log = voidLockAppendLog(voidLockState.log, {
      kind: action === "lock" ? "lock_strict_locked" : "lock_strict_permanent",
      group,
      by: member as number
    });
    voidLockSaveStorage();
    respond(member as number, "vl-lock-strict-result", { group, action, ok: true });
    voidLockBroadcastSnapshot();
  });

  voidLockOnPacket<{ target?: unknown; action?: unknown }>("vl-request-strict", (data, sender) => {
    if (data.target !== Player.MemberNumber ||
      !["enable", "disable", "lock", "unlock", "permanent"].includes(String(data.action))) return;
    const action = data.action as "enable" | "disable" | "lock" | "unlock" | "permanent";
    const keyholder = voidLockHasAnyKey(sender);
    let allowed = false;
    if (action === "enable") allowed = keyholder && voidLockState.allowStrictLock === true && !voidLockState.strict;
    if (action === "lock") allowed = keyholder && voidLockState.allowStrictLock === true &&
      voidLockState.strict === true && !voidLockState.strictPermanent && voidLockState.strictLockedBy === undefined;
    if (action === "unlock") allowed = keyholder && voidLockState.strictLockedBy === sender.MemberNumber &&
      !voidLockState.strictPermanent;
    if (action === "permanent") allowed = Player.Ownership?.MemberNumber === sender.MemberNumber &&
      voidLockState.strict === true && !voidLockState.strictPermanent;
    if (action === "disable") allowed = sender.Ownership?.MemberNumber === Player.MemberNumber &&
      !voidLockState.strictPermanent;
    if (!allowed) {
      respond(sender.MemberNumber!, "vl-strict-result", { ok: false, action });
      return;
    }
    const accepted = confirm(CharacterNickname(sender) + " requests to " + action +
      " strict mode on your character. Accept this change?");
    if (!accepted) {
      respond(sender.MemberNumber!, "vl-strict-result", { ok: false, action, reason: "refused" });
      return;
    }
    if (action === "enable") {
      voidLockState.strict = true;
      voidLockState.strictSince = Date.now();
      voidLockState.strictBy = sender.MemberNumber;
      voidLockState.strictByName = CharacterNickname(sender);
    } else if (action === "lock") {
      voidLockState.strictLockedBy = sender.MemberNumber;
      voidLockState.strictLockedByName = CharacterNickname(sender);
    } else if (action === "unlock") {
      delete voidLockState.strictLockedBy;
      delete voidLockState.strictLockedByName;
    } else if (action === "permanent") {
      voidLockState.strictPermanent = true;
      voidLockWriteStrictMarker();
    } else {
      delete voidLockState.strict;
      delete voidLockState.strictSince;
      delete voidLockState.strictBy;
      delete voidLockState.strictByName;
      delete voidLockState.strictLockedBy;
      delete voidLockState.strictLockedByName;
    }
    voidLockState.enabled = true;
    voidLockState.log = voidLockAppendLog(voidLockState.log, {
      kind: action === "enable" ? "strict_enabled" : action === "disable" ? "strict_disabled" :
        action === "lock" ? "strict_locked" : action === "permanent" ? "strict_permanent" : "strict_unlocked",
      by: sender.MemberNumber
    });
    voidLockSaveStorage();
    respond(sender.MemberNumber!, "vl-strict-result", { ok: true, action });
    voidLockBroadcastSnapshot();
  });

  voidLockOnPacket<{ target?: unknown; kind?: unknown; disabled?: unknown }>("vl-request-block", (data, sender) => {
    if (data.target !== Player.MemberNumber ||
      (data.kind !== "garble" && data.kind !== "deaf" && data.kind !== "bcx") ||
      typeof data.disabled !== "boolean") return;
    const kind = data.kind as VoidLockBlockKind;
    const relation = voidLockRelationship(Player, sender);
    const decision = voidLockBlockDecision(kind, relation, sender.MemberNumber === Player.MemberNumber, voidLockGetBlockMinimumRole(voidLockState, kind));
    if (decision === "deny") {
      respond(sender.MemberNumber!, "vl-block-result", { ok: false, kind, reason: "permission" });
      return;
    }
    const accepted = decision === "allow" || confirm(
      CharacterNickname(sender) + " requests to change your " + kind + " block control. Allow this?"
    );
    if (!accepted) {
      respond(sender.MemberNumber!, "vl-block-result", { ok: false, kind, reason: "refused" });
      return;
    }
    voidLockSetBlockControl(voidLockState, kind, data.disabled, sender.MemberNumber!, CharacterNickname(sender));
    voidLockState.log = voidLockAppendLog(voidLockState.log, {
      kind: "config_changed", by: sender.MemberNumber, detail: "block " + kind + " " + (data.disabled ? "off" : "on")
    });
    voidLockSaveStorage();
    respond(sender.MemberNumber!, "vl-block-result", { ok: true, kind, disabled: data.disabled });
    voidLockBroadcastSnapshot();
  });

  voidLockOnPacket<{ kind?: unknown; ok?: unknown; reason?: unknown }>("vl-block-result", (data, sender) => {
    if (data.kind !== "garble" && data.kind !== "deaf" && data.kind !== "bcx") return;
    voidLockLogger.info("Block control " + data.kind + " request " +
      (data.ok === true ? "accepted" : "refused") + " by " + CharacterNickname(sender) + ".");
  });

  voidLockOnPacket<{ groups?: unknown }>("vl-request-ping", (_data, sender) => {
    respond(sender.MemberNumber!, "vl-presence", {
      enabled: voidLockState.enabled,
      strict: voidLockState.strict === true,
      locks: voidLockLockGroups(Player).length,
      timestamp: Date.now()
    });
  });

  voidLockOnPacket<{ group?: unknown; ok?: unknown; reason?: unknown }>("vl-lock-result", (data, sender) => {
    if (!isGroup(data.group)) return;
    voidLockLogger.info("Lock request " + (data.ok === true ? "accepted" : "refused") + " by " + CharacterNickname(sender) + " for " + data.group + ".");
  });
  voidLockOnPacket<{ group?: unknown; ok?: unknown }>("vl-unlock-result", (data, sender) => {
    if (!isGroup(data.group)) return;
    voidLockLogger.info("Unlock request " + (data.ok === true ? "accepted" : "refused") + " by " + CharacterNickname(sender) + ".");
  });
  voidLockOnPacket<{ group?: unknown; ok?: unknown }>("vl-update-result", (data, sender) => {
    if (!isGroup(data.group)) return;
    voidLockLogger.info("Configuration update " + (data.ok === true ? "accepted" : "refused") + " by " + CharacterNickname(sender) + ".");
  });
  voidLockOnPacket<{ ok?: unknown }>("vl-strict-result", (data, sender) => {
    voidLockLogger.info("Strict-mode request " + (data.ok === true ? "accepted" : "refused") + " by " + CharacterNickname(sender) + ".");
  });
  voidLockOnPacket<{ group?: unknown; action?: unknown; ok?: unknown; reason?: unknown }>("vl-lock-strict-result", (data, sender) => {
    if (!isGroup(data.group)) return;
    voidLockLogger.info("Per-lock Strict Mode " + String(data.action) + " request " +
      (data.ok === true ? "accepted" : "refused") + " by " + CharacterNickname(sender) + ".");
  });

  const chatRoomSync = (globalThis as typeof globalThis & { ChatRoomSync?: (...args: unknown[]) => unknown }).ChatRoomSync;
  if (typeof chatRoomSync === "function") {
    // The SDK hook below is the supported path; this guard only records that the host function exists.
    voidLockLogger.info("Room snapshot sync hook ready.");
  }
  if (typeof ServerPlayerIsInChatRoom === "function" && ServerPlayerIsInChatRoom()) voidLockBroadcastSnapshot();
}

function voidLockHasAnyKey(actor: Character): boolean {
  return Object.keys(voidLockState.locks).some((group) => voidLockHasKey(group as Group, actor, Player));
}

export function voidLockStartRoomSync(): boolean {
  voidLockRegisterPackets();
  return voidLockHookRoomSync();
}

function voidLockHookRoomSync(): boolean {
  const { voidLockHookOptional, VoidLockHookPriority } = roomHooks();
  return voidLockHookOptional("ChatRoomSync", VoidLockHookPriority.OBSERVE, (args, next) => {
    const result = next(args);
    voidLockBroadcastSnapshot();
    return result;
  });
}

function roomHooks(): typeof import("./mod") {
  return roomMod;
}
import * as roomMod from "./mod";
