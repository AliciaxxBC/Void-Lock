import type { VoidLockEntry } from "./types";

export interface VoidLockSingleKeyRequestContext {
  wearerMember: unknown;
  targetMember: unknown;
  senderMember: unknown;
  senderCharacterMember: unknown;
  senderIsPlayer: boolean;
  senderHasKey: boolean;
}

export function voidLockCanGrantSingleKey(
  entry: Pick<VoidLockEntry, "soleKey">,
  context: VoidLockSingleKeyRequestContext
): boolean {
  return entry.soleKey !== true &&
    Number.isSafeInteger(context.wearerMember) && (context.wearerMember as number) >= 0 &&
    context.targetMember === context.wearerMember &&
    Number.isSafeInteger(context.senderMember) && (context.senderMember as number) >= 0 &&
    context.senderMember !== context.wearerMember &&
    context.senderCharacterMember === context.senderMember &&
    context.senderIsPlayer === false &&
    context.senderHasKey === true;
}

export function voidLockHolderMember(entry: Pick<VoidLockEntry, "owner">): number {
  return entry.owner;
}

export function voidLockHolderOnlyAllowsUnlock(
  entry: Pick<VoidLockEntry, "owner" | "soleKey" | "strict">,
  actorMember: unknown
): boolean {
  const holderOnly = entry.soleKey === true || entry.strict === true;
  return !holderOnly || actorMember === voidLockHolderMember(entry);
}

export function voidLockAllowsCombinationUnlock(entry: Pick<VoidLockEntry, "soleKey" | "strict">): boolean {
  return entry.soleKey !== true && entry.strict !== true;
}

export function voidLockGrantSingleKey(
  entry: Pick<VoidLockEntry, "owner" | "soleKey" | "memberNumbers">,
  holder: unknown
): boolean {
  if (!Number.isSafeInteger(holder) || (holder as number) < 0 || entry.soleKey === true) return false;
  entry.owner = holder as number;
  entry.soleKey = true;
  entry.memberNumbers = [];
  return true;
}

export function voidLockSingleKeyAccepted(response: unknown): boolean {
  return typeof response === "object" && response !== null && !Array.isArray(response) &&
    (response as Record<string, unknown>).accepted === true;
}
