import { VOID_LOCK_LIMITS } from "./config";
import type { VoidLockProfile } from "./types";

export function voidLockWithProfile(
  list: readonly VoidLockProfile[],
  profile: VoidLockProfile,
  previousName: string = profile.name
): VoidLockProfile[] | null {
  const next = list.filter((entry) => entry.name === previousName || entry.name !== profile.name);
  const old = next.findIndex((entry) => entry.name === previousName);
  if (old >= 0) { next[old] = profile; return next; }
  return next.length >= VOID_LOCK_LIMITS.profileMax ? null : [...next, profile];
}

export function voidLockCopyProfileName(name: string, taken: readonly string[]): string {
  const base = name.replace(/ \\(\\d+\\)$/, "");
  const names = new Set(taken);
  for (let n = 2; n < 100_000; n++) {
    const suffix = " (" + n + ")";
    const candidate = base.slice(0, 40 - suffix.length) + suffix;
    if (!names.has(candidate)) return candidate;
  }
  throw new Error("No free profile name");
}

export function voidLockSanitizeProfile(value: unknown): VoidLockProfile | null {
  if (typeof value !== "object" || value === null) return null;
  const profile = value as Record<string, unknown>;
  if (typeof profile.name !== "string" || !profile.name.trim() || profile.name.length > 40) return null;
  const allowed = ["public", "friend", "whitelist", "family", "lover", "owner"];
  if (profile.minimumRole !== undefined && !allowed.includes(String(profile.minimumRole))) return null;
  const clean: VoidLockProfile = { name: profile.name.trim() };
  if (profile.minimumRole !== undefined) clean.minimumRole = profile.minimumRole as VoidLockProfile["minimumRole"];
  for (const key of ["preventCheatButtons", "preventCheatCommands", "opaque", "soleKey", "hideTimer", "lockOutfit", "onlineTimer", "removeOnTimer"] as const) {
    if (profile[key] === true) clean[key] = true;
  }
  if (typeof profile.penaltyMinutes === "number" && Number.isInteger(profile.penaltyMinutes) &&
      profile.penaltyMinutes >= 0 && profile.penaltyMinutes <= VOID_LOCK_LIMITS.penaltyMaxMinutes) {
    clean.penaltyMinutes = profile.penaltyMinutes;
  }
  if (typeof profile.note === "string") clean.note = profile.note.slice(0, 120);
  if (typeof profile.unlockTime === "number" && Number.isFinite(profile.unlockTime)) clean.unlockTime = profile.unlockTime;
  if (profile.baseLock === "ExclusivePadlock" || profile.baseLock === "LoversPadlock" || profile.baseLock === "OwnerPadlock" || profile.baseLock === "MistressPadlock") {
    clean.baseLock = profile.baseLock;
  }
  return clean;
}
