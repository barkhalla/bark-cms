# Feature Specification: Production Hardening

**Feature Branch**: `011-production-hardening`

**Created**: 2026-12-07

**Status**: Implemented

**Input**: User description: "Is it ready for production? What's missing, security?" Review found: a deploy without `GITHUB_REPO` falls back to local mode and makes every visitor an admin; secrets are optional and fail late; no security headers; no request size limit of our own; no warning that sites must sanitize HTML in Markdown; never tested against real GitHub.

## Clarifications

### Session 2026-12-07

- Q: When is local mode (no sign-in, everyone is admin) allowed? → A: Only when asked for explicitly: the Vite dev server (`bark dev`) or `BARK_LOCAL=1` (self-hosting on your own machine, the UI tests). A built server without `GITHUB_REPO` and without `BARK_LOCAL=1` refuses every request. Fail closed. Settled by the review, not asked.
- Q: What does a half-configured GitHub mode do? → A: Every request answers 503 with a plain-text list of the missing or invalid variables, never their values. `SESSION_SECRET` needs at least 32 characters.
- Q: Request size limit? → A: 512 KB per request, the same as adapter-node's default, so Node and Netlify behave the same. An entry's text is far below that; files go to R2 (roadmap 010), not through forms.
- Q: HTML inside Markdown bodies? → A: Bark stores what editors write. Rendering is the site's job; the README says the site must sanitize HTML. Not enforced by Bark.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A forgotten setting never opens the CMS (Priority: P1)

An admin deploys Bark and forgets `GITHUB_REPO`. Instead of an open CMS, every page says what is missing.

**Acceptance Scenarios**:

1. **Given** a built server without `GITHUB_REPO` and without `BARK_LOCAL`, **When** anyone opens the CMS, **Then** the response is 503 and says that `GITHUB_REPO` is not set.
2. **Given** the same server, **When** anyone posts a form, **Then** the response is 503 and nothing is written.
3. **Given** a built server with `BARK_LOCAL=1`, **When** someone opens the CMS, **Then** local mode works as before.

### User Story 2 - Half a configuration is reported, not used (Priority: P1)

**Acceptance Scenarios**:

1. **Given** `GITHUB_REPO` is set but `GITHUB_CLIENT_SECRET` is missing and `SESSION_SECRET` is too short, **When** anyone opens the CMS, **Then** the response is 503 and names both variables, without showing any value.

### User Story 3 - The browser is told how to protect the CMS (Priority: P2)

**Acceptance Scenarios**:

1. **Given** any CMS page, **Then** the response has a Content-Security-Policy with `frame-ancestors 'none'`, plus `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin` and `X-Robots-Tag: noindex`.
2. **Given** JavaScript is on, **Then** the menu and the confirm dialog still work under that policy (existing @js scenarios).

### User Story 4 - Oversized requests are refused (Priority: P2)

**Acceptance Scenarios**:

1. **Given** a form post larger than 512 KB, **When** it reaches the CMS, **Then** the response is 413 with a readable message and nothing is written.

## Requirements *(mandatory)*

- **FR-1101**: Local mode MUST only run under the Vite dev server or with `BARK_LOCAL=1`. Otherwise, without `GITHUB_REPO`, every request MUST get 503.
- **FR-1102**: In GitHub mode, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and a `SESSION_SECRET` of at least 32 characters MUST be present; otherwise every request MUST get 503 naming the variables, never their values.
- **FR-1103**: Every response from the CMS server MUST carry the security headers of User Story 3. Scripts and styles MUST be allowed only from the CMS itself (SvelteKit's CSP with hashes/nonces for its own inline script).
- **FR-1104**: Requests over 512 KB MUST be refused with 413 before any handler runs.
- **FR-1105**: The README MUST say that sites have to sanitize HTML from Markdown, and give a manual checklist for testing against real GitHub before going live.

## Success Criteria

- **SC-1101**: No configuration mistake makes the deployed CMS writable without sign-in.
- **SC-1102**: All existing scenarios still pass, including the @js ones under the new CSP.
