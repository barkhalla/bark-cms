# Feature Specification: Clearer Collection Settings + Confirm Dialog

**Feature Branch**: `007-settings-layout`

**Created**: 2026-12-07

**Status**: Ready for planning

**Input**: User description: "Separate the sections of a collection's settings better: side labels for the sections (option B) and a table for the fields (option C). Clicking remove should open a nice modal to confirm."

## Clarifications

### Session 2026-12-07

- Q: Which layout? → A: Option C (compact table, one row open for editing) for the field list. Sections first used option B (title on the left); after review the user asked for a single column instead (title and explanation above, content full width) and a clearer open row, with labels and values easy to tell apart.
- Q: How does the confirm dialog work without JavaScript (Constitution V)? → A: The dialog's open state lives in the URL (`?remove=<field>`, `?remove=collection`). Without JavaScript the server renders the page with the dialog open; with JavaScript it opens as a real modal without a page reload. Settled by the constitution, not asked.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sections you can tell apart (Priority: P1)

A collection's settings page has three clearly separated sections — Collection, Fields, Danger zone — each with a title and one line explaining it above its content.

**Acceptance Scenarios**:

1. **Given** the "posts" collection, **When** the editor opens its settings, **Then** they see the sections "Collection", "Fields" and "Danger zone", in that order.

---

### User Story 2 - Fields as a table (Priority: P1)

Fields are listed as a table: label, key, type, required. Choosing a row opens its editor below it; only one row is open at a time.

**Acceptance Scenarios**:

1. **Given** the "posts" collection, **When** the editor opens its settings, **Then** the field table lists Title, Date, Draft, Body with their keys and types.
2. **Given** the field table, **When** the editor opens the row "Date", **Then** its editor shows Label, Key, Type and Required, and saving a new label updates the table.
3. **Given** the row "Date" is open, **When** the editor opens the row "Draft", **Then** "Date" closes.

---

### User Story 3 - Confirm before removing (Priority: P1)

Removing a field or the collection opens a dialog that names what will be removed, explains that files stay on disk, and offers Cancel or Remove.

**Acceptance Scenarios**:

1. **Given** the "Draft" field, **When** the editor chooses "Remove field…" in its row, **Then** a dialog asks "Remove “Draft”?" and explains that existing entries keep their values.
2. **Given** that dialog, **When** the editor chooses Cancel, **Then** the dialog closes and "Draft" is still a field.
3. **Given** that dialog, **When** the editor chooses Remove, **Then** "Draft" is no longer in the table and the entries still contain `draft`.
4. **Given** JavaScript is enabled and the dialog is open, **When** the editor presses Escape, **Then** the dialog closes and nothing is removed.
5. **Given** the Danger zone, **When** the editor chooses "Remove collection…", **Then** a dialog asks "Remove “Blog posts”?" and confirming removes it from the configuration.

### Edge Cases

- A refused removal (last field) shows its message in the field's row, which is open.
- `?remove=` with an unknown field shows the page without a dialog.
- Focus moves into the dialog when it opens and back to the page when it closes (with JavaScript).

## Requirements *(mandatory)*

- **FR-601**: The settings page MUST show Collection, Fields and Danger zone as separate sections, each with a title and a one-line explanation.
- **FR-602**: Fields MUST be shown as a table with one editable row open at a time.
- **FR-603**: Removing a field or a collection MUST go through a confirmation dialog naming the item; the old inline checkboxes are replaced.
- **FR-604**: The dialog MUST work without JavaScript; with JavaScript it MUST be modal (focus trapped, Escape closes).

## Success Criteria *(mandatory)*

- **SC-601**: No removal is possible without passing through the dialog (verified by scenarios, with and without JavaScript).
- **SC-602**: All existing settings scenarios (feature 002) still pass.

## Assumptions

- Entry deletion (feature 001) keeps its own confirm step for now; it can reuse the dialog later.
