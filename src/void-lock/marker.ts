function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function voidLockSerializeMarker(properties: unknown, marked: boolean): unknown {
  if (!marked || !isRecord(properties)) return properties;
  return { ...properties, VoidLock: true };
}

export function voidLockDeserializeMarker(properties: unknown, itemProperties: unknown): unknown {
  if (!isRecord(properties) || properties.VoidLock !== true || !isRecord(itemProperties)) return itemProperties;
  return { ...itemProperties, VoidLock: true };
}

export function voidLockMarkSerializedItem<T extends { Property?: unknown }>(item: T): T {
  const properties = isRecord(item.Property) ? { ...item.Property } : {};
  properties.VoidLock = true;
  (item as T & { Property: Record<string, unknown> }).Property = properties;
  return item;
}
