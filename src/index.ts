import { VOID_LOCK_IDENTITY, VOID_LOCK_LIMITS, VOID_LOCK_VERSION } from "./void-lock/config";
import { voidLockRegisterAsset } from "./void-lock/asset";
import { voidLockRegisterCommands } from "./void-lock/commands";
import { voidLockStartEnforcement } from "./void-lock/enforcement";
import { voidLockLogger } from "./void-lock/logging";
import { voidLockRegisterMod } from "./void-lock/mod";
import { voidLockStartRoomSync, voidLockBroadcastSnapshot } from "./void-lock/network";
import { voidLockRegisterSettingsMenu } from "./void-lock/ui";
import { voidLockLoadStorage, voidLockSaveStorage, voidLockWriteStrictMarker } from "./void-lock/storage";
import { voidLockStartTrustedClock, voidLockTrackOnlineTime } from "./void-lock/clock";

let bootstrapped = false;

async function waitForPlayer(): Promise<void> {
  const wait = (globalThis as typeof globalThis & { ServerIsLoggedInAsync?: () => Promise<unknown> }).ServerIsLoggedInAsync;
  if (typeof wait === "function") {
    try { await wait(); } catch { /* Continue waiting for Player globals. */ }
  }
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (typeof Player?.MemberNumber === "number" && Player.ExtensionSettings) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Player settings were not ready after 60 seconds.");
}

function addInventoryAsset(): void {
  if (!InventoryGet(Player, "ItemMisc")) {
    InventoryAdd(Player, VOID_LOCK_IDENTITY.assetName, "ItemMisc");
    return;
  }
  const existing = Player.Appearance.some((item) => item.Asset?.Name === VOID_LOCK_IDENTITY.assetName);
  if (!existing) InventoryAdd(Player, VOID_LOCK_IDENTITY.assetName, "ItemMisc");
}

async function initialize(): Promise<void> {
  await waitForPlayer();
  voidLockLoadStorage();
  voidLockStartTrustedClock();
  if (!(await voidLockRegisterAsset())) throw new Error("The Void Lock asset could not be registered.");
  try {
    addInventoryAsset();
  } catch (error) {
    voidLockLogger.warn("The lock icon was registered, but could not be added to the inventory.", error);
  }
  voidLockRegisterSettingsMenu();
  voidLockRegisterCommands();
  voidLockStartRoomSync();
  voidLockStartEnforcement();
  voidLockWriteStrictMarker();
  voidLockSaveStorage();
  setInterval(() => {
    if (typeof ServerPlayerIsInChatRoom === "function" && ServerPlayerIsInChatRoom()) {
      // The room-sync packet carries public settings only; combination hashes never leave the wearer.
      voidLockTrackOnlineTime();
      voidLockBroadcastSnapshot();
    }
  }, VOID_LOCK_LIMITS.keyholderHeartbeatMs);
  voidLockLogger.info("Ready. Version " + VOID_LOCK_VERSION + ".");
}

export function voidLockBootstrap(): void {
  if (bootstrapped) return;
  bootstrapped = true;
  if (!voidLockRegisterMod()) {
    voidLockLogger.warn("An instance with the same SDK identity is already registered. This copy was not started.");
    return;
  }
  void initialize().catch((error) => {
    voidLockLogger.error("Initialisation failed.", error);
  });
}

voidLockBootstrap();
