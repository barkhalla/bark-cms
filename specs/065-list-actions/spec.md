# Feature Specification: Duplicate and delete from the list

**Feature Branch**: `065-list-actions`

**Created**: 2026-12-21

**Status**: Implemented

**Input**: Manuel (2026-12-21), with eldestape's 18 articles: duplicating an article isn't possible, and deleting one means opening it first. Three options were mocked up on the real list (board "Bark · duplicate and delete from the list"): A a ⋯ menu per row, B the actions always on the row, C ticking rows. Manuel chose **A**.

## Decisions

- Every row of a folder collection ends with a ⋯ button ("Actions for “Title”") that opens a small menu: **Duplicate**, then **Delete…** under a line. It is a `<details>` element, so it opens without JavaScript; with JavaScript, Escape or a click elsewhere closes it, and only one is open at a time.
- **Delete…** goes to `?delete=<slug>` on the list, which shows the same confirmation dialog as Media's Remove… (007): "Delete “Title”?", what will happen, Cancel and Delete entry. Deleting is the entry's own delete action (one commit) and comes back to the list with "Deleted “Title”." An entry in several languages (059) is deleted in all of them, and the dialog says so.
- **Duplicate** opens the new-entry form filled with a copy (`/<collection>/new?from=<slug>`): every field and the text as they are, the title with " (copy)" ("(copia)", "(Kopie)") added, and, when the collection has a `draft` checkbox, the copy starts as a draft. A text field named `slug` gets "-copy" ("-copia", "-kopie"), since sites like eldestape build the address from it and two entries would otherwise share one address. Nothing is written until Save; the file name comes from the new title as for any new entry, so it never overwrites. For an entry in several languages the copy is of the language the list shows first.
- A collection of single pages (`files`) has no menu: its pages can be neither deleted nor duplicated.

## User Scenarios & Testing *(mandatory)*

1. **When** the editor opens a row's menu and chooses Delete…, **Then** a dialog asks to confirm; Delete entry removes the file and returns to the list; Cancel changes nothing.
2. **When** they choose Duplicate, **Then** the new-entry form holds the copy, a draft, titled "… (copy)"; Save creates a new file and leaves the original as it was.
3. **Given** a collection of single pages, **Then** its list has no menus.

## Requirements *(mandatory)*

- **FR-6501** Each row of a folder collection has an actions menu with Duplicate and Delete…, working without JavaScript.
- **FR-6502** Delete… asks first (`?delete=`) and deletes through the entry's delete action, every language included.
- **FR-6503** Duplicate prefills the new-entry form from the entry, adds " (copy)" to the title and ticks `draft` if there is one, adds "-copy" to a `slug` field; nothing is saved before Save.
- **FR-6504** No menu for `files` collections.

Tests: `features/ui-list-actions.feature`.

## Fix (067, 2026-12-21)

With JavaScript, Save stayed disabled on a copy until something was typed, because the form compares itself with what it opened with. A copy now opens as "unsaved changes". Scenario: "With JavaScript, the copy can be saved straight away" (@F067).
