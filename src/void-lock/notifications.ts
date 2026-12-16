import { voidLockLogger } from "./logging";

export type VoidLockNoticeKind = "info" | "success" | "warning" | "error";
export interface VoidLockNotice {
  title: string;
  body: string;
  kind: VoidLockNoticeKind;
}

export function voidLockNotify(notice: VoidLockNotice): void {
  const clean = {
    title: notice.title.slice(0, 80),
    body: notice.body.slice(0, 240),
    kind: notice.kind
  };
  const callback = (globalThis as typeof globalThis & {
    VoidLockOnNotice?: (notice: VoidLockNotice) => void;
  }).VoidLockOnNotice;
  if (typeof callback === "function") callback(clean);
  else voidLockLogger.info(clean.title + ": " + clean.body);
}
