import { VOID_LOCK_LIMITS, VOID_LOCK_VERSION, VOID_LOCK_IDENTITY } from "./void-lock/config";
import { voidLockRegisterAsset, VOID_LOCK_ASSET_IMAGE } from "./void-lock/asset";
import { voidLockRegisterCommands } from "./void-lock/commands";
import { voidLockStartEnforcement } from "./void-lock/enforcement";
import { voidLockLogger } from "./void-lock/logging";
import { voidLockAlreadyLoaded, voidLockHookStatus, voidLockRegisterMod } from "./void-lock/mod";
import { voidLockStartMessaging } from "./void-lock/messaging";
import { voidLockStartRoomSync, voidLockBroadcastSnapshot } from "./void-lock/network";
import { voidLockRegisterSettingsMenu } from "./void-lock/ui";
import { voidLockLoadStorage, voidLockSaveStorage, voidLockWriteStrictMarker } from "./void-lock/storage";
import { voidLockStartTrustedClock, voidLockTrackOnlineTime } from "./void-lock/clock";
import { voidLockResolvePendingKeyholderRequests } from "./void-lock/keyholder";

type LoginPlayer = Character & {
  ExtensionSettings: Record<string, unknown>;
  MemberNumber: number;
  Appearance: Item[];
};
type DiagnosticEntry = { status: "PASS" | "FAIL"; detail: string };
type DiagnosticReport = Record<string, DiagnosticEntry>;
type InventoryApi = typeof globalThis & {
  Player?: LoginPlayer;
  InventoryAvailable?: (character: Character, assetName: string, groupName: AssetGroupItemName) => boolean;
  InventoryAdd?: (character: Character, assetName: string, groupName: AssetGroupItemName) => unknown;
  ServerPlayerInventorySync?: () => unknown;
  ChatRoomSendLocal?: (text: string) => void;
  VoidLock?: { version?: string; diagnose?: () => DiagnosticReport };
};

const host = globalThis as InventoryApi;
const setup: Record<string, boolean> = Object.create(null) as Record<string, boolean>;
let currentPlayer: LoginPlayer | null = null;
let currentMember: number | null = null;
let currentSettings: Record<string, unknown> | null = null;
let heartbeat: ReturnType<typeof setInterval> | null = null;
let extensionMenuRegistered = false;
let assetRegistrationAttempt: Promise<boolean> | null = null;
let imageLoaded = false;
let imageFailed = false;
let loadedNoticeSession = "";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loggedInPlayer(): LoginPlayer | null {
  const player = host.Player;
  if (!player ||
      typeof player.MemberNumber !== "number" ||
      !player.ExtensionSettings ||
      !Array.isArray(player.Appearance)) return null;
  return player;
}

function reportStep(label: string, action: () => void | boolean): boolean {
  try {
    const result = action();
    setup[label] = result !== false;
    return setup[label]!;
  } catch (error) {
    setup[label] = false;
    voidLockLogger.error("Startup step failed: " + label + ". It will be retried.", error);
    return false;
  }
}

async function reportAssetStep(): Promise<boolean> {
  if (setup.asset) return true;
  if (assetRegistrationAttempt) return assetRegistrationAttempt;
  const attempt = (async (): Promise<boolean> => {
    try {
      const ready = await voidLockRegisterAsset(15_000);
      if (!ready) throw new Error("Bondage Club has not exposed the ItemMisc asset group yet.");
      setup.asset = true;
      return true;
    } catch (error) {
      setup.asset = false;
      voidLockLogger.error("Startup step failed: lock asset registration. It will be retried.", error);
      return false;
    }
  })();
  assetRegistrationAttempt = attempt;
  try {
    return await attempt;
  } finally {
    if (assetRegistrationAttempt === attempt) assetRegistrationAttempt = null;
  }
}

function inventoryHasLock(player: LoginPlayer): boolean {
  const available = host.InventoryAvailable;
  return typeof available === "function" && available(player, VOID_LOCK_IDENTITY.assetName, "ItemMisc");
}

function ensureInventoryAsset(player: LoginPlayer): void {
  if (typeof host.InventoryAvailable !== "function" || typeof host.InventoryAdd !== "function") {
    throw new Error("InventoryAvailable/InventoryAdd are not available in this Bondage Club client.");
  }
  if (!inventoryHasLock(player)) {
    host.InventoryAdd(player, VOID_LOCK_IDENTITY.assetName, "ItemMisc");
    host.ServerPlayerInventorySync?.();
  }
  if (!inventoryHasLock(player)) {
    throw new Error("InventoryAdd ran, but InventoryAvailable still reports no VoidLock entry.");
  }
}

function showLoadedNotice(player: LoginPlayer): void {
  const session = String(player.MemberNumber) + ":" + VOID_LOCK_VERSION;
  if (loadedNoticeSession === session) return;
  loadedNoticeSession = session;
  const message = "Void Lock loaded (" + VOID_LOCK_VERSION + ")";
  console.info("[Void Lock] " + message);

  if (typeof document !== "undefined" && document.body) {
    document.getElementById("void-lock-loaded-notice")?.remove();
    const notice = document.createElement("div");
    notice.id = "void-lock-loaded-notice";
    notice.textContent = message;
    notice.setAttribute("role", "status");
    notice.setAttribute("aria-live", "polite");
    notice.style.cssText = "position:fixed;z-index:2147483646;top:18px;right:18px;padding:12px 18px;border:1px solid #9a72c2;border-radius:10px;background:linear-gradient(120deg,#302040,#130e1d);color:#f6edff;font:600 14px/1.4 system-ui,sans-serif;box-shadow:0 10px 32px #0009;pointer-events:none";
    document.body.append(notice);
    setTimeout(() => notice.remove(), 7000);
  }
  if (typeof ServerPlayerIsInChatRoom === "function" && ServerPlayerIsInChatRoom()) {
    host.ChatRoomSendLocal?.("[Void Lock] " + message);
  }
}

function probeImage(): void {
  try {
    const image = new Image();
    image.onload = () => { imageLoaded = true; imageFailed = false; };
    image.onerror = () => { imageFailed = true; imageLoaded = false; };
    image.src = VOID_LOCK_ASSET_IMAGE;
  } catch {
    imageFailed = true;
  }
}

function diagnosticStatus(ok: boolean, detail: string): DiagnosticEntry {
  return { status: ok ? "PASS" : "FAIL", detail };
}

function diagnose(): DiagnosticReport {
  const player = loggedInPlayer();
  let assetPresent = false;
  try {
    assetPresent = typeof AssetGet === "function" &&
      !!AssetGet("Female3DCG", "ItemMisc", VOID_LOCK_IDENTITY.assetName);
  } catch {
    assetPresent = false;
  }
  const inInventory = !!player && inventoryHasLock(player);
  const hooks = voidLockHookStatus();
  const requiredHooks = [
    "InventoryLock",
    "InventoryUnlock",
    "DialogInventoryAdd",
    "InventoryWear",
    "ItemPropertiesCompress",
    "ItemPropertiesDecompress",
    "DialogCanUnlock",
    "DialogCanInspectLock",
    "DialogGetLockIcon",
    "ElementButton.CreateForAsset",
    "ElementButton._ParseIcons",
    "DrawPreviewIcons",
    "DrawImageResize",
    "InventoryIsPermissionBlocked",
    "InventoryTogglePermission",
    "DialogMenuButtonBuild",
    "DialogSetStatus",
    "ServerSend",
    "AssetBuildDescription",
    "ChatRoomSync",
    "ServerAccountBeep",
    "ServerInfo"
  ];
  const missing = requiredHooks.filter((name) => !hooks.installed.includes(name));
  const hasRemoveHook = hooks.installed.includes("InventoryRemoveItems") || hooks.installed.includes("InventoryRemove");
  if (!hasRemoveHook) missing.push("InventoryRemoveItems/InventoryRemove");

  const hookErrors = hooks.failed;
  const hooksPass = missing.length === 0 && hookErrors.length === 0;
  const report: DiagnosticReport = {
    version: diagnosticStatus(!!VOID_LOCK_VERSION, VOID_LOCK_VERSION),
    "SDK registration": diagnosticStatus(voidLockAlreadyLoaded(), voidLockAlreadyLoaded()
      ? "Registered as " + VOID_LOCK_IDENTITY.sdkName
      : "Not registered; inspect the early startup console errors."),
    "login setup": diagnosticStatus(!!player && setup.storage === true,
      player ? (setup.storage ? "Player " + player.MemberNumber + " settings loaded." : "Player exists, but account settings are not initialized.") : "Waiting for a logged-in Player with ExtensionSettings."),
    "Extensions screen": diagnosticStatus(setup.settings === true,
      setup.settings ? "PreferenceRegisterExtensionSetting completed." : "Extensions settings entry has not registered."),
    "lock asset": diagnosticStatus(assetPresent,
      assetPresent ? "Female3DCG / ItemMisc / " + VOID_LOCK_IDENTITY.assetName : "Asset not present in AssetGet."),
    inventory: diagnosticStatus(inInventory,
      inInventory ? "InventoryAvailable confirms VoidLock in ItemMisc." : "VoidLock is not currently available in the ItemMisc inventory."),
    "image loading": diagnosticStatus(imageLoaded && !imageFailed,
      imageLoaded ? "The embedded Void Lock SVG loaded." : imageFailed ? "The embedded image failed to load." : "The embedded image is still loading or has not been probed."),
    hooks: diagnosticStatus(hooksPass,
      hooksPass ? hooks.installed.length + " required hook names are installed." :
        "Missing required hooks: " + (missing.join(", ") || "none") + ". Hook errors: " + (hookErrors.join("; ") || "none") + ". Installed: " + hooks.installed.join(", "))
  };
  console.table(report);
  console.info("[Void Lock] Diagnose result:", report);
  return report;
}

function exposeDiagnostics(): void {
  const namespace = host.VoidLock ?? {};
  namespace.version = VOID_LOCK_VERSION;
  namespace.diagnose = diagnose;
  host.VoidLock = namespace;
}

function setupGlobalFeatures(): void {
  if (extensionMenuRegistered) setup.settings = true;
  else if (!setup.settings) {
    reportStep("settings", () => {
      voidLockRegisterSettingsMenu();
      extensionMenuRegistered = true;
    });
  }
  reportStep("clock", () => voidLockStartTrustedClock());
  if (!setup.commands) reportStep("commands", () => voidLockRegisterCommands());
  if (!setup.network) reportStep("network", () => voidLockStartRoomSync());
  // All hooks are installed before login. Missing late-game functions are retried.
  reportStep("enforcement", () => { voidLockStartEnforcement(); });
  if (!setup.asset) void reportAssetStep();
}

async function setupPlayerSession(player: LoginPlayer): Promise<void> {
  if (!setup.storage) reportStep("storage", () => { voidLockLoadStorage(); });
  if (setup.storage && !setup.keyholderResume) {
    reportStep("keyholderResume", () => { voidLockResolvePendingKeyholderRequests(); });
  }
  if (setup.storage && !setup.marker) reportStep("marker", () => { voidLockWriteStrictMarker(); });
  if (setup.storage && !setup.save) reportStep("save", () => { voidLockSaveStorage(); });
  if (setup.asset && !setup.inventory) reportStep("inventory", () => { ensureInventoryAsset(player); });

  if (!heartbeat) {
    heartbeat = setInterval(() => {
      if (typeof ServerPlayerIsInChatRoom === "function" && ServerPlayerIsInChatRoom()) {
        voidLockTrackOnlineTime();
        voidLockBroadcastSnapshot();
      }
    }, VOID_LOCK_LIMITS.keyholderHeartbeatMs);
  }

  // The visible diagnostic cue must not be hidden by an unrelated inventory or hook failure.
  if (setup.settings) showLoadedNotice(player);
}

async function lifecycle(): Promise<never> {
  let lastSdkWarning = 0;
  while (true) {
    if (!voidLockAlreadyLoaded()) {
      try {
        const registered = voidLockRegisterMod();
        if (registered) {
          voidLockLogger.info("Mod SDK registered before player login.");
        } else if (Date.now() - lastSdkWarning > 30_000) {
          voidLockLogger.warn("A Void Lock SDK identity already exists; waiting for the active instance.");
          lastSdkWarning = Date.now();
        }
      } catch (error) {
        if (Date.now() - lastSdkWarning > 30_000) {
          voidLockLogger.error("Mod SDK registration is not ready yet; retrying.", error);
          lastSdkWarning = Date.now();
        }
      }
    }

    if (voidLockAlreadyLoaded()) {
      try {
        // Account/hidden-message handlers do not depend on Player and are installed like upstream at the login screen.
        voidLockStartMessaging();
      } catch (error) {
        if (Date.now() - lastSdkWarning > 30_000) {
          voidLockLogger.warn("Pre-login message hooks are not ready yet; retrying.", error);
          lastSdkWarning = Date.now();
        }
      }
    }

    if (voidLockAlreadyLoaded()) setupGlobalFeatures();

    const player = loggedInPlayer();
    if (!player || !voidLockAlreadyLoaded()) {
      currentPlayer = null;
      currentMember = null;
      currentSettings = null;
      for (const key of ["storage", "inventory", "marker", "save", "keyholderResume"]) delete setup[key];
      await delay(500);
      continue;
    }

    if (player !== currentPlayer ||
        player.MemberNumber !== currentMember ||
        player.ExtensionSettings !== currentSettings) {
      currentPlayer = player;
      currentMember = player.MemberNumber;
      currentSettings = player.ExtensionSettings;
      for (const key of ["storage", "inventory", "marker", "save"]) delete setup[key];
      loadedNoticeSession = "";
      voidLockLogger.info("Player login detected; initializing account-specific features for " + player.MemberNumber + ".");
    }

    try {
      await setupPlayerSession(player);
    } catch (error) {
      voidLockLogger.error("A startup cycle failed; independent setup steps will be retried.", error);
    }
    await delay(2500);
  }
}

exposeDiagnostics();
probeImage();
voidLockLogger.info("Void Lock loaded (" + VOID_LOCK_VERSION + "). Mod SDK registration starts before login.");
void lifecycle().catch((error) => {
  // The lifecycle is intentionally unbounded; this is only a final guard for unexpected programming errors.
  voidLockLogger.error("Fatal lifecycle error; restarting startup.", error);
  setTimeout(() => { void lifecycle(); }, 1000);
});
