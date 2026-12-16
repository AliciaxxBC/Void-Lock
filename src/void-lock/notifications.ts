import { VOID_LOCK_IDENTITY } from "./config";
import { voidLockLogger } from "./logging";

export type VoidLockNoticeKind = "info" | "success" | "warning" | "error";
export interface VoidLockNotice {
  title: string;
  body: string;
  kind: VoidLockNoticeKind;
}

export function voidLockNotify(notice: VoidLockNotice): void {
  const title = notice.title.slice(0, 80);
  const body = notice.body.slice(0, 240);
  const local = (globalThis as typeof globalThis & {
    ChatRoomSendLocal?: (text: string) => void;
    ElementCreateTooltip?: (element: HTMLElement, text: string) => void;
  }).ChatRoomSendLocal;
  if (typeof local === "function" && typeof ServerPlayerIsInChatRoom === "function" && ServerPlayerIsInChatRoom()) {
    local(VOID_LOCK_IDENTITY.name + " · " + title + ": " + body);
  } else {
    voidLockLogger.info(title + ": " + body);
  }
  const callback = (globalThis as typeof globalThis & { VoidLockOnNotice?: (notice: VoidLockNotice) => void }).VoidLockOnNotice;
  if (typeof callback === "function") callback({ title, body, kind: notice.kind });
}
