import { voidLockAppendLog } from "./log";
import type { VoidLockStorage } from "./types";

export const VOID_LOCK_SAFEWORD_HOOKS = [
  "ChatRoomSafewordRevert",
  "ChatRoomSafewordRelease"
] as const;

export function voidLockClearForSafeword(storage: VoidLockStorage): boolean {
  const hadState = Object.keys(storage.locks).length > 0 ||
    storage.synced.length > 0 ||
    Object.keys(storage.attempts).length > 0 ||
    storage.strict === true ||
    storage.strictPermanent === true ||
    storage.strictLockedBy !== undefined ||
    storage.strictBy !== undefined ||
    storage.allowStrictLock === true;

  storage.locks = {};
  storage.synced = [];
  storage.attempts = {};
  delete storage.strict;
  delete storage.strictSince;
  delete storage.strictBy;
  delete storage.strictByName;
  delete storage.strictPermanent;
  delete storage.strictLockedBy;
  delete storage.strictLockedByName;
  delete storage.allowStrictLock;

  if (hadState) {
    storage.log = voidLockAppendLog(storage.log, { kind: "safeword_cleared" });
  }
  return hadState;
}

/**
 * Clear Void Lock before calling the game's release hook. The callback ordering
 * is kept explicit so both Bondage Club safeword entry points have the same
 * release semantics and are safe to invoke repeatedly.
 */
export function voidLockRunSafewordRelease<T>(
  storage: VoidLockStorage,
  clearExternalState: () => void,
  release: () => T
): T {
  voidLockClearForSafeword(storage);
  clearExternalState();
  return release();
}
