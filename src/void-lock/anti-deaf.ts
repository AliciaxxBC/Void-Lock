export interface VoidLockSpeechMessage {
  Original?: unknown;
  OriginalContent?: unknown;
  Content?: unknown;
  Dictionary?: Record<string, unknown>;
}
export interface VoidLockSpeechFilterOptions {
  antiGarbleOff: boolean;
  antiDeafOff: boolean;
  deafLevel: number;
}
export interface VoidLockSpeechFilterResult {
  message: VoidLockSpeechMessage;
  removed: string[];
}

export function voidLockFilterSpeechOriginal(
  input: VoidLockSpeechMessage,
  options: VoidLockSpeechFilterOptions
): VoidLockSpeechFilterResult {
  const message: VoidLockSpeechMessage = { ...input };
  const removed: string[] = [];
  const shouldHide = !options.antiGarbleOff ||
    (!options.antiDeafOff && Number.isFinite(options.deafLevel) && options.deafLevel > 0);
  if (!shouldHide) return { message, removed };
  for (const key of ["Original", "OriginalContent"] as const) {
    if (Object.prototype.hasOwnProperty.call(message, key)) {
      delete message[key];
      removed.push(key);
    }
  }
  if (message.Dictionary && typeof message.Dictionary === "object") {
    const dictionary = { ...message.Dictionary };
    for (const key of ["Original", "OriginalContent"]) {
      if (Object.prototype.hasOwnProperty.call(dictionary, key)) {
        delete dictionary[key];
        removed.push("Dictionary." + key);
      }
    }
    message.Dictionary = dictionary;
  }
  return { message, removed };
}

export function voidLockShouldFilterSpeech(
  options: VoidLockSpeechFilterOptions
): boolean {
  return !options.antiGarbleOff ||
    (!options.antiDeafOff && Number.isFinite(options.deafLevel) && options.deafLevel > 0);
}
