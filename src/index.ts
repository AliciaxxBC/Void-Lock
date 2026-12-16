import { VOID_LOCK_LIMITS, VOID_LOCK_VERSION } from "./void-lock/config";
import { voidLockRegisterAsset } from "./void-lock/asset";
import { voidLockRegisterCommands } from "./void-lock/commands";
import { voidLockStartEnforcement } from "./void-lock/enforcement";
import { voidLockLogger } from "./void-lock/logging";
import { voidLockRegisterMod } from "./void-lock/mod";
import { voidLockStartRoomSync, voidLockBroadcastSnapshot } from "./void-lock/network";
import { voidLockRegisterSettingsMenu } from "./void-lock/ui";
import { voidLockLoadStorage, voidLockSaveStorage, voidLockWriteStrictMarker } from "./void-lock/storage";
import { voidLockStartTrustedClock, voidLockTrackOnlineTime } from "./void-lock/clock";

type GameWindow = typeof globalThis & {
  Player?: {
    MemberNumber?: number;
    ExtensionSettings?: Record<string, unknown>;
    Appearance?: unknown[];
  };
  AssetAdd?: unknown;
  AssetGet?: unknown;
  InventoryGet?: unknown;
  InventoryAdd?: unknown;
};

let bootstrapped = false;
let heartbeat: ReturnType<typeof setInterval> | null = null;

function hasGameRuntime(): boolean {
  const host = globalThis as GameWindow;
  return !!host.Player &&
    typeof host.AssetAdd === "function" &&
    typeof host.InventoryGet === "function";
}

function hasLoggedInPlayer(): boolean {
  const player = (globalThis as GameWindow).Player;
  return !!player &&
    typeof player.MemberNumber === "number" &&
    !!player.ExtensionSettings &&
    Array.isArray(player.Appearance);
}

async function waitForPlayer(timeoutMs = 180_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  let announcedGameRuntime = false;

  while (Date.now() < deadline) {
    if (hasGameRuntime() && !announcedGameRuntime) {
      announcedGameRuntime = true;
      voidLockLogger.info("Game runtime detected; waiting for the player login.");
    }
    if (hasLoggedInPlayer()) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error("Bondage Club game/player did not become ready within " + Math.round(timeoutMs / 1000) + " seconds.");
}

function addInventoryAsset(): void {
  const player = (globalThis as GameWindow).Player;
  if (!player) return;
  if (!InventoryGet(Player, "ItemMisc")) {
    InventoryAdd(Player, "VoidLock", "ItemMisc");
    return;
  }
  const existing = Player.Appearance.some((item) =>
    (item as { Asset?: { Name?: string } }).Asset?.Name === "VoidLock"
  );
  if (!existing) InventoryAdd(Player, "VoidLock", "ItemMisc");
}

async function initialize(): Promise<void> {
  voidLockLogger.info("Bundle evaluated; waiting for Bondage Club and player login.");
  await waitForPlayer();
  voidLockLogger.info("Player session ready; registering the Mod SDK.");
  if (!voidLockRegisterMod()) {
    voidLockLogger.warn("An instance with the Void Lock SDK identity is already registered; startup stopped.");
    return;
  }
  voidLockLogger.info("Mod SDK registered; loading isolated settings.");
  voidLockLoadStorage();
  voidLockStartTrustedClock();

  voidLockLogger.info("Registering the VoidLock asset.");
  if (!(await voidLockRegisterAsset())) {
    throw new Error("The VoidLock asset could not be registered after the game assets loaded.");
  }

  try {
    addInventoryAsset();
  } catch (error) {
    voidLockLogger.warn("The lock image is registered, but could not be added to the inventory.", error);
  }

  voidLockLogger.info("Registering settings, commands, room sync and enforcement.");
  voidLockRegisterSettingsMenu();
  voidLockRegisterCommands();
  voidLockStartRoomSync();
  voidLockStartEnforcement();
  voidLockWriteStrictMarker();
  voidLockSaveStorage();

  if (heartbeat) clearInterval(heartbeat);
  heartbeat = setInterval(() => {
    if (typeof ServerPlayerIsInChatRoom === "function" && ServerPlayerIsInChatRoom()) {
      voidLockTrackOnlineTime();
      voidLockBroadcastSnapshot();
    }
  }, VOID_LOCK_LIMITS.keyholderHeartbeatMs);

  voidLockLogger.info("Startup complete. Version " + VOID_LOCK_VERSION + ".");
}

export function voidLockBootstrap(): void {
  if (bootstrapped) return;
  bootstrapped = true;

  initialize().catch((error) => {
    voidLockLogger.error("Startup failed.", error);
  });
}

voidLockLogger.info("Main bundle loaded.");
voidLockBootstrap();
