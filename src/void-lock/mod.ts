import bcModSdkImport from "bondage-club-mod-sdk";
import { VOID_LOCK_IDENTITY, VOID_LOCK_VERSION } from "./config";
import { voidLockLogger } from "./logging";

type HookCallback = (args: unknown[], next: (args?: unknown[]) => unknown) => unknown;
type ModApi = {
  hookFunction(name: string, priority: number, callback: HookCallback): () => void;
  callOriginal(name: string, args: unknown[], context?: unknown): unknown;
};
type GlobalApi = {
  registerMod(options: Record<string, unknown>): ModApi;
  getModsInfo(): Array<{ name: string }>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function resolveSdk(value: unknown): GlobalApi {
  if (!isRecord(value)) throw new Error("Bondage Club Mod SDK export is unavailable.");
  const root = value as Record<string, unknown>;
  const candidate = isRecord(root.default) ? root.default : root;
  const register = candidate.registerMod ?? root.registerMod;
  const getInfo = candidate.getModsInfo ?? root.getModsInfo;
  if (typeof register !== "function") throw new Error("Bondage Club Mod SDK registerMod() is not available yet.");

  return {
    registerMod: (options) => (register as (this: unknown, options: Record<string, unknown>) => ModApi).call(candidate, options),
    getModsInfo: () => {
      if (typeof getInfo !== "function") return [];
      const result = (getInfo as (this: unknown) => unknown).call(candidate);
      return Array.isArray(result)
        ? result.filter((entry): entry is { name: string } => isRecord(entry) && typeof entry.name === "string")
        : [];
    }
  };
}

let sdk: GlobalApi | null = null;
let api: ModApi | null = null;
const installedHookKeys = new Set<string>();
const installedHookNames = new Set<string>();
const failedHooks = new Map<string, string>();
const missingHooks = new Set<string>();

function getSdk(): GlobalApi {
  if (!sdk) sdk = resolveSdk(bcModSdkImport);
  return sdk;
}

function hookKey(name: string, callback: HookCallback): string {
  return name + "::" + Function.prototype.toString.call(callback);
}

export const VoidLockHookPriority = Object.freeze({
  OBSERVE: 0,
  ADD: 1,
  MODIFY: 5,
  OVERRIDE: 10,
  TOP: 100
});

export function voidLockRegisterMod(): boolean {
  if (api) return true;
  const currentSdk = getSdk();
  if (currentSdk.getModsInfo().some((mod) => mod.name === VOID_LOCK_IDENTITY.sdkName)) return false;
  api = currentSdk.registerMod({
    name: VOID_LOCK_IDENTITY.sdkName,
    fullName: VOID_LOCK_IDENTITY.name,
    version: VOID_LOCK_VERSION,
    repository: VOID_LOCK_IDENTITY.repository
  });
  return true;
}

export function voidLockHook(name: string, priority: number, callback: HookCallback): () => void {
  if (!api) throw new Error("Void Lock has not registered with the Mod SDK");
  const unregister = api.hookFunction(name, priority, callback);
  installedHookKeys.add(hookKey(name, callback));
  installedHookNames.add(name);
  failedHooks.delete(hookKey(name, callback));
  missingHooks.delete(name);
  return unregister;
}

export function voidLockHookOptional(
  name: string,
  priority: number,
  callback: (args: unknown[], next: (args?: unknown[]) => unknown) => unknown
): boolean {
  const typedCallback = callback as HookCallback;
  const key = hookKey(name, typedCallback);
  if (installedHookKeys.has(key)) return true;
  const segments = name.split(".");
  let target: unknown = globalThis;
  for (const segment of segments) {
    if (typeof target !== "object" || target === null) {
      missingHooks.add(name);
      return false;
    }
    target = (target as Record<string, unknown>)[segment];
  }
  if (typeof target !== "function") {
    missingHooks.add(name);
    return false;
  }
  try {
    voidLockHook(name, priority, typedCallback);
    return true;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    failedHooks.set(key, name + ": " + detail);
    voidLockLogger.warn("Hook could not be installed: " + name + ".", error);
    return false;
  }
}

export function voidLockHookStatus(): { installed: string[]; missing: string[]; failed: string[] } {
  return {
    installed: [...installedHookNames].sort(),
    missing: [...missingHooks].sort(),
    failed: [...failedHooks.values()].sort()
  };
}

export function voidLockCallOriginal(name: string, args: unknown[], context?: unknown): unknown {
  if (!api) throw new Error("Void Lock has not registered with the Mod SDK");
  return api.callOriginal(name, args, context);
}

export function voidLockAlreadyLoaded(): boolean {
  return !!api;
}
