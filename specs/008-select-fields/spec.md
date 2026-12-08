# Feature Specification: `select` Fields and Shared Lists

**Feature Branch**: `008-select-fields`

**Created**: 2026-12-08

**Status**: Implemented

**Input**: User description (ROADMAP 008): "A `select` field type with `options:` in the field definition. Shared lists at the top of `bark.config.yml` that several collections reuse with `options: platforms`. `multiple: true` for tags-like fields (stored as a YAML list). Edited in Settings like any other field."

## Clarifications

### Session 2026-12-08

- Q: How is a multiple choice shown in the form? → A: One checkbox per option inside a `<fieldset>` with the field label as `<legend>`. Native, works without JavaScript, every option has a visible label (Constitution V). A single choice is a `<select>` with an empty first option.
- Q: What happens to an entry whose stored value is no longer in the options (option renamed or removed, or file edited by hand)? → A: The value survives (Constitution II). The form shows it as an extra option marked "(not in the list)", and saving it unchanged is allowed. Choosing a *new* value outside the options is refused.
- Q: How are options typed in Settings? → A: One per line in a textarea, or the name of a shared list. Shared lists are edited in Settings → Lists, one item per line. Settled by YAGNI, not asked.
- Q: Can a shared list be removed while a field uses it? → A: No: the removal is refused and names the fields that use it, because the config would become invalid (FR-109).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose one value from a list (Priority: P1)

A field with `type: select` and `options:` shows a dropdown. The chosen value is written to the frontmatter as a plain string.

**Acceptance Scenarios**:

1. **Given** posts with a select field "Game" (options Dimenshaper, Hexactly), **When** an editor creates a post choosing "Hexactly", **Then** the file has `game: Hexactly`.
2. **Given** the same field, **When** an editor submits the value "Tetris", **Then** the save is refused with "Game must be one of the options".
3. **Given** a post whose file says `game: Old game` (not in the options), **When** the editor saves it without changing the game, **Then** the file still has `game: Old game`.

---

### User Story 2 - Several values, stored as a YAML list (Priority: P1)

A select field with `multiple: true` shows one checkbox per option and stores the ticked ones as a YAML list, in the order of the options.

**Acceptance Scenarios**:

1. **Given** posts with a multiple select "Platforms" (Steam, itch.io, Switch), **When** an editor ticks Switch and Steam, **Then** the file has `platforms: [Steam, Switch]` (as a YAML list).
2. **Given** a post with platforms, **When** the editor unticks all of them, **Then** the file has no `platforms` key.
3. **Given** a required multiple select, **When** nothing is ticked, **Then** the save is refused with "Platforms is required".

---

### User Story 3 - Shared lists (Priority: P2)

A list defined once at the top of the config (`lists: { platforms: [Steam, itch.io, Switch] }`) is reused by fields in several collections with `options: platforms`.

**Acceptance Scenarios**:

1. **Given** a shared list "platforms" used by posts and games, **When** the admin adds "Switch 2" to the list in Settings → Lists, **Then** both forms offer "Switch 2".
2. **Given** a field with `options: consoles` and no list "consoles", **When** the config loads, **Then** the error says `Field "platforms" in collection "posts" uses the list "consoles", which is not defined`.
3. **Given** the list "platforms" is used by posts, **When** the admin removes the list, **Then** it is refused with `The list "platforms" is used by posts.platforms, games.platforms`.

---

### User Story 4 - Edited in Settings (Priority: P2)

In a collection's settings, "Choice" is a field type. Its editor has an Options box (one per line), a choice of shared list, and a "Several values" checkbox.

**Acceptance Scenarios**:

1. **Given** the posts settings, **When** the admin adds a field "Game" of type Choice with options "Dimenshaper" and "Hexactly" on two lines, **Then** the config has `{ name: game, label: Game, type: select, options: [Dimenshaper, Hexactly] }`.
2. **Given** that field, **When** the admin picks the shared list "platforms" and ticks "Several values", **Then** the config has `options: platforms` and `multiple: true`.
3. **Given** the admin adds a Choice field without options, **Then** it is refused with `Field "game" in collection "posts" needs options`.

### Edge Cases

- `bark check` reports values outside the options (`posts/x.md: Game "Tetris" is not one of the options`) and single values stored as lists or the reverse.
- Options are strings. Numbers in YAML (`options: [2024, 2025]`) are read as the strings "2024", "2025".
- Duplicate options are refused (`Field "game" in collection "posts" lists "Steam" twice`).
- Changing a field from Choice to another type removes `options` and `multiple` from its definition.

## Requirements *(mandatory)*

- **FR-801**: The config MUST accept `type: select` with `options:` as a non-empty list of strings or the name of a list in `lists:`.
- **FR-802**: `multiple: true` MUST store the chosen values as a YAML list in option order; no value removes the key.
- **FR-803**: A submitted value outside the options MUST be refused, unless it is the value the entry already has.
- **FR-804**: Top-level `lists:` maps names (`^[a-z0-9_-]+$`) to non-empty lists of strings. Unknown list names and duplicate options are config errors.
- **FR-805**: Settings MUST let admins create, edit and remove shared lists, and set a select field's options, list and `multiple`.
- **FR-806**: `bark check` MUST validate select values.

## Success Criteria *(mandatory)*

- **SC-801**: Every scenario above passes on both backends (local folder and fake GitHub).
- **SC-802**: All earlier scenarios still pass.
