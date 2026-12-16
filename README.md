# Void Lock

**Void Lock** is an independently implemented Bondage Club addon with a separate lock identity and a deep-purple/black interface.

- **Status:** early implementation; startup/asset integration deployed; full Divine Padlock feature parity is not complete.
- **License:** GPL-3.0-or-later. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
- **Loader:** [void-lock.user.js](void-lock.user.js) (GitHub Pages build URL configured; deployment not yet verified).
- **Repository:** https://github.com/AliciaxxBC/Void-Lock

## Identity separation

Void Lock uses its own identifiers: Mod SDK name `Void Lock`, ExtensionSettings key `VOID_LOCK`, item asset `VoidLock`, strict marker `VoidLockStrict`, room packet content `VOID_LOCK`, `vl-` packet names, `vl-` DOM/CSS prefixes, and the `/vlock`, `/vstrict` and `/vdress` commands. It does not import, migrate, inspect or write Divine Padlock or Lucy Lock settings.

The room protocol is wearer-authoritative: remote clients request changes and the wearer client checks permissions before committing them. Public snapshots are intended to contain no combination verifier hashes.

## Current implementation map

The loader registers the Mod SDK, Extensions entry, lock asset and player-independent hooks before login. Player storage and inventory are initialized after login and retried after relog/reconnect. `VoidLock.diagnose()` reports live runtime checks from the game console. A successful Pages deployment verifies that the published JavaScript matches the deployed `main` commit; it is not a substitute for testing inside Bondage Club.

| Area | Current location | State |
|---|---|---|
| Identity, limits and game constants | `src/void-lock/config.ts` | Started |
| Domain and storage types | `types.ts`, `storage.ts`, `sanitize.ts` | Started |
| Relationship/key permission rules | `roles.ts`, `relations.ts`, `registry.ts` | Partial |
| Strict-mode rules and permanent marker | `strict.ts`, `storage.ts`, `network.ts` | Partial |
| PIN/password verifier and attempt limiter | `combination.ts`, `actions.ts` | Started |
| Lock placement, update and unlock flow | `actions.ts`, `registry.ts` | Partial |
| Base lock custom asset | `asset.ts`, `src/assets/void-lock.svg` | Initial registration implementation; game validation pending |
| Relock watchdog and safeword restoration | `enforcement.ts` | Partial; game hook validation pending |
| Room packets and requests | `messaging.ts`, `network.ts`, `protocol.ts` | Partial |
| Profiles, sync and public snapshots | `profiles.ts`, `sync.ts`, `snapshot.ts` | Partial |
| Penalty and timer primitives | `timers.ts`, `actions.ts` | Partial |
| Purple/black settings panel | `ui.ts` | Initial screens; full editors/actions pending |
| Chat commands | `commands.ts` | Initial implementation |
| BCX, anti-deaf/garble and UI guards | Not yet ported | Not implemented |
| Remote wardrobe workflow | `ui.ts`, `commands.ts`, `network.ts` | Permission display only; interaction incomplete |
| Languages/translations | Language preference field only | Not implemented |
| Upstream test ports and real co-load test | `tests/` | Not complete |

See [PROGRESS.md](PROGRESS.md) for the full upstream file inventory and read/write/verification tracker.

## Development

Requires Node.js 22 and pnpm 10.26.1.

```sh
corepack enable
pnpm install
pnpm check
```

The check pipeline runs TypeScript checks, Vitest, the identity audit, the browser bundle build and a bundle smoke check. GitHub Actions uses `.github/workflows/pages.yml` to run the pipeline for branches and pull requests, then publish `dist/` to GitHub Pages when a verified commit reaches `main`.

## Installation

The intended stable loader URL is:

`https://raw.githubusercontent.com/AliciaxxBC/Void-Lock/main/void-lock.user.js`

The loader fetches `https://aliciaxxbc.github.io/Void-Lock/main.js` with cache disabled, so an installed loader can pick up later Pages releases. GitHub Pages is deployed from `main`. The CI job verifies the live `main.js` URL and JavaScript syntax after every deployment. Void Lock remains an early implementation: read `PROGRESS.md` for features that are partial or missing. Install/update the userscript once; later bundle changes are fetched by the loader.

## Credits and dated change note

Void Lock is based on a study of the feature set and architecture of [Divine Padlock](https://github.com/Stro0dle/divine-padlock), licensed under GPL-3.0-or-later. Copyright and attribution notices from the upstream project are preserved in [NOTICE](NOTICE); the full GPL text is included in [LICENSE](LICENSE).

**Change note — 16 December 2026:** Void Lock began as a separate implementation and visual redesign. Its public identity, storage namespace, asset identifier, strict marker, packet namespace, command names, styles, UI and module/function names are distinct. The current implementation is incomplete; the feature inventory and test/deployment status in `PROGRESS.md` is authoritative.

Void Lock copyright (C) 2026 AliciaxxBC. This program is distributed under GPL-3.0-or-later, without warranty.
