import { voidLockAppendLog } from "./log";
import { voidLockOnRequest, voidLockRequest, type VoidLockRequestSender } from "./messaging";
import { voidLockGetSettings } from "./registry";
import { voidLockRelationship } from "./relations";
import { voidLockSaveStorage, voidLockState } from "./storage";
import { voidLockKeyholderRequesterAllowed, voidLockKeyholderRequestExpired, voidLockKeyholderRequestTargetIsValid } from "./keyholder-rules";
import type { VoidLockKeyholderRequest } from "./types";

type Group = AssetGroupItemName;
const INFO_REQUEST = "keyholderInfo";
const SINGLE_KEY_REQUEST = "singleKeyConsent";
export const VOID_LOCK_KEYHOLDER_REQUEST_MS = 20_000;

interface KeyholderInfo {
  ok: boolean;
  group: string;
  itemName?: string;
  placedAt?: number;
  owner?: number;
  ownerName?: string;
  soleKey?: boolean;
  soleKeyHolder?: number;
  soleKeyHolderName?: string;
  request?: VoidLockKeyholderRequest;
}

interface SingleKeyRequestData {
  group?: unknown;
  target?: unknown;
  requestId?: unknown;
}

interface ConsentPrompt {
  group: Group;
  itemName: string;
  request: VoidLockKeyholderRequest;
}

let registered = false;
let watchdog: ReturnType<typeof setInterval> | null = null;
let promptOpen = false;
let activePrompt: HTMLDivElement | null = null;
let infoRoot: HTMLDivElement | null = null;
let infoTarget: Character | null = null;
let infoGroup: Group | null = null;
let infoTimer: ReturnType<typeof setInterval> | null = null;
let previousOverflow: string | null = null;
let info: KeyholderInfo | null = null;
let infoFetchInFlight = false;
let localRequest: { id: string; status: "pending" | "accepted" | "declined"; reason?: string } | null = null;
let requestInFlight = false;

function isGroup(value: unknown): value is Group {
  return typeof value === "string" && /^[A-Z][A-Za-z0-9]{0,40}$/.test(value);
}

function safeMember(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function roomCharacter(member: number): Character | null {
  return ChatRoomCharacter?.find((character) => character.MemberNumber === member && !character.IsPlayer()) ?? null;
}

function senderIsVerifiedRoomMember(sender: VoidLockRequestSender): sender is VoidLockRequestSender & { character: Character } {
  if (!safeMember(sender.memberNumber) || sender.memberNumber === Player.MemberNumber || !sender.character) return false;
  return sender.character.MemberNumber === sender.memberNumber &&
    sender.character.IsPlayer() === false &&
    roomCharacter(sender.memberNumber) !== null;
}

function senderIsBlacklisted(member: number): boolean {
  try {
    if (typeof Player.HasOnBlacklist === "function" && Player.HasOnBlacklist(member)) return true;
  } catch {
    // Use the member list as the compatibility fallback.
  }
  return Array.isArray(Player.BlackList) && Player.BlackList.includes(member);
}

function senderCanReceiveSoleKey(sender: Character, lockOwner: number): boolean {
  const member = sender.MemberNumber;
  if (!safeMember(member)) return false;
  const relation = voidLockRelationship(Player, sender);
  return voidLockKeyholderRequesterAllowed(member, Player.MemberNumber, lockOwner, {
    owner: relation.owner || Player.IsOwnedByMemberNumber(member),
    lover: relation.lover || Player.IsLoverOfMemberNumber(member),
    whitelist: relation.whitelist || Player.HasOnWhitelist(member),
    // BC's MistressPadlock access is not a relationship list. The accepted grant
    // uses an explicit single-member lock rather than any role-based base lock.
    mistress: false,
    blacklisted: senderIsBlacklisted(member)
  });
}

function updateRequestLog(group: Group, kind: "keyholder_requested" | "keyholder_accepted" | "keyholder_declined", member: number, detail: string): void {
  voidLockState.log = voidLockAppendLog(voidLockState.log, { kind, group, by: member, detail });
}

function requestStatus(entry: NonNullable<ReturnType<typeof voidLockGetSettings>>): VoidLockKeyholderRequest | undefined {
  return entry.keyholderRequests?.["single-key"];
}

function itemInfo(group: Group): KeyholderInfo {
  const entry = voidLockGetSettings(Player, group);
  if (!entry) return { ok: false, group };
  const request = requestStatus(entry);
  return {
    ok: true,
    group,
    itemName: entry.item.name,
    placedAt: entry.placedAt,
    owner: entry.owner,
    ownerName: roomCharacter(entry.owner)?.Nickname ?? ("Member #" + entry.owner),
    soleKey: entry.soleKey === true,
    soleKeyHolder: entry.soleKeyHolder,
    soleKeyHolderName: entry.soleKeyHolderName,
    ...(request ? { request: { ...request } } : {})
  };
}

function requestStillCurrent(group: Group, placedAt: number, requestId: string, requester: number): boolean {
  const entry = voidLockState.locks[group];
  const request = entry?.keyholderRequests?.["single-key"];
  return Player.MemberNumber !== requester &&
    !!entry && entry.placedAt === placedAt && entry.owner === requester &&
    !!request && request.id === requestId && request.status === "pending" &&
    Date.now() <= request.expiresAt;
}

function setConsentStatus(
  request: VoidLockKeyholderRequest,
  status: "accepted" | "declined",
  reason?: VoidLockKeyholderRequest["reason"]
): void {
  request.status = status;
  if (reason) request.reason = reason;
  else delete request.reason;
}

function showConsentPrompt(prompt: ConsentPrompt): Promise<boolean> {
  return new Promise((resolve) => {
    activePrompt?.remove();
    const overlay = document.createElement("div");
    overlay.id = "vl-keyholder-prompt";
    overlay.setAttribute("role", "presentation");
    overlay.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:20px;background:#05040bdc;color:#f2effa;font:15px/1.6 system-ui,sans-serif";
    const dialog = document.createElement("section");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "vl-keyholder-prompt-title");
    dialog.style.cssText = "width:min(100%,590px);max-height:90dvh;overflow:auto;padding:26px;border:1px solid #4b4266;border-radius:14px;background:#11101a;box-shadow:0 24px 80px #000b";
    const eyebrow = document.createElement("p");
    eyebrow.textContent = "VOID LOCK · WEARER CONSENT";
    eyebrow.style.cssText = "margin:0 0 8px;color:#a78bfa;font-size:12px;font-weight:750;letter-spacing:.12em";
    const title = document.createElement("h2");
    title.id = "vl-keyholder-prompt-title";
    title.textContent = "Request Single Key";
    title.style.cssText = "margin:0 0 14px;color:#fff;font-size:24px";
    const body = document.createElement("p");
    body.textContent = prompt.request.requesterName + " (#" + prompt.request.requester + ") asks to become the ONLY keyholder for your " +
      prompt.itemName + " in " + prompt.group + ".\n\nIf you accept, only this requester will have a Void Lock key for this lock. Your BC Owner, lovers, mistresses, whitelist members and your own character will not receive a key. This grant applies to this lock only and is saved across relogs.\n\nIf the holder goes offline, the lock stays assigned to them; you can revoke their key from Lock Info/Lock Manager. Bondage Club's safeword always works and remains your escape.";
    body.style.cssText = "margin:0;color:#c9c3d8;white-space:pre-line";
    const warning = document.createElement("div");
    warning.textContent = "No answer within 20 seconds is treated as Decline. You can revoke the grant later.";
    warning.style.cssText = "margin:16px 0;padding:14px;border:1px solid #8c6b37;border-radius:8px;background:#302614;color:#ffe0a6";
    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;justify-content:flex-end;flex-wrap:wrap;gap:10px;margin-top:22px";
    let settled = false;
    const finish = (accepted: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      document.removeEventListener("keydown", onKey, true);
      overlay.remove();
      if (activePrompt === overlay) activePrompt = null;
      resolve(accepted);
    };
    const decline = document.createElement("button");
    decline.type = "button";
    decline.textContent = "Decline";
    decline.style.cssText = "min-height:44px;padding:9px 16px;border:1px solid #6f3a4b;border-radius:8px;background:#321923;color:#ffdce3;font-weight:650";
    decline.addEventListener("click", () => finish(false));
    const accept = document.createElement("button");
    accept.type = "button";
    accept.textContent = "Accept Single Key";
    accept.style.cssText = "min-height:44px;padding:9px 16px;border:1px solid #9c80ec;border-radius:8px;background:#8b6bd3;color:white;font-weight:650";
    accept.addEventListener("click", () => finish(true));
    actions.append(decline, accept);
    dialog.append(eyebrow, title, body, warning, actions);
    overlay.append(dialog);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) finish(false);
    });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        finish(false);
      }
    };
    document.addEventListener("keydown", onKey, true);
    document.body.append(overlay);
    activePrompt = overlay;
    const timer = setTimeout(() => finish(false), Math.max(0, prompt.request.expiresAt - Date.now()));
    decline.focus({ preventScroll: true });
  });
}

async function handleInfoRequest(data: { group?: unknown; target?: unknown }, sender: VoidLockRequestSender): Promise<KeyholderInfo> {
  if (!senderIsVerifiedRoomMember(sender) || data.target !== Player.MemberNumber || !isGroup(data.group)) {
    return { ok: false, group: isGroup(data.group) ? data.group : "" };
  }
  return itemInfo(data.group);
}

async function handleSingleKeyRequest(data: SingleKeyRequestData, sender: VoidLockRequestSender): Promise<{ status: "accepted" | "declined"; reason?: string }> {
  const wearerAtRequest = Player;
  if (!senderIsVerifiedRoomMember(sender) || !isGroup(data.group) ||
      !voidLockKeyholderRequestTargetIsValid(data.target, Player.MemberNumber, sender.memberNumber, voidLockState.locks[data.group]?.owner) ||
      typeof data.requestId !== "string" || !/^[a-z0-9-]{8,80}$/i.test(data.requestId)) {
    return { status: "declined", reason: "invalid_request" };
  }

  const group = data.group;
  const entry = voidLockState.locks[group];
  const existing = entry?.keyholderRequests?.["single-key"];
  const now = Date.now();
  if (!entry || !voidLockGetSettings(Player, group) || entry.soleKey === true ||
      (existing?.status === "pending" && existing.expiresAt > now) ||
      !senderCanReceiveSoleKey(sender.character, entry.owner)) {
    return { status: "declined", reason: "not_eligible" };
  }

  const request: VoidLockKeyholderRequest = {
    id: data.requestId,
    action: "single-key",
    status: "pending",
    requester: sender.memberNumber,
    requesterName: sender.name.slice(0, 50),
    requestedAt: now,
    expiresAt: now + VOID_LOCK_KEYHOLDER_REQUEST_MS
  };
  entry.keyholderRequests ??= {};
  entry.keyholderRequests["single-key"] = request;
  updateRequestLog(group, "keyholder_requested", sender.memberNumber, "single-key");
  voidLockSaveStorage();

  if (promptOpen) {
    setConsentStatus(request, "declined", "busy");
    updateRequestLog(group, "keyholder_declined", sender.memberNumber, "single-key · another consent prompt is open");
    voidLockSaveStorage();
    return { status: "declined", reason: "busy" };
  }

  promptOpen = true;
  let accepted = false;
  try {
    accepted = await showConsentPrompt({ group, itemName: entry.item.name, request: { ...request } });
  } catch (error) {
    console.warn("[Void Lock] Unable to show keyholder consent prompt; declining.", error);
  } finally {
    promptOpen = false;
  }

  if (Player !== wearerAtRequest ||
      Player.MemberNumber === sender.memberNumber ||
      !requestStillCurrent(group, entry.placedAt, request.id, sender.memberNumber) ||
      !senderIsVerifiedRoomMember(sender) ||
      !senderCanReceiveSoleKey(sender.character, entry.owner)) {
    const current = voidLockState.locks[group]?.keyholderRequests?.["single-key"];
    if (current?.id === request.id && current.status === "pending") {
      setConsentStatus(current, "declined", "invalidated");
      updateRequestLog(group, "keyholder_declined", sender.memberNumber, "single-key · request became invalid");
      voidLockSaveStorage();
    }
    return { status: "declined", reason: "invalidated" };
  }

  const currentEntry = voidLockState.locks[group]!;
  const current = currentEntry.keyholderRequests!["single-key"]!;
  if (accepted && !currentEntry.soleKey) {
    currentEntry.soleKey = true;
    currentEntry.soleKeyHolder = sender.memberNumber;
    currentEntry.soleKeyHolderName = sender.name.slice(0, 50);
    currentEntry.soleKeyGrantedAt = Date.now();
    setConsentStatus(current, "accepted");
    updateRequestLog(group, "keyholder_accepted", sender.memberNumber, "single-key");
    voidLockSaveStorage();
    return { status: "accepted" };
  }

  setConsentStatus(current, "declined", accepted ? "invalidated" : Date.now() >= request.expiresAt ? "timeout" : "declined");
  updateRequestLog(group, "keyholder_declined", sender.memberNumber, "single-key");
  voidLockSaveStorage();
  return { status: "declined", reason: current.reason ?? "declined" };
}

export function voidLockRegisterKeyholderFlow(): void {
  if (registered) return;
  registered = true;
  voidLockOnRequest<{ group?: unknown; target?: unknown }>(INFO_REQUEST, handleInfoRequest);
  voidLockOnRequest<SingleKeyRequestData>(SINGLE_KEY_REQUEST, handleSingleKeyRequest);
  if (!watchdog) {
    watchdog = setInterval(() => {
      let changed = false;
      for (const [group, entry] of Object.entries(voidLockState.locks)) {
        const request = entry.keyholderRequests?.["single-key"];
        if (!request || !voidLockKeyholderRequestExpired(request, Date.now())) continue;
        setConsentStatus(request, "declined", "timeout");
        updateRequestLog(group as Group, "keyholder_declined", request.requester, "single-key · timeout");
        changed = true;
      }
      if (changed) voidLockSaveStorage();
    }, 5_000);
  }
}

export function voidLockResolvePendingKeyholderRequests(): void {
  let changed = false;
  for (const [group, entry] of Object.entries(voidLockState.locks)) {
    for (const request of Object.values(entry.keyholderRequests ?? {})) {
      if (!request || request.status !== "pending") continue;
      setConsentStatus(request, "declined", "relogin");
      updateRequestLog(group as Group, "keyholder_declined", request.requester, request.action + " · wearer reconnected");
      changed = true;
    }
  }
  if (changed) voidLockSaveStorage();
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text?: string): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function stateLabel(request: VoidLockKeyholderRequest | undefined): string {
  if (!request) return "No single-key request";
  if (request.status === "pending" && request.expiresAt > Date.now()) return "Pending · waiting for your consent";
  if (request.status === "accepted") return "Accepted";
  return request.reason === "timeout" || request.reason === "relogin"
    ? "Declined · no answer / request expired" : "Declined";
}

function setPill(request: VoidLockKeyholderRequest | undefined): HTMLElement {
  const pill = el("span", "vl-li-pill", request?.status ?? "not requested");
  pill.classList.add(request?.status === "accepted" ? "vl-li-pill--active" :
    request?.status === "pending" ? "vl-li-pill--pending" :
    request?.status === "declined" ? "vl-li-pill--declined" : "vl-li-pill--neutral");
  return pill;
}

function renderInfo(): void {
  if (!infoRoot || !infoTarget || !infoGroup) return;
  const target = infoTarget;
  const group = infoGroup;
  const current = info;
  const head = el("header", "vl-li-head");
  const brand = el("div", "vl-li-brand", "VOID LOCK");
  brand.append(el("small", "", "LOCK INFO · " + (target.IsPlayer() ? "wearer view" : "remote view")));
  const back = el("button", "vl-li-back", "Back");
  back.type = "button";
  back.addEventListener("click", closeLockInfo);
  head.append(brand, back);
  const main = el("main", "vl-li-main");
  main.append(el("p", "vl-li-eyebrow", "Void Lock / Lock Info"));
  main.append(el("h2", "", current?.itemName ?? "Loading lock information…"));
  main.append(el("p", "vl-li-sub", group + (target.IsPlayer() ? " · This lock is on your character." : " · Viewing the wearer's lock remotely.")));

  if (!current?.ok) {
    main.append(el("div", "vl-li-empty", "Void Lock data is not available from this wearer right now. Check that they are in the room and have Void Lock loaded."));
    infoRoot.replaceChildren(head, main);
    return;
  }

  const card = el("section", "vl-li-card");
  card.append(el("h3", "", "Single-key access"));
  if (current.soleKey && typeof current.soleKeyHolder === "number") {
    card.append(el("p", "", "Only " + (current.soleKeyHolderName ?? ("Member #" + current.soleKeyHolder)) +
      " (#" + current.soleKeyHolder + ") is assigned the single key for this lock."));
    card.append(setPill({ id: "active", action: "single-key", status: "accepted", requester: current.soleKeyHolder, requesterName: current.soleKeyHolderName ?? "", requestedAt: 1, expiresAt: 1 }));
    const holder = roomCharacter(current.soleKeyHolder);
    card.append(el("p", "vl-li-muted", holder ? "Holder is currently in this room." : "Holder is offline; the grant remains saved until the wearer revokes it or the holder releases it."));
  } else {
    card.append(el("p", "", "No single-key grant is active."));
  }
  const request = current.request;
  if (request) {
    const row = el("div", "vl-li-row");
    const copy = el("div");
    copy.append(el("strong", "", request.requesterName + " (#" + request.requester + ")"));
    copy.append(el("p", "vl-li-muted", stateLabel(request)));
    row.append(copy, setPill(request));
    card.append(row);
  }

  const isRequester = !target.IsPlayer() && current.owner === Player.MemberNumber;
  const requestPending = (localRequest?.status === "pending") ||
    (request?.requester === Player.MemberNumber && request.status === "pending");
  if (isRequester && !current.soleKey) {
    const controls = el("div", "vl-li-actions");
    const button = el("button", "vl-li-btn vl-li-btn--primary",
      requestPending ? "Request Pending…" : localRequest?.status === "accepted" ? "Request Accepted" :
      localRequest?.status === "declined" ? "Request Declined" : "Request Single Key");
    button.type = "button";
    button.disabled = requestPending || localRequest?.status === "accepted" || requestInFlight;
    button.addEventListener("click", () => { void sendSingleKeyRequest(); });
    controls.append(button);
    card.append(controls);
    if (localRequest?.status === "declined") card.append(el("p", "vl-li-muted", "This request was declined or timed out. You may send a new request."));
  } else if (!target.IsPlayer() && !isRequester) {
    card.append(el("p", "vl-li-muted", "Only the original locker can request the single key."));
  }
  main.append(card);

  const policy = el("section", "vl-li-card");
  policy.append(el("h3", "", "Control and recovery"));
  policy.append(el("p", "", "The grant applies to this lock only and is stored with its lock record across relogs."));
  policy.append(el("p", "", "Holder offline: the key stays assigned. The wearer can revoke it. An unanswered request is declined automatically."));
  policy.append(el("p", "", "Bondage Club's safeword always works and is not disabled by a Void Lock request."));
  main.append(policy);
  infoRoot.replaceChildren(head, main);
}

async function fetchInfo(): Promise<void> {
  if (!infoTarget || !infoGroup) return;
  if (infoTarget.IsPlayer()) {
    info = itemInfo(infoGroup);
    return;
  }
  if (infoFetchInFlight) return;
  const wearer = infoTarget;
  const member = wearer.MemberNumber;
  if (!safeMember(member)) {
    info = { ok: false, group: infoGroup };
    return;
  }
  infoFetchInFlight = true;
  try {
    const response = await voidLockRequest<KeyholderInfo>(INFO_REQUEST, member, {
      group: infoGroup,
      target: member
    }, { timeoutMs: 6_000 });
    if (infoTarget !== wearer) return;
    info = response.ok && response.data?.ok ? response.data : { ok: false, group: infoGroup ?? "" };
  } finally {
    infoFetchInFlight = false;
  }
}

async function sendSingleKeyRequest(): Promise<void> {
  if (!infoTarget || !infoGroup || requestInFlight) return;
  const target = infoTarget;
  const group = infoGroup;
  const member = target.MemberNumber;
  if (!safeMember(member) || target.IsPlayer()) return;
  requestInFlight = true;
  const requestId = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  localRequest = { id: requestId, status: "pending" };
  renderInfo();
  const response = await voidLockRequest<{ status?: unknown; reason?: unknown }>(
    SINGLE_KEY_REQUEST,
    member,
    { group, target: member, requestId },
    { timeoutMs: 26_000 }
  );
  requestInFlight = false;
  if (infoTarget !== target || infoGroup !== group) return;
  if (response.ok && response.data?.status === "accepted") {
    localRequest = { id: requestId, status: "accepted" };
  } else {
    const reason = response.ok && typeof response.data?.reason === "string"
      ? response.data.reason : response.ok ? "declined" : response.reason;
    localRequest = { id: requestId, status: "declined", reason };
  }
  await fetchInfo();
  renderInfo();
}

function closeLockInfo(): void {
  if (infoTimer) clearInterval(infoTimer);
  infoTimer = null;
  infoRoot?.remove();
  infoRoot = null;
  infoTarget = null;
  infoGroup = null;
  info = null;
  infoFetchInFlight = false;
  localRequest = null;
  requestInFlight = false;
  if (previousOverflow !== null) {
    document.body.style.overflow = previousOverflow;
    previousOverflow = null;
  }
}

export function voidLockOpenLockInfo(target: Character, group: Group): void {
  closeLockInfo();
  infoTarget = target;
  infoGroup = group;
  previousOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  infoRoot = el("div");
  infoRoot.id = "vl-lock-info";
  infoRoot.setAttribute("role", "dialog");
  infoRoot.setAttribute("aria-modal", "true");
  infoRoot.setAttribute("aria-label", "Void Lock Lock Info");
  const style = el("style");
  style.textContent = String.raw`
#vl-lock-info{position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;overflow:hidden;background:#09080f;color:#f2effa;color-scheme:dark;font:15px/1.55 system-ui,sans-serif}
#vl-lock-info *{box-sizing:border-box}
#vl-lock-info button{font:inherit;cursor:pointer;touch-action:manipulation}
#vl-lock-info button:focus-visible{outline:2px solid #a78bfa;outline-offset:3px}
#vl-lock-info .vl-li-head{height:70px;min-height:70px;display:flex;align-items:center;justify-content:space-between;padding:0 26px;background:#11101a;border-bottom:1px solid #343047}
#vl-lock-info .vl-li-brand{font-size:16px;font-weight:760;letter-spacing:.13em}
#vl-lock-info .vl-li-brand small{display:block;color:#b8b2c8;font-size:12px;font-weight:500;letter-spacing:.04em}
#vl-lock-info .vl-li-back{min-height:42px;padding:8px 16px;border:1px solid #4b4266;border-radius:8px;background:#191725;color:#f2effa;font-weight:650}
#vl-lock-info .vl-li-main{width:min(100%,880px);min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0 auto;padding:32px 26px 48px}
#vl-lock-info .vl-li-eyebrow{margin:0 0 7px;color:#a78bfa;font-size:12px;font-weight:750;letter-spacing:.12em;text-transform:uppercase}
#vl-lock-info h2{margin:0;color:#fff;font-size:clamp(25px,3vw,34px);line-height:1.2}
#vl-lock-info .vl-li-sub{margin:10px 0 24px;color:#b8b2c8;line-height:1.65}
#vl-lock-info .vl-li-card{margin:0 0 16px;padding:22px;border:1px solid #343047;border-radius:12px;background:#191725}
#vl-lock-info .vl-li-card h3{margin:0 0 8px;color:#f2effa;font-size:16px}
#vl-lock-info .vl-li-card p{margin:5px 0;color:#b8b2c8;font-size:14px;line-height:1.6}
#vl-lock-info .vl-li-pill{display:inline-flex;padding:5px 10px;border:1px solid #4b4266;border-radius:999px;background:#211d30;color:#e8ddff;font-size:12px;font-weight:650;text-transform:capitalize}
#vl-lock-info .vl-li-pill--active{border-color:#386d54;background:#16291f;color:#b9f1ca}
#vl-lock-info .vl-li-pill--pending{border-color:#8c6b37;background:#302614;color:#ffe0a6}
#vl-lock-info .vl-li-pill--declined{border-color:#6f3a4b;background:#321923;color:#ffdce3}
#vl-lock-info .vl-li-row{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:13px 0;border-bottom:1px solid #343047}
#vl-lock-info .vl-li-row:last-child{border-bottom:0}
#vl-lock-info .vl-li-muted{color:#8f899f;font-size:13px}
#vl-lock-info .vl-li-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
#vl-lock-info .vl-li-btn{min-height:44px;padding:9px 15px;border:1px solid #4b4266;border-radius:8px;background:#211d30;color:#f2effa;font-weight:650}
#vl-lock-info .vl-li-btn--primary{border-color:#9c80ec;background:#8b6bd3;color:white}
#vl-lock-info .vl-li-btn:disabled{opacity:.45;cursor:not-allowed}
#vl-lock-info .vl-li-empty{padding:18px;border:1px dashed #4b4266;border-radius:8px;color:#b8b2c8}
@media(max-width:600px){#vl-lock-info .vl-li-head{height:60px;min-height:60px;padding:0 14px}#vl-lock-info .vl-li-main{padding:22px 14px 32px}#vl-lock-info .vl-li-card{padding:17px}}
@media(prefers-reduced-motion:reduce){#vl-lock-info *{transition:none!important;animation:none!important}}
`;
  infoRoot.append(style);
  document.body.append(infoRoot);
  void fetchInfo().then(renderInfo);
  infoTimer = setInterval(() => {
    if (!infoTarget || !infoGroup) return;
    if (!infoTarget.IsPlayer() && !roomCharacter(infoTarget.MemberNumber ?? -1)) {
      info = { ok: false, group: infoGroup };
      renderInfo();
      return;
    }
    void fetchInfo().then(renderInfo);
  }, 2_500);
  try { DialogLeave(); } catch { /* The full-screen remote view remains available. */ }
}
