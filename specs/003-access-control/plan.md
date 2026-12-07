# Implementation Plan: Access Control for a Hosted CMS

**Branch**: `003-access-control` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Summary

Two runtime modes, chosen by configuration:

- **Local mode** (no `GITHUB_REPO`): unchanged behaviour, files on disk, no sign-in, user is Admin (FR-210).
- **GitHub mode** (`GITHUB_REPO=owner/name`): people sign in through a **GitHub App** (OAuth user flow). Their role comes from `GET /repos/{repo}/collaborators/{login}/permission` on every request (FR-207). Content is read and written through the GitHub API **with the person's own token**, so every save is a commit by them (FR-205) and GitHub enforces permissions too.

Netlify serves the SvelteKit app as functions (`@sveltejs/adapter-netlify`). Functions have no writable disk, which is why storage moves behind a `Files` interface.

## Technical Context

**Language/Version**: TypeScript 6, Node 22 · **Dependencies**: + `@sveltejs/adapter-netlify` (no auth library; the OAuth flow is ~60 lines with `fetch` and `node:crypto`)

**Storage**: `Files` interface → `LocalFiles` (disk) | `GitHubFiles` (REST Git Data API for atomic multi-file commits, GraphQL to read a folder with all file contents in one request)

**Testing**: Cucumber. A **fake GitHub** (in-process HTTP server, `features/support/fake-github.ts`) implements the handful of endpoints Hugin uses. The same domain scenarios run against both backends (`npm run test:acceptance`, `npm run test:github`). `@ui @github` scenarios sign in through the fake OAuth flow in Chrome.

**Constraints**: permission checks on the server for every request (FR-204); no tokens in the browser except inside an encrypted, HTTP-only session cookie.

## Constitution Check (v1.1.0)

| Principle | How the design satisfies it | Status |
|---|---|---|
| I. Files are the database | Files stay files, in the GitHub repo; no cache, no DB | ✅ |
| II. Never lose data | Every write carries the file's git blob SHA; a newer version wins and the save is refused (FR-206); multi-file changes (key rename, folder move) are one atomic commit | ✅ |
| III. Spec → Scenario → Code | `features/auth.feature`, `concurrency.feature`, `history.feature` + all 001/002 scenarios re-run against GitHub | ✅ |
| IV. Configuration over code | Mode and repo come from env vars; nothing GitHub-specific in routes | ✅ |
| V. Simple, progressive | Sign-in is a link + redirects; all forms still work without JS | ✅ |
| VI. Identity from the repository | Roles mapped from GitHub permission, re-checked per request; commits authored by the user | ✅ |

## Design

```text
src/lib/server/cms/files.ts     Files interface, gitBlobSha(), LocalFiles, ConflictError
src/lib/server/cms/github.ts    GitHubFiles, GitHub OAuth + permission helpers, roleFrom()
src/lib/server/cms/store.ts     async, uses Files; update() takes the version it was loaded with
src/lib/server/cms/schema.ts    async, uses Files; renames/moves = one commit
src/lib/server/auth.ts          mode, encrypted session cookie, can(role, action)
src/hooks.server.ts             handle: session → role → locals.user; refuses early
src/routes/auth/…               signin page, /auth/github, /auth/callback, /auth/signout
netlify.toml, vite.config.ts    adapter-netlify when NETLIFY is set, else adapter-node
```

**Role mapping** (`role_name` from GitHub): `admin`, `maintain` → Admin · `write` → Editor · anything else → none.

**Session**: AES-256-GCM encrypted cookie (`SESSION_SECRET`) holding login, name, token, expiry (8 h, like GitHub App user tokens). HTTP-only, `SameSite=Lax`, `Secure` in production.

**Request flow (GitHub mode)**: no session → GET: redirect to `/auth/signin?next=…`; POST: redirect with `expired=1` (nothing is written). Session → role lookup → none: sign out + "no access". `/settings*` with Editor: 403 (page and actions).

**Optimistic concurrency**: versions are git blob SHAs, identical locally and on GitHub. Edit forms carry the SHA; `commit(changes, message, expect)` refuses when a file's current SHA differs.

## Complexity Tracking

| Addition | Why needed | Simpler alternative rejected because |
|---|---|---|
| `Files` abstraction | Netlify has no writable disk; GitHub is the storage | Writing to disk then pushing would need git + a disk on the server |
| Fake GitHub server for tests | Scenarios must run offline and deterministically | Mocking `fetch` per test hides the real HTTP contract |
