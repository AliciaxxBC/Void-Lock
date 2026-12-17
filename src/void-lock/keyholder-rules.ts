import type { VoidLockEntry, VoidLockKeyholderAction, VoidLockKeyholderRequest } from "./types";

export interface VoidLockKeyholderRelations {
  owner?: boolean;
  lover?: boolean;
  whitelist?: boolean;
  mistress?: boolean;
  blacklisted?: boolean;
}

export function voidLockKeyholderRequesterAllowed(
  member: number,
  wearer: number,
  lockOwner: number,
  relations: VoidLockKeyholderRelations
): boolean {
  return Number.isSafeInteger(member) && member >= 0 &&
    Number.isSafeInteger(wearer) && Number.isSafeInteger(lockOwner) &&
    member !== wearer && member === lockOwner &&
    !relations.owner && !relations.lover && !relations.whitelist &&
    !relations.mistress && !relations.blacklisted;
}

export function voidLockKeyholderRequestTargetIsValid(
  target: unknown,
  wearer: number | undefined,
  sender: number | undefined,
  lockOwner: number | undefined
): boolean {
  return typeof wearer === "number" && Number.isSafeInteger(wearer) &&
    typeof sender === "number" && Number.isSafeInteger(sender) &&
    typeof lockOwner === "number" && Number.isSafeInteger(lockOwner) &&
    sender >= 0 && sender !== wearer && sender === lockOwner && target === wearer;
}

export function voidLockKeyholderRequestExpired(
  request: Pick<VoidLockKeyholderRequest, "status" | "expiresAt">,
  now: number
): boolean {
  return request.status === "pending" &&
    Number.isFinite(request.expiresAt) && request.expiresAt <= now;
}

export function voidLockKeyholderRequestCanBeShown(
  request: VoidLockKeyholderRequest | undefined,
  action: VoidLockKeyholderAction,
  now: number
): boolean {
  return !!request && request.action === action &&
    (request.status !== "pending" || !voidLockKeyholderRequestExpired(request, now));
}

export function voidLockSoleKeyMatches(
  entry: Pick<VoidLockEntry, "soleKey" | "soleKeyHolder" | "owner">,
  member: number,
  wearer: number
): boolean {
  return Number.isSafeInteger(member) && member >= 0 && member !== wearer &&
    entry.soleKey === true && entry.soleKeyHolder === member &&
    entry.owner === member;
}
