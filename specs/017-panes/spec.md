# Feature Specification: The Panes Layout

**Feature Branch**: `017-panes`

**Created**: 2026-12-08

**Status**: Implemented

**Input**: User decision on the design canvas ("Bark CMS — sidebar layouts"): "Sidebar plus Panes", with Settings offering a switch between the two layouts, separate from the theme switch. Tablets and phones always use the Sidebar.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Switching to Panes (Priority: P1)

An admin of a site with many entries wants to move between entries without going back to the list. In Settings → Look they choose the layout **Panes**: on a wide screen Bark then shows a narrow rail (home, Media, Settings, account), the collections, the entries of the open collection, and the editor side by side.

**Acceptance Scenarios**:

1. **Given** the layout is Panes and the screen is wide, **When** the editor opens an entry, **Then** the entries of its collection are listed next to the editor, the open one marked.
2. **Given** the layout is Panes and the screen is wide, **When** the editor opens a collection, **Then** its entries are listed in the pane and the main area says to choose an entry or create one.
3. **Given** the layout is Panes, **When** the editor chooses another entry in the pane, **Then** it opens and the pane stays.
4. **Given** Settings → Look, **When** the admin chooses "Panes" and saves, **Then** every page uses the Panes layout; choosing "Sidebar" goes back.

### User Story 2 - Narrow screens keep the Sidebar (Priority: P1)

1. **Given** the layout is Panes and the screen is narrower than 64rem (1024 px), **Then** Bark looks exactly like the Sidebar layout: the collection page lists the entries; there is no entries pane and no rail.

### Edge Cases

- A collection with many entries scrolls inside its pane; the editor doesn't move.
- An unreadable entry shows its file name and "unreadable" in the pane, as in the list.
- With JavaScript a search field filters the pane by title; without JavaScript it is not shown (Constitution V).
- In Panes the entry's details column moves under the fields when the editor is too narrow for both.

## Requirements *(mandatory)*

- **FR-1701**: `site.layout` in `bark.config.yml`: `sidebar` (default, not written) or `panes`. Any other value is a configuration error naming the key.
- **FR-1702**: The layout is chosen in Settings → Look, saved with theme and appearance.
- **FR-1703**: Panes applies only from 64rem up; below that the page is the Sidebar layout.
- **FR-1704**: The entries are only loaded for the pane in Panes; the Sidebar layout costs nothing extra.
- **FR-1705**: Everything works without JavaScript.

## Success Criteria *(mandatory)*

- **SC-1701**: In Panes, going from one entry to the next takes one click.
