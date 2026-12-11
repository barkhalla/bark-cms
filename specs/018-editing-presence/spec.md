# Feature Specification: Who Is Editing

**Feature Branch**: `018-editing-presence`

**Created**: 2026-12-11

**Status**: Implemented

**Input**: User, while testing edit conflicts (#19): "show the case of what happens when there is already another user in the file you want to edit… see the avatar of the person and not be able to come to the same file?" Decided: warn and open read-only with "Edit anyway" rather than lock, because a lock gets stuck when a laptop closes; the save-time conflict check (FR-206) stays the guarantee. Wanted before 0.1.0.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A conflict says who (Priority: P1)

Two editors saved the same entry; the second save is refused (FR-206). The refused editor wants to know who changed it and when, and must not lose what they typed.

1. **Given** Ana opened an entry and Max saved it since, **When** Ana saves, **Then** the save is refused with "Max changed this entry … — your changes are still below", Max's avatar, and a link that opens the latest version in a new tab. Her values stay in the form.
2. **Given** local mode, **Then** the conflict message is the plain one (there is no author to name).

### User Story 2 - Someone is already editing (Priority: P1)

1. **Given** Max has an entry open in the editor, **When** Ana opens the same entry, **Then** she sees Max's avatar and "Max is editing this entry", the fields are read-only, and an "Edit anyway" link opens it for editing.
2. **Given** Max has an entry open, **Then** the entries list (and the Panes entries pane) shows Max's avatar next to it, for everyone but Max.
3. **Given** Max closed the entry, or has not been seen for 2 minutes, **Then** nobody is shown as editing it.
4. **Given** Ana chose "Edit anyway", **Then** both are shown as editing; whoever saves second gets the conflict of US1.

### Edge Cases

- Without JavaScript, opening the editor marks you as editing for 2 minutes; with JavaScript the page renews that every 30 seconds while it is open and clears it when the page closes.
- Reading an entry read-only does not mark you as editing.
- Local mode (one person, no sign-in) shows no presence.
- Presence is a hint, never a lock: a stale mark costs nothing but a warning.

## Requirements *(mandatory)*

- **FR-1801**: In GitHub mode, a refused save names the author and age of the file's latest commit, with their GitHub avatar, keeps the submitted values, and links to the latest version.
- **FR-1802**: Opening an entry for editing records `{collection, slug, login, name, avatar, time}`; records older than 2 minutes are ignored.
- **FR-1803**: Opening an entry someone else is editing shows them and opens read-only, with "Edit anyway" (`?edit=1`), without JavaScript too.
- **FR-1804**: With JavaScript the editor renews its record every 30 s (`POST …/presence`) and removes it on `pagehide`; new editors appear in the editor while it is open.
- **FR-1805**: Entries lists show the avatars of others editing each entry.
- **FR-1806**: Storage: Netlify Blobs on Netlify (store `bark-presence`, strong consistency); in memory on a single Node server.
- **FR-1807**: The CSP allows images from `https://avatars.githubusercontent.com` and nothing else new.

## Success Criteria

- An editor never opens an entry someone else is editing without being told who.
- A refused save never loses what was typed.
