import type { VoidLockStorage } from "./types";

export type VoidLockBlockKind = "garble" | "deaf" | "bcx";
type VoidLockBlockRelation = Partial<Record<"self" | "friend" | "whitelist" | "family" | "lover" | "owner", boolean>>;
export type VoidLockBlockDecision = "allow" | "consent" | "deny";

const field: Record<VoidLockBlockKind, "antiGarbleOff" | "antiDeafOff" | "bcxOff"> = {
  garble: "antiGarbleOff",
  deaf: "antiDeafOff",
  bcx: "bcxOff"
};
const roleField: Record<VoidLockBlockKind, "antiGarbleRole" | "antiDeafRole" | "bcxRole"> = {
  garble: "antiGarbleRole",
  deaf: "antiDeafRole",
  bcx: "bcxRole"
};
const trustedMinimum: Record<VoidLockBlockKind, number> = {
  garble: 4, deaf: 4, bcx: 5
};

export function voidLockBlockDecision(
  kind: VoidLockBlockKind,
  actor: VoidLockBlockRelation,
  wearerIsActor: boolean,
  minimumRole?: string
): VoidLockBlockDecision {
  if (wearerIsActor) return "allow";
  const rank = actor.owner ? 5 : actor.lover ? 4 : actor.family ? 3 : actor.whitelist ? 2 : actor.friend ? 1 : 0;
  const required = minimumRole ? ({ public: 0, friend: 1, whitelist: 2, family: 3, lover: 4, owner: 5 } as Record<string, number>)[minimumRole] : trustedMinimum[kind];
  if (required !== undefined && rank >= required) return "allow";
  if (rank > 0) return "consent";
  return "deny";
}

export function voidLockBlockIsDisabled(storage: VoidLockStorage, kind: VoidLockBlockKind): boolean {
  return storage[field[kind]] === true;
}

export function voidLockSetBlockControl(
  storage: VoidLockStorage,
  kind: VoidLockBlockKind,
  disabled: boolean,
  by: number,
  byName: string
): void {
  storage[field[kind]] = disabled;
  storage.blockedBy ??= {};
  if (disabled) storage.blockedBy[kind] = { member: by, name: byName.slice(0, 50) };
  else delete storage.blockedBy[kind];
}

export function voidLockGetBlockMinimumRole(storage: VoidLockStorage, kind: VoidLockBlockKind): string {
  return storage[roleField[kind]] ?? (kind === "bcx" ? "owner" : "lover");
}

export function voidLockBlockSummary(storage: VoidLockStorage): Record<VoidLockBlockKind, { disabled: boolean; member?: number; name?: string }> {
  return {
    garble: { disabled: voidLockBlockIsDisabled(storage, "garble"), ...storage.blockedBy?.garble },
    deaf: { disabled: voidLockBlockIsDisabled(storage, "deaf"), ...storage.blockedBy?.deaf },
    bcx: { disabled: voidLockBlockIsDisabled(storage, "bcx"), ...storage.blockedBy?.bcx }
  };
}
