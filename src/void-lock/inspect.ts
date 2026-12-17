import { VOID_LOCK_IDENTITY } from "./config";
import { voidLockHookOptional, VoidLockHookPriority } from "./mod";
import { voidLockGetSettings } from "./registry";
import { voidLockOpenRemotePanel, voidLockClosePanel } from "./ui";

type Group = AssetGroupItemName;
let inspected: { target: Character; group: Group } | null = null;
let screenRegistered = false;
let roomRegistered = false;
let textHookInstalled = false;
let inspectHookInstalled = false;

function returnToRoom(): void {
  inspected = null;
  voidLockClosePanel();
  const host = globalThis as typeof globalThis & {
    CommonSetScreen?: (screenType: string, screenName: string) => Promise<unknown> | unknown;
  };
  const inRoom = ChatRoomData !== null;
  try {
    void Promise.resolve(host.CommonSetScreen?.(inRoom ? "Online" : "Room", inRoom ? "ChatRoom" : "MainHall"))
      .catch((error) => console.warn("[Void Lock] Could not return from Lock Info.", error));
  } catch (error) {
    console.warn("[Void Lock] Could not return from Lock Info.", error);
  }
}

function openInspect(target: Character, group: Group): void {
  inspected = { target, group };
  const host = globalThis as typeof globalThis & {
    CommonSetScreen?: (screenType: string, screenName: string) => Promise<unknown> | unknown;
    DialogLeave?: () => void;
  };
  if (typeof host.CommonSetScreen !== "function") {
    voidLockOpenRemotePanel(target, group);
    return;
  }
  try {
    void Promise.resolve(host.CommonSetScreen("Character", VOID_LOCK_IDENTITY.inspectScreen))
      .catch((error) => {
        console.warn("[Void Lock] Lock Info screen could not open.", error);
        voidLockOpenRemotePanel(target, group);
      });
    host.DialogLeave?.();
  } catch (error) {
    console.warn("[Void Lock] Lock Info screen could not open.", error);
    voidLockOpenRemotePanel(target, group);
  }
}

export function voidLockRegisterInspectScreen(): boolean {
  const host = globalThis as typeof globalThis & {
    ServerPlayerChatRoom?: { register?: (entry: { screen: ScreenName; callback: () => boolean }) => void };
    CurrentScreen?: string;
  };
  const screen = window as unknown as Record<string, unknown>;
  const name = VOID_LOCK_IDENTITY.inspectScreen;

  if (!screenRegistered) {
    screen[name + "Background"] = "Sheet";
    screen[name + "Load"] = () => {
      const current = inspected;
      if (!current || !voidLockGetSettings(current.target, current.group)) {
        returnToRoom();
        return;
      }
      voidLockOpenRemotePanel(current.target, current.group);
    };
    screen[name + "Run"] = () => undefined;
    screen[name + "Click"] = () => undefined;
    screen[name + "Resize"] = () => undefined;
    screen[name + "Unload"] = () => voidLockClosePanel();
    screenRegistered = true;
  }

  if (!roomRegistered && typeof host.ServerPlayerChatRoom?.register === "function") {
    host.ServerPlayerChatRoom.register({
      screen: name as ScreenName,
      callback: () => (host.CurrentScreen as string) === name
    });
    roomRegistered = true;
  }

  if (!textHookInstalled) {
    textHookInstalled = voidLockHookOptional("TextLoad", VoidLockHookPriority.OVERRIDE, (_args, next) => {
      if ((host.CurrentScreen as string) === name) return undefined;
      return next(_args);
    });
  }

  if (!inspectHookInstalled) {
    inspectHookInstalled = voidLockHookOptional("DialogExtendItem", VoidLockHookPriority.ADD, (args, next) => {
      const item = args[1] as Item | undefined;
      const target = (globalThis as typeof globalThis & {
        CharacterGetCurrent?: () => Character | null;
      }).CharacterGetCurrent?.() ?? Player;
      const group = item?.Asset?.Group?.Name as Group | undefined;
      if (!item || !group) return next(args);
      const entry = voidLockGetSettings(target, group);
      if (!entry || entry.item.name !== item.Asset.Name) return next(args);
      openInspect(target, group);
      return undefined;
    });
  }

  return screenRegistered && roomRegistered && textHookInstalled && inspectHookInstalled;
}
