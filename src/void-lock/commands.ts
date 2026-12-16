import { voidLockHookOptional, VoidLockHookPriority } from "./mod";
import { voidLockState, voidLockSaveStorage, voidLockWriteStrictMarker } from "./storage";
import { voidLockPlace, voidLockUnlock } from "./actions";
import { voidLockSendPlaceRequest, voidLockSendUnlockRequest, voidLockSendStrictRequest } from "./network";
import { voidLockGetSettings, voidLockHasKey } from "./registry";
import { voidLockOpenPanel } from "./ui";
import { voidLockLogger } from "./logging";

type Group = AssetGroupItemName;
let started = false;

function parseChat(args: unknown[]): { text: string; setText?: (value: string) => void } | null {
  const first = args[0];
  if (typeof first === "string") return { text: first };
  if (typeof first !== "object" || first === null) return null;
  const message = first as Record<string, unknown>;
  if (typeof message.Content === "string") {
    return {
      text: message.Content,
      setText: (value) => { message.Content = value; }
    };
  }
  return null;
}

function currentTarget(): Character {
  const selected = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
  return selected ?? Player;
}
function currentGroup(target: Character): Group | null {
  const group = target.FocusGroup?.Name;
  return typeof group === "string" ? group as Group : null;
}
function report(text: string): void {
  const local = (globalThis as typeof globalThis & { ChatRoomSendLocal?: (text: string) => void }).ChatRoomSendLocal;
  if (typeof local === "function") local("[Void Lock] " + text);
  else voidLockLogger.info(text);
}

function handleVlock(args: string[]): void {
  const action = (args[0] ?? "open").toLowerCase();
  if (action === "open" || action === "menu" || action === "help") {
    voidLockOpenPanel();
    return;
  }
  if (action === "on" || action === "off") {
    if (action === "off" && voidLockState.strictPermanent) {
      report("Permanent strict mode prevents disabling Void Lock.");
      return;
    }
    voidLockState.enabled = action === "on";
    voidLockSaveStorage();
    report("Void Lock " + (voidLockState.enabled ? "enabled." : "paused."));
    return;
  }
  const target = currentTarget();
  const group = currentGroup(target);
  if (action === "lock" || action === "seal") {
    if (!group) { report("Select an item group first."); return; }
    if (target.IsPlayer()) {
      const ok = voidLockPlace(target, group, Player);
      report(ok ? "Sealed " + group + "." : "Could not seal that item; check opt-in and permissions.");
    } else {
      voidLockSendPlaceRequest(target, group);
      report("Sent a seal request to " + CharacterNickname(target) + ".");
    }
    return;
  }
  if (action === "unlock" || action === "release") {
    if (!group) { report("Select an item group first."); return; }
    if (target.IsPlayer()) {
      const ok = voidLockUnlock(target, group, Player);
      report(ok ? "Released " + group + "." : "No key or valid permission for that item.");
    } else {
      voidLockSendUnlockRequest(target, group);
      report("Sent an unlock request to " + CharacterNickname(target) + ".");
    }
    return;
  }
  if (action === "status") {
    report("State: " + (voidLockState.enabled ? "active" : "paused") + "; seals: " + Object.keys(voidLockState.locks).length + "; strict: " + (voidLockState.strict ? "on" : "off") + ".");
    return;
  }
  report("Use /vlock, /vlock on|off|lock|unlock|status.");
}

function handleVstrict(args: string[]): void {
  const action = (args[0] ?? "status").toLowerCase();
  const target = currentTarget();
  if (!target.IsPlayer()) {
    if (action === "on" || action === "enable") voidLockSendStrictRequest(target, "enable");
    else if (action === "off" || action === "disable") voidLockSendStrictRequest(target, "disable");
    else report("Remote strict actions require an explicit request and wearer opt-in.");
    return;
  }
  if (action === "status") {
    report("Strict mode is " + (voidLockState.strictPermanent ? "permanent" : voidLockState.strict ? "enabled" : "disabled") + ".");
    return;
  }
  if (action === "on" || action === "enable") {
    if (voidLockState.strict) { report("Strict mode is already enabled."); return; }
    voidLockState.strict = true;
    voidLockState.strictSince = Date.now();
    voidLockState.enabled = true;
    voidLockState.log.push({ id: "cmd-" + Date.now(), at: Date.now(), kind: "strict_enabled", by: Player.MemberNumber });
  } else if (action === "off" || action === "disable") {
    if (voidLockState.strictPermanent) { report("Permanent strict mode cannot be disabled."); return; }
    delete voidLockState.strict;
    delete voidLockState.strictSince;
    delete voidLockState.strictBy;
    delete voidLockState.strictByName;
  } else if (action === "permanent") {
    if (!voidLockState.strict) { report("Enable strict mode first."); return; }
    if (Player.Ownership?.MemberNumber !== Player.MemberNumber) { report("Only the full owner can make strict mode permanent."); return; }
    if (!confirm("Make Void Lock strict mode permanent? It cannot be disabled from this interface.")) return;
    voidLockState.strictPermanent = true;
    voidLockWriteStrictMarker();
    voidLockState.log.push({ id: "cmd-" + Date.now(), at: Date.now(), kind: "strict_permanent", by: Player.MemberNumber });
  } else if (action === "allow") {
    voidLockState.allowStrictLock = true;
  } else if (action === "deny") {
    voidLockState.allowStrictLock = false;
  } else {
    report("Use /vstrict on|off|permanent|allow|deny|status.");
    return;
  }
  voidLockSaveStorage();
  report("Strict mode: " + (voidLockState.strictPermanent ? "permanent" : voidLockState.strict ? "enabled" : "disabled") + ".");
}

function handleVdress(): void {
  const target = currentTarget();
  if (target.IsPlayer()) {
    voidLockOpenPanel();
    return;
  }
  const remote = (target as Character & { VoidLock?: { remoteEnabled?: boolean } }).VoidLock;
  const allowed = !!remote?.remoteEnabled &&
    Object.keys((remote as { locks?: Record<string, unknown> } | undefined)?.locks ?? {}).some((group) => voidLockHasKey(group as Group, Player, target));
  if (!allowed) {
    report("The wearer has not enabled remote wardrobe access or you do not hold a key.");
    return;
  }
  void CommonSetScreen("Character", "Appearance" as ModuleScreens["Character"]);
}

function dispatch(text: string): boolean {
  const match = text.trim().match(/^\/(vlock|vstrict|vdress)(?:\s+([\s\S]*))?$/i);
  if (!match) return false;
  const name = match[1]!.toLowerCase();
  const args = (match[2] ?? "").trim().split(/\s+/).filter(Boolean);
  if (name === "vlock") handleVlock(args);
  else if (name === "vstrict") handleVstrict(args);
  else handleVdress();
  return true;
}

export function voidLockRegisterCommands(): boolean {
  if (started) return true;
  const installed = voidLockHookOptional("ChatRoomSendChat", VoidLockHookPriority.TOP, (args, next) => {
    const chat = parseChat(args);
    if (!chat) return next(args);
    const handled = dispatch(chat.text);
    return handled ? undefined : next(args);
  });
  started = installed;
  return installed;
}

export function voidLockCommandCanOpenSettings(group: Group): boolean {
  return !!voidLockGetSettings(Player, group);
}
