# Feature Specification: Pictures in the text editor fit, with their caption under them

**Feature Branch**: `066-editor-images`

**Created**: 2026-12-21

**Status**: Implemented

**Input**: Manuel (2026-12-21), with eldestape's article on the 1978 referendum: a picture in a `markdown` field ran past the editor's right edge on a narrow window, and on a wide one its caption (the italic line written right after it) sat beside the picture instead of under it.

## Decisions

- Only how the editor shows the text; the file doesn't change.
- A picture in the text is at most as wide as the text box, keeps its proportions, and stands on its own line.
- An italic line written straight after a picture (`![…](…)` then `*…*` on the next line) shows under it as its caption: smaller and muted. That's the convention eldestape's site already shows (`img + em`).

## User Scenarios & Testing *(mandatory)*

1. **Given** a picture 1600 px wide in the text, **When** the editor opens it in a 390 px window, **Then** the picture ends inside the text box.
2. **Given** an italic line after it, **Then** the line starts under the picture, not beside it.

## Requirements *(mandatory)*

- **FR-6601** Pictures in a `markdown` field are at most the text box's width, on their own line.
- **FR-6602** An italic line right after a picture shows as its caption, under it.

Tests: `features/ui-editor-images.feature`.
