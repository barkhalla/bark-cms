# Feature Specification: Run the CMS under a Path of the Site

**Feature Branch**: `004-base-path`

**Created**: 2026-12-07

**Status**: Ready for planning

**Input**: User description: "Can everything be deployed on the same domain, with the CMS at a URL like /studio or /admin (configurable)?"

## Clarifications

### Session 2026-12-07

- Q: Configured when? → A: At build time, like the rest of the deploy settings. Changing the path means a new deploy. (No question needed: a path that changes at runtime would break every bookmarked link anyway.)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The CMS lives under a path of the site (Priority: P1)

The team decides the CMS should live at `https://barkhalla.com/admin` (or `/studio`, or any path). Every page, link, form, sign-in redirect and cookie of the CMS stays under that path; the rest of the domain belongs to the public site.

**Why this priority**: It's the whole feature: one domain, editors find the CMS at a memorable URL, and no second domain or CORS setup is needed.

**Independent Test**: Build the CMS with the path `/admin`; every journey from features 001–003 works when started from `/admin`.

**Acceptance Scenarios**:

1. **Given** the CMS is built for `/admin`, **When** an editor opens `/admin`, **Then** they see the collections, and every link on the page starts with `/admin/`.
2. **Given** the CMS is built for `/admin`, **When** an editor creates, edits and deletes an entry, **Then** each step works and they never leave `/admin`.
3. **Given** the CMS is built for `/admin` in GitHub mode, **When** someone signs in, **Then** GitHub sends them back to `/admin/auth/callback` and they land on the page they wanted under `/admin`.
4. **Given** the CMS is built for `/admin`, **When** someone opens a site URL outside `/admin`, **Then** the CMS does not answer it (the public site does).

### User Story 2 - No path keeps working (Priority: P1)

Without a configured path the CMS works at the root, exactly as in features 001–003.

**Acceptance Scenarios**:

1. **Given** no path is configured, **When** the full test suite runs, **Then** every scenario of 001–003 passes unchanged.

### Edge Cases

- A path given as `admin`, `/admin/` or `/admin` means the same thing.
- The session cookie is limited to the CMS path, so the public site never receives it.

## Requirements *(mandatory)*

- **FR-301**: The CMS path MUST be configurable when deploying; empty means the root.
- **FR-302**: All links, form targets, redirects and the sign-in callback MUST include the configured path.
- **FR-303**: The CMS's cookies MUST be scoped to the configured path.
- **FR-304**: The CMS and the public site MUST be deployable as ONE site on ONE domain.

## Success Criteria *(mandatory)*

- **SC-301**: 100% of the browser scenarios pass both at the root and under `/admin`.
- **SC-302**: Editors reach the CMS at `<site domain>/<path>` with no separate domain.

## Assumptions

- The public site doesn't use the chosen path itself.
- The public site is a static build (any generator) or another app on the same Netlify site.
