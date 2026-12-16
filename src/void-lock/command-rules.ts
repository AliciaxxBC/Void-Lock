export const VOID_LOCK_STRICT_BLOCKED_COMMANDS: readonly string[] = [
  "/totalrelease", "/wardrobe", "/boost", "/removecollar",
  "/resetdifficulty", "/safeworditem", "/solidity", "/unlock", "/untie",
  "/free", "/unrestrain", "/unbind", "/strip", "/bcc", "/cheat", "/escape",
  "/removelocks", "/unlockall", "/releaseall", "/difficulty", "/resetinventory",
  "/maxstatistics", "/weaken", "/setdevious", "/mapkeys", "/mapfog", "/naked",
  "/underwear", "/clothes", "/randomize", "/dissolve", "/outfit", "/wrobe",
  "/wimport1", "/wimport2", "/wimport3", "/importlooks", "/apppaste", "/pose2"
];

export const VOID_LOCK_OUTFIT_COMMANDS: readonly string[] = [
  "/allcolor", "/apppaste", "/clothes", "/colorchanger", "/dissolve", "/importlooks",
  "/itemcolor", "/layerset", "/layershow", "/naked", "/outfit", "/randomize",
  "/rdress", "/underwear", "/wimport1", "/wimport2", "/wimport3", "/wrobe", "/wtoggle"
];

export const VOID_LOCK_ROOM_EXIT_COMMANDS: readonly string[] = [
  "/leave", "/quit", "/slowleave", "/poof", "/leaveroom", "/forceleave", "/wcegotoroom",
  "/asylum", "/prison", "/npcprison", "/store", "/search", "/mission", "/college",
  "/timercell", "/login", "/mapx", "/mapy"
];

export const VOID_LOCK_TARGETED_COMMANDS: readonly string[] = [
  "/release", "/totalrelease", "/untie", "/unlock", "/free", "/unrestrain", "/unbind",
  "/strip", "/removelocks", "/unlockall", "/releaseall", "/removecollar", "/naked",
  "/underwear", "/clothes", "/randomize", "/wardrobe", "/wrobe", "/wimport1", "/wimport2",
  "/wimport3", "/hint", "/lock", "/rdress", "/sleep", "/spin", "/strict", "/restrain",
  "/pet", "/solidity", "/pose2", "/allcolor"
];

const TARGET_ARGUMENT: Readonly<Record<string, number>> = {
  "/solidity": 2, "/pose2": 2, "/allcolor": 3
};

export interface VoidLockCommandContext {
  hasVoidLock: boolean;
  outfitLocked?: boolean;
  hidesInfo?: boolean;
  strict: boolean;
  hasVoidLockItem: boolean;
  canLeave: () => boolean;
  targetsOther?: (target: string) => boolean;
}

export function voidLockCommandName(input: unknown): string | null {
  const first = String(input ?? "").trim().toLowerCase().split(/\s+/)[0] ?? "";
  return first.startsWith("/") && first.length > 1 ? first : null;
}

export function voidLockBlockedCommand(
  input: unknown,
  configuredCommands: readonly string[],
  context: VoidLockCommandContext
): string | null {
  const command = voidLockCommandName(input);
  if (!command || !context.hasVoidLockItem) return null;
  const words = String(input ?? "").trim().split(/\s+/);
  const target = words[TARGET_ARGUMENT[command] ?? 1];
  if (target && VOID_LOCK_TARGETED_COMMANDS.includes(command) && context.targetsOther?.(target)) return null;
  if (context.outfitLocked && VOID_LOCK_OUTFIT_COMMANDS.includes(command)) return command;
  if (command === "/infolock") return context.hasVoidLock && context.hidesInfo ? command : null;
  if (context.hasVoidLock && configuredCommands.includes(command)) return command;
  if (!context.strict) return null;
  if (VOID_LOCK_STRICT_BLOCKED_COMMANDS.includes(command)) return command;
  if (VOID_LOCK_ROOM_EXIT_COMMANDS.includes(command) && !context.canLeave()) return command;
  return null;
}
