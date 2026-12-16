import icon from "../assets/void-lock.svg";
import { VOID_LOCK_IDENTITY } from "./config";
import { voidLockLogger } from "./logging";

export const VOID_LOCK_ASSET_IMAGE = icon;

export const voidLockAsset: AssetDefinition.Item = {
  Name: VOID_LOCK_IDENTITY.assetName,
  Effect: [],
  Extended: true,
  IsLock: true,
  Time: 10,
  Value: 70,
  Wear: false,
  RemoveTime: 1000,
  DynamicDescription: () => VOID_LOCK_IDENTITY.name
};

function gameAssetsReady(): boolean {
  const root = globalThis as typeof globalThis & {
    AssetAdd?: unknown;
    AssetFemale3DCGExtended?: object;
    AssetFemale3DCG?: Array<{ Group?: string }>;
    AssetGroupGet?: (family: string, group: string) => unknown;
  };
  return typeof root.AssetAdd === "function" &&
    typeof root.AssetFemale3DCGExtended === "object" &&
    !!root.AssetGroupGet?.("Female3DCG", "ItemMisc");
}

export async function voidLockRegisterAsset(timeoutMs = 60_000): Promise<boolean> {
  const started = Date.now();
  while (!gameAssetsReady() && Date.now() - started < timeoutMs) {
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!gameAssetsReady()) {
    voidLockLogger.error("Asset group ItemMisc did not become ready; lock was not registered.");
    return false;
  }

  const root = globalThis as typeof globalThis & {
    AssetAdd: (group: unknown, asset: AssetDefinition.Item, extended: object, groupDefinition: unknown) => void;
    AssetFemale3DCGExtended: object;
    AssetFemale3DCG: Array<{ Group?: string }>;
    AssetGroupGet: (family: string, group: string) => unknown;
    AssetGet: (family: string, group: string, name: string) => Asset | null;
  };
  const group = root.AssetGroupGet("Female3DCG", "ItemMisc");
  if (!root.AssetGet("Female3DCG", "ItemMisc", VOID_LOCK_IDENTITY.assetName)) {
    const groupDefinition = root.AssetFemale3DCG.find((entry) => entry.Group === "ItemMisc");
    if (!groupDefinition) {
      voidLockLogger.error("ItemMisc group definition is unavailable; asset was not registered.");
      return false;
    }
    root.AssetAdd(group, voidLockAsset, root.AssetFemale3DCGExtended, groupDefinition);
  }
  return !!root.AssetGet("Female3DCG", "ItemMisc", VOID_LOCK_IDENTITY.assetName);
}

export function voidLockIsAsset(asset: Asset | null | undefined): boolean {
  return asset?.Name === VOID_LOCK_IDENTITY.assetName;
}
