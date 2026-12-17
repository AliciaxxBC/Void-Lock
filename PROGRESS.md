# Void Lock — Development Progress

**Tracker snapshot (2026-12-16):** 167 upstream paths inventoried; 67 read in full, 11 read partially, 2 binary/non-text assets, 87 not yet read. CI and Pages deployment pass on main; each deployment checks the exact main commit, live JavaScript size, syntax and identity marker. No real Bondage Club client/headless-game test has been performed.

Started: 2026-12-16

## Current state

- The implementation is merged to `main`; the live bundle deployment is verified. Full upstream parity is still incomplete.
- Push permission for `AliciaxxBC` was confirmed as `admin`.
- The upstream reference is Divine Padlock 1.28.0 at commit `20019f65103427fb65e3ca6d37b8f3b278d4a1971afabf2dc3ec34119b70b4bd` (observed 2026-12-15).
- The upstream recursive tree contained 161 blobs. The table below lists every blob path.
- A `Read = Full` entry means the complete file was actually fetched/read; `Partial` means only a section or truncated result was available. Binary files are marked N/A.
- The third column is the feature status: `Working` means the counterpart is present at source level; `Broken/partial` means it exists but is incomplete; `Missing` means no implementation exists. `Working` does not mean proven in Bondage Club. The final `Verified` column remains No until an appropriate integration or real-client test succeeds.
- CI/build/Pages deployment are green, but this is not a declaration of full feature parity or real-game verification.

## Environment and blockers

- Local shell DNS failed for `github.com`: `Could not resolve host: github.com`.
- `pnpm` was not installed (`pnpm: command not found`). `corepack prepare pnpm@10.26.1 --activate` failed because it could not resolve/download `https://registry.npmjs.org/pnpm/-/pnpm-10.26.1.tgz`.
- GitHub repository operations are being performed through the connected GitHub integration; no local clone/build/test has been claimed.
- The workflow installs pnpm and dependencies on GitHub Actions. Its result must be inspected before any merge.

## Upstream file-by-file tracker

| Upstream path | Read | Void Lock write/counterpart | Verified |
|---|---|---|---|
| `.gitattributes` | Not yet | Missing | No |
| `.github/workflows/pages.yml` | Full | Working — `.github/workflows/pages.yml` | No |
| `.gitignore` | Full | Working — `.gitignore` | No |
| `LICENSE` | Full | Working — `LICENSE` (GPL-3.0) | No |
| `NOTICE` | Full | Working — `NOTICE` | No |
| `README.md` | Full | Working — `README.md` | No |
| `divine-padlock-dev.user.js` | Not yet | Missing | No |
| `divine-padlock.user.js` | Full | Working — `void-lock.user.js` (independent loader) | No |
| `package.json` | Full | Working — `package.json` | No |
| `pnpm-lock.yaml` | Not yet | Missing | No |
| `pnpm-workspace.yaml` | Full | Working — `pnpm-workspace.yaml` | No |
| `scripts/build.mjs` | Full | Working — `scripts/build.mjs` | No |
| `scripts/dev.mjs` | Full | Working — `scripts/dev.mjs` | No |
| `scripts/smoke.mjs` | Full | Working — `scripts/smoke.mjs` | No |
| `src/assets/divine-lockpadlock.png` | N/A — binary image asset | Missing | No |
| `src/assets/settings-icon.png` | N/A — binary image asset | Missing | No |
| `src/changelog.ts` | Not yet | Missing | No |
| `src/config.ts` | Full | Broken/partial — `src/void-lock/config.ts` | No |
| `src/core/accountGuard.ts` | Full | Broken/partial — `src/void-lock/account-guard.ts` and enforcement hook | No |
| `src/core/afcLovers.ts` | Full | Missing | No |
| `src/core/antiDeaf.ts` | Full | Broken/partial — `src/void-lock/anti-deaf.ts` | No |
| `src/core/collarLock.ts` | Not yet | Missing | No |
| `src/core/combination.ts` | Full | Broken/partial — `src/void-lock/combination.ts` | No |
| `src/core/commands.ts` | Full | Broken/partial — `src/void-lock/command-rules.ts` and `commands.ts` | No |
| `src/core/configChanges.ts` | Full | Broken/partial — `src/void-lock/config-changes.ts` | No |
| `src/core/cooldown.ts` | Full | Broken/partial — `src/void-lock/combination.ts` attempt limits | No |
| `src/core/eventLog.ts` | Full | Broken/partial — `src/void-lock/log.ts` | No |
| `src/core/items.ts` | Full | Broken/partial — `src/void-lock/item-utils.ts` | No |
| `src/core/ledger.ts` | Full | Broken/partial — lock state and audit logic in `src/void-lock/types.ts`/`log.ts` | No |
| `src/core/ownerSettings.ts` | Full | Broken/partial — `src/void-lock/owner-settings.ts` | No |
| `src/core/profiles.ts` | Full | Broken/partial — `src/void-lock/profiles.ts` and profile UI | No |
| `src/core/remoteLock.ts` | Full | Broken/partial — `src/void-lock/remote-lock.ts` | No |
| `src/core/roles.ts` | Full | Broken/partial — `src/void-lock/roles.ts`/`relations.ts` | No |
| `src/core/sent.ts` | Full | Broken/partial — `src/void-lock/item-utils.ts` | No |
| `src/core/snapshot.ts` | Full | Broken/partial — `src/void-lock/snapshot.ts` | No |
| `src/core/strict.ts` | Full | Broken/partial — `src/void-lock/strict.ts` | No |
| `src/core/syncGroups.ts` | Full | Broken/partial — `src/void-lock/sync.ts` | No |
| `src/core/timerRules.ts` | Full | Broken/partial — `src/void-lock/timer-rules.ts` | No |
| `src/core/translator.ts` | Not yet | Missing | No |
| `src/core/trustedClock.ts` | Full | Broken/partial — `src/void-lock/trusted-clock.ts` and `clock.ts` | No |
| `src/core/types.ts` | Full | Broken/partial — `src/void-lock/types.ts` | No |
| `src/core/updates.ts` | Full | Broken/partial — `src/void-lock/updates.ts` | No |
| `src/features/commandHelp.ts` | Not yet | Missing | No |
| `src/features/padlock/actions.ts` | Not yet | Broken/partial — src/void-lock/actions.ts | No |
| `src/features/padlock/announce.ts` | Not yet | Missing | No |
| `src/features/padlock/antiCheat.ts` | Full | Broken/partial — initial command/item guards only | No |
| `src/features/padlock/antiDeaf.ts` | Full | Broken/partial — `src/void-lock/anti-deaf.ts` and chat hook | No |
| `src/features/padlock/asset.ts` | Partial | Broken/partial — `src/void-lock/asset.ts` and enforcement hook | No |
| `src/features/padlock/bcx.ts` | Full | Missing — BCX runtime adapter pending | No |
| `src/features/padlock/clock.ts` | Full | Broken/partial — `src/void-lock/clock.ts` and `trusted-clock.ts` | No |
| `src/features/padlock/collarLock.ts` | Not yet | Missing | No |
| `src/features/padlock/dlock.ts` | Not yet | Missing | No |
| `src/features/padlock/dto.ts` | Full | Broken/partial — `src/void-lock/types.ts` and `sanitize.ts` | No |
| `src/features/padlock/enforcement.ts` | Partial | Broken/partial — `src/void-lock/enforcement.ts` | No |
| `src/features/padlock/eventLog.ts` | Not yet | Missing | No |
| `src/features/padlock/guards.ts` | Full | Broken/partial — `src/void-lock/enforcement.ts` | No |
| `src/features/padlock/index.ts` | Not yet | Missing | No |
| `src/features/padlock/inspect.ts` | Full | Broken/partial — `src/void-lock/item-utils.ts` | No |
| `src/features/padlock/integration.ts` | Full | Broken/partial — `src/void-lock/enforcement.ts` | No |
| `src/features/padlock/keyholders.ts` | Full | Broken/partial — `src/void-lock/registry.ts` and UI | No |
| `src/features/padlock/lockItem.ts` | Partial | Broken/partial — `src/void-lock/marker.ts`, `asset.ts`, `registry.ts` | No |
| `src/features/padlock/marker.ts` | Full | Broken/partial — `src/void-lock/marker.ts`, marker hooks in `enforcement.ts` | No |
| `src/features/padlock/network.ts` | Full | Broken/partial — `src/void-lock/network.ts` and `messaging.ts` | No |
| `src/features/padlock/onlineTimer.ts` | Full | Broken/partial — `src/void-lock/timer-rules.ts` and `clock.ts` | No |
| `src/features/padlock/ownerSettings.ts` | Full | Broken/partial — `src/void-lock/owner-settings.ts` | No |
| `src/features/padlock/penalty.ts` | Full | Broken/partial — `src/void-lock/timer-rules.ts` and actions | No |
| `src/features/padlock/receipts.ts` | Not yet | Missing | No |
| `src/features/padlock/registry.ts` | Partial | Broken/partial — `src/void-lock/registry.ts` | No |
| `src/features/padlock/relations.ts` | Full | Broken/partial — `src/void-lock/relations.ts` and `roles.ts` | No |
| `src/features/padlock/roomBadge.ts` | Not yet | Missing | No |
| `src/features/padlock/safeword.ts` | Full | Broken/partial — safeword pass-through and re-enforcement in `src/void-lock/enforcement.ts` | No |
| `src/features/padlock/soleKey.ts` | Full | Broken/partial — `src/void-lock/actions.ts` | No |
| `src/features/padlock/strict.ts` | Partial | Broken/partial — `src/void-lock/strict.ts` and network | No |
| `src/features/padlock/strictMark.ts` | Full | Broken/partial — `src/void-lock/strict.ts` and storage marker | No |
| `src/features/padlock/strictRemote.ts` | Full | Broken/partial — strict request handling in `src/void-lock/network.ts` | No |
| `src/features/padlock/wce.ts` | Full | Missing — WCE guard adapter pending | No |
| `src/features/padlock/worn.ts` | Not yet | Missing | No |
| `src/features/remoteControl/index.ts` | Partial | Missing — full remote editor/undo flow remains | No |
| `src/features/remoteControl/ownerLock.ts` | Full | Broken/partial — owner rules in `src/void-lock/owner-settings.ts` | No |
| `src/features/remoteControl/padlockChanges.ts` | Full | Broken/partial — `src/void-lock/actions.ts` and `enforcement.ts` | No |
| `src/features/remoteControl/state.ts` | Full | Broken/partial — `src/void-lock/storage.ts` and `snapshot.ts` | No |
| `src/features/remoteControl/undo.ts` | Full | Missing — remote undo protocol pending | No |
| `src/features/telemetry.ts` | Not yet | Missing | No |
| `src/i18n/index.ts` | Not yet | Missing | No |
| `src/i18n/locales/cn.json` | Not yet | Missing | No |
| `src/i18n/locales/de.json` | Not yet | Missing | No |
| `src/i18n/locales/en.json` | Not yet | Missing | No |
| `src/i18n/locales/es.json` | Not yet | Missing | No |
| `src/i18n/locales/fr.json` | Not yet | Missing | No |
| `src/i18n/locales/it.json` | Not yet | Missing | No |
| `src/i18n/locales/ja.json` | Not yet | Missing | No |
| `src/i18n/locales/ko.json` | Not yet | Missing | No |
| `src/i18n/locales/pl.json` | Not yet | Missing | No |
| `src/i18n/locales/pt.json` | Not yet | Missing | No |
| `src/i18n/locales/ru.json` | Not yet | Missing | No |
| `src/i18n/locales/tw.json` | Not yet | Missing | No |
| `src/i18n/locales/ua.json` | Not yet | Missing | No |
| `src/i18n/locales/vi.json` | Not yet | Missing | No |
| `src/index.ts` | Full | Working — `src/index.ts` | No |
| `src/sdk/async.ts` | Not yet | Missing | No |
| `src/sdk/bootstrap.ts` | Full | Broken/partial — `src/void-lock/mod.ts` and `src/index.ts` | No |
| `src/sdk/characters.ts` | Not yet | Missing | No |
| `src/sdk/log.ts` | Not yet | Missing | No |
| `src/sdk/messaging.ts` | Full | Broken/partial — `src/void-lock/messaging.ts` | No |
| `src/sdk/mod.ts` | Full | Broken/partial — `src/void-lock/mod.ts` | No |
| `src/sdk/protocol.ts` | Full | Broken/partial — `src/void-lock/protocol.ts` | No |
| `src/sdk/ui/dialogs.ts` | Not yet | Missing | No |
| `src/sdk/ui/icons.ts` | Not yet | Missing | No |
| `src/sdk/ui/layout.ts` | Not yet | Missing | No |
| `src/sdk/ui/modal.ts` | Not yet | Missing | No |
| `src/sdk/ui/screen.ts` | Partial | Broken/partial — screen helpers in `src/void-lock/ui.ts` | No |
| `src/sdk/ui/styles.ts` | Partial | Broken/partial — styles in `src/void-lock/ui.ts` | No |
| `src/sdk/ui/texts.ts` | Not yet | Missing | No |
| `src/sdk/ui/toasts.ts` | Not yet | Missing | No |
| `src/sdk/validation.ts` | Not yet | Missing | No |
| `src/storage/index.ts` | Partial | Broken/partial — `src/void-lock/storage.ts` | No |
| `src/types/globals.d.ts` | Not yet | Missing | No |
| `src/ui/components/memberNumbersEditor.ts` | Not yet | Missing | No |
| `src/ui/labels.ts` | Not yet | Missing | No |
| `src/ui/profiles.ts` | Not yet | Missing | No |
| `src/ui/screens/MainScreen.ts` | Partial | Broken/partial — main view in `src/void-lock/ui.ts` | No |
| `src/ui/screens/PadlockEditorScreen.ts` | Partial | Broken/partial — editor in `src/void-lock/ui.ts` | No |
| `src/ui/screens/StrictRemoteScreen.ts` | Not yet | Missing | No |
| `src/ui/settingsMenu.ts` | Full | Broken/partial — settings entry in src/void-lock/ui.ts | No |
| `src/ui/syncSelection.ts` | Not yet | Missing | No |
| `src/utils/hooks.ts` | Not yet | Missing | No |
| `src/utils/pulse.ts` | Not yet | Missing | No |
| `tests/core/accountGuard.test.ts` | Not yet | Missing | No |
| `tests/core/afcLovers.test.ts` | Not yet | Missing | No |
| `tests/core/antiDeaf.test.ts` | Not yet | Missing | No |
| `tests/core/collarLock.test.ts` | Not yet | Missing | No |
| `tests/core/combination.test.ts` | Not yet | Partial new tests — tests/core/combination.test.ts | No |
| `tests/core/commands.test.ts` | Not yet | Missing | No |
| `tests/core/configChanges.test.ts` | Not yet | Missing | No |
| `tests/core/cooldown-translator.test.ts` | Not yet | Missing | No |
| `tests/core/eventLog.test.ts` | Not yet | Missing | No |
| `tests/core/items.test.ts` | Not yet | Missing | No |
| `tests/core/ledger.test.ts` | Not yet | Missing | No |
| `tests/core/ownerSettings.test.ts` | Not yet | Missing | No |
| `tests/core/profiles.test.ts` | Not yet | Partial new tests — tests/core/profiles.test.ts | No |
| `tests/core/remoteLock.test.ts` | Not yet | Missing | No |
| `tests/core/roles.test.ts` | Not yet | Partial new tests — tests/core/roles.test.ts | No |
| `tests/core/snapshot.test.ts` | Not yet | Missing | No |
| `tests/core/strict.test.ts` | Not yet | Partial new tests — tests/core/strict.test.ts | No |
| `tests/core/syncGroups.test.ts` | Not yet | Missing | No |
| `tests/core/timerRules.test.ts` | Not yet | Partial new tests — tests/core/timers.test.ts | No |
| `tests/core/trustedClock.test.ts` | Not yet | Missing | No |
| `tests/core/updates.test.ts` | Not yet | Missing | No |
| `tests/features/announce.test.ts` | Not yet | Missing | No |
| `tests/features/antiCheat.test.ts` | Not yet | Missing | No |
| `tests/features/antiDeaf.test.ts` | Not yet | Missing | No |
| `tests/features/collarLock.test.ts` | Not yet | Missing | No |
| `tests/features/wce.test.ts` | Not yet | Missing | No |
| `tests/i18n.test.ts` | Not yet | Missing | No |
| `tests/sdk/layout.test.ts` | Not yet | Missing | No |
| `tests/sdk/protocol.test.ts` | Not yet | Partial new tests — tests/core/protocol.test.ts | No |
| `tests/sdk/validation.test.ts` | Not yet | Missing | No |
| `tests/tsconfig.json` | Full | Working — `tests/tsconfig.json` | No |
| `tests/ui/syncSelection.test.ts` | Not yet | Missing | No |
| `tsconfig.json` | Full | Working — `tsconfig.json` | No |
| `vitest.config.ts` | Full | Working — `vitest.config.ts` | No |

## Void Lock files currently written

`src/void-lock/` contains: `config.ts`, `types.ts`, `roles.ts`, `strict.ts`, `timers.ts`, `combination.ts`, `log.ts`, `profiles.ts`, `updates.ts`, `sync.ts`, `snapshot.ts`, `protocol.ts`, `storage.ts`, `mod.ts`, `logging.ts`, `asset.ts`, `relations.ts`, `registry.ts`, `actions.ts`, `messaging.ts`, `enforcement.ts`, `network.ts`, `ui.ts`, `commands.ts`, and `sanitize.ts`.

Other written files: `src/index.ts`, `src/assets/void-lock.svg`, `tests/core/{roles,strict,combination,timers,protocol,profiles}.test.ts`, `tests/collision/identity.test.ts`, TypeScript/Vitest configs, `scripts/build.mjs`, `scripts/identity-audit.mjs`, `scripts/smoke.mjs`, `void-lock.user.js`, `README.md`, `LICENSE`, `NOTICE`, and `.github/workflows/pages.yml`.

## Feature-level checklist

- [x] Separate namespace/configuration identifiers and separate persistent storage key.
- [x] Separate SDK registration name and own asset name/strict marker constants.
- [x] Initial domain primitives for relationship roles, strict mode, combinations, attempt limits, timer/penalty calculation, profiles, logs, sync, sanitisation and snapshots.
- [x] Initial responsive purple/black panel and custom SVG lock image.
- [x] Initial wearer-targeted hidden packet request flow and separate packet namespace.
- [x] Initial slash command handlers for `/vlock`, `/vstrict`, `/vdress`.
- [x] GPL-3.0 text, NOTICE and dated README attribution added.
- [x] Build/audit/smoke scripts, loader and Pages workflow authored.
- [ ] Full parity for Divine Padlock 1.28.0 feature set (not complete).
- [ ] BCX/anti-deaf/garble and anti-cheat protection parity.
- [ ] Full keyholder, member-number, sole-key, self-bondage, lock swap and base-lock conversion flows.
- [ ] Complete timers/online timers, penalties, relocking, alerts, event log and profiles/sync UI.
- [ ] Complete remote wardrobe permissions, edit/undo protocol and integration.
- [ ] Implement all 14 locale dictionaries and translations.
- [ ] Complete line-by-line upstream read for all 161 listed files; numerous rows above remain Not yet read or Partial.
- [ ] Port the upstream test coverage without weakening or deleting tests.
- [ ] Real co-load/integration test with Divine Padlock loaded in the same game client.
- [ ] Run typecheck, full tests, identity audit, browser build and smoke checks on Actions.
- [ ] Verify Pages deployment, install the loader and test in Bondage Club.
- [ ] Review all remaining TODOs/stubs and complete feature-specific verification.

## Known implementation risks requiring tests/review

- Bondage Club SDK/game hook signatures and asset registration cannot be validated without the runner/game runtime.
- Safeword restoration and relock logic are initial implementations; hook availability and timing require an in-game check.
- The current UI has initial screens, not the complete editors and control affordances requested.
- Timer pause/resume, remote wardrobe, block controls and translations are not complete.
- The current collision test is a protocol/identifier unit test, not a simultaneous real-game load test.
- The user-facing loader URL is configured but is not usable until a successful `main` Pages deployment exists.

## Next steps

1. Resolve any TypeScript/test/build failures from Actions.
2. Finish upstream review and port the remaining lock, protection, remote control and i18n behaviours.
3. Add upstream-derived regression tests and an actual bundle co-load integration test.
4. Verify the Pages workflow; merge only if all required gates pass. Otherwise keep working on this branch and update this file.


## Added Void Lock files on the feature branch

| New file | Purpose | Current verification |
|---|---|---|
| `src/void-lock/clock.ts`, `trusted-clock.ts`, `timer-rules.ts` | Server clock, offline timer pause, expiry and penalty rules | Unit tests authored; game hook unverified |
| `src/void-lock/marker.ts` | Custom item-marker serialization helpers | Unit tests authored; native hook unverified |
| `src/void-lock/block-controls.ts`, `anti-deaf.ts` | Block policy, consent roles and incoming speech filter | Unit tests authored; BCX adapter incomplete |
| `src/void-lock/remote-lock.ts`, `owner-settings.ts`, `account-guard.ts` | Remote permission and settings-preservation rules | Unit tests partial; live synchronization unverified |
| `src/void-lock/i18n.ts`, `notifications.ts` | Initial locale labels and local notices | 14 locale label sets; full screen translation incomplete |
| `preview.html` | Responsive visual preview for the main addon screens | Static browser preview only |

## Explicit remaining gates

- [ ] Complete the full upstream file-by-file read; the table marks all remaining paths.
- [ ] Finish BCX and WCE-specific enforcement adapters.
- [ ] Finish remote wardrobe edit/undo protocol and automatic sync-group propagation.
- [ ] Complete all language strings and verify language switching.
- [ ] Port and run the complete upstream test suite without weakening or deleting tests.
- [ ] Make the same-client Divine Padlock + Void Lock runtime co-load test pass.
- [x] Obtain a green typecheck, 48 unit tests, identity audit, build and Pages workflow on the current `main` head (run #145, commit `eed8f0c72bc84ffa8aca95519460ed80c4e84e8d`).
- [x] Merge the loader/runtime corrective work to `main` and verify the live Pages URL from the deployment runner.
- [ ] Complete the real Bondage Club and same-client Divine Padlock + Void Lock co-load tests.


## Runtime audit and corrective work — 16 December 2026

### Deployment

- The Pages source was set to GitHub Actions. The deployment workflow uses the exact checked-out main commit as pages_build_version, then fetches the deployed main.js and checks its byte size, JavaScript syntax and VOID_LOCK identity marker.
- The latest deployment for the pre-login bootstrap fixes passed on main commit `eed8f0c72bc84ffa8aca95519460ed80c4e84e8d`: live main.js was fetched at 86,108 bytes and passed node --check and the identity check.
- This verifies publication of the bundle only. It does not verify game registration, visible inventory, lock dialogs or relocking in a real client.

### Causes found

- Before-login silence: src/index.ts waited for a valid logged-in Player before calling voidLockRegisterMod(). Divine Padlock registers the SDK at bundle evaluation in src/sdk/bootstrap.ts and defers only Player-dependent setup.
- No recovery: the previous waitForPlayer() stopped after 180 seconds; its caller logged one error and did not restart. A single asset or hook exception could prevent the rest of initialize().
- Incorrect inventory test: the previous addInventoryAsset() checked InventoryGet(Player, 'ItemMisc'), the worn slot, and Player.Appearance. Neither checks ownership of the lock in inventory; no inventory sync followed InventoryAdd.
- Incomplete game lock integration: the asset and InventoryLock interception existed, but key unlock, inspect, icon, preview, permission and item-label hooks in Divine Padlock src/features/padlock/integration.ts were missing.
- Fragile optional hooks: src/void-lock/mod.ts allowed hookFunction() exceptions to escape, so one unavailable optional hook could abort later enforcement hooks.

### Changes made

- SDK registration, Extensions settings entry, lock asset, clock, chat/room hooks, enforcement hooks and commands now start before login. A persistent lifecycle loop retries missing game APIs. Player storage, strict marker and inventory setup wait for Player/ExtensionSettings and are re-initialized after login/relog/reconnect.
- Global registrations and player-dependent setup are isolated. A failed stage does not skip independent registrations; absent hooks, assets or menu APIs are retried instead of terminating startup.
- Inventory grant now uses InventoryAvailable(Player, 'VoidLock', 'ItemMisc'), InventoryAdd and ServerPlayerInventorySync, then checks availability again. Existing wearer opt-in and keyholder-role rules remain the gate for actually applying a lock.
- Added lock dialog unlock/inspect/icon, inventory icon, preview image, permission and display-name hooks. Asset description is reapplied after BC rebuilds descriptions.
- Optional SDK hooks now record installation status and catch hook failures. VoidLock.diagnose() prints PASS/FAIL for version, SDK registration, login setup, Extensions screen, lock asset, inventory, image loading and required hooks.
- The loader is version 0.1.2 and now has standard update/download metadata. It continues fetching the latest Pages bundle without reinstalling for each bundle update.

### Remaining verification limits

- No real Bondage Club client or headless Bondage Club runtime was available in this task. The source and CI changes cannot certify game UI or lock enforcement until the in-game diagnostic and lock tests are run.
- The full Divine Padlock feature set is not complete. Use the per-file table above: Working means source counterpart present, Broken/partial means incomplete parity, Missing means not yet implemented. In particular BCX and WCE adapters, full anti-cheat/anti-deaf parity, complete remote wardrobe edit/undo flow, full profile/editor actions, complete translations, room badge, telemetry, release alerts and upstream test coverage remain incomplete or absent.


## Keyholder request flow — 17 December 2026

### Stage 1 — Lock Info and single-key request

<badge>Completed</badge>

- Implementation commit: `d77b554401ce04efedeb149a1ecebbdf1aaab555`.
- CI type-fix commit: `0b43e762537253c3775d5cb59388d9d42f003963`.
- Actions run #158: passed (typecheck, 53 tests, identity audit, mock-loader, build and smoke).

- [x] Created a fresh work branch from the current `main` head; did not base the work on the older feature branch.
- [x] Added the Void Lock Lock Info screen route and intercepted inspection of Void Lock seals only.
- [x] Added **Request Single Key** to the remote lock information screen.
- [x] The wearer receives a distinct Accept / Decline prompt. Closing, dismissing or timing out the prompt declines; the requester also treats a missing reply as decline.
- [x] The wearer validates the target member, authenticated request sender, sender-character member number, and current key permission before changing the lock.
- [x] The accepted requester becomes the recorded holder; the response is correlated to the intended wearer by the existing request transport.
- [x] GitHub Actions validation passed on commit `0b43e762537253c3775d5cb59388d9d42f003963` (run #158): typecheck, 53 Vitest cases, identity audit (71 files), mock-loader, bundle build and smoke check.
- [ ] Real Bondage Club client verification: pending; CI cannot validate the game screen lifecycle.

### Remaining requested stages

- [ ] Stage 2 — Enforce sole-keyholder-only unlocking through every unlock and restoration path using one canonical holder identity.
- [ ] Stage 3 — Per-lock Strict Mode with wearer-side enforcement.
- [ ] Stage 4 — Holder locking of Strict Mode while holding the only key, then permanent Strict Mode with a second confirmation.
- [ ] Stage 5 — Safeword clears the lock and strict state, with regression coverage for both existing release hooks.

Stages 2–5 remain intentionally unstarted until stage 1's CI run is checked. Void Lock remains separately namespaced and does not import or modify Divine Padlock runtime state.

- Initial stage 1 Actions run #157 failed at typecheck in `src/void-lock/inspect.ts`; fixed in `0b43e762537253c3775d5cb59388d9d42f003963`. Rerun #158 passed all automated gates.


### Stage 2 — Sole-key identity and unlock enforcement

<badge>Completed</badge>

- Implementation commits: `677ec0ea850d51e6ad923bad415d3554dc187c9f`, `34af30b629582527e034f20a0b189c9b3e3cc160`.
- Actions run #160: passed all verification steps; 53 tests and all source/build/audit gates passed.

- [x] Define `entry.owner` as the single canonical holder identity via `voidLockHolderMember`.
- [x] In sole-key mode, only the canonical holder passes key authorization; wearer, relationship-owner status, and extra member-number grants do not bypass it.
- [x] Combination-code fallback is disabled for sole-key locks; the holder uses the holder-key path.
- [x] Lock restoration stamps `LockMemberNumber` from the same canonical holder identity.
- [x] Added regression tests for holder identity, non-holder denial and combination bypass denial.
- [x] GitHub Actions validation passed on commit `34af30b629582527e034f20a0b189c9b3e3cc160` (run #160).
- [ ] Real Bondage Club client verification: pending.

### Remaining requested stages

- [ ] Stage 3 — Per-lock Strict Mode with wearer-side enforcement.
- [ ] Stage 4 — Holder locking of Strict Mode while holding the only key, then permanent Strict Mode with a second confirmation.
- [ ] Stage 5 — Safeword clears lock and strict state, with regression coverage for both existing release hooks.

- Stage 2 follow-up: base-lock replacement and rollback now preserve the canonical holder in `LockMemberNumber`; a stale/missing lock entry cannot reach the combination fallback.


### Stage 3 — Per-lock Strict Mode

<badge>Completed</badge>

- Implementation commit: `1c43bf073701a9d7152955a63e700c33c5acaf9b`.
- Actions run #161: passed all verification steps.

- [x] Add an independently stored `strict` flag per lock; keep the existing character-wide Strict Mode separate.
- [x] Add a per-lock Strict Mode toggle to that lock's settings screen.
- [x] Only the recorded holder can unlock or remove a strict lock; combination-code unlock is disabled for that lock.
- [x] Apply strict anti-cheat command/button settings to the affected lock through the wearer-side registry.
- [x] Remote holder requests for per-lock Strict Mode are accepted only from the recorded holder and require wearer-side confirmation.
- [x] Per-lock strict state is preserved in snapshots, but excluded from multi-lock settings sync so changing one lock does not silently change other locks.
- [x] Fix local lock-settings saving to apply on the wearer instead of sending a self-addressed packet that the messaging layer correctly ignores.
- [x] GitHub Actions validation passed on commit `1c43bf073701a9d7152955a63e700c33c5acaf9b` (run #161).
- [ ] Real Bondage Club client verification: pending.

### Remaining requested stages

- [ ] Stage 4 — Holder locking of Strict Mode while holding the only key, then permanent Strict Mode with a second confirmation.
- [ ] Stage 5 — Safeword clears lock and strict state, with regression coverage for both existing release hooks.


### Stage 4 — Holder-locked and permanent per-lock Strict Mode

<badge>Completed</badge>

- Implementation commit: `f746d2ac98bd3982bbae7a65b97c819b92c3f852`.
- Test-fix / CI rerun commit: `d3157183f03e5817535e3e2fd374397fb2fd3452`.
- Actions run #164: passed all verification steps.

- [x] Add per-lock locked-by identity and permanent state, separate from character-wide Strict Mode.
- [x] Only the current sole keyholder can request the lock step, and only after per-lock Strict Mode is enabled.
- [x] The wearer validates the request sender, target, group, sole-key state and holder identity, then gives a dedicated confirmation before locking Strict Mode.
- [x] The lock step prevents the wearer from disabling that lock's Strict Mode in the settings flow.
- [x] A second permanent action is only available to the same holder after the lock step; the holder must confirm locally and the wearer must confirm separately.
- [x] Per-lock locked/permanent state is included in lock snapshots and excluded from shared settings sync.
- [x] Added regression coverage for holder identity, required first step, second confirmation order, persistence, invalid identities and sync isolation.
- [x] GitHub Actions validation passed on commit `d3157183f03e5817535e3e2fd374397fb2fd3452` (run #164).
- [ ] Real Bondage Club client verification: pending.

### Remaining requested stage

- [ ] Stage 5 — Safeword clears locks, sole-key and strict state, with regression coverage against both existing release hooks.

- Stage 4 first CI run (#163) caught a TypeScript test assertion accessing deliberately omitted sync-config fields; the assertions now inspect the sanitized runtime object shape. Awaiting rerun.


### Stage 5 — Safeword clears Void Lock state

<badge>Completed</badge>

- Implementation commit: `04bb2d1b5135214a3d71d2b3dde9c95771f9c7e9`.
- Actions run #168: passed all verification steps.

- [x] Clear all active Void Lock locks, sole-key assignments, per-lock Strict Mode/holder/permanent flags, global Strict Mode, sync assignments and combination attempt state before the game release function runs.
- [x] Remove the permanent Strict Mode account marker and saved per-item Void Lock markers before release.
- [x] Broadcast the cleared lock snapshot to room participants and persist the cleared wearer state.
- [x] Preserve both existing Bondage Club release hook names (`ChatRoomSafewordRevert` and `ChatRoomSafewordRelease`); both call the same idempotent clear-before-release path.
- [x] Remove the previous delayed safeword snapshot restoration so the original release is no longer reversed by Void Lock.
- [x] Add regression tests for each release hook path, clear-before-release ordering, complete state removal and repeated-hook idempotency.
- [x] GitHub Actions validation passed on commit `04bb2d1b5135214a3d71d2b3dde9c95771f9c7e9` (run #168).
- [ ] Real Bondage Club client verification: pending.

All five requested implementation stages are complete on this branch. The five stage-specific Actions runs passed. Real Bondage Club client verification remains a separate manual check; the feature-branch Pages deployment is skipped by design.
