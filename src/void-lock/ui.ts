import { VOID_LOCK_IDENTITY, VOID_LOCK_BASE_LOCKS, VOID_LOCK_VERSION } from "./config";
import { VOID_LOCK_ASSET_IMAGE } from "./asset";
import { voidLockApplyUpdate, voidLockPlace, voidLockSetCombination, voidLockUnlock } from "./actions";
import { voidLockAppendLog } from "./log";
import { voidLockCopyProfileName, voidLockWithProfile } from "./profiles";
import { voidLockBroadcastSnapshot, voidLockRequestSingleKey, voidLockSendPerLockStrictRequest, voidLockSendPlaceRequest } from "./network";
import { voidLockGetSettings, voidLockHasKey } from "./registry";
import { voidLockHolderMember } from "./sole-key";
import { voidLockWriteStrictMarker, voidLockState, voidLockSaveStorage } from "./storage";
import type { VoidLockProfile } from "./types";

const STYLES = String.raw`
#vl-panel{
  --vl-bg:#09080f;--vl-surface-1:#11101a;--vl-surface-2:#191725;--vl-surface-3:#211d30;
  --vl-border:#343047;--vl-border-strong:#4b4266;--vl-text:#f2effa;--vl-muted:#b8b2c8;
  --vl-subtle:#8f899f;--vl-accent:#a78bfa;--vl-accent-hover:#bba5ff;--vl-danger:#e46f83;
  --vl-space-1:8px;--vl-space-2:16px;--vl-space-3:24px;--vl-space-4:32px;
  position:fixed!important;inset:0!important;z-index:2147483647!important;
  width:100vw!important;height:100vh!important;height:100dvh!important;max-width:none!important;max-height:none!important;
  margin:0!important;padding:0!important;border:0!important;border-radius:0!important;
  display:flex;flex-direction:column;overflow:hidden;isolation:isolate;
  background:var(--vl-bg);color:var(--vl-text);color-scheme:dark;
  font:15px/1.55 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  text-align:left;overscroll-behavior:none;touch-action:auto;
}
#vl-panel *{box-sizing:border-box}
#vl-panel button,#vl-panel input,#vl-panel select,#vl-panel textarea{font:inherit}
#vl-panel button{cursor:pointer;touch-action:manipulation;transition:background-color .17s ease,border-color .17s ease,color .17s ease,transform .17s ease}
#vl-panel button:active{transform:translateY(1px)}
#vl-panel button:focus-visible,#vl-panel input:focus-visible,#vl-panel select:focus-visible,#vl-panel textarea:focus-visible{outline:2px solid var(--vl-accent);outline-offset:3px}
#vl-panel button:disabled{opacity:.42;cursor:not-allowed;transform:none}
#vl-panel a{color:var(--vl-accent)}
#vl-panel .vl-head{height:76px;min-height:76px;display:flex;align-items:center;justify-content:space-between;gap:24px;padding:0 32px;background:var(--vl-surface-1);border-bottom:1px solid var(--vl-border)}
#vl-panel .vl-brand{display:flex;align-items:center;gap:14px;min-width:0}
#vl-panel .vl-mark{width:36px;height:36px;object-fit:contain;flex:0 0 auto}
#vl-panel .vl-brand h1{margin:0;color:var(--vl-text);font-size:18px;font-weight:720;letter-spacing:.12em;line-height:1.2}
#vl-panel .vl-brand p{margin:4px 0 0;color:var(--vl-muted);font-size:12px;letter-spacing:.04em}
#vl-panel .vl-head-actions{display:flex;align-items:center;gap:16px}
#vl-panel .vl-version{color:var(--vl-muted);font-size:12px;font-variant-numeric:tabular-nums}
#vl-panel .vl-exit{min-width:104px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:10px;padding:0 16px;border:1px solid var(--vl-border-strong);border-radius:8px;background:var(--vl-surface-2);color:var(--vl-text);font-weight:650}
#vl-panel .vl-exit:hover{background:var(--vl-surface-3);border-color:var(--vl-accent);color:#fff}
#vl-panel .vl-icon{width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto}
#vl-panel .vl-icon svg{width:100%;height:100%;display:block;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#vl-panel .vl-layout{display:grid;grid-template-columns:264px minmax(0,1fr);flex:1;min-height:0;overflow:hidden}
#vl-panel .vl-nav{min-height:0;display:flex;flex-direction:column;gap:4px;padding:24px 16px;background:var(--vl-surface-1);border-right:1px solid var(--vl-border);overflow-y:auto;overscroll-behavior:contain}
#vl-panel .vl-nav button{width:100%;min-height:48px;display:flex;align-items:center;gap:12px;padding:10px 14px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--vl-muted);text-align:left;font-size:14px;font-weight:560}
#vl-panel .vl-nav button:hover{background:var(--vl-surface-2);color:var(--vl-text)}
#vl-panel .vl-nav button[aria-current=page]{background:var(--vl-surface-3);border-color:var(--vl-border-strong);color:#fff}
#vl-panel .vl-nav button[aria-current=page] .vl-icon{color:var(--vl-accent)}
#vl-panel .vl-nav .vl-nav-foot{margin-top:auto;padding:20px 10px 4px;color:var(--vl-subtle);font-size:12px;line-height:1.5}
#vl-panel .vl-main{min-width:0;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:32px clamp(20px,4vw,56px) 48px;scrollbar-color:var(--vl-border-strong) transparent;scrollbar-width:thin}
#vl-panel .vl-page{width:min(100%,1080px);margin:0 auto}
#vl-panel .vl-eyebrow{margin:0 0 8px;color:var(--vl-accent);font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
#vl-panel .vl-title{margin:0 0 8px;color:#fff;font-size:clamp(25px,2.4vw,34px);font-weight:730;letter-spacing:-.025em;line-height:1.2}
#vl-panel .vl-subtitle{max-width:760px;margin:0 0 28px;color:var(--vl-muted);font-size:15px;line-height:1.65}
#vl-panel .vl-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
#vl-panel .vl-card{min-width:0;padding:24px;border:1px solid var(--vl-border);border-radius:12px;background:var(--vl-surface-2)}
#vl-panel .vl-card--accent{background:var(--vl-surface-3);border-color:var(--vl-border-strong)}
#vl-panel .vl-card h3{margin:0 0 8px;color:var(--vl-text);font-size:17px;font-weight:680;line-height:1.35}
#vl-panel .vl-muted{margin:0;color:var(--vl-muted);font-size:14px;line-height:1.6}
#vl-panel .vl-stat{margin:12px 0 0;color:#fff;font-size:28px;font-weight:730;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
#vl-panel .vl-statline{display:flex;flex-wrap:wrap;gap:24px;margin:0 0 24px;padding:18px 22px;border:1px solid var(--vl-border);border-radius:10px;background:var(--vl-surface-1)}
#vl-panel .vl-statline>div{min-width:120px}
#vl-panel .vl-statline strong{display:block;color:#fff;font-size:24px;font-weight:720;font-variant-numeric:tabular-nums}
#vl-panel .vl-statline span{display:block;margin-top:3px;color:var(--vl-muted);font-size:13px}
#vl-panel .vl-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:20px}
#vl-panel .vl-btn{min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:9px;padding:10px 16px;border:1px solid var(--vl-border-strong);border-radius:8px;background:var(--vl-surface-3);color:var(--vl-text);font-size:14px;font-weight:640}
#vl-panel .vl-btn:hover{border-color:var(--vl-accent);background:#29243c;color:#fff}
#vl-panel .vl-btn--primary{border-color:#9c80ec;background:#8b6bd3;color:#fff}
#vl-panel .vl-btn--primary:hover{border-color:#c3afff;background:#9a7ce0}
#vl-panel .vl-btn--danger{border-color:#6f3a4b;background:#321923;color:#ffdce3}
#vl-panel .vl-btn--danger:hover{border-color:var(--vl-danger);background:#45202d}
#vl-panel .vl-btn--ghost{border-color:transparent;background:transparent;color:var(--vl-muted)}
#vl-panel .vl-btn--ghost:hover{border-color:var(--vl-border-strong);background:var(--vl-surface-2);color:#fff}
#vl-panel .vl-back{min-height:44px;margin:0 0 20px;display:inline-flex;align-items:center;gap:9px;padding:8px 12px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--vl-muted);font-size:14px;font-weight:620}
#vl-panel .vl-back:hover{border-color:var(--vl-border);background:var(--vl-surface-1);color:#fff}
#vl-panel .vl-list{display:flex;flex-direction:column;gap:8px}
#vl-panel .vl-item{min-width:0;display:flex;align-items:center;gap:16px;padding:16px 18px;border:1px solid var(--vl-border);border-radius:10px;background:var(--vl-surface-1)}
#vl-panel .vl-item-mark{width:40px;height:40px;display:grid;place-items:center;flex:0 0 40px;border-radius:9px;background:var(--vl-surface-3);color:var(--vl-accent)}
#vl-panel .vl-item-mark svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#vl-panel .vl-statusline{display:flex;align-items:center;gap:10px;margin:18px 0 8px}
#vl-panel .vl-statusline strong{color:var(--vl-text);font-size:14px;font-weight:650}
#vl-panel .vl-status-dot{width:9px;height:9px;border-radius:50%;background:#777184}
#vl-panel .vl-status-dot.is-active{background:#80c49a}
#vl-panel .vl-item-body{min-width:0;flex:1}
#vl-panel .vl-item-body strong{display:block;overflow-wrap:anywhere;color:var(--vl-text);font-size:15px;font-weight:660}
#vl-panel .vl-item-body small{display:block;margin-top:4px;color:var(--vl-muted);font-size:13px;line-height:1.45}
#vl-panel .vl-empty{padding:28px 20px;border:1px dashed var(--vl-border-strong);border-radius:10px;background:var(--vl-surface-1);color:var(--vl-muted);font-size:14px;line-height:1.6}
#vl-panel .vl-field{display:flex;flex-direction:column;gap:8px;margin:0 0 20px}
#vl-panel .vl-field label{color:var(--vl-text);font-size:14px;font-weight:620}
#vl-panel .vl-input{width:100%;min-height:46px;padding:10px 13px;border:1px solid var(--vl-border-strong);border-radius:8px;background:#0d0c14;color:var(--vl-text);font-size:15px}
#vl-panel textarea.vl-input{min-height:104px;resize:vertical}
#vl-panel .vl-input:focus{border-color:var(--vl-accent)}
#vl-panel .vl-toggle{min-height:76px;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:14px 0;border-bottom:1px solid var(--vl-border)}
#vl-panel .vl-toggle strong{display:block;color:var(--vl-text);font-size:15px;font-weight:650}
#vl-panel .vl-toggle small{display:block;margin-top:4px;color:var(--vl-muted);font-size:13px;line-height:1.45}
#vl-panel .vl-switch{position:relative;width:50px;height:30px;flex:0 0 50px;padding:0;border:1px solid var(--vl-border-strong);border-radius:999px;background:#292638}
#vl-panel .vl-switch:after{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#c0bbcf;content:"";transition:transform .17s ease,background-color .17s ease}
#vl-panel .vl-switch[aria-checked=true]{border-color:#ad94f2;background:#7253b3}
#vl-panel .vl-switch[aria-checked=true]:after{transform:translateX(20px);background:#fff}
#vl-panel .vl-switch:focus-visible{outline:2px solid var(--vl-accent);outline-offset:3px}
#vl-panel .vl-log{display:grid;grid-template-columns:minmax(150px,190px) minmax(0,1fr);gap:18px;padding:16px 0;border-bottom:1px solid var(--vl-border)}
#vl-panel .vl-log time{color:var(--vl-muted);font-size:13px;font-variant-numeric:tabular-nums}
#vl-panel .vl-log strong{display:block;color:var(--vl-text);font-size:14px;font-weight:640}
#vl-panel .vl-log small{display:block;margin-top:4px;color:var(--vl-muted);font-size:13px;line-height:1.5}
#vl-panel .vl-toast{position:fixed;right:24px;bottom:24px;z-index:5;max-width:min(420px,calc(100vw - 48px));padding:14px 18px;border:1px solid var(--vl-border-strong);border-radius:10px;background:var(--vl-surface-3);color:var(--vl-text);font-size:14px;box-shadow:0 12px 34px #0008}
#vl-panel .vl-page-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
@media(max-width:800px){
 #vl-panel .vl-head{height:68px;min-height:68px;padding:0 20px}
 #vl-panel .vl-layout{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
 #vl-panel .vl-nav{flex-direction:row;align-items:center;gap:6px;padding:10px 12px;border-right:0;border-bottom:1px solid var(--vl-border);overflow-x:auto;overflow-y:hidden;scrollbar-width:none}
 #vl-panel .vl-nav button{width:auto;min-width:max-content;min-height:44px;padding:8px 12px;white-space:nowrap}
 #vl-panel .vl-nav .vl-nav-foot{display:none}
 #vl-panel .vl-main{padding:26px 20px 40px}
}
@media(max-width:560px){
 #vl-panel .vl-head{height:62px;min-height:62px;padding:0 14px;gap:12px}
 #vl-panel .vl-brand{gap:10px}
 #vl-panel .vl-mark{width:30px;height:30px}
 #vl-panel .vl-brand h1{font-size:16px}
 #vl-panel .vl-brand p{display:none}
 #vl-panel .vl-head-actions{gap:8px}
 #vl-panel .vl-version{display:none}
 #vl-panel .vl-exit{min-width:82px;min-height:42px;padding:0 12px}
 #vl-panel .vl-nav{padding:8px}
 #vl-panel .vl-nav button{min-height:44px;padding:8px 10px;font-size:13px}
 #vl-panel .vl-main{padding:22px 14px 32px}
 #vl-panel .vl-title{font-size:25px}
 #vl-panel .vl-subtitle{margin-bottom:22px}
 #vl-panel .vl-grid{grid-template-columns:minmax(0,1fr)}
 #vl-panel .vl-card{padding:18px}
 #vl-panel .vl-item{align-items:flex-start;gap:10px;padding:13px}
 #vl-panel .vl-item .vl-actions{width:100%}
 #vl-panel .vl-log{grid-template-columns:minmax(0,1fr);gap:4px}
 #vl-panel .vl-statline{gap:18px;padding:16px}
}
@media(prefers-reduced-motion:reduce){
 #vl-panel *,#vl-panel *:before,#vl-panel *:after{scroll-behavior:auto!important;transition:none!important;animation:none!important}
}
`;
type Page = "overview" | "locks" | "profiles" | "strict" | "activity" | "wardrobe" | "language" | "lock-settings" | "remote-lock";
const PAGES: Array<{ id: Page; label: string; icon: string }> = [
  { id: "overview", label: "Overview", icon: "overview" },
  { id: "locks", label: "Lock manager", icon: "lock" },
  { id: "profiles", label: "Profiles & sync", icon: "layers" },
  { id: "strict", label: "Strict & consent", icon: "shield" },
  { id: "activity", label: "Activity log", icon: "history" },
  { id: "wardrobe", label: "Remote wardrobe", icon: "shirt" },
  { id: "language", label: "Language", icon: "globe" }
];
let root: HTMLDivElement | null = null;
let main: HTMLElement | null = null;
let activePage: Page = "overview";
let toastNode: HTMLDivElement | null = null;
let toastTimer: ReturnType<typeof setTimeout> | null = null;
let lockEditor: { group: AssetGroupItemName; minimumRole: NonNullable<VoidLockProfile["minimumRole"]>; baseLock: NonNullable<VoidLockProfile["baseLock"]>; note: string; strict: boolean; dirty: boolean } | null = null;
let panelDisposers: Array<() => void> = [];
let previousBodyOverflow: string | null = null;
let hostLastRun = 0;
let hostFrames = 0;
let hostWatchActive = false;
let hostWatchGeneration = 0;
let hostWatchFrame: number | null = null;
let panelMemberNumber: number | null = null;
let panelPlayer: Character | null = null;
let panelFromExtension = false;
let panelFromInspect = false;
let remoteInspect: { target: Character; group: AssetGroupItemName } | null = null;


const ICON_PATHS: Record<string, string[]> = {
  overview: ["M3 3h8v8H3z", "M13 3h8v5h-8z", "M13 10h8v11h-8z", "M3 13h8v8H3z"],
  lock: ["M6 10V7a6 6 0 0 1 12 0v3", "M5 10h14v11H5z", "M12 14v3"],
  layers: ["M12 3 21 8l-9 5-9-5 9-5Z", "m3 12 9 5 9-5", "m3 16 9 5 9-5"],
  shield: ["M12 3 20 6v5c0 5-3 8-8 10-5-2-8-5-8-10V6z", "m9 12 2 2 4-4"],
  history: ["M3 12a9 9 0 1 0 2.64-6.36", "M3 4v5h5", "M12 7v5l3 2"],
  shirt: ["m8 4 4 3 4-3 5 3-3 5-1 0-1 8H8l-1-8H6L3 7z", "M12 7v13"],
  globe: ["M4 5h16M4 12h16M4 19h16", "M12 3a15 15 0 0 0 0 18", "M12 3a15 15 0 0 1 0 18"],
  back: ["m15 18-6-6 6-6", "M9 12h12"],
  exit: ["M18 6 6 18", "m6 6 12 12"]
};
function iconNode(name: string): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  for (const data of ICON_PATHS[name] ?? []) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", data);
    svg.append(path);
  }
  return svg;
}
function icon(name: string): HTMLElement {
  const wrapper = node("span", "vl-icon");
  wrapper.append(iconNode(name));
  return wrapper;
}

function node<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text?: string): HTMLElementTagNameMap[K] {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (text !== undefined) result.textContent = text;
  return result;
}
function button(label: string, action: () => void, variant = ""): HTMLButtonElement {
  const result = node("button", "vl-btn" + (variant ? " vl-btn--" + variant : ""), label);
  result.type = "button";
  result.addEventListener("click", (event) => {
    event.stopPropagation();
    action();
  });
  return result;
}
function toast(message: string): void {
  if (!root) return;
  if (toastTimer) clearTimeout(toastTimer);
  toastNode?.remove();
  toastNode = node("div", "vl-toast", message);
  root.append(toastNode);
  const ownToast = toastNode;
  toastTimer = setTimeout(() => {
    ownToast.remove();
    if (toastNode === ownToast) toastNode = null;
    toastTimer = null;
  }, 4000);
}
(globalThis as typeof globalThis & {
  VoidLockOnNotice?: (notice: { title: string; body: string; kind: "info" | "success" | "warning" | "error" }) => void;
}).VoidLockOnNotice = notice => {
  toast(notice.title + " · " + notice.body);
};
function save(): void { voidLockSaveStorage(); renderPage(); }
function heading(eyebrow: string, title: string, description: string): HTMLElement {
  const result = node("div", "vl-page");
  result.append(node("p", "vl-eyebrow", eyebrow), node("h2", "vl-title", title), node("p", "vl-subtitle", description));
  return result;
}
function card(title: string, description: string, accent = false): HTMLElement {
  const result = node("section", "vl-card" + (accent ? " vl-card--accent" : ""));
  result.append(node("h3", "", title), node("p", "vl-muted", description));
  return result;
}
function toggle(label: string, description: string, checked: boolean, update: (value: boolean) => void): HTMLElement {
  const result = node("div", "vl-toggle");
  const copy = node("div");
  copy.append(node("strong", "", label), node("small", "", description));
  const control = node("button", "vl-switch");
  control.type = "button";
  control.setAttribute("role", "switch");
  control.setAttribute("aria-checked", String(checked));
  control.setAttribute("aria-label", label);
  control.addEventListener("click", () => {
    const next = control.getAttribute("aria-checked") !== "true";
    control.setAttribute("aria-checked", String(next));
    update(next);
  });
  result.append(copy, control);
  return result;
}
function currentTarget(): Character {
  const target = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
  return target ?? Player;
}
function focusedGroup(target: Character): AssetGroupItemName | null {
  const value = target.FocusGroup?.Name;
  return typeof value === "string" ? value as AssetGroupItemName : null;
}
function targetSummary(target: Character): string {
  const group = focusedGroup(target);
  const item = group ? InventoryGet(target, group) : null;
  const name = target.IsPlayer() ? "Your character" : CharacterNickname(target);
  return group && item ? name + " · " + group + " · " + item.Asset.Name : name + " · No item group selected";
}
function pageOverview(): HTMLElement {
  const page = heading("Void Lock / Control centre", "The void, under control.", "A private lock system with wearer opt-in, keyholder permissions, strict safeguards and an activity trail.");
  const status = card("Lock system", voidLockState.enabled
    ? "Void Lock is enabled. Saved seals are actively enforced."
    : "Void Lock is paused. Your existing settings and seals are retained.", true);
  const state = node("div", "vl-statusline");
  state.append(node("span", "vl-status-dot" + (voidLockState.enabled ? " is-active" : "")),
    node("strong", "", voidLockState.enabled ? "Enabled" : "Paused"));
  status.append(state);
  status.append(toggle("Enable Void Lock", "Allow Void Lock requests and enforce your saved locks.", voidLockState.enabled, (value) => {
    voidLockState.enabled = value; save(); toast(value ? "Void Lock enabled." : "Void Lock paused.");
  }));
  page.append(status);

  const stats = node("div", "vl-statline");
  const lockCount = Object.keys(voidLockState.locks).length;
  const statLocks = node("div");
  statLocks.append(node("strong", "", String(lockCount)), node("span", "", "Sealed slots"));
  const statStrict = node("div");
  statStrict.append(node("strong", "", voidLockState.strictPermanent ? "Permanent" : voidLockState.strict ? "On" : "Off"),
    node("span", "", "Strict mode"));
  const statProfile = node("div");
  statProfile.append(node("strong", "", String(voidLockState.profiles.length)), node("span", "", "Saved profiles"));
  stats.append(statLocks, statStrict, statProfile);
  page.append(stats);

  const selection = card("Selected character", targetSummary(currentTarget()));
  selection.append(node("p", "vl-muted", "The current game selection and focused item group are used by the quick action below."));
  const actions = node("div", "vl-actions");
  actions.append(button("Seal selected item", sealSelected, "primary"),
    button("Open lock manager", () => selectPage("locks"), "ghost"));
  selection.append(actions);
  page.append(selection);
  return page;
}
function sealSelected(): void {
  const target = currentTarget();
  const group = focusedGroup(target);
  if (!group) { toast("Select an item group in the game first."); return; }
  if (target.IsPlayer()) {
    const ok = voidLockPlace(target, group, Player);
    toast(ok ? "Void Lock sealed " + group + "." : "The item could not be sealed. Check opt-in and permissions.");
  } else {
    voidLockSendPlaceRequest(target, group);
    toast("Lock request sent to " + CharacterNickname(target) + ".");
  }
  renderPage();
}
function pageLocks(): HTMLElement {
  const page = heading("Void Lock / Secured items", "Lock manager", "Review each sealed slot, its access rules and its timer.");
  page.append(button("Seal focused slot", sealSelected, "primary"));
  const list = node("div", "vl-list");
  const groups = Object.keys(voidLockState.locks);
  if (groups.length === 0) list.append(node("div", "vl-empty", "No Void Lock seals are active. Choose an item in-game and use Seal focused slot."));
  for (const raw of groups) {
    const group = raw as AssetGroupItemName;
    const entry = voidLockGetSettings(Player, group);
    if (!entry) continue;
    const row = node("article", "vl-item");
    const mark = node("div", "vl-item-mark"); mark.append(iconNode("lock")); row.append(mark);
    const copy = node("div", "vl-item-body");
    copy.append(node("strong", "", entry.item.name), node("small", "", group + " · Keyholder: " + entry.owner + " · " + (entry.minimumRole ?? "public") + (entry.strict ? " · Strict" : "")));
    if (entry.unlockTime) copy.append(node("small", "", "Unlock: " + new Date(entry.unlockTime).toLocaleString()));
    row.append(copy);
    row.append(button("Unlock", () => {
      const ok = voidLockUnlock(Player, group, Player);
      toast(ok ? "Unlocked " + group + "." : "Your character does not currently hold the key.");
      renderPage();
    }, "danger"));
    row.append(button("Settings", () => openLockDialog(group), "ghost"));
    list.append(row);
  }
  page.append(list);
  return page;
}

function pageRemoteLock(): HTMLElement {
  const inspection = remoteInspect;
  const target = inspection?.target;
  const group = inspection?.group;
  const page = heading("Void Lock / Remote inspection", "Lock information",
    "Review this seal and request exclusive single-key access from its wearer.");
  if (!target || !group) {
    page.append(node("div", "vl-empty", "The inspected lock is no longer available."));
    page.append(button("Back to room", exitToExtensionsList, "ghost"));
    return page;
  }
  page.append(button("Back to room", exitToExtensionsList, "ghost"));
  const entry = voidLockGetSettings(target, group);
  if (!entry) {
    page.append(node("div", "vl-empty", "Void Lock information has not been shared by this wearer."));
    return page;
  }
  const detail = card("Sealed item", entry.item.name, true);
  detail.append(node("p", "vl-muted", CharacterNickname(target) + " (#" + String(target.MemberNumber) + ") · " + group));
  detail.append(node("p", "vl-muted", "Current keyholder: #" + String(voidLockHolderMember(entry))));
  detail.append(node("p", "vl-muted", entry.soleKey ? "Single-key mode is already active." : "Single-key mode is not active."));
  detail.append(node("p", "vl-muted", entry.strict ? "Strict Mode is active for this lock." : "Strict Mode is not active for this lock."));
  if (entry.strictLockedBy !== undefined) {
    detail.append(node("p", "vl-muted", entry.strictPermanent
      ? "Strict Mode is permanent for this lock."
      : "Strict Mode was locked by #" + String(entry.strictLockedBy) + "."));
  }
  const hasKey = voidLockHasKey(group, Player, target);
  detail.append(node("p", "vl-muted", hasKey
    ? "Your character currently has permission to unlock this seal."
    : "Your character does not currently hold a key for this seal."));
  const action = button("Request Single Key", () => {
    action.disabled = true;
    void voidLockRequestSingleKey(target, group).then((result) => {
      if (!root || activePage !== "remote-lock") return;
      action.disabled = false;
      if (result.accepted) toast("The wearer accepted. You are now the single keyholder.");
      else if (result.reason === "timeout") toast("No answer was received. The request was declined.");
      else if (result.reason === "invalid") toast("The request could not be sent. Check that the wearer is still in the room.");
      else toast("The wearer declined the single-key request.");
      renderPage();
    }).catch((error) => {
      action.disabled = false;
      toast("The request failed: " + (error instanceof Error ? error.message : String(error)));
    });
  }, "primary");
  action.disabled = target.IsPlayer() || entry.soleKey === true || !hasKey;
  const actions = node("div", "vl-actions");
  actions.append(action);

  const isSoleHolder = !target.IsPlayer() && entry.soleKey === true &&
    Player.MemberNumber === voidLockHolderMember(entry);
  if (isSoleHolder && entry.strict === true && entry.strictLockedBy === undefined && !entry.strictPermanent) {
    actions.append(button("Lock Strict Mode", () => {
      voidLockSendPerLockStrictRequest(target, group, "lock");
      toast("Strict Mode lock request sent to the wearer.");
    }, "danger"));
  }
  if (isSoleHolder && entry.strict === true && entry.strictLockedBy === Player.MemberNumber && !entry.strictPermanent) {
    actions.append(button("Make Strict Mode Permanent", () => {
      if (!confirm("This will permanently lock Strict Mode for " + entry.item.name +
          ". It cannot be disabled through Void Lock. Continue?")) return;
      voidLockSendPerLockStrictRequest(target, group, "permanent");
      toast("Permanent Strict Mode request sent to the wearer for confirmation.");
    }, "danger"));
  }
  detail.append(actions);
  page.append(detail);
  return page;
}

function openLockDialog(group: AssetGroupItemName): void {
  const entry = voidLockGetSettings(Player, group);
  if (!entry) return;
  lockEditor = {
    group,
    minimumRole: entry.minimumRole ?? "public",
    baseLock: entry.baseLock ?? "ExclusivePadlock",
    note: entry.note ?? "",
    strict: entry.strict === true,
    dirty: false
  };
  activePage = "lock-settings";
  if (main) main.scrollTop = 0;
  renderPage();
}
function pageLockSettings(): HTMLElement {
  const editor = lockEditor;
  const page = heading("Void Lock / Lock manager", editor ? editor.group + " settings" : "Lock settings",
    "Changes are staged here. Save applies them; Back discards the draft.");
  page.append(button("Back to lock manager", backFromLockSettings, "ghost"));
  if (!editor) {
    page.append(node("div", "vl-empty", "No lock is selected for editing."));
    return page;
  }
  const panel = card("Access and appearance", "Configure the base lock and minimum role for this sealed slot.");
  const role = node("select", "vl-input") as HTMLSelectElement;
  for (const value of ["public", "friend", "whitelist", "family", "lover", "owner"]) {
    const option = node("option", "", value);
    option.value = value;
    option.selected = editor.minimumRole === value;
    role.append(option);
  }
  role.addEventListener("change", () => { editor.minimumRole = role.value as NonNullable<VoidLockProfile["minimumRole"]>; editor.dirty = true; });
  const base = node("select", "vl-input") as HTMLSelectElement;
  for (const value of VOID_LOCK_BASE_LOCKS) {
    const option = node("option", "", value);
    option.value = value;
    option.selected = editor.baseLock === value;
    base.append(option);
  }
  base.addEventListener("change", () => { editor.baseLock = base.value as NonNullable<VoidLockProfile["baseLock"]>; editor.dirty = true; });
  const note = node("input", "vl-input") as HTMLInputElement;
  note.value = editor.note;
  note.maxLength = 120;
  note.addEventListener("input", () => { editor.note = note.value; editor.dirty = true; });
  const roleField = node("div", "vl-field");
  roleField.append(node("label", "", "Minimum keyholder role"), role);
  const baseField = node("div", "vl-field");
  baseField.append(node("label", "", "Base lock"), base);
  const noteField = node("div", "vl-field");
  noteField.append(node("label", "", "Private note"), note);
  panel.append(roleField, baseField, noteField);
  panel.append(toggle("Strict Mode for this lock",
    "Enforced on the wearer: only the recorded holder can unlock or remove this lock. Combination codes cannot bypass it.",
    editor.strict, (value) => { editor.strict = value; editor.dirty = true; }));
  const actions = node("div", "vl-actions");
  actions.append(button("Save settings", () => {
    void (async () => {
      const ok = await voidLockApplyUpdate(Player, editor.group, Player, {
        minimumRole: editor.minimumRole,
        baseLock: editor.baseLock,
        note: editor.note,
        strict: editor.strict
      });
      if (!ok) {
        toast("Void Lock could not save these settings.");
        return;
      }
      voidLockBroadcastSnapshot();
      lockEditor = null;
      activePage = "locks";
      toast("Lock settings saved.");
      renderPage();
    })();
  }, "primary"));
  panel.append(actions);
  page.append(panel);
  return page;
}
function backFromLockSettings(): void {
  lockEditor = null;
  activePage = "locks";
  if (main) main.scrollTop = 0;
  renderPage();
}
function pageProfiles(): HTMLElement {
  const page = heading("Void Lock / Reusable setups", "Profiles & sync", "Keep reusable configurations. Apply saved access rules to compatible sealed items.");
  page.append(button("Save first lock as profile", () => {
    const first = Object.values(voidLockState.locks)[0];
    if (!first) { toast("Seal an item before saving a profile."); return; }
    const name = prompt("Name this Void Lock profile", "New profile");
    if (!name?.trim()) return;
    const profile = { ...first, name: name.trim() } as unknown as VoidLockProfile;
    delete (profile as unknown as Record<string, unknown>).item;
    delete (profile as unknown as Record<string, unknown>).owner;
    delete (profile as unknown as Record<string, unknown>).placedAt;
    profile.name = voidLockCopyProfileName(profile.name, voidLockState.profiles.map((entry) => entry.name));
    const next = voidLockWithProfile(voidLockState.profiles, profile);
    if (!next) { toast("Profile limit reached."); return; }
    voidLockState.profiles = next;
    save();
    toast("Profile saved: " + profile.name);
  }, "primary"));
  const list = node("div", "vl-list");
  if (voidLockState.profiles.length === 0) list.append(node("div", "vl-empty", "No saved profiles yet."));
  for (const profile of voidLockState.profiles) {
    const row = node("article", "vl-item");
    const mark = node("div", "vl-item-mark"); mark.append(iconNode("layers")); row.append(mark);
    const copy = node("div", "vl-item-body");
    copy.append(node("strong", "", profile.name), node("small", "", "Minimum role: " + (profile.minimumRole ?? "public")));
    row.append(copy, button("Remove", () => {
      voidLockState.profiles = voidLockState.profiles.filter((item) => item.name !== profile.name);
      save();
    }, "ghost"));
    list.append(row);
  }
  page.append(list);
  return page;
}
function pageStrict(): HTMLElement {
  const page = heading("Void Lock / Wearer safety", "Strict mode & consent", "Strict mode strengthens wearer safeguards. Permanent mode writes its own shared-settings marker.");
  const panel = card("Strict controls", "Enabling strict mode is deliberate. Permanent mode cannot be turned off through this panel.", true);
  panel.append(toggle("Strict mode", "Apply strict rules to the wearer's sealed slots.", !!voidLockState.strict, (value) => {
    if (value) {
      if (!confirm("Enable strict mode?")) return;
      voidLockState.strict = true;
      voidLockState.strictSince = Date.now();
    } else {
      if (voidLockState.strictPermanent) { toast("Permanent strict mode cannot be disabled."); return; }
      if (!confirm("Turn strict mode off?")) return;
      delete voidLockState.strict;
      delete voidLockState.strictSince;
      delete voidLockState.strictBy;
    }
    voidLockState.enabled = true;
    voidLockState.log = voidLockAppendLog(voidLockState.log, { kind: value ? "strict_enabled" : "strict_disabled" });
    save();
  }));
  panel.append(toggle("Allow keyholders to request strict", "Keyholders with an existing key may request strict mode.", !!voidLockState.allowStrictLock, (value) => {
    if (value && !confirm("Allow keyholders with an existing key to request strict mode?")) return;
    voidLockState.allowStrictLock = value;
    save();
  }));
  panel.append(toggle("Allow remote wardrobe", "Advertise the wearer's separate remote appearance permission.", !!voidLockState.remoteEnabled, (value) => {
    voidLockState.remoteEnabled = value;
    save();
  }));
  panel.append(button("Make strict permanent", () => {
    if (!voidLockState.strict || voidLockState.strictPermanent) { toast("Enable strict mode first."); return; }
    if (Player.Ownership?.MemberNumber !== Player.MemberNumber) { toast("Only the full owner can make strict mode permanent."); return; }
    if (!confirm("Permanent strict mode cannot be disabled through the mod. Continue?")) return;
    voidLockState.strictPermanent = true;
    voidLockWriteStrictMarker();
    voidLockState.log = voidLockAppendLog(voidLockState.log, { kind: "strict_permanent" });
    save();
    toast("Permanent strict marker saved.");
  }, "danger"));
  page.append(panel);
  page.append(card("Safeword behaviour", "The game safeword action is never blocked. In strict mode, Void Lock records the sealed appearance and restores it after the game completes its safeword release."));
  return page;
}
function pageActivity(): HTMLElement {
  const page = heading("Void Lock / Audit trail", "Activity log", "Recent lock changes, failed attempts, restores and strict-mode events stored locally.");
  page.append(button("Clear history", () => {
    if (!confirm("Clear the local Void Lock activity log?")) return;
    voidLockState.log = [];
    save();
  }, "ghost"));
  const list = node("div", "vl-card");
  if (voidLockState.log.length === 0) list.append(node("div", "vl-empty", "No recent events."));
  for (const event of [...voidLockState.log].reverse()) {
    const row = node("div", "vl-log");
    row.append(node("time", "", new Date(event.at).toLocaleString()));
    const copy = node("div");
    copy.append(node("strong", "", event.kind.replaceAll("_", " ")), node("small", "", [event.group, event.by === undefined ? "" : "Member " + event.by, event.detail ?? ""].filter(Boolean).join(" · ")));
    row.append(copy);
    list.append(row);
  }
  page.append(list);
  return page;
}
function pageWardrobe(): HTMLElement {
  const page = heading("Void Lock / Appearance access", "Remote wardrobe", "Open a remote appearance session only when the wearer has explicitly enabled this permission.");
  const target = currentTarget();
  const panel = card("Current selection", targetSummary(target), true);
  if (target.IsPlayer()) panel.append(node("p", "vl-muted", "Select another character to request a remote wardrobe session."));
  else {
    const remote = (target as Character & { VoidLock?: { remoteEnabled?: boolean } }).VoidLock;
    panel.append(node("p", "vl-muted", remote?.remoteEnabled ? "This wearer has enabled remote wardrobe access." : "This wearer has not advertised remote wardrobe permission."));
    panel.append(button("Open appearance", () => {
      if (!remote?.remoteEnabled) { toast("The wearer has not enabled remote wardrobe permission."); return; }
      void CommonSetScreen("Character", "Appearance" as ModuleScreens["Character"]);
    }, "primary"));
  }
  page.append(panel, card("Permission boundary", "Void Lock does not grant wardrobe access by itself. The game's own item permissions and the wearer's explicit opt-in must also allow the action."));
  return page;
}
function pageLanguage(): HTMLElement {
  const page = heading("Void Lock / Localisation", "Language", "Choose the language used by Void Lock's interface and notices.");
  const panel = card("Interface language", "Language preference is stored separately in the VOID_LOCK settings key.");
  const select = node("select", "vl-input") as HTMLSelectElement;
  const options = [["en", "English"], ["fr", "Français"], ["de", "Deutsch"], ["es", "Español"], ["pt", "Português"], ["it", "Italiano"], ["pl", "Polski"], ["ru", "Русский"], ["ua", "Українська"], ["cn", "简体中文"], ["tw", "繁體中文"], ["ja", "日本語"], ["ko", "한국어"], ["vi", "Tiếng Việt"]];
  for (const pair of options) {
    const option = node("option", "", pair[1]);
    option.value = pair[0];
    option.selected = (voidLockState.language ?? "en") === pair[0];
    select.append(option);
  }
  select.addEventListener("change", () => {
    voidLockState.language = select.value as typeof voidLockState.language;
    save();
    toast("Language preference saved.");
  });
  const field = node("div", "vl-field");
  field.append(node("label", "", "Language"), select);
  panel.append(field);
  page.append(panel);
  return page;
}
function selectPage(id: Page): void {
  lockEditor = null;
  activePage = id;
  if (main) main.scrollTop = 0;
  const selectedPage = id === "lock-settings" ? "locks" : id;
  for (const element of root?.querySelectorAll<HTMLButtonElement>(".vl-nav button") ?? []) {
    if (element.dataset.page === selectedPage) element.setAttribute("aria-current", "page");
    else element.removeAttribute("aria-current");
  }
  renderPage();
}

function renderPage(): void {
  if (!main) return;
  const previousScrollTop = main.scrollTop;
  const renderer: Record<Page, () => HTMLElement> = {
    overview: pageOverview,
    locks: pageLocks,
    profiles: pageProfiles,
    strict: pageStrict,
    activity: pageActivity,
    wardrobe: pageWardrobe,
    language: pageLanguage,
    "lock-settings": pageLockSettings,
    "remote-lock": pageRemoteLock
  };
  main.replaceChildren(renderer[activePage]());
  main.scrollTop = previousScrollTop;
  const heading = main.querySelector<HTMLElement>(".vl-title");
  if (heading) heading.setAttribute("tabindex", "-1");
}

function clearPanelListeners(): void {
  for (const dispose of panelDisposers.splice(0).reverse()) {
    try { dispose(); } catch (error) { console.warn("[Void Lock] UI cleanup failed.", error); }
  }
  panelMemberNumber = null;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = null;
}

function closePanel(): void {
  clearPanelListeners();
  root?.remove();
  root = null;
  main = null;
  toastNode = null;
  lockEditor = null;
  if (previousBodyOverflow !== null) {
    document.body.style.overflow = previousBodyOverflow;
    previousBodyOverflow = null;
  }
  hostWatchActive = false;
  hostWatchGeneration++;
  if (hostWatchFrame !== null) cancelAnimationFrame(hostWatchFrame);
  hostWatchFrame = null;
  hostLastRun = 0;
  hostFrames = 0;
  panelMemberNumber = null;
  panelPlayer = null;
  panelFromExtension = false;
  panelFromInspect = false;
  remoteInspect = null;
}

function exitToExtensionsList(): void {
  if (panelFromInspect) {
    const inRoom = ChatRoomData !== null;
    closePanel();
    const host = globalThis as typeof globalThis & {
      CommonSetScreen?: (screenType: string, screenName: string) => Promise<unknown> | unknown;
    };
    try {
      void Promise.resolve(host.CommonSetScreen?.(inRoom ? "Online" : "Room", inRoom ? "ChatRoom" : "MainHall"))
        .catch((error) => console.warn("[Void Lock] Could not return from remote inspection.", error));
    } catch (error) {
      console.warn("[Void Lock] Could not return from remote inspection.", error);
    }
    return;
  }
  if (!panelFromExtension) {
    closePanel();
    return;
  }
  const host = globalThis as typeof globalThis & {
    PreferenceSubscreenExtensionsClear?: () => void;
    PreferenceSubscreenExtensionsExit?: () => void;
    PreferenceSubscreen?: string;
  };
  if (typeof host.PreferenceSubscreenExtensionsClear === "function") {
    host.PreferenceSubscreenExtensionsClear();
    return;
  }
  if (typeof host.PreferenceSubscreenExtensionsExit === "function") {
    host.PreferenceSubscreenExtensionsExit();
    return;
  }
  // Compatibility fallback for older BC builds which predate the helper.
  closePanel();
  if (host.PreferenceSubscreen === "Extensions") {
    (host as unknown as { PreferenceSubscreen?: string }).PreferenceSubscreen = "";
  }
}

function updateViewport(): void {
  if (!root) return;
  const viewport = window.visualViewport;
  const height = viewport?.height ?? window.innerHeight;
  const width = viewport?.width ?? window.innerWidth;
  root.style.setProperty("--vl-viewport-height", height + "px");
  root.style.setProperty("--vl-viewport-width", width + "px");
  if (viewport) root.style.setProperty("--vl-viewport-top", viewport.offsetTop + "px");
}

function handlePanelKeydown(event: KeyboardEvent): void {
  if (!root) return;
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    exitToExtensionsList();
    return;
  }
  if (event.key !== "Tab") return;
  const focusable = [...root.querySelectorAll<HTMLElement>(
    'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex]:not([tabindex="-1"])'
  )].filter((element) => element.offsetParent !== null);
  if (focusable.length === 0) {
    event.preventDefault();
    root.focus();
    return;
  }
  const first = focusable[0]!;
  const last = focusable[focusable.length - 1]!;
  if (event.shiftKey && (document.activeElement === first || document.activeElement === root || !root.contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  } else if (!root.contains(document.activeElement)) {
    event.preventDefault();
    first.focus();
  }
}

function installPanelListeners(): void {
  const keydown = (event: KeyboardEvent) => handlePanelKeydown(event);
  const resize = () => updateViewport();
  const pagehide = () => closePanel();
  const visual = window.visualViewport;
  document.addEventListener("keydown", keydown, true);
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("orientationchange", resize, { passive: true });
  window.addEventListener("pagehide", pagehide, { once: true });
  visual?.addEventListener("resize", resize, { passive: true });
  visual?.addEventListener("scroll", resize, { passive: true });
  panelDisposers.push(
    () => document.removeEventListener("keydown", keydown, true),
    () => window.removeEventListener("resize", resize),
    () => window.removeEventListener("orientationchange", resize),
    () => window.removeEventListener("pagehide", pagehide),
    () => visual?.removeEventListener("resize", resize),
    () => visual?.removeEventListener("scroll", resize)
  );
}

function startHostWatchdog(): void {
  if (hostWatchActive) return;
  hostWatchActive = true;
  const generation = ++hostWatchGeneration;
  hostLastRun = performance.now();
  hostFrames = 0;
  const tick = () => {
    hostWatchFrame = null;
    if (!hostWatchActive || !root || generation !== hostWatchGeneration) {
      return;
    }
    if (document.visibilityState === "hidden") {
      hostFrames = 0;
      hostLastRun = performance.now();
      hostWatchFrame = requestAnimationFrame(tick);
      return;
    }
    hostFrames++;
    if (hostFrames > 30 && performance.now() - hostLastRun > 4000) {
      console.warn("[Void Lock] The Extensions screen stopped calling run(); closing the orphaned overlay.");
      exitToExtensionsList();
      return;
    }
    hostWatchFrame = requestAnimationFrame(tick);
  };
  hostWatchFrame = requestAnimationFrame(tick);
}

function voidLockPanelRun(): void {
  if (!root) return;
  hostLastRun = performance.now();
  hostFrames = 0;
  const host = globalThis as typeof globalThis & {
    PreferenceSubscreen?: string;
    PreferenceExtensionsCurrent?: { Identifier?: string } | null;
  };
  if ((panelMemberNumber !== null && (typeof Player?.MemberNumber !== "number" || Player.MemberNumber !== panelMemberNumber)) ||
      (panelPlayer !== null && Player !== panelPlayer)) {
    exitToExtensionsList();
    return;
  }
  if (panelFromExtension && ((typeof host.PreferenceSubscreen === "string" && host.PreferenceSubscreen !== "Extensions") ||
      (host.PreferenceExtensionsCurrent && host.PreferenceExtensionsCurrent.Identifier !== VOID_LOCK_IDENTITY.storageKey))) {
    closePanel();
    return;
  }
  updateViewport();
}

function voidLockPanelClick(): void {
  if (root) hostLastRun = performance.now();
}

function voidLockPanelResize(): void {
  updateViewport();
}

function openPanel(fromExtension: boolean, inspection?: { target: Character; group: AssetGroupItemName }): void {
  closePanel();
  panelFromExtension = fromExtension;
  panelFromInspect = !!inspection;
  remoteInspect = inspection ?? null;
  activePage = inspection ? "remote-lock" : "overview";
  lockEditor = null;
  panelMemberNumber = typeof Player?.MemberNumber === "number" ? Player.MemberNumber : null;
  panelPlayer = typeof Player !== "undefined" ? Player : null;
  root = node("div");
  root.id = "vl-panel";
  root.tabIndex = -1;
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Void Lock settings");
  const style = node("style");
  style.textContent = STYLES;

  const header = node("header", "vl-head");
  const brand = node("div", "vl-brand");
  const mark = node("img", "vl-mark");
  mark.src = VOID_LOCK_ASSET_IMAGE;
  mark.alt = "";
  const copy = node("div");
  copy.append(node("h1", "", "VOID LOCK"), node("p", "", "Private lock controls"));
  brand.append(mark, copy);
  const headerActions = node("div", "vl-head-actions");
  headerActions.append(node("span", "vl-version", "VERSION " + VOID_LOCK_VERSION));
  const exitButton = button(panelFromInspect ? "Back" : "Exit", exitToExtensionsList, "ghost");
  exitButton.classList.add("vl-exit");
  exitButton.setAttribute("aria-label", panelFromInspect ? "Return to the chat room" : "Exit Void Lock and return to Extensions");
  exitButton.prepend(icon("exit"));
  headerActions.append(exitButton);
  header.append(brand, headerActions);

  const layout = node("div", "vl-layout");
  const nav = node("nav", "vl-nav");
  nav.setAttribute("aria-label", "Void Lock sections");
  for (const entry of PAGES) {
    const item = node("button");
    item.type = "button";
    item.dataset.page = entry.id;
    item.setAttribute("aria-current", entry.id === activePage ? "page" : "false");
    item.append(icon(entry.icon), node("span", "", entry.label));
    item.addEventListener("click", () => selectPage(entry.id));
    nav.append(item);
  }
  nav.append(node("div", "vl-nav-foot", VOID_LOCK_IDENTITY.name + " · wearer-controlled settings"));
  const mainElement = node("main", "vl-main");
  main = mainElement;
  layout.append(nav, mainElement);
  root.append(style, header, layout);

  previousBodyOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  document.body.append(root);
  installPanelListeners();
  updateViewport();
  renderPage();
  startHostWatchdog();
  root.focus({ preventScroll: true });
}

export function voidLockOpenPanel(): void {
  openPanel(false);
}

export function voidLockOpenRemotePanel(target: Character, group: AssetGroupItemName): void {
  openPanel(false, { target, group });
}

export function voidLockOpenExtensionPanel(): void {
  openPanel(true);
}

export function voidLockClosePanel(): void {
  closePanel();
}

export function voidLockRegisterSettingsMenu(): void {
  PreferenceRegisterExtensionSetting({
    Identifier: VOID_LOCK_IDENTITY.storageKey,
    ButtonText: VOID_LOCK_IDENTITY.name + " Settings",
    Image: VOID_LOCK_ASSET_IMAGE,
    load: () => voidLockOpenExtensionPanel(),
    run: () => voidLockPanelRun(),
    click: () => voidLockPanelClick(),
    resize: () => voidLockPanelResize(),
    unload: () => voidLockClosePanel(),
    // Returning true tells Bondage Club to clear the active extension subscreen.
    exit: () => true
  });
}
