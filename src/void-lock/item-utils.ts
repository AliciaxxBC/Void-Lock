type Props = Record<string, unknown>;
function isRecord(value: unknown): value is Props {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function stable(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  if (isRecord(value)) return "{" + Object.keys(value).sort().map((key) => JSON.stringify(key) + ":" + stable(value[key])).join(",") + "}";
  return JSON.stringify(value) ?? "undefined";
}
export function voidLockPickProperties(value: unknown, keys: readonly string[]): Props {
  const result: Props = {};
  if (!isRecord(value)) return result;
  for (const key of keys) if (Object.hasOwn(value, key)) result[key] = value[key];
  return result;
}
export function voidLockNormalizeProperties(value: unknown): Props {
  if (!isRecord(value)) return {};
  const result: Props = {};
  for (const [key, item] of Object.entries(value)) {
    if (item === undefined) continue;
    if (key === "Effect" && Array.isArray(item)) result[key] = [...new Set(item)].sort();
    else if (key === "TypeRecord" && isRecord(item)) result[key] = Object.fromEntries(Object.entries(item).filter(([, v]) => v !== undefined));
    else result[key] = item;
  }
  return result;
}
export function voidLockComparablePropertiesEqual(a: unknown, b: unknown, keys: readonly string[]): boolean {
  return stable(voidLockNormalizeProperties(voidLockPickProperties(a, keys))) ===
    stable(voidLockNormalizeProperties(voidLockPickProperties(b, keys)));
}
function comparableCraft(craft: unknown): Props | undefined {
  if (!isRecord(craft)) return undefined;
  const copy = { ...craft };
  copy.Name ??= "";
  copy.Description ??= "";
  copy.Effects ??= {};
  copy.Private ??= false;
  return copy;
}
export function voidLockCraftsEqual(a: unknown, b: unknown): boolean {
  return stable(comparableCraft(a)) === stable(comparableCraft(b));
}
function normalizeColor(color: unknown): unknown {
  if (color === undefined || color === null || color === "Default") return undefined;
  if (Array.isArray(color)) {
    const result = color.map((value) => value === undefined || value === null ? "Default" : value);
    return result.every((value) => value === "Default") ? undefined : result;
  }
  return color;
}
export function voidLockColorsEqual(a: unknown, b: unknown): boolean {
  return stable(normalizeColor(a)) === stable(normalizeColor(b));
}
export interface VoidLockWornSlot {
  Group: string;
  Name: string;
  Color?: unknown;
  Property?: unknown;
  Craft?: unknown;
}
function meaningful(value: unknown): Props {
  const result = voidLockNormalizeProperties(value);
  for (const [key, item] of Object.entries(result)) {
    if (isRecord(item) && Object.keys(item).length === 0) delete result[key];
  }
  return result;
}
export function voidLockSameWornItem(a: VoidLockWornSlot | undefined, b: VoidLockWornSlot | undefined): boolean {
  if (!a || !b) return a === b;
  return a.Name === b.Name && voidLockColorsEqual(a.Color, b.Color) &&
    voidLockCraftsEqual(a.Craft, b.Craft) && stable(meaningful(a.Property)) === stable(meaningful(b.Property));
}
export function voidLockWithGroupsFrom<T extends { Group: string }>(
  current: readonly T[], incoming: readonly T[], groups: readonly string[]
): T[] {
  const chosen = new Set(groups);
  return [...current.filter((item) => !chosen.has(item.Group)), ...incoming.filter((item) => chosen.has(item.Group))];
}
export function voidLockChangedGroups(before: readonly VoidLockWornSlot[], after: readonly VoidLockWornSlot[]): string[] {
  const get = (list: readonly VoidLockWornSlot[], group: string) => list.find((item) => item.Group === group);
  const groups = new Set([...before, ...after].map((item) => item.Group));
  return [...groups].filter((group) => !voidLockSameWornItem(get(before, group), get(after, group)));
}
export function voidLockSentOpens(
  items: readonly ({ Group?: unknown; Name?: unknown; Property?: { LockedBy?: unknown } | null } | null | undefined)[],
  group: string,
  itemName: string,
  lock: string,
  only?: string
): boolean {
  if (only !== undefined && group !== only) return false;
  const item = items.find((entry) => entry?.Group === group);
  return !item || item.Name !== itemName || item.Property?.LockedBy !== lock;
}
