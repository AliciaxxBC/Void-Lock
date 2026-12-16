import { voidLockRelationshipRank, type VoidLockRelationship } from "./roles";

type CharacterLike = Character & {
  MemberNumber?: number;
  FriendList?: number[];
  WhiteList?: number[];
  Lovership?: { Lover?: number; [key: string]: unknown };
  Ownership?: { MemberNumber?: number };
};

function hasMember(list: unknown, member: number): boolean {
  return Array.isArray(list) && list.some((entry) =>
    (typeof entry === "number" ? entry : Number((entry as { MemberNumber?: unknown })?.MemberNumber)) === member
  );
}

export function voidLockRelationship(target: CharacterLike, actor: CharacterLike): VoidLockRelationship {
  const self = typeof target.MemberNumber === "number" && target.MemberNumber === actor.MemberNumber;
  const member = actor.MemberNumber ?? -1;
  const targetOwner = target.Ownership?.MemberNumber;
  const loverNumbers = Object.values(target.Lovership ?? {}).filter((value): value is number =>
    typeof value === "number" && Number.isSafeInteger(value)
  );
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
