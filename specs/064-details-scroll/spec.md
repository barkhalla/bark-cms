# Feature Specification: The details column always stays, and scrolls on its own

**Feature Branch**: `064-details-scroll`

**Created**: 2026-12-21

**Status**: Implemented

**Input**: Manuel (2026-12-21), editing eldestape's long articles: the right column (draft, writing patterns, file, delete) scrolls away with the article; it should stay in view while the text scrolls, and when it is taller than the window, scroll on its own.

## Decisions

- Replaces 036's rule that only a column that fits stays: with writing patterns (045) the column is often taller than the window, so it never stayed.
- In the two-column editor the details column always stays under the top bar. Its height is capped to the window below the top bar (24 px of room at the end), and it scrolls on its own when it holds more. Scrolling inside it does not scroll the page.
- Below two columns nothing changes: the details go under the fields and scroll with the page (036).

## User Scenarios & Testing *(mandatory)*

1. **Given** a column taller than the window, **When** the editor scrolls to the end of the page, **Then** the column stays with its start in view, and Delete is reached by scrolling the column.
2. 036's scenarios for a column that fits and for one column stay as they are.

## Requirements *(mandatory)*

- **FR-6401** In the two-column editor the details column is sticky whatever its height.
- **FR-6402** Its height is at most the window below the top bar less 24 px; more content scrolls inside it.

Tests: `features/ui-sticky-details.feature` (@F064).
