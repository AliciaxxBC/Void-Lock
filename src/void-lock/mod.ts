import bcModSdkImport from "bondage-club-mod-sdk";
import { VOID_LOCK_IDENTITY, VOID_LOCK_VERSION } from "./config";

type HookCallback = (args: unknown[], next: (args?: unknown[]) => unknown) => unknown;
type ModApi = {
  hookFunction(name: string, priority: number, callback: HookCallback): () => void;
  callOriginal(name: string, args: unknown[], context?: unknown): unknown;
};
type GlobalApi = { registerMod(options: Record<string, unknown>): ModApi; getModsInfo(): Array<{ name: string }> };

function resolveSdk(value: unknown): GlobalApi {
  const source = value as { registerMod?: unknown; getModsInfo?: unknown; default?: GlobalApi };
  if (typeof source?.registerMod === "function" && typeof source?.getModsInfo === "function") return source as GlobalApi;
  if (typeof source?.default?.registerMod === "function") return source.default;
  throw new Error("Bondage Club Mod SDK unavailable");
}
const sdk = resolveSdk(bcModSdkImport);
let api: ModApi | null = null;

export const VoidLockHookPriority = Object.freeze({
  OBSERVE: 0,
  ADD: 1,
  MODIFY: 5,
  OVERRIDE: 10,
  TOP: 100
});

export function voidLockRegisterMod(): boolean {
  if (api) return true;
  if (sdk.getModsInfo().some((mod) => mod.name === VOID_LOCK_IDENTITY.sdkName)) return false;
  api = sdk.registerMod({
    name: VOID_LOCK_IDENTITY.sdkName,
    fullName: VOID_LOCK_IDENTITY.name,
    version: VOID_LOCK_VERSION,
    repository: VOID_LOCK_IDENTITY.repository
  });
  return true;
}

export function voidLockHook(name: string, priority: number, callback: HookCallback): () => void {
  if (!api) throw new Error("Void Lock has not registered with the Mod SDK");
  return api.hookFunction(name, priority, callback);
}

export function voidLockHookOptional(name: string, priority: number, callback: HookCallback): boolean {
  const segments = name.split(".");
  let target: unknown = globalThis;
  for (const segment of segments) {
    if (typeof target !== "object" || target === null) return false;
    target = (target as Record<string, unknown>)[segment];
  }
  if (typeof target !== "function") return false;
  voidLockHook(name, priority, callback);
  return true;
}

export function voidLockCallOriginal(name: string, args: unknown[], context?: unknown): unknown {
  if (!api) throw new Error("Void Lock has not registered with the Mod SDK");
  return api.callOriginal(name, args, context);
}

export function voidLockAlreadyLoaded(): boolean {
  return !!api;
}
