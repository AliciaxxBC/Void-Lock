import type { VoidLockEntry } from "./types";

export type VoidLockStrictLockAction = "lock" | "permanent";

export function voidLockCanLockPerLockStrict(
  entry: Pick<VoidLockEntry, "owner" | "soleKey" | "strict" | "strictLockedBy" | "strictPermanent">,
  member: unknown
): boolean {
  return entry.soleKey === true && entry.strict === true && entry.owner === member &&
    entry.strictLockedBy === undefined && entry.strictPermanent !== true;
}

export function voidLockCanMakePerLockStrictPermanent(
  entry: Pick<VoidLockEntry, "owner" | "soleKey" | "strict" | "strictLockedBy" | "strictPermanent">,
  member: unknown
): boolean {
  return entry.soleKey === true && entry.strict === true && entry.owner === member &&
    entry.strictLockedBy === member && entry.strictPermanent !== true;
}

export function voidLockApplyPerLockStrictAction(
  entry: Pick<VoidLockEntry, "owner" | "soleKey" | "strict" | "strictLockedBy" | "strictLockedByName" | "strictPermanent">,
  member: unknown,
  name: string,
  action: VoidLockStrictLockAction
): boolean {
  if (action === "lock") {
    if (!voidLockCanLockPerLockStrict(entry, member)) return false;
    entry.strictLockedBy = member as number;
    entry.strictLockedByName = name.slice(0, 50);
    return true;
  }
  if (!voidLockCanMakePerLockStrictPermanent(entry, member)) return false;
  entry.strictPermanent = true;
  return true;
}
