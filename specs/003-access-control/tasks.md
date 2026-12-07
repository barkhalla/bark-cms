---
description: "Task list for Access Control"
---

# Tasks: Access Control for a Hosted CMS

**Tests**: Required (Constitution III).

## Phase 1: Foundational — storage behind `Files`

- [x] T201 `Files` interface, `gitBlobSha`, `LocalFiles`, `ConflictError` in `src/lib/server/cms/files.ts`
- [x] T202 Make `ContentStore` and `SchemaEditor` async on `Files`; key renames and folder moves become one commit
- [x] T203 Fake GitHub server in `features/support/fake-github.ts`; World backend switch (`worldParameters.backend`)
- [x] T204 `GitHubFiles` in `src/lib/server/cms/github.ts`; run all 001/002 scenarios with `--profile github` → green

**Checkpoint**: same behaviour on disk and on GitHub

## Phase 2: US4 + FR-206 (P2, but foundational for safety)

- [x] T205 `features/concurrency.feature` (both backends) → red → expected-SHA checks → green
- [x] T206 `features/history.feature` (`@github` only) → red → commit messages + author → green

## Phase 3: US1–US3, US5 Sign-in and roles (P1) 🎯

- [x] T207 `features/auth.feature` (`@ui @github`) → red
- [x] T208 Session cookie + `can()` in `src/lib/server/auth.ts`; `roleFrom()` in `github.ts`
- [x] T209 `/auth/*` routes, `handle` hook, Settings guard (page + actions), nav shows user and hides Settings for editors → green
- [x] T210 US5: local mode needs no sign-in (existing `ui.feature` keeps passing)

## Phase 4: Netlify

- [x] T211 `netlify.toml`, adapter switch in `vite.config.ts`, env vars documented in `quickstart.md`

## Phase 5: Polish

- [x] T212 Run check, acceptance (local + github), ui; README "Deploying to Netlify"
- [x] T213 Found while checking screenshots: the sign-in link 404s with JavaScript on (client router). Added an `@js` scenario (red), fixed with `data-sveltekit-reload` (green)
