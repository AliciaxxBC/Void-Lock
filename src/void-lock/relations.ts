import { voidLockRelationshipRank, type VoidLockRelationship } from "./roles";

type CharacterLike = Character & { MemberNumber?: number; FriendList?: unknown; WhiteList?: unknown };

function hasMember(list: unknown, member: number): boolean {
  return Array.isArray(list) && list.some((entry) =>
    (typeof entry === "number" ? entry : Number((entry as { MemberNumber?: unknown })?.MemberNumber)) === member
  );
}

export function voidLockRelationship(target: CharacterLike, actor: CharacterLike): VoidLockRelationship {
  const self = typeof target.MemberNumber === "number" && target.MemberNumber === actor.MemberNumber;
  const member = actor.MemberNumber ?? -1;
  const targetOwner = target.Ownership?.MemberNumber;
  const relationships = (target.Lovership ?? []) as unknown as Array<Record<string, unknown>>;
  const loverNumbers = relationships.flatMap((entry) => {
    const member = entry.MemberNumber ?? entry.Lover ?? entry.MemberNumber1;
    return typeof member === "number" && Number.isSafeInteger(member) ? [member] : [];
  });
  return {
    self,
    friend: !self && hasMember(target.FriendList, member),
    whitelist: !self && hasMember(target.WhiteList, member),
    family: false,
    lover: !self && loverNumbers.includes(member),
    owner: !self && targetOwner === member
  };
}

export function voidLockRelationshipAllows(requiredRank: number, target: CharacterLike, actor: CharacterLike): boolean {
  const relation = voidLockRelationship(target, actor);
  return relation.self ? false : voidLockRelationshipRank(relation) >= requiredRank;
}

export function voidLockIsOwner(target: CharacterLike, actor: CharacterLike): boolean {
  return target.Ownership?.MemberNumber === actor.MemberNumber;
}
