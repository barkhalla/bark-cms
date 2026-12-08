# Feature Specification: Saving and Loading States

**Feature Branch**: `016-save-states`

**Created**: 2026-12-08

**Status**: Implemented

**Input**: User description: "When saving, it was kind of frozen for a couple of seconds until the button said Saved; we need something for that in-between time." And: "this jump of the text (no unsaved changes) also affects the size of the text input." Design: the canvas "Bark CMS — sidebar layouts", artboard *Saving and loading*.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Saving says what it is doing (Priority: P1)

With JavaScript, the editor's top bar always says where the entry stands, and answers the moment Save is pressed.

| State | Status (left of Save) | Save button |
|---|---|---|
| Nothing changed | "No unsaved changes" | switched off |
| Something changed | "Unsaved changes" | on |
| Saving | "Saving…" | "Saving…" with a spinner, switched off |
| Saved | "Saved just now" | "Saved" with a check, for about two seconds, then "Nothing changed" |
| Didn't save | "Not saved. Nothing is lost." | "Try again" |

**Acceptance Scenarios**:

1. **Given** an entry just opened, **Then** the status says "No unsaved changes" and Save is switched off.
2. **Given** the editor changes the title, **Then** the status says "Unsaved changes" and Save is on.
3. **Given** the server takes a while to answer, **When** the editor presses Save, **Then** at once the button says "Saving…" and is switched off, and the status says "Saving…".
4. **Given** the save goes through, **Then** the button says "Saved", and a moment later the status is back to "No unsaved changes".
5. **Given** the save can't reach the server, **Then** the status says "Not saved. Nothing is lost.", the button says "Try again", and the new title is still in the field.
6. **Given** any of these states, **Then** the title field keeps its width (the status has a fixed slot, the button a fixed width).

---

### User Story 2 - Loading says it is loading (Priority: P2)

**Acceptance Scenarios**:

1. **Given** the server takes a while, **When** the editor chooses a collection in the sidebar, **Then** a progress line runs under the top of the page and grey placeholder rows stand where the entries will be, until the list arrives.

---

### User Story 3 - Without JavaScript nothing changes (Priority: P1)

1. **Given** JavaScript is off, **Then** Save is always on, and after saving the page says "Saved" (as before).

### Edge Cases

- A save refused by validation (a required field left empty) is "Didn't save" too, and the field says what's wrong.
- Typing while a save is running leaves the entry "Unsaved changes" once the save is done.
- Motion is shorter for people who ask their computer for reduced motion.

## Requirements *(mandatory)*

- **FR-1601**: The status slot and the Save button MUST NOT change size between states.
- **FR-1602**: The saving state MUST appear before the server answers.
- **FR-1603**: A failed save MUST keep everything the editor typed.
- **FR-1604**: Status changes are announced to screen readers (`role="status"`; failures `role="alert"`).
- **FR-1605**: Everything in this feature is an addition for JavaScript; without it Bark works as before (Constitution V).

## Success Criteria *(mandatory)*

- **SC-1601**: Between pressing Save and the server's answer, the page shows a change within 100 ms.
