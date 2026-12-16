import { VOID_LOCK_IDENTITY } from "./config";

export const VOID_LOCK_PACKET_TAG = "VoidLockPacket";
export interface VoidLockPacket { name: string; data?: unknown }
export interface VoidLockHiddenMessage {
  Type: "Hidden";
  Content: string;
  Target?: number;
  Dictionary: Array<{ Tag: string; Name: string; Data?: unknown }>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const validName = (value: unknown) => typeof value === "string" && value.length > 0 && value.length <= 64 && value.startsWith("vl-");

export function voidLockEncodePacket(packet: VoidLockPacket, target?: number): VoidLockHiddenMessage {
  const message: VoidLockHiddenMessage = {
    Type: "Hidden",
    Content: VOID_LOCK_IDENTITY.protocolKey,
    Dictionary: [{
      Tag: VOID_LOCK_PACKET_TAG,
      Name: packet.name.startsWith("vl-") ? packet.name : "vl-" + packet.name,
      Data: packet.data
    }]
  };
  if (target !== undefined) message.Target = target;
  return message;
}

export function voidLockDecodePacket(message: unknown): VoidLockPacket | null {
  if (!isRecord(message) || message.Type !== "Hidden" || message.Content !== VOID_LOCK_IDENTITY.protocolKey || !Array.isArray(message.Dictionary)) return null;
  const item = message.Dictionary.find((entry) => isRecord(entry) && entry.Tag === VOID_LOCK_PACKET_TAG);
  if (!isRecord(item) || !validName(item.Name)) return null;
  return { name: item.Name as string, data: item.Data };
}

export function voidLockEncodeBeep(packet: VoidLockPacket): string {
  return JSON.stringify({
    mod: VOID_LOCK_IDENTITY.protocolKey,
    name: packet.name.startsWith("vl-") ? packet.name : "vl-" + packet.name,
    data: packet.data
  });
}

export function voidLockDecodeBeep(raw: unknown): VoidLockPacket | null {
  if (typeof raw !== "string" || raw.length > 8192) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value) || value.mod !== VOID_LOCK_IDENTITY.protocolKey || !validName(value.name)) return null;
    return { name: value.name as string, data: value.data };
  } catch {
    return null;
  }
}
