import { VOID_LOCK_LIMITS } from "./config";

const REQUEST_WINDOW_MS = Math.max(1_000, VOID_LOCK_LIMITS.remoteTimeoutMs - 1_000);

export function voidLockPromptSingleKey(
  requesterName: string,
  requesterMember: number,
  group: string,
  itemName: string
): Promise<boolean> {
  if (typeof document === "undefined" || !document.body) return Promise.resolve(false);

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:20px;background:#05040bcc;color:#f4efff;font:15px/1.5 system-ui,sans-serif";
    const dialog = document.createElement("section");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "vl-single-key-title");
    dialog.style.cssText = "width:min(100%,520px);padding:26px;border:1px solid #69548f;border-radius:14px;background:#171321;box-shadow:0 24px 80px #000b";
    const title = document.createElement("h2");
    title.id = "vl-single-key-title";
    title.textContent = "Single Key Request";
    title.style.cssText = "margin:0 0 12px;color:#fff;font-size:21px";
    const copy = document.createElement("p");
    copy.textContent = requesterName + " (#" + requesterMember + ") requests to become the only keyholder for " +
      itemName + " in " + group + ". Accepting removes the other key permissions for this lock.";
    copy.style.cssText = "margin:0;color:#d0c8df";
    const deadline = document.createElement("p");
    deadline.textContent = "No response within " + Math.ceil(REQUEST_WINDOW_MS / 1000) + " seconds will decline the request.";
    deadline.style.cssText = "margin:14px 0 0;color:#a99ebd;font-size:13px";
    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;justify-content:flex-end;flex-wrap:wrap;gap:10px;margin-top:24px";
    const decline = document.createElement("button");
    decline.type = "button";
    decline.textContent = "Decline";
    decline.style.cssText = "min-height:44px;padding:9px 18px;border:1px solid #594d68;border-radius:8px;background:#26202f;color:#eee8f8;font:600 14px system-ui,sans-serif;cursor:pointer";
    const accept = document.createElement("button");
    accept.type = "button";
    accept.textContent = "Accept";
    accept.style.cssText = "min-height:44px;padding:9px 18px;border:1px solid #9c80ec;border-radius:8px;background:#8b6bd3;color:#fff;font:650 14px system-ui,sans-serif;cursor:pointer";
    actions.append(decline, accept);
    dialog.append(title, copy, deadline, actions);
    overlay.append(dialog);

    const finish = (accepted: boolean): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      document.removeEventListener("keydown", onKeydown, true);
      overlay.remove();
      resolve(accepted);
    };
    const onKeydown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        finish(false);
      }
    };
    const timer = setTimeout(() => finish(false), REQUEST_WINDOW_MS);
    decline.addEventListener("click", () => finish(false));
    accept.addEventListener("click", () => finish(true));
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) finish(false);
    });
    document.addEventListener("keydown", onKeydown, true);
    document.body.append(overlay);
    accept.focus();
  });
}
