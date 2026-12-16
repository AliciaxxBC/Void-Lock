# Void Lock — Development Progress

**Tracker snapshot (2026-12-16):** 167 upstream paths inventoried; 67 read in full, 11 read partially, 2 binary/non-text assets, 87 not yet read. The per-file verification column remains **No** until CI, collision and in-game checks pass.

Started: 2026-12-16

## Current state

- Work is on `feature/void-lock-foundation`; `main` contains only the initial progress bootstrap.
- Push permission for `AliciaxxBC` was confirmed as `admin`.
- The upstream reference is Divine Padlock 1.28.0 at commit `20019f65103427fb65e3ca6d37b8f3b278d4a1971afabf2dc3ec34119b70b4bd` (observed 2026-12-15).
- The upstream recursive tree contained 161 blobs. The table below lists every blob path.
- A `Read = Full` entry means the complete file was actually fetched/read; `Partial` means only a section or truncated result was available. Binary files are marked N/A.
- `Written` refers to whether a Void Lock counterpart has been started, not feature parity. Anything called Partial is not a complete port. `Verified` remains No until CI or an appropriate integration test succeeds.
- No merge to `main` is authorised until the requested feature matrix and all checks pass.

## Environment and blockers

- Local shell DNS failed for `github.com`: `Could not resolve host: github.com`.
- `pnpm` was not installed (`pnpm: command not found`). `corepack prepare pnpm@10.26.1 --activate` failed because it could not resolve/download `https://registry.npmjs.org/pnpm/-/pnpm-10.26.1.tgz`.
- GitHub repository operations are being performed through the connected GitHub integration; no local clone/build/test has been claimed.
- The workflow installs pnpm and dependencies on GitHub Actions. Its result must be inspected before any merge.

## Upstream file-by-file tracker

| Upstream path | Read | Void Lock write/counterpart | Verified |
|---|---|---|---|
| `.gitattributes` | Not yet | Not yet | No |
| `.github/workflows/pages.yml` | Full | Yes — `.github/workflows/pages.yml` | No |
| `.gitignore` | Full | Yes — `.gitignore` | No |
| `LICENSE` | Full | Yes — `LICENSE` (GPL-3.0) | No |
| `NOTICE` | Full | Yes — `NOTICE` | No |
| `README.md` | Full | Yes — `README.md` | No |
| `divine-padlock-dev.user.js` | Not yet | Not yet | No |
| `divine-padlock.user.js` | Full | Yes — `void-lock.user.js` (independent loader) | No |
| `package.json` | Full | Yes — `package.json` | No |
| `pnpm-lock.yaml` | Not yet | Not yet | No |
| `pnpm-workspace.yaml` | Full | Yes — `pnpm-workspace.yaml` | No |
| `scripts/build.mjs` | Full | Yes — `scripts/build.mjs` | No |
| `scripts/dev.mjs` | Full | Yes — `scripts/dev.mjs` | No |
| `scripts/smoke.mjs` | Full | Yes — `scripts/smoke.mjs` | No |
| `src/assets/divine-lockpadlock.png` | N/A — binary image asset | Not yet | No |
| `src/assets/settings-icon.png` | N/A — binary image asset | Not yet | No |
| `src/changelog.ts` | Not yet | Not yet | No |
| `src/config.ts` | Full | Partial — `src/void-lock/config.ts` | No |
| `src/core/accountGuard.ts` | Full | Partial — `src/void-lock/account-guard.ts` and enforcement hook | No |
| `src/core/afcLovers.ts` | Full | Not yet | No |
| `src/core/antiDeaf.ts` | Full | Partial — `src/void-lock/anti-deaf.ts` | No |
| `src/core/collarLock.ts` | Not yet | Not yet | No |
| `src/core/combination.ts` | Full | Partial — `src/void-lock/combination.ts` | No |
| `src/core/commands.ts` | Full | Partial — `src/void-lock/command-rules.ts` and `commands.ts` | No |
| `src/core/configChanges.ts` | Full | Partial — `src/void-lock/config-changes.ts` | No |
| `src/core/cooldown.ts` | Full | Partial — `src/void-lock/combination.ts` attempt limits | No |
| `src/core/eventLog.ts` | Full | Partial — `src/void-lock/log.ts` | No |
| `src/core/items.ts` | Full | Partial — `src/void-lock/item-utils.ts` | No |
| `src/core/ledger.ts` | Full | Partial — lock state and audit logic in `src/void-lock/types.ts`/`log.ts` | No |
| `src/core/ownerSettings.ts` | Full | Partial — `src/void-lock/owner-settings.ts` | No |
| `src/core/profiles.ts` | Full | Partial — `src/void-lock/profiles.ts` and profile UI | No |
| `src/core/remoteLock.ts` | Full | Partial — `src/void-lock/remote-lock.ts` | No |
| `src/core/roles.ts` | Full | Partial — `src/void-lock/roles.ts`/`relations.ts` | No |
| `src/core/sent.ts` | Full | Partial — `src/void-lock/item-utils.ts` | No |
| `src/core/snapshot.ts` | Full | Partial — `src/void-lock/snapshot.ts` | No |
| `src/core/strict.ts` | Full | Partial — `src/void-lock/strict.ts` | No |
| `src/core/syncGroups.ts` | Full | Partial — `src/void-lock/sync.ts` | No |
| `src/core/timerRules.ts` | Full | Partial — `src/void-lock/timer-rules.ts` | No |
| `src/core/translator.ts` | Not yet | Not yet | No |
| `src/core/trustedClock.ts` | Full | Partial — `src/void-lock/trusted-clock.ts` and `clock.ts` | No |
| `src/core/types.ts` | Full | Partial — `src/void-lock/types.ts` | No |
| `src/core/updates.ts` | Full | Partial — `src/void-lock/updates.ts` | No |
| `src/features/commandHelp.ts` | Not yet | Not yet | No |
| `src/features/padlock/actions.ts` | Not yet | Partial — src/void-lock/actions.ts | No |
| `src/features/padlock/announce.ts` | Not yet | Not yet | No |
| `src/features/padlock/antiCheat.ts` | Full | Partial — initial command/item guards only | No |
| `src/features/padlock/antiDeaf.ts` | Full | Partial — `src/void-lock/anti-deaf.ts` and chat hook | No |
| `src/features/padlock/asset.ts` | Partial | Partial — `src/void-lock/asset.ts` and enforcement hook | No |
| `src/features/padlock/bcx.ts` | Full | Not yet — BCX runtime adapter pending | No |
| `src/features/padlock/clock.ts` | Full | Partial — `src/void-lock/clock.ts` and `trusted-clock.ts` | No |
| `src/features/padlock/collarLock.ts` | Not yet | Not yet | No |
| `src/features/padlock/dlock.ts` | Not yet | Not yet | No |
| `src/features/padlock/dto.ts` | Full | Partial — `src/void-lock/types.ts` and `sanitize.ts` | No |
| `src/features/padlock/enforcement.ts` | Partial | Partial — `src/void-lock/enforcement.ts` | No |
| `src/features/padlock/eventLog.ts` | Not yet | Not yet | No |
| `src/features/padlock/guards.ts` | Full | Partial — `src/void-lock/enforcement.ts` | No |
| `src/features/padlock/index.ts` | Not yet | Not yet | No |
| `src/features/padlock/inspect.ts` | Full | Partial — `src/void-lock/item-utils.ts` | No |
| `src/features/padlock/integration.ts` | Full | Partial — `src/void-lock/enforcement.ts` | No |
| `src/features/padlock/keyholders.ts` | Full | Partial — `src/void-lock/registry.ts` and UI | No |
| `src/features/padlock/lockItem.ts` | Partial | Partial — `src/void-lock/marker.ts`, `asset.ts`, `registry.ts` | No |
| `src/features/padlock/marker.ts` | Full | Partial — `src/void-lock/marker.ts`, marker hooks in `enforcement.ts` | No |
| `src/features/padlock/network.ts` | Full | Partial — `src/void-lock/network.ts` and `messaging.ts` | No |
| `src/features/padlock/onlineTimer.ts` | Full | Partial — `src/void-lock/timer-rules.ts` and `clock.ts` | No |
| `src/features/padlock/ownerSettings.ts` | Full | Partial — `src/void-lock/owner-settings.ts` | No |
| `src/features/padlock/penalty.ts` | Full | Partial — `src/void-lock/timer-rules.ts` and actions | No |
| `src/features/padlock/receipts.ts` | Not yet | Not yet | No |
| `src/features/padlock/registry.ts` | Partial | Partial — `src/void-lock/registry.ts` | No |
| `src/features/padlock/relations.ts` | Full | Partial — `src/void-lock/relations.ts` and `roles.ts` | No |
| `src/features/padlock/roomBadge.ts` | Not yet | Not yet | No |
| `src/features/padlock/safeword.ts` | Full | Partial — safeword pass-through and re-enforcement in `src/void-lock/enforcement.ts` | No |
| `src/features/padlock/soleKey.ts` | Full | Partial — `src/void-lock/actions.ts` | No |
| `src/features/padlock/strict.ts` | Partial | Partial — `src/void-lock/strict.ts` and network | No |
| `src/features/padlock/strictMark.ts` | Full | Partial — `src/void-lock/strict.ts` and storage marker | No |
| `src/features/padlock/strictRemote.ts` | Full | Partial — strict request handling in `src/void-lock/network.ts` | No |
| `src/features/padlock/wce.ts` | Full | Not yet — WCE guard adapter pending | No |
| `src/features/padlock/worn.ts` | Not yet | Not yet | No |
| `src/features/remoteControl/index.ts` | Partial | Not yet — full remote editor/undo flow remains | No |
| `src/features/remoteControl/ownerLock.ts` | Full | Partial — owner rules in `src/void-lock/owner-settings.ts` | No |
| `src/features/remoteControl/padlockChanges.ts` | Full | Partial — `src/void-lock/actions.ts` and `enforcement.ts` | No |
| `src/features/remoteControl/state.ts` | Full | Partial — `src/void-lock/storage.ts` and `snapshot.ts` | No |
| `src/features/remoteControl/undo.ts` | Full | Not yet — remote undo protocol pending | No |
| `src/features/telemetry.ts` | Not yet | Not yet | No |
| `src/i18n/index.ts` | Not yet | Not yet | No |
| `src/i18n/locales/cn.json` | Not yet | Not yet | No |
| `src/i18n/locales/de.json` | Not yet | Not yet | No |
| `src/i18n/locales/en.json` | Not yet | Not yet | No |
| `src/i18n/locales/es.json` | Not yet | Not yet | No |
| `src/i18n/locales/fr.json` | Not yet | Not yet | No |
| `src/i18n/locales/it.json` | Not yet | Not yet | No |
| `src/i18n/locales/ja.json` | Not yet | Not yet | No |
| `src/i18n/locales/ko.json` | Not yet | Not yet | No |
| `src/i18n/locales/pl.json` | Not yet | Not yet | No |
| `src/i18n/locales/pt.json` | Not yet | Not yet | No |
| `src/i18n/locales/ru.json` | Not yet | Not yet | No |
| `src/i18n/locales/tw.json` | Not yet | Not yet | No |
| `src/i18n/locales/ua.json` | Not yet | Not yet | No |
| `src/i18n/locales/vi.json` | Not yet | Not yet | No |
| `src/index.ts` | Full | Yes — `src/index.ts` | No |
| `src/sdk/async.ts` | Not yet | Not yet | No |
| `src/sdk/bootstrap.ts` | Full | Partial — `src/void-lock/mod.ts` and `src/index.ts` | No |
| `src/sdk/characters.ts` | Not yet | Not yet | No |
| `src/sdk/log.ts` | Not yet | Not yet | No |
| `src/sdk/messaging.ts` | Full | Partial — `src/void-lock/messaging.ts` | No |
| `src/sdk/mod.ts` | Full | Partial — `src/void-lock/mod.ts` | No |
| `src/sdk/protocol.ts` | Full | Partial — `src/void-lock/protocol.ts` | No |
| `src/sdk/ui/dialogs.ts` | Not yet | Not yet | No |
| `src/sdk/ui/icons.ts` | Not yet | Not yet | No |
| `src/sdk/ui/layout.ts` | Not yet | Not yet | No |
| `src/sdk/ui/modal.ts` | Not yet | Not yet | No |
| `src/sdk/ui/screen.ts` | Partial | Partial — screen helpers in `src/void-lock/ui.ts` | No |
| `src/sdk/ui/styles.ts` | Partial | Partial — styles in `src/void-lock/ui.ts` | No |
| `src/sdk/ui/texts.ts` | Not yet | Not yet | No |
| `src/sdk/ui/toasts.ts` | Not yet | Not yet | No |
| `src/sdk/validation.ts` | Not yet | Not yet | No |
| `src/storage/index.ts` | Partial | Partial — `src/void-lock/storage.ts` | No |
| `src/types/globals.d.ts` | Not yet | Not yet | No |
| `src/ui/components/memberNumbersEditor.ts` | Not yet | Not yet | No |
| `src/ui/labels.ts` | Not yet | Not yet | No |
| `src/ui/profiles.ts` | Not yet | Not yet | No |
| `src/ui/screens/MainScreen.ts` | Partial | Partial — main view in `src/void-lock/ui.ts` | No |
| `src/ui/screens/PadlockEditorScreen.ts` | Partial | Partial — editor in `src/void-lock/ui.ts` | No |
| `src/ui/screens/StrictRemoteScreen.ts` | Not yet | Not yet | No |
| `src/ui/settingsMenu.ts` | Full | Partial — settings entry in src/void-lock/ui.ts | No |
| `src/ui/syncSelection.ts` | Not yet | Not yet | No |
| `src/utils/hooks.ts` | Not yet | Not yet | No |
| `src/utils/pulse.ts` | Not yet | Not yet | No |
| `tests/core/accountGuard.test.ts` | Not yet | Not yet | No |
| `tests/core/afcLovers.test.ts` | Not yet | Not yet | No |
| `tests/core/antiDeaf.test.ts` | Not yet | Not yet | No |
| `tests/core/collarLock.test.ts` | Not yet | Not yet | No |
| `tests/core/combination.test.ts` | Not yet | Partial new tests — tests/core/combination.test.ts | No |
| `tests/core/commands.test.ts` | Not yet | Not yet | No |
| `tests/core/configChanges.test.ts` | Not yet | Not yet | No |
| `tests/core/cooldown-translator.test.ts` | Not yet | Not yet | No |
| `tests/core/eventLog.test.ts` | Not yet | Not yet | No |
| `tests/core/items.test.ts` | Not yet | Not yet | No |
| `tests/core/ledger.test.ts` | Not yet | Not yet | No |
| `tests/core/ownerSettings.test.ts` | Not yet | Not yet | No |
| `tests/core/profiles.test.ts` | Not yet | Partial new tests — tests/core/profiles.test.ts | No |
| `tests/core/remoteLock.test.ts` | Not yet | Not yet | No |
| `tests/core/roles.test.ts` | Not yet | Partial new tests — tests/core/roles.test.ts | No |
| `tests/core/snapshot.test.ts` | Not yet | Not yet | No |
| `tests/core/strict.test.ts` | Not yet | Partial new tests — tests/core/strict.test.ts | No |
| `tests/core/syncGroups.test.ts` | Not yet | Not yet | No |
| `tests/core/timerRules.test.ts` | Not yet | Partial new tests — tests/core/timers.test.ts | No |
| `tests/core/trustedClock.test.ts` | Not yet | Not yet | No |
| `tests/core/updates.test.ts` | Not yet | Not yet | No |
| `tests/features/announce.test.ts` | Not yet | Not yet | No |
| `tests/features/antiCheat.test.ts` | Not yet | Not yet | No |
| `tests/features/antiDeaf.test.ts` | Not yet | Not yet | No |
| `tests/features/collarLock.test.ts` | Not yet | Not yet | No |
| `tests/features/wce.test.ts` | Not yet | Not yet | No |
| `tests/i18n.test.ts` | Not yet | Not yet | No |
| `tests/sdk/layout.test.ts` | Not yet | Not yet | No |
| `tests/sdk/protocol.test.ts` | Not yet | Partial new tests — tests/core/protocol.test.ts | No |
| `tests/sdk/validation.test.ts` | Not yet | Not yet | No |
| `tests/tsconfig.json` | Full | Yes — `tests/tsconfig.json` | No |
| `tests/ui/syncSelection.test.ts` | Not yet | Not yet | No |
| `tsconfig.json` | Full | Yes — `tsconfig.json` | No |
| `vitest.config.ts` | Full | Yes — `vitest.config.ts` | No |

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
- [ ] Obtain a green typecheck, test, identity audit, build and Pages workflow on this exact branch head.
- [ ] Only after every gate passes: merge to `main`, verify the deployed Pages URL, then publish the install link.
