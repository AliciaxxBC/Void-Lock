import type { VoidLockEntry } from "./types";
export const VOID_LOCK_CONFIG_FIELDS = [
  "timer", "combination", "keyholders", "baseLock", "soleKey", "note",
  "protection", "wearer", "penalty"
] as const;
export type VoidLockConfigField = typeof VOID_LOCK_CONFIG_FIELDS[number];
const normal = (value: unknown) => JSON.stringify(value ?? null);
const flags = (entry: VoidLockEntry) => [
  entry.preventCheatCommands === true,
  entry.preventCheatButtons === true
];
const sortedMembers = (members: number[] | undefined) => [...(members ?? [])].sort((a,b) => a-b);
const read = (field: VoidLockConfigField, entry: VoidLockEntry): unknown => {
  switch (field) {
    case "timer": return [entry.unlockTime ?? null, entry.hideTimer === true, entry.onlineTimer === true, entry.removeOnTimer === true];
    case "combination": return entry.combination ?? null;
    case "keyholders": return [entry.minimumRole ?? null, sortedMembers(entry.memberNumbers)];
    case "baseLock": return entry.baseLock ?? null;
    case "soleKey": return entry.soleKey === true;
    case "note": return entry.note ?? "";
    case "protection": return flags(entry);
    case "wearer": return [entry.opaque === true, entry.lockOutfit === true];
    case "penalty": return entry.penaltyMinutes ?? 0;
  }
};
export function voidLockChangedConfigFields(before: VoidLockEntry, after: VoidLockEntry): VoidLockConfigField[] {
  return VOID_LOCK_CONFIG_FIELDS.filter((field) => normal(read(field, before)) !== normal(read(field, after)));
}
export function voidLockIsConfigField(value: string): value is VoidLockConfigField {
  return (VOID_LOCK_CONFIG_FIELDS as readonly string[]).includes(value);
}
