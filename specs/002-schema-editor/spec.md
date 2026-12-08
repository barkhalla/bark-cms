# Feature Specification: Schema Editor

**Feature Branch**: `002-schema-editor`

**Created**: 2026-12-07

**Status**: Ready for planning

**Input**: User description: "Editors can manage collections and their fields from a settings screen in the app instead of editing bark.config.yml by hand: add, rename and remove collections; add, reorder, rename and remove fields; changes are validated and saved to bark.config.yml without losing comments. Existing content must never be lost when the schema changes."

## Clarifications

### Session 2026-12-07

- Q1: When a field key is renamed, what happens to existing entries? → A: Every entry file in the collection is rewritten so the old key becomes the new key (value and position kept). The rename is refused if any entry already has the new key.
- Q2: When a collection's folder changes, what happens to the files? → A: The files are moved to the new folder. Refused if the new folder already contains files.
- Q3: Raw text view of the config? → A: Yes, as a P3 escape hatch, validated before saving.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Add a collection (Priority: P1)

From a "Settings" screen, the editor adds a new collection by giving it a label (e.g. "Games"). The name and folder are suggested from the label and can be changed. The collection starts with a required Title field and a Markdown body, and appears in the navigation right away.

**Why this priority**: Creating new content types without touching YAML is the main reason for this feature.

**Independent Test**: Add "Games" in Settings; the config file now contains a `games` collection and the Games list page opens with its empty state.

**Acceptance Scenarios**:

1. **Given** the default blog configuration, **When** the editor adds a collection labelled "Games", **Then** the configuration contains a collection `games` with folder `games`, a required Title field and a Markdown Body field, **And** "Games" is listed among the collections.
2. **Given** a collection `posts` exists, **When** the editor adds a collection whose name would also be `posts`, **Then** nothing is saved and the form shows "A collection named "posts" already exists".

---

### User Story 2 - Add, edit and reorder fields (Priority: P1)

In a collection's settings, the editor adds a field (label, type, required), changes a field's label, type or required flag, and moves fields up or down. Entry forms follow the new order immediately.

**Why this priority**: A collection is only useful with the right fields; together with Story 1 this is the MVP.

**Independent Test**: Add a "Steam link" field to Games, move it above Body, and see it in that position on the "New entry" form.

**Acceptance Scenarios**:

1. **Given** the `posts` collection, **When** the editor adds a field labelled "Steam link" of type short text, **Then** the configuration lists a field `steam_link` of type `string` for `posts`.
2. **Given** the `posts` fields are Title, Date, Draft, Body, **When** the editor moves Body up one position, **Then** the field order is Title, Date, Body, Draft.
3. **Given** `posts` already has a Markdown field, **When** the editor adds a second Markdown field, **Then** nothing is saved and the form shows `Collection "posts" can only have one markdown field`.

---

### User Story 3 - Remove a field without losing content (Priority: P1)

The editor removes a field they no longer need. Forms stop showing it, but existing entries keep the value in their files.

**Why this priority**: Constitution II (never lose the user's data) applies directly; removing must be safe from day one.

**Independent Test**: Remove "Summary" from posts; the form no longer shows it, and an existing file still contains `summary:`.

**Acceptance Scenarios**:

1. **Given** the entry "hello-hamburg" has `summary` set to "First post", **When** the editor removes the field "summary" from "posts" and confirms, **Then** the "posts" form no longer shows "Summary", **And** `posts/hello-hamburg.md` still has `summary` set to "First post".

---

### User Story 4 - Rename a field (Priority: P2)

The editor renames a field's key (not just its label), e.g. `summary` → `excerpt`.

**Why this priority**: Less common than adding/removing, and it touches existing content.

**Acceptance Scenarios**:

1. **Given** the entry "hello-hamburg" has `summary` set to "First post", **When** the editor renames the field `summary` to `excerpt`, **Then** the configuration lists `excerpt` instead of `summary`, **And** `posts/hello-hamburg.md` has `excerpt` set to "First post" and no `summary`.
2. **Given** the entry "hello-hamburg" has both `summary` and `excerpt`, **When** the editor renames `summary` to `excerpt`, **Then** nothing is changed and the form shows `Can't rename: 1 entry already has "excerpt" (hello-hamburg)`.

---

### User Story 5 - Edit and remove collections (Priority: P2)

The editor changes a collection's label or folder, or removes a collection.

**Acceptance Scenarios**:

1. **Given** the `pages` collection, **When** the editor changes its label to "Static pages", **Then** the navigation shows "Static pages" and the URL `/pages` still works.
2. **Given** the `pages` collection with the entry "about", **When** the editor removes the collection and confirms, **Then** it disappears from the navigation, **And** `pages/about.md` still exists on disk.
3. **Given** the `posts` collection with entries in `posts/`, **When** the editor changes its folder to `blog`, **Then** the files are moved to `blog/`, **And** the "posts" collection still lists the same entries.
4. **Given** the folder `blog/` already contains files, **When** the editor changes the `posts` folder to `blog`, **Then** nothing is moved and the form shows `Folder "blog" already contains files`.

---

### User Story 6 - Edit the configuration as text (Priority: P3)

Power users can open the configuration as text in Settings, edit it and save. The text is validated first; invalid text is not saved.

**Why this priority**: An escape hatch for things the visual editor doesn't cover yet; not needed for the MVP.

**Acceptance Scenarios**:

1. **Given** the default blog configuration, **When** the editor saves configuration text that adds a collection "notes", **Then** "notes" is listed among the collections.
2. **Given** the default blog configuration, **When** the editor saves configuration text with a field of type "color", **Then** the file is unchanged and the form shows `Field "x" in collection "posts" has unknown type "color"`.

---

### Edge Cases

- **Lines a save didn't touch keep their formatting** *(added 2026-12-08, found on the test project)*: adding a field must not respace `[Steam, itch.io]` as `[ Steam, itch.io ]` elsewhere in the file. Bark keeps the spacing the file uses inside list brackets and inside map braces, each on its own.

- **Comments in the config**: Comments and blank lines in `bark.config.yml` that are not on a changed line survive every save.
- **Invalid changes**: Any change that would make the config invalid (empty label, duplicate field name, unknown type, folder outside the content root) is rejected with the same message the config loader would show, and the file is not written.
- **Last collection / last field**: Removing the last collection or a collection's last field is refused with an explanation.
- **Config edited by hand meanwhile**: If `bark.config.yml` changed on disk after the Settings page was opened, saving shows "The configuration was changed elsewhere — reload to see the latest version" instead of overwriting.
- **Reserved names**: A collection may not be named `settings` (it would clash with the Settings URL).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-101**: System MUST provide a Settings screen listing all collections, reachable from the navigation.
- **FR-102**: Users MUST be able to add a collection by label; name and folder are suggested from the label using the same rules as entry slugs (FR-005) and can be edited before saving.
- **FR-103**: New collections MUST start with a required `title` (short text) field and a `body` (Markdown) field.
- **FR-104**: Users MUST be able to add fields with label, type and required flag; the key is suggested from the label (lower case, words joined by `_`) and editable.
- **FR-105**: Users MUST be able to change a field's label, type and required flag, and move it up or down.
- **FR-106**: Removing a field or a collection MUST require confirmation and MUST NOT modify or delete any content file.
- **FR-107**: Renaming a field key MUST rewrite the key in every entry of the collection, keeping value and position, and MUST be refused (listing the entries) if any entry already uses the new key.
- **FR-108**: Changing a collection's folder MUST move its files to the new folder, and MUST be refused if the new folder already contains files.
- **FR-113**: Settings MUST offer the configuration as editable text, validated before saving (US6).
- **FR-109**: Every change MUST be validated with the same rules as loading the config; invalid changes are not written.
- **FR-110**: Saving MUST preserve comments and formatting of unchanged parts of `bark.config.yml`.
- **FR-111**: Saving MUST NOT overwrite a configuration that changed on disk since it was loaded.
- **FR-112**: All Settings flows MUST work without client-side JavaScript (as FR-012).

### Key Entities

- **Configuration**, **Collection**, **Field**: as in feature 001 (`specs/001-content-collections/data-model.md`).
- **Config version**: A fingerprint of the config file content when the Settings page was loaded, used to detect concurrent edits.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-101**: An editor can add a new collection with three custom fields and create its first entry in under 3 minutes, without opening a text editor.
- **SC-102**: 0 content files are changed by adding, removing or reordering fields or collections; only key renames (FR-107) and folder moves (FR-108) touch content, as clarified.
- **SC-103**: 100% of comments in a hand-written config survive a save that doesn't touch their lines.
- **SC-104**: 100% of this spec's acceptance scenarios pass as automated tests.

## Assumptions

- Same trust model as feature 001: a single, trusted editor; no login or roles. Anyone who can open the CMS can change the schema.
- Field types stay the five from feature 001; new types are a separate feature.
- Changing a field's type does not convert existing values; entries whose value no longer fits are shown as they are and validated on the next save.
- Changes are written to `bark.config.yml` immediately; there is no draft/publish step for the schema.
