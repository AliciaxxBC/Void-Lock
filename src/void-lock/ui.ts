import { VOID_LOCK_IDENTITY, VOID_LOCK_BASE_LOCKS, VOID_LOCK_VERSION } from "./config";
import { VOID_LOCK_ASSET_IMAGE } from "./asset";
import { voidLockPlace, voidLockSetCombination, voidLockUnlock } from "./actions";
import { voidLockAppendLog } from "./log";
import { voidLockCopyProfileName, voidLockWithProfile } from "./profiles";
import { voidLockSendPlaceRequest, voidLockSendUpdateRequest } from "./network";
import { voidLockGetSettings } from "./registry";
import { voidLockWriteStrictMarker, voidLockState, voidLockSaveStorage } from "./storage";
import type { VoidLockProfile } from "./types";

const STYLES = '#vl-panel{position:fixed;z-index:999999;inset:5vh 4vw;max-width:1180px;max-height:90vh;margin:auto;display:flex;flex-direction:column;overflow:hidden;border:1px solid #6f4a9d;border-radius:18px;background:radial-gradient(ellipse at 12% 0%,#281a3b 0%,#100c1b 42%,#08070e 100%);color:#f3ecff;box-shadow:0 24px 80px #000b;font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif}#vl-panel *{box-sizing:border-box}#vl-panel button,#vl-panel input,#vl-panel select{font:inherit}#vl-panel button{cursor:pointer}#vl-panel button:disabled{opacity:.42;cursor:not-allowed}.vl-head{display:flex;align-items:center;justify-content:space-between;padding:15px 20px;border-bottom:1px solid #49345f;background:linear-gradient(110deg,#26143c,#100d1c 70%)}.vl-brand{display:flex;align-items:center;gap:12px;min-width:0}.vl-mark{width:42px;height:42px;object-fit:contain;filter:drop-shadow(0 0 12px #9a6bda77)}.vl-brand h1{font-size:19px;letter-spacing:.08em;margin:0;font-weight:750}.vl-brand p{margin:2px 0 0;color:#b9a7ce;font-size:11px;letter-spacing:.16em;text-transform:uppercase}.vl-head-actions{display:flex;align-items:center;gap:9px}.vl-version{color:#a893c2;font-size:11px}.vl-close{border:1px solid #62477c;border-radius:10px;background:#1a1326;color:#eee4ff;width:36px;height:36px;font-size:19px}.vl-layout{display:grid;grid-template-columns:198px minmax(0,1fr);flex:1;min-height:0}.vl-nav{padding:14px 10px;background:#0b0912;border-right:1px solid #30213e;display:flex;flex-direction:column;gap:6px;overflow:auto}.vl-nav button{width:100%;display:flex;align-items:center;gap:11px;padding:11px 12px;border:1px solid transparent;border-radius:10px;background:transparent;color:#bbaed0;text-align:left}.vl-nav button[aria-current=page]{background:linear-gradient(100deg,#4b2770,#25183a);border-color:#704a99;color:#fff;box-shadow:inset 3px 0 #c39bff}.vl-nav button:hover{background:#21162e;color:#fff}.vl-nav .vl-nav-icon{width:21px;text-align:center;color:#c69aff;font-size:17px}.vl-nav-foot{margin-top:auto;padding:12px 9px 5px;color:#7f718f;font-size:11px}.vl-main{min-width:0;min-height:0;overflow:auto;padding:22px clamp(15px,3vw,34px) 30px}.vl-page{max-width:900px;margin:0 auto}.vl-eyebrow{margin:0 0 5px;color:#b594dc;text-transform:uppercase;letter-spacing:.18em;font-size:10px;font-weight:700}.vl-title{margin:0 0 7px;font-size:24px;line-height:1.2;font-weight:750;color:#faf7ff}.vl-subtitle{margin:0 0 20px;color:#b7a9c8;max-width:720px}.vl-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}.vl-card{border:1px solid #3c2b50;border-radius:14px;background:linear-gradient(145deg,#191223,#100d18);padding:16px;min-width:0}.vl-card--accent{background:linear-gradient(145deg,#2c1d40,#15101f);border-color:#65478b}.vl-card h3{margin:0 0 5px;font-size:15px;color:#f4eaff}.vl-muted{color:#a99ab9;font-size:12px}.vl-stat{font-size:28px;font-weight:750;letter-spacing:-.04em;margin:7px 0 0;color:#dfc7ff}.vl-actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:14px}.vl-btn{border:1px solid #62437f;border-radius:9px;padding:9px 13px;background:#241832;color:#f3eaff;font-weight:650}.vl-btn:hover{background:#342146}.vl-btn--primary{background:linear-gradient(120deg,#8154b5,#512d7c);border-color:#ac83d8;color:white}.vl-btn--danger{border-color:#84465f;background:#351723;color:#ffd9e5}.vl-btn--ghost{background:transparent;border-color:#463354;color:#c9b8dd}.vl-list{display:flex;flex-direction:column;gap:9px}.vl-item{display:flex;align-items:center;gap:12px;border:1px solid #3a2a4d;background:#15101e;border-radius:12px;padding:12px}.vl-item-mark{display:grid;place-items:center;flex:0 0 36px;height:36px;border-radius:10px;background:#2c1c43;color:#c8a4ff;font-size:18px}.vl-item-body{min-width:0;flex:1}.vl-item-body strong{display:block;color:#f2eaff;overflow-wrap:anywhere}.vl-item-body small{display:block;color:#a99ab9;margin-top:2px}.vl-empty{padding:30px 18px;text-align:center;border:1px dashed #534065;border-radius:13px;color:#a99ab9}.vl-field{display:flex;flex-direction:column;gap:5px;margin:10px 0}.vl-field label{font-size:12px;color:#c6b5d8}.vl-input{width:100%;border:1px solid #57416e;border-radius:9px;background:#0b0911;color:#f4edff;padding:10px 11px;outline:none}.vl-input:focus{border-color:#ad80e0;box-shadow:0 0 0 2px #8a5db833}.vl-toggle{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid #32243f}.vl-toggle strong{display:block;font-size:13px}.vl-toggle small{display:block;color:#9d8eae;font-size:11px}.vl-switch{flex:none;width:43px;height:25px;border:1px solid #59416d;border-radius:999px;background:#21172c;position:relative;padding:0}.vl-switch:after{content:"";position:absolute;top:3px;left:3px;width:17px;height:17px;border-radius:100%;background:#9e8cae;transition:transform .15s}.vl-switch[aria-checked=true]{background:#673b91;border-color:#b68be2}.vl-switch[aria-checked=true]:after{transform:translateX(18px);background:#fff}.vl-log{display:flex;gap:12px;padding:10px 0;border-bottom:1px solid #30223b}.vl-log time{flex:none;width:120px;color:#8f809f;font-size:11px}.vl-log strong{display:block;color:#e9ddf6;font-size:12px}.vl-log small{display:block;color:#9585a5;margin-top:2px}.vl-modal-backdrop{position:absolute;inset:0;z-index:2;display:grid;place-items:center;background:#05030acc;padding:18px}.vl-modal{width:min(440px,100%);border:1px solid #805ca5;border-radius:15px;background:#171020;padding:19px;box-shadow:0 20px 60px #000}.vl-modal h3{margin:0 0 6px}.vl-modal p{color:#b4a5c4;margin:0 0 12px}.vl-toast{position:absolute;right:17px;bottom:17px;z-index:4;max-width:320px;padding:11px 15px;border:1px solid #78559a;border-radius:10px;background:#21152f;box-shadow:0 8px 26px #0008;color:#f4eaff}@media(max-width:720px){#vl-panel{inset:2vh 2vw;max-height:96vh;border-radius:13px}.vl-head{padding:11px 13px}.vl-brand h1{font-size:16px}.vl-mark{width:34px;height:34px}.vl-version{display:none}.vl-layout{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}.vl-nav{flex-direction:row;overflow-x:auto;border-right:0;border-bottom:1px solid #30213e;padding:7px;gap:5px}.vl-nav button{width:auto;flex:none;padding:8px 10px;font-size:11px;white-space:nowrap}.vl-nav .vl-nav-icon{width:auto}.vl-nav-foot{display:none}.vl-main{padding:15px 12px 22px}.vl-title{font-size:21px}.vl-grid{grid-template-columns:1fr}.vl-log{flex-direction:column;gap:3px}.vl-log time{width:auto}}';

type Page = "overview" | "locks" | "profiles" | "strict" | "activity" | "wardrobe" | "language";
const PAGES: Array<{ id: Page; label: string; icon: string }> = [
  { id: "overview", label: "Overview", icon: "◈" },
  { id: "locks", label: "Lock manager", icon: "▣" },
  { id: "profiles", label: "Profiles & sync", icon: "▤" },
  { id: "strict", label: "Strict & consent", icon: "◆" },
  { id: "activity", label: "Activity log", icon: "≋" },
  { id: "wardrobe", label: "Remote wardrobe", icon: "◇" },
  { id: "language", label: "Language", icon: "文" }
];
let root: HTMLDivElement | null = null;
let main: HTMLElement | null = null;
let activePage: Page = "overview";
let toastNode: HTMLDivElement | null = null;

function node<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text?: string): HTMLElementTagNameMap[K] {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (text !== undefined) result.textContent = text;
  return result;
}
function button(label: string, action: () => void, variant = ""): HTMLButtonElement {
  const result = node("button", "vl-btn" + (variant ? " vl-btn--" + variant : ""), label);
  result.type = "button";
  result.addEventListener("click", action);
  return result;
}
function toast(message: string): void {
  if (!root) return;
  toastNode?.remove();
  toastNode = node("div", "vl-toast", message);
  root.append(toastNode);
  setTimeout(() => { toastNode?.remove(); toastNode = null; }, 4000);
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
  control.addEventListener("click", () => update(control.getAttribute("aria-checked") !== "true"));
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
  const grid = node("div", "vl-grid");
  const status = card("Lock system", voidLockState.enabled ? "Void Lock is enabled for your character." : "Void Lock is disabled. Your stored lock settings are kept.");
  status.append(node("div", "vl-stat", voidLockState.enabled ? "ACTIVE" : "PAUSED"));
  status.append(toggle("Enable Void Lock", "Allow Void Lock requests and enforce your saved locks.", voidLockState.enabled, (value) => {
    voidLockState.enabled = value; save(); toast(value ? "Void Lock enabled." : "Void Lock paused.");
  }));
  const counts = card("Sealed slots", "Locks currently recorded in your local Void Lock profile.");
  counts.append(node("div", "vl-stat", String(Object.keys(voidLockState.locks).length)));
  const strict = card("Strict state", "Wearer-controlled safeguards and permanent marker status.");
  strict.append(node("div", "vl-stat", voidLockState.strictPermanent ? "PERMANENT" : voidLockState.strict ? "ENABLED" : "OFF"));
  const selection = card("Selected character", "Current game selection and focused item group.");
  selection.append(node("strong", "", targetSummary(currentTarget())));
  const actions = node("div", "vl-actions");
  actions.append(button("Seal selected item", sealSelected, "primary"), button("Open lock manager", () => selectPage("locks"), "ghost"));
  selection.append(actions);
  grid.append(status, counts, strict, selection);
  page.append(grid);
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
    row.append(node("div", "vl-item-mark", "⌑"));
    const copy = node("div", "vl-item-body");
    copy.append(node("strong", "", entry.item.name), node("small", "", group + " · Keyholder: " + entry.owner + " · " + (entry.minimumRole ?? "public")));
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
function openLockDialog(group: AssetGroupItemName): void {
  if (!root) return;
  const entry = voidLockGetSettings(Player, group);
  if (!entry) return;
  const backdrop = node("div", "vl-modal-backdrop");
  const modal = node("section", "vl-modal");
  modal.append(node("h3", "", group + " seal"), node("p", "", "Edit the settings for this sealed item."));
  const role = node("select", "vl-input") as HTMLSelectElement;
  for (const value of ["public", "friend", "whitelist", "family", "lover", "owner"]) {
    const option = node("option", "", value);
    option.value = value;
    option.selected = (entry.minimumRole ?? "public") === value;
    role.append(option);
  }
  const base = node("select", "vl-input") as HTMLSelectElement;
  for (const value of VOID_LOCK_BASE_LOCKS) {
    const option = node("option", "", value);
    option.value = value;
    option.selected = (entry.baseLock ?? "ExclusivePadlock") === value;
    base.append(option);
  }
  const note = node("input", "vl-input") as HTMLInputElement;
  note.value = entry.note ?? "";
  note.maxLength = 120;
  const roleField = node("div", "vl-field");
  roleField.append(node("label", "", "Minimum keyholder role"), role);
  const baseField = node("div", "vl-field");
  baseField.append(node("label", "", "Base lock"), base);
  const noteField = node("div", "vl-field");
  noteField.append(node("label", "", "Private note"), note);
  modal.append(roleField, baseField, noteField);
  const footer = node("div", "vl-actions");
  footer.append(button("Cancel", () => backdrop.remove(), "ghost"));
  footer.append(button("Save settings", () => {
    voidLockSendUpdateRequest(Player, group, {
      minimumRole: role.value as VoidLockProfile["minimumRole"],
      baseLock: base.value as VoidLockProfile["baseLock"],
      note: note.value
    });
    toast("Configuration request sent.");
    backdrop.remove();
  }, "primary"));
  modal.append(footer);
  backdrop.append(modal);
  backdrop.addEventListener("click", (event) => { if (event.target === backdrop) backdrop.remove(); });
  root.append(backdrop);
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
    row.append(node("div", "vl-item-mark", "▤"));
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
  activePage = id;
  for (const element of root?.querySelectorAll<HTMLButtonElement>(".vl-nav button") ?? []) {
    if (element.dataset.page === id) element.setAttribute("aria-current", "page");
    else element.removeAttribute("aria-current");
  }
  renderPage();
}
function renderPage(): void {
  if (!main) return;
  const renderer: Record<Page, () => HTMLElement> = {
    overview: pageOverview,
    locks: pageLocks,
    profiles: pageProfiles,
    strict: pageStrict,
    activity: pageActivity,
    wardrobe: pageWardrobe,
    language: pageLanguage
  };
  main.replaceChildren(renderer[activePage]());
}
function closePanel(): void {
  root?.remove();
  root = null;
  main = null;
  toastNode = null;
}
export function voidLockOpenPanel(): void {
  if (root) { root.remove(); root = null; }
  root = node("div");
  root.id = "vl-panel";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Void Lock control panel");
  const style = node("style");
  style.textContent = STYLES;
  const header = node("header", "vl-head");
  const brand = node("div", "vl-brand");
  const mark = node("img", "vl-mark");
  mark.src = VOID_LOCK_ASSET_IMAGE;
  mark.alt = "";
  const copy = node("div");
  copy.append(node("h1", "", "VOID LOCK"), node("p", "", "a seal beyond the veil"));
  brand.append(mark, copy);
  const headerActions = node("div", "vl-head-actions");
  headerActions.append(node("span", "vl-version", "BUILD " + VOID_LOCK_VERSION), button("×", closePanel, "ghost"));
  header.append(brand, headerActions);
  const layout = node("div", "vl-layout");
  const nav = node("nav", "vl-nav");
  nav.setAttribute("aria-label", "Void Lock sections");
  for (const entry of PAGES) {
    const item = node("button");
    item.type = "button";
    item.dataset.page = entry.id;
    if (entry.id === activePage) item.setAttribute("aria-current", "page");
    item.append(node("span", "vl-nav-icon", entry.icon), node("span", "", entry.label));
    item.addEventListener("click", () => selectPage(entry.id));
    nav.append(item);
  }
  nav.append(node("div", "vl-nav-foot", VOID_LOCK_IDENTITY.name + " · separate local settings"));
  const mainElement = node("main", "vl-main");
  main = mainElement;
  layout.append(nav, mainElement);
  root.append(style, header, layout);
  document.body.append(root);
  renderPage();
}
export function voidLockClosePanel(): void { closePanel(); }
export function voidLockRegisterSettingsMenu(): void {
  PreferenceRegisterExtensionSetting({
    Identifier: VOID_LOCK_IDENTITY.storageKey,
    ButtonText: VOID_LOCK_IDENTITY.name + " Settings",
    Image: VOID_LOCK_ASSET_IMAGE,
    load: voidLockOpenPanel,
    run: () => undefined,
    click: () => undefined,
    resize: () => undefined,
    unload: voidLockClosePanel,
    exit: () => false
  });
}
