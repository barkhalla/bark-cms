# Feature Specification: Labelled choices, colors, lists of plain values

**Feature Branch**: `026-field-gaps`

**Created**: 2026-12-11

**Status**: Implemented

**Input**: "check these two projects (keenan-music-player, emotionalproducer) and check if we could use bark-cms instead of sveltia there, and what is missing so far?" Then: "yes, build them please".

## Decisions

- Select options may be `{ label, value }`: the editor shows the label, the file stores the value. Shared lists may use them too. Settings keeps the labels when it rewrites the options.
- `type: color` uses the browser's color picker. The file stores the code in lower case; a value already in the file keeps how it was written while it is unchanged. A value the picker can't show (`#fff8`) is edited as text.
- A list with `field:` (one field) is stored as plain values. In the form it works like any list (the same item keys and buttons), drawn as one row per value with no summary to open. An emptied value is dropped.
- `min` and `max` count a list's items; `allow_add: false` hides add, remove and move. A save outside the limits is refused with a message, and `bark check` reports it.
- `bark init` writes lists of strings, numbers or colors as `field:` lists.

## User Scenarios & Testing *(mandatory)*

1. **Given** a tilt choice with labels, **When** "Left (-4°)" is chosen, **Then** the file stores `"-4"`.
2. **Given** a song's two colors, **When** one is changed, **Then** the file has two codes, and the other keeps its capitals.
3. **Given** tags, **When** one is emptied and one added, **Then** the file has the plain values without the emptied one.
4. **Given** `allow_add: false` with min 2 and max 2, **Then** there are no add or remove buttons, and one color alone is refused.

## Requirements *(mandatory)*

- **FR-2601** The field of a `field:` list can't be a group, a list or Markdown.
- **FR-2602** `min`/`max` on a list are whole numbers, min ≤ max.
- **FR-2603** A list has only one of `fields`, `types` and `field`.

Tests: `features/field-gaps.feature`, `features/ui-field-gaps.feature`.
