import { VOID_LOCK_IDENTITY } from "./config";

const prefix = "[" + VOID_LOCK_IDENTITY.name + "]";
export const voidLockLogger = Object.freeze({
  info: (...args: unknown[]) => console.info(prefix, ...args),
  warn: (...args: unknown[]) => console.warn(prefix, ...args),
  error: (...args: unknown[]) => console.error(prefix, ...args)
});

export function voidLockRunStep<T>(label: string, step: () => T): T | undefined {
  try {
    return step();
  } catch (error) {
    voidLockLogger.error(label, error);
    return undefined;
  }
}
