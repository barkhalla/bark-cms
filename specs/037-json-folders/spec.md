# Feature Specification: Folders of JSON and YAML entries

**Feature Branch**: `037-json-folders`

**Created**: 2026-12-12

**Status**: Done · **0.3.7**

**Input**: Manuel, adding Bark to feely-piano beside Sveltia: the shop's packs and bundles are folders of JSON files (`content/packs/*.json`), and Bark only read `.md` entries in a folder. Sveltia's `extension: json` should move over.

## Decisions

- **`extension` on a folder collection** says what its entries are: `md` (the default), `json`, `yml` or `yaml`. Sveltia's `format: json` / `yml` / `yaml` is read the same way when `extension` is missing, so a Sveltia configuration moves over as it is.
- **An entry is `<folder>/<slug>.<extension>`.** Files with another extension in the folder are not entries, as `.md` files were before.
- **JSON is written like a JSON page**: two-space indents, the file's key order, unknown keys kept, one newline at the end. YAML like a YAML page.
- **No body.** A `markdown` field in a JSON or YAML entry is a key like the rest, so a collection may have several.
- **Saving without changes writes nothing**, as for pages.
- **Everything else is the same as for Markdown entries**: titles, slugs, `-2` when a slug is taken, references, badges, miniatures, the Media page's "used by", `bark check`, and renaming a key in Settings.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Editing a folder of JSON entries (Priority: P1)

1. **Given** a collection with `extension: json` and two JSON files, **When** the editor opens it, **Then** both entries are listed by title, and a `.md` file in the folder is not.
2. **When** the editor changes an entry, **Then** the JSON file keeps its key order and unknown keys, and numbers stay numbers.
3. **When** the editor creates an entry, **Then** it is saved as `<slug>.json`, and a taken slug gets `-2`.
4. **When** the editor deletes an entry and confirms, **Then** the JSON file is gone.
5. **When** the editor saves an entry without changing it, **Then** the file is not written.

### User Story 2 - A Sveltia configuration moves over (Priority: P1)

1. **Given** `format: json` and no `extension`, **Then** the entries are the JSON files.
2. **Given** `extension: toml`, **Then** the configuration error says which extensions Bark reads.
3. **Given** a reference to a JSON collection, **Then** it offers the JSON entries by title, and `bark check` reports a slug that isn't one.

### User Story 3 - YAML entries (Priority: P2)

1. **Given** `extension: yml`, **When** the editor creates an entry, **Then** it is saved as `<slug>.yml` with the fields as YAML.

### User Story 4 - The rest of Bark sees them (Priority: P2)

1. `bark check` checks JSON entries and reports a required field that is empty, and a file that isn't JSON.
2. The Media page names the JSON entries that use a file.
3. Renaming a field's key in Settings rewrites the JSON entries.

## Requirements *(mandatory)*

- **FR-3701**: A folder collection takes `extension: md | json | yml | yaml`; anything else is a configuration error. Without it, `format: json | yml | yaml` is used; otherwise `md`.
- **FR-3702**: Listing, reading, creating, updating and deleting use `<slug>.<extension>`.
- **FR-3703**: JSON and YAML entries have no body; their `markdown` fields are keys, and the one-markdown-field rule applies only to `md`.
- **FR-3704**: An unchanged save of a JSON or YAML entry commits nothing.
- **FR-3705**: References, `bark check`, the Media page's usage and key renames in Settings read entries of every extension.
