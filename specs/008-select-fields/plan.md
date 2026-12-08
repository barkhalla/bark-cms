# Implementation Plan: `select` Fields and Shared Lists

**Spec**: [spec.md](./spec.md)

## Design

- **Config** (`config.ts`): `FIELD_TYPES` gains `select`. `Field` gains `options?: string[]` (resolved: a list name is replaced by the list's items), `list?: string` (the shared list's name, kept for Settings) and `multiple?: boolean`. `Config` gains `lists: Record<string, string[]>`. Validation follows FR-801/804.
- **Values** (`store.ts`): `FieldValues` becomes `Record<string, string | boolean | string[]>`. `applyValues` checks select values against the options (FR-803: the entry's existing value is accepted), writes a string or a YAML list in option order, and deletes the key when empty.
- **Forms** (`forms.ts`): multiple selects read `form.getAll(name)`.
- **Entry form** (`EntryForm.svelte`): `<select>` with an empty first option; `multiple` → `<fieldset>` of checkboxes. Stored values outside the options are added, marked "(not in the list)".
- **Schema editor** (`schema.ts`): `FieldInput` gains `options` (`string[]` or a list name) and `multiple`. Switching away from `select` deletes both keys. New `setList(name, items)` and `removeList(name)` (refused while used).
- **Settings**: the field editor shows Options (textarea, one per line), "Shared list" (`<select>`) and "Several values" when the type is Choice. Without JavaScript all three are always visible and ignored for other types. The Settings start page gains a **Lists** section: one form per list (name + textarea) and an "Add a list" form.
- **check.ts**: FR-806.

## Constitution Check

| Principle | Status |
|---|---|
| I. Files are the database | ✅ values are plain YAML strings and lists |
| II. Never lose data | ✅ unknown stored values survive a save; removing a used list is refused |
| III. Spec → Scenario → Code | ✅ `features/select-fields.feature` (domain, both backends) + `@ui` scenario, red first |
| IV. Configuration over code | ✅ everything in `bark.config.yml`, readable errors |
| V. Progressive, accessible | ✅ native `<select>` and labelled checkboxes, no script needed |
| VI. Identity from the repo | ✅ lists are config: admin only, like the rest of Settings |
