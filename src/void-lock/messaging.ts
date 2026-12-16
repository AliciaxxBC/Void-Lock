import { VOID_LOCK_IDENTITY, VOID_LOCK_LIMITS } from "./config";
import { voidLockHookOptional, VoidLockHookPriority } from "./mod";
import { voidLockLogger } from "./logging";

export interface VoidLockRequestSender {
  memberNumber: number;
  name: string;
  character?: Character;
}
type VoidLockHandler<T extends object> = (data: T, sender: Character) => unknown;
type VoidLockRequestHandler<T extends object> = (data: T, sender: VoidLockRequestSender) => unknown;
interface PacketRegistration { handler: (data: object, sender: Character) => unknown }
interface RequestRegistration { handler: (data: object, sender: VoidLockRequestSender) => unknown }
export type VoidLockRequestResult<T> = { ok: true; data: T } | { ok: false; reason: "timeout" | "invalid" };

const packetHandlers = new Map<string, PacketRegistration[]>();
const requestHandlers = new Map<string, RequestRegistration>();
const waiting = new Map<string, { target: number; timer: ReturnType<typeof setTimeout>; resolve: (value: VoidLockRequestResult<unknown>) => void }>();
let started = false;
let messageHandlerRegistered = false;

function encodePacket(name: string, data?: unknown, target?: number): Record<string, unknown> {
  const message: Record<string, unknown> = {
    Type: "Hidden",
    Content: VOID_LOCK_IDENTITY.protocolKey,
    Dictionary: [{ Tag: "VoidLockPacket", Name: name.startsWith("vl-") ? name : "vl-" + name, Data: data }]
  };
  if (target !== undefined) message.Target = target;
  return message;
}

function decodePacket(value: unknown): { name: string; data?: unknown } | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const message = value as Record<string, unknown>;
  if (message.Type !== "Hidden" || message.Content !== VOID_LOCK_IDENTITY.protocolKey || !Array.isArray(message.Dictionary)) return null;
  const entry = message.Dictionary.find((item) =>
    typeof item === "object" && item !== null && (item as Record<string, unknown>).Tag === "VoidLockPacket"
  ) as Record<string, unknown> | undefined;
  if (!entry || typeof entry.Name !== "string" || !entry.Name.startsWith("vl-") || entry.Name.length > 64) return null;
  return { name: entry.Name, data: entry.Data };
}

function encodeBeep(kind: "request" | "response", envelope: Record<string, unknown>): string {
  return JSON.stringify({ mod: VOID_LOCK_IDENTITY.protocolKey, kind, ...envelope });
}

function decodeBeep(raw: unknown): { kind: "request" | "response"; data: Record<string, unknown> } | null {
  if (typeof raw !== "string" || raw.length > 8192) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const parsed = value as Record<string, unknown>;
    if (parsed.mod !== VOID_LOCK_IDENTITY.protocolKey || (parsed.kind !== "request" && parsed.kind !== "response")) return null;
    return { kind: parsed.kind, data: parsed };
  } catch {
    return null;
  }
}

function sendRaw(event: string, payload: unknown): void {
  const serverSend = (globalThis as typeof globalThis & { ServerSend?: (event: string, payload: unknown) => void }).ServerSend;
  if (typeof serverSend === "function") serverSend(event, payload);
}

export function voidLockSendPacket<T>(name: string, data?: T, target?: number): void {
  if (typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom()) return;
  sendRaw("ChatRoomChat", encodePacket(name, data, target));
}

function sendBeep(target: number, message: string): void {
  sendRaw("AccountBeep", { MemberNumber: target, BeepType: "Leash", IsSecret: true, Message: message });
}

function parseMember(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function senderName(character: Character): string {
  try {
    return CharacterNickname(character);
  } catch {
    return String(character.MemberNumber ?? "Unknown");
  }
}

export function voidLockOnPacket<T extends object>(name: string, handler: VoidLockHandler<T>): () => void {
  const list = packetHandlers.get(name) ?? [];
  packetHandlers.set(name, list);
  const wrapped: PacketRegistration = { handler: handler as (data: object, sender: Character) => unknown };
  list.push(wrapped);
  return () => {
    const index = list.indexOf(wrapped);
    if (index >= 0) list.splice(index, 1);
  };
}

export function voidLockOnRequest<T extends object>(name: string, handler: VoidLockRequestHandler<T>): () => void {
  const wrapped: RequestRegistration = { handler: handler as (data: object, sender: VoidLockRequestSender) => unknown };
  requestHandlers.set(name, wrapped);
  return () => {
    if (requestHandlers.get(name) === wrapped) requestHandlers.delete(name);
  };
}

export async function voidLockRequest<T extends object>(
  name: string,
  target: number,
  data: unknown,
  options: { transport?: "packet" | "beep"; timeoutMs?: number } = {}
): Promise<VoidLockRequestResult<T>> {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  const timeoutMs = Math.max(1000, Math.min(options.timeoutMs ?? VOID_LOCK_LIMITS.remoteTimeoutMs, 30_000));
  const resultPromise = new Promise<VoidLockRequestResult<unknown>>((resolve) => {
    const timer = setTimeout(() => {
      waiting.delete(id);
      resolve({ ok: false, reason: "timeout" });
    }, timeoutMs);
    waiting.set(id, { target, timer, resolve });
  });
  const envelope = { id, name, data };
  if (options.transport === "beep") sendBeep(target, encodeBeep("request", envelope));
  else voidLockSendPacket("__request", envelope, target);
  return await resultPromise as VoidLockRequestResult<T>;
}

function resolvePending(envelope: Record<string, unknown>, sender: number): void {
  const id = envelope.id;
  if (typeof id !== "string") return;
  const pending = waiting.get(id);
  if (!pending || pending.target !== sender) return;
  clearTimeout(pending.timer);
  waiting.delete(id);
  pending.resolve({ ok: true, data: envelope.data });
}

async function answerRequest(envelope: Record<string, unknown>, sender: VoidLockRequestSender, transport: "packet" | "beep"): Promise<void> {
  if (typeof envelope.id !== "string" || typeof envelope.name !== "string") return;
  const registration = requestHandlers.get(envelope.name);
  if (!registration) return;
  try {
    const answer = await registration.handler((envelope.data ?? {}) as object, sender);
    if (answer === undefined) return;
    const response = { id: envelope.id, data: answer };
    if (transport === "beep") sendBeep(sender.memberNumber, encodeBeep("response", response));
    else voidLockSendPacket("__response", response, sender.memberNumber);
  } catch (error) {
    voidLockLogger.error("Request handler failed: " + envelope.name, error);
  }
}

async function dispatch(name: string, data: unknown, sender: Character): Promise<void> {
  const member = parseMember(sender.MemberNumber);
  if (member === null || sender.IsPlayer()) return;
  if (name === "__response") {
    if (typeof data === "object" && data !== null) resolvePending(data as Record<string, unknown>, member);
    return;
  }
  if (name === "__request") {
    if (typeof data === "object" && data !== null) {
      const senderContext = {
        memberNumber: member,
        name: senderName(sender),
        character: sender
      };
      await answerRequest(data as Record<string, unknown>, senderContext, "packet");
    }
    return;
  }
  const handlers = [...(packetHandlers.get(name) ?? [])];
  for (const entry of handlers) {
    try {
      await entry.handler((data ?? {}) as object, sender);
    } catch (error) {
      voidLockLogger.error("Packet handler failed: " + name, error);
    }
  }
}

export function voidLockStartMessaging(): void {
  if (started) return;
  const register = (globalThis as typeof globalThis & {
    ChatRoomRegisterMessageHandler?: (entry: Record<string, unknown>) => void;
  }).ChatRoomRegisterMessageHandler;
  if (!messageHandlerRegistered && typeof register === "function") {
    register({
      Description: "Void Lock room packets",
      Priority: -500,
      Callback: (message: unknown, sender: Character) => {
        const packet = decodePacket(message);
        if (!packet) return false;
        void dispatch(packet.name, packet.data, sender);
        return true;
      }
    });
    messageHandlerRegistered = true;
  }

  const hookInstalled = voidLockHookOptional("ServerAccountBeep", VoidLockHookPriority.ADD, (args, next) => {
    const beep = args[0] as Record<string, unknown> | undefined;
    if (beep?.BeepType !== "Leash" || typeof beep.Message !== "string") return next(args);
    const decoded = decodeBeep(beep.Message);
    if (!decoded) return next(args);
    const member = parseMember(beep.MemberNumber);
    if (member === null) return next(args);
    if (decoded.kind === "response") resolvePending(decoded.data, member);
    else {
      const character = ChatRoomCharacter?.find((entry) => entry.MemberNumber === member);
      void answerRequest(decoded.data, {
        memberNumber: member,
        name: typeof beep.MemberName === "string" ? beep.MemberName : String(member),
        character
      }, "beep");
    }
    return undefined;
  });
  started = hookInstalled && messageHandlerRegistered;
}

export function voidLockSendAction(text: string, target?: number): void {
  if (!text || (typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom())) return;
  sendRaw("ChatRoomChat", {
    Content: "Beep",
    Type: "Action",
    Target: target,
    Dictionary: [{ Tag: "Beep", Text: text }]
  });
}
