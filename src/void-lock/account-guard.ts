export interface VoidLockAccountGuard {
  key: string;
  saved: unknown;
  markKey: string;
  permanent: boolean;
  markValue?: unknown;
}

export interface VoidLockAccountGuardResult {
  saveEdited: boolean;
  markDropped: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function keep(
  data: Record<string, unknown>,
  field: string,
  key: string,
  value: unknown
): boolean {
  let changed = false;
  const dotted = field + "." + key;
  if (dotted in data && data[dotted] !== value) {
    data[dotted] = value;
    changed = true;
  }
  if (!(field in data)) {
    if (changed) return true;
    data[field] = { [key]: value };
    return true;
  }
  const whole = data[field];
  if (!isRecord(whole)) {
    data[field] = { [key]: value };
    return true;
  }
  if (whole[key] !== value) {
    data[field] = { ...whole, [key]: value };
    changed = true;
  }
  return changed;
}

export function voidLockGuardAccountUpdate(
  data: unknown,
  guard: VoidLockAccountGuard
): VoidLockAccountGuardResult {
  const result = { saveEdited: false, markDropped: false };
  if (!isRecord(data)) return result;

  if (guard.saved !== null && guard.saved !== undefined) {
    result.saveEdited = keep(data, "ExtensionSettings", guard.key, guard.saved);
  }
  if (guard.permanent) {
    result.markDropped = keep(data, "OnlineSharedSettings", guard.markKey, guard.markValue ?? true);
  }
  return result;
}
