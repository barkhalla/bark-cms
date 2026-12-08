# Feature Specification: Access Control for a Hosted CMS

**Feature Branch**: `003-access-control`

**Created**: 2026-12-07

**Status**: Ready for planning

**Input**: User description: "Bark will be hosted on Netlify and the content lives in a GitHub repository. Not everybody may edit: some people may add, edit and delete entries of the collections, and only a few may change the collections and fields (Settings). Find the best way to sign people in and give them the right permissions."

## Clarifications

### Session 2026-12-07

- Q1: How do people sign in? → A: With their GitHub account. Roles follow their permission on the content repository: **Write** → Editor; **Maintain** or **Admin** → Admin; anything else → no access. Every save is a commit authored by that person.
- Q2: Are editors' changes reviewed? → A: No, for v1 they go live directly (commit to the configured branch). A review workflow is a possible later feature.
- Q3: Sign-in in local mode? → A: No. Running against a local folder means a single trusted user with the Admin role; sign-in is only used when Bark is connected to a GitHub repository.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Only signed-in people get in (Priority: P1)

A visitor who opens the hosted CMS sees a sign-in page and nothing else. After signing in, they land on the collections overview.

**Why this priority**: Once the CMS is on the internet, without this anyone could change the site.

**Independent Test**: Open any CMS page without being signed in; you are sent to the sign-in page, and no content or configuration is shown.

**Acceptance Scenarios**:

1. **Given** a visitor who is not signed in, **When** they open `/posts`, **Then** they are sent to the sign-in page and no entry titles are shown.
2. **Given** a visitor who is not signed in, **When** they submit a form to create an entry directly (without the UI), **Then** the request is refused and nothing is written.
3. **Given** a signed-in editor, **When** they sign out, **Then** opening `/posts` sends them to the sign-in page again.

---

### User Story 2 - Editors manage entries, not the schema (Priority: P1)

A person with the **Editor** role can browse, create, edit and delete entries in every collection. They don't see Settings, and they can't change collections or fields even by sending requests directly.

**Why this priority**: This is the core split the feature exists for.

**Independent Test**: Sign in as an editor; create an entry successfully, then try to open `/settings` and to submit a schema change directly; both are refused.

**Acceptance Scenarios**:

1. **Given** an editor is signed in, **When** they create a "posts" entry titled "Moin", **Then** the entry is saved.
2. **Given** an editor is signed in, **When** they open the navigation, **Then** there is no Settings link.
3. **Given** an editor is signed in, **When** they open `/settings` or submit an "add collection" request directly, **Then** they get "You don't have permission to change the configuration" and the configuration is unchanged.

---

### User Story 3 - Admins manage the schema (Priority: P1)

A person with the **Admin** role can do everything an editor can, plus use Settings (feature 002).

**Acceptance Scenarios**:

1. **Given** an admin is signed in, **When** they add a collection labelled "Games", **Then** the collection is saved and appears in the navigation.
2. **Given** a GitHub user with only Read permission on the repository, **When** they sign in, **Then** they see "You don't have access to this CMS" and no content.

---

### User Story 4 - Know who changed what (Priority: P2)

Every saved change (entry or configuration) is recorded with the name of the person who made it and when, so the team can see the history and undo mistakes.

**Why this priority**: Accountability and undo are what make it safe to give more people access; not needed for the first deploy.

**Acceptance Scenarios**:

1. **Given** the editor "Ana" is signed in, **When** she edits "hello-hamburg", **Then** the history of that entry shows the change by Ana with a message like `Update posts/hello-hamburg`.

---

### User Story 5 - Local mode keeps working (Priority: P2)

A developer running Bark on their own computer against a local folder (features 001 and 002) keeps working without signing in, with full Admin rights.

**Acceptance Scenarios**:

1. **Given** Bark runs against a local folder, **When** the developer opens `/settings`, **Then** the Settings page opens without a sign-in.

---

### Edge Cases

- **Role removed while signed in**: if someone's access is removed, their next save is refused, even if they are still signed in.
- **Expired sign-in**: an expired session sends the person to sign in again; a form they were filling in is not silently lost (they see a message explaining what happened).
- **Two people edit the same entry**: the second save does not overwrite the first; it shows "This entry was changed by someone else — reload to see the latest version" (same rule as FR-111 for the config).
- **Sign-in provider unavailable**: a clear error page, never a page that shows content without a check.
- **GitHub refuses the sign-in** *(added 2026-12-08, found on the first real deploy)*: e.g. a wrong `GITHUB_CLIENT_SECRET`, or an expired code. The person lands on the sign-in page with "GitHub refused the sign-in", the cause goes to the server log, and nothing is signed in. Never a bare 500.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-201**: The hosted CMS MUST require sign-in for every page and every action, not just for links in the UI.
- **FR-202**: System MUST know two roles: **Editor** (entries) and **Admin** (entries + Settings).
- **FR-203**: People MUST sign in with their GitHub account. Write permission on the content repository grants Editor; Maintain or Admin grants Admin; anything else grants no access.
- **FR-209**: Saves MUST be committed directly to the configured branch (no review step in v1).
- **FR-210**: When Bark runs against a local folder, there is no sign-in and the single user is Admin.
- **FR-204**: Permission checks MUST happen on the server for every request; hiding buttons is only a convenience.
- **FR-205**: Every saved change MUST be attributed to the person who made it (US4).
- **FR-206**: Saving an entry MUST NOT overwrite a newer version of that entry saved by someone else.
- **FR-207**: A person's role MUST be checked again on every save, so revoking access takes effect without waiting for them to sign out.
- **FR-208**: Content and configuration MUST keep living as files in the GitHub repository (Constitution I); Bark keeps no separate copy that could drift.

### Key Entities

- **Person**: someone who can sign in; has a display name and a role.
- **Role**: Editor or Admin.
- **Session**: proof that a person signed in; expires.
- **Change**: a saved edit with author, time and message.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-201**: 0 pages or actions are reachable without signing in (verified by automated scenarios for every route).
- **SC-202**: An admin can give a new person editor access in under 2 minutes, without a deploy (by adding them as a collaborator with Write permission on GitHub).
- **SC-203**: Removing a person's access takes effect on their next save.
- **SC-204**: For any entry, the team can see who changed it and when, for 100% of changes made through Bark.

## Assumptions

- Bark runs on Netlify; the site's content and `bark.config.yml` live in one GitHub repository.
- A small team (up to about 20 people).
- Saving a change may trigger a rebuild of the public site; how fast the public site updates is outside this feature.
- Fine-grained permissions (per collection, per entry) are out of scope for v1.
