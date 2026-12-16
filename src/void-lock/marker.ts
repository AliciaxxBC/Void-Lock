export interface VoidLockCompressedMarker {
  VoidLock?: boolean;
  [key: string]: unknown;
}
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function voidLockSerializeMarker(properties: unknown, marked: boolean): unknown {
  if (!marked || !record(properties)) return properties;
  return { ...properties, VoidLock: true };
}
export function voidLockDeserializeMarker(properties: unknown, itemProperties: unknown): unknown {
  if (!record(properties) || properties.VoidLock !== true || !record(itemProperties)) return itemProperties;
  return { ...itemProperties, VoidLock: true };
}
export function voidLockMarkSerializedItem<T extends { Property?: Record<string, unknown> }>(item: T): T {
  if (!item.Property) item.Property = {};
  item.Property.VoidLock = true;
  return item;
}
