# Feature Specification: Sidebar and Editor Details

**Feature Branch**: `014-sidebar`

**Created**: 2026-12-08

**Status**: Implemented

**Input**: User description: "A new layout for the whole CMS, better for desktop: an aside on the left with the content on the right, like Pages CMS, Sveltia or Sanity. Consider that there will always be more than 2 collections; the collection part must scroll when there are too many. B's details column in the editor. Tablet and mobile too." Design: the "Chosen · Sidebar" and "Tablet and phone" artboards of the canvas `Bark CMS — sidebar layouts` (2026-12-08).

Replaces the header menu of feature 006 (its FR-501 to FR-503): collections now sit in the sidebar.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Collections in a sidebar (Priority: P1)

On a desktop screen a sidebar on the left holds the logo, every collection, Media and Settings, and who is signed in. The page fills the rest.

**Why this priority**: switching collections is the most common move in the CMS; a list that is always visible makes it one click.

**Acceptance Scenarios**:

1. **Given** 5 collections and a 1280 px wide screen, **When** the editor opens "Blog posts", **Then** the sidebar lists "Blog posts, Pages, Characters, Items, Locations" and marks "Blog posts" as the current one.
2. **Given** the same, **When** the editor chooses "Characters" in the sidebar, **Then** the "Characters" list opens and the sidebar marks "Characters".
3. **Given** the same, **Then** the sidebar has "Media" and "Settings" links, and no collection menu is left in the page.

---

### User Story 2 - Many collections (Priority: P1)

**Acceptance Scenarios**:

1. **Given** 30 collections and a 1280 × 800 screen, **When** the editor opens the overview, **Then** the collection list scrolls inside the sidebar and the "Settings" link is still on screen.
2. **Given** 30 collections and JavaScript on, **When** the editor types "chara" into "Find a collection", **Then** the sidebar lists only "Characters".
3. **Given** JavaScript is off, **Then** there is no "Find a collection" field (it can't work), and every collection is still a link.

---

### User Story 3 - The editor with a details column (Priority: P1)

Title, text, Markdown and image fields stay in the main column; dates, choices and yes/no fields move to a details column on the right, together with the file path and the delete form. Save sits in a bar at the top of the page, which stays visible while the page scrolls.

**Acceptance Scenarios**:

1. **Given** an entry with a title, a date, a choice, a yes/no and a body, **When** the editor opens it on a 1280 px screen, **Then** "Date", the choice and the yes/no are to the right of "Title" and "Body".
2. **Given** the same with JavaScript off, **When** the editor changes the title and presses "Save" in the top bar, **Then** the page shows "Saved".
3. **Given** the same, **Then** the details column shows the file path and the delete form, which still asks for the tick before deleting.

---

### User Story 4 - Tablets and phones (Priority: P2)

Below 896 px the sidebar folds away behind a "Menu" button; the details column moves under the body.

**Acceptance Scenarios**:

1. **Given** a 768 px screen and JavaScript on, **When** the editor opens "Blog posts", **Then** the collections are hidden behind a "Menu" button; pressing it shows them, and Escape closes them again.
2. **Given** a 390 px screen and JavaScript off, **Then** the collections are links above the page (nothing to fold without JavaScript) and the page doesn't scroll sideways.
3. **Given** a 390 px screen, **When** the editor opens an entry, **Then** the details come after the body.

### Edge Cases

- Without a configuration, or with a broken one, the sidebar shows Media and Settings only and the page shows the problem (Constitution IV).
- The sign-in page has no sidebar.
- A long collection label wraps in the sidebar instead of being cut.
- All pages keep passing feature 013's phone and tablet checks.

## Requirements *(mandatory)*

- **FR-1401**: On screens 896 px and wider, every page except sign-in MUST show the sidebar: logo, collections in config order, Media (when configured), Settings (admins), the signed-in person and Sign out.
- **FR-1402**: The collection list MUST scroll inside the sidebar when it is taller than the room it has; Media and Settings stay visible.
- **FR-1403**: With JavaScript, a "Find a collection" field filters the list as the editor types. Without JavaScript the field is not shown.
- **FR-1404**: The entry editor MUST place date, select and boolean fields in a details column to the right of the other fields, with the file path and the delete form under them. The column is pinned to the right edge of the page.
- **FR-1405**: Save MUST sit in a top bar of the editor page that stays visible while scrolling, and MUST work without JavaScript.
- **FR-1406**: Below 896 px, with JavaScript, the sidebar folds behind a "Menu" button (Escape and choosing a link close it); without JavaScript it sits above the page.
- **FR-1407**: Every control keeps a visible label; touch targets are at least 40 px high in the sidebar.

## Success Criteria *(mandatory)*

- **SC-1401**: Switching collections takes one click on desktop, two on a phone.
- **SC-1402**: With 30 collections the sidebar never makes the page taller.
- **SC-1403**: All earlier scenarios still pass; feature 006's menu scenarios are replaced by this feature's.
