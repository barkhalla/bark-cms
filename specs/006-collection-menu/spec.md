# Feature Specification: Collection Menu for Many Collections

**Feature Branch**: `006-collection-menu`

**Created**: 2026-12-07

**Status**: Superseded by feature 014 (2026-12-08): collections are in the sidebar now. FR-501 to FR-503 no longer apply.

**Input**: User description: "What happens when instead of Blog posts and Pages there are 4 or 5 collections? Put a styled select there."

## Clarifications

### Session 2026-12-07

- Q: Native `<select>` or a custom menu? → A: A menu that looks like a select (current collection + chevron) but is made of links. A native `<select>` can only switch pages with JavaScript, and Constitution V requires that everything works without it. Decided without asking, because the constitution settles it.
- Q: From how many collections? → A: ~~Up to 3 stay as links, from 4 on the menu.~~ **Amended 2026-12-07:** always the menu, however many collections. One control in the same place is calmer than a header that changes shape when a collection is added.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Switch between many collections (Priority: P1)

The header always shows one compact control with the current collection's name, like a select. Opening it lists every collection; choosing one opens it.

**Why this priority**: With 5+ links the header wraps and gets noisy. Switching collections is the most common navigation in the CMS.

**Independent Test**: With 5 collections, open the menu and go from "Blog posts" to "Characters".

**Acceptance Scenarios**:

1. **Given** 5 collections, **When** the editor opens "Blog posts", **Then** the header shows a collection menu labelled "Blog posts" and no row of collection links.
2. **Given** 5 collections, **When** the editor opens the menu, **Then** it lists all 5 collections, with "Blog posts" marked as the current one.
3. **Given** the menu is open, **When** the editor chooses "Characters", **Then** the "Characters" list opens and the menu now reads "Characters".
4. **Given** 5 collections, **When** the editor is on the overview or in Settings, **Then** the menu reads "Collections".
5. **Given** 2 collections, **When** the editor opens "Blog posts", **Then** the header shows the collection menu too, not links.

---

### User Story 2 - Works without a mouse and without JavaScript (Priority: P1)

**Acceptance Scenarios**:

1. **Given** JavaScript is disabled, **When** the editor opens the menu and chooses a collection, **Then** it works exactly as with JavaScript.
2. **Given** JavaScript is enabled and the menu is open, **When** the editor presses Escape or clicks outside the menu, **Then** the menu closes.
3. **Given** keyboard only, **When** the editor tabs to the menu and presses Enter, **Then** it opens and its links can be reached with Tab.

### Edge Cases

- Long collection labels are cut with "…" in the closed menu, but shown in full in the list.
- On a narrow screen, the list never goes past the right edge.

## Requirements *(mandatory)*

- **FR-501**: The header MUST always show a single collection menu instead of one link per collection, whatever the number of collections (amended 2026-12-07; it was "4 or more").
- **FR-502**: The closed menu MUST show the current collection's label, or "Collections" outside a collection.
- **FR-503**: The menu MUST work without JavaScript; with JavaScript, Escape and outside clicks close it.
- **FR-504**: The menu MUST follow the black-and-white, Lora-only style of the app.

## Success Criteria *(mandatory)*

- **SC-501**: The header stays on one line on a 1280 px wide screen with 10 collections.
- **SC-502**: Switching collections takes 2 clicks, at any number of collections.

## Assumptions

- Settings and sign-out stay outside the menu.
