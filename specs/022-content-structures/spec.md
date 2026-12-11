# Feature Specification: Content structures

**Feature Branch**: `022-content-structures`

**Created**: 2026-12-11

**Status**: Implemented

**Input**: "check what I did in juanma-onse-portfolio: what things of Sveltia CMS do we use there that we cannot do so far in Bark?" — then "I want all of that now already". Designs: the canvas "Bark CMS — Sign-in and what Sveltia does that Bark doesn't" (Gaps 1–4, Panes, phone and dark rows).

## Decisions

- Config names follow Sveltia/Decap where Bark had no name yet, so a Sveltia config moves over with few changes: `files:` for single pages, `type: list` (with `fields` or `types`), `type: object`, `type: number`, `type: file`, `hint`, `default`, `summary`, `label_singular`.
- In the UI they are called Single page, Repeating items, Sections, Group, Number, File.
- A section's type is stored under `type` (as Sveltia does). A section type with a boolean field named `hidden` gets the eye button in its row.
- Every structure works without JavaScript: add, remove, move up and down are form buttons the server applies, without saving. With JavaScript they happen in the page, and rows can also be dragged.
- Photos are made smaller in the browser before they upload (WebP, longest side and quality from Settings → Media). Without JavaScript they upload as they are.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Single pages (Priority: P1)

1. **Given** a collection with `files:` (each `name`, `label`, `file`, `fields`), **Then** the sidebar shows the collection as a group and each file as a link that opens straight in the editor.
2. **Given** `file: sections/hero.json`, **When** the editor saves, **Then** the file is JSON with two-space indent, keys in their original order, unknown keys kept.
3. `.yml`/`.yaml` files are read and written as YAML; `.md` as frontmatter and body.
4. A single page can't be created, renamed or deleted from the editor. A missing file opens empty and is created on save.

### User Story 2 - Repeating items (Priority: P1)

1. **Given** `type: list` with `fields`, **Then** each item is a row with a one-line summary (`summary: "{{fields.title}} · {{fields.tag}}"`, else its first text field), folded except the one being edited.
2. The editor adds, duplicates, removes and moves items; the file stores a list of objects in that order.
3. Unknown keys inside an item are kept.

### User Story 3 - Sections (Priority: P1)

1. **Given** `type: list` with `types`, **Then** "Add" offers each type; each item stores `type: <name>` and its fields.
2. A type with a `hidden` boolean shows an eye button; hidden items stay in the list.
3. `pinned: { first: hero, last: footer }` shows those pages of the same collection fixed above and below the sections, each with "Edit on its own screen". An unknown page is a configuration error.

### User Story 4 - Groups, numbers, files, hints, defaults (Priority: P2)

1. `type: object` with `fields` stores an object; its fields show in a framed group.
2. `type: number` with `min`, `max`, `step` stores a number; out of range or not a number is refused with a message.
3. `type: file` with `accept` (e.g. `audio/mpeg`) uploads any file of that kind into the media folder (4 MB), stores its URL, and an audio file gets a player.
4. `hint` shows under the field; `default` fills a new entry (and a new item).

### User Story 5 - Photos made smaller (Priority: P2)

1. **Given** `media: { transform: { format: webp, quality: 85, max_size: 2000 } }`, **When** a 9 MB JPEG is chosen in an image field, **Then** the browser turns it into a WebP whose longest side is at most 2000 px before it uploads, and says so.
2. Settings → Media edits it.

## Requirements *(mandatory)*

- **FR-2201** `files:` collections: `name`, `label`, `file` (inside the content root, `.json`, `.yml`, `.yaml` or `.md`), `fields`. Names unique across the collection. A collection has either `folder` or `files`.
- **FR-2202** Field types `list`, `object`, `number`, `file`. `list` needs `fields` or `types` (not both); each type has `name`, `label`, `fields`. `object` needs `fields`. Nested field names follow the same rules as top-level ones. A `markdown` field inside a structure is stored as a key, not as the body.
- **FR-2203** Every field may have `hint` (text) and `default` (a value of its type).
- **FR-2204** Saving validates nested fields with the same rules and messages as top-level fields, naming the path ("Canciones 2 · Título is required").
- **FR-2205** Without JavaScript, structure buttons post the form to the same page, which answers with the changed form and "Not saved yet".
- **FR-2206** `bark check` checks single pages and nested values.
- **FR-2207** `media.transform`: `format` (`webp`), `quality` (1–100), `max_size` (px).

Tests: `features/content-structures.feature`, `features/ui-content-structures.feature`.
